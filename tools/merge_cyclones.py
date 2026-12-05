#!/usr/bin/env python3
"""Merge NHC + JTWC snapshots into a/data/cyclones_now.json for the Earth card.

Only named/numbered tropical cyclones with a real warning or NHC advisory
are listed. RSS channel chrome (INFORMATION FEED, Warnings, season blurbs)
is never treated as a storm. Empty-basin messages are a valid empty list.
If every fetch fails, keep the previous file (the Action should not overwrite it).
"""
from __future__ import annotations

import io, json, os, re, sys, urllib.request, zipfile
from datetime import datetime, timezone, timedelta
from pathlib import Path
from xml.etree import ElementTree as ET

UA = {"User-Agent": "EklektikWorld/1.0 (https://eklektikchange-a11y.github.io/)"}
KYIV = timezone(timedelta(hours=2))  # EET; file also stores UTC

URLS = {
    "nhc": "https://www.nhc.noaa.gov/CurrentStorms.json",
    "at": "https://www.nhc.noaa.gov/index-at.xml",
    "ep": "https://www.nhc.noaa.gov/index-ep.xml",
    "cp": "https://www.nhc.noaa.gov/index-cp.xml",
    "jtwc": "https://www.metoc.navy.mil/jtwc/rss/jtwc.rss",
    "abpw": "https://www.metoc.navy.mil/jtwc/products/abpwweb.txt",
    "abio": "https://www.metoc.navy.mil/jtwc/products/abioweb.txt",
}

JTWC_PROD = "https://www.metoc.navy.mil/jtwc/products/"

EMPTY_HINT = re.compile(
    r"there are no tropical cyclones|no tropical cyclones at this time|"
    r"tropical cyclone summary:\s*none|no active tropical warnings|"
    r"no current tropical cyclone warnings|"
    r"no active (tropical )?(cyclone|warning|system)|"
    r"none\s*$",
    re.I,
)

# RSS / title chrome that must never become a storm name
JUNK_NAME = re.compile(
    r"information\s+feed|tropical cyclone in(?:formation)?|"
    r"current (?:northwest|southern|central|eastern|significant)|"
    r"^(?:warnings|warning|advisories|advisory)$|"
    r"significant tropical weather|hurricane season runs|"
    r"noaa logo|joint typhoon|jtwc\b|contentfeeder|"
    r"active tropical cyclones in the|"
    r"includes bay of bengal",
    re.I,
)

KIND_RE = r"(?:TROPICAL\s+CYCLONE|TYPHOON|HURRICANE|TROPICAL\s+STORM|TROPICAL\s+DEPRESSION|SUBTROPICAL\s+STORM|SUBTROPICAL\s+DEPRESSION)"
# 05S, 06P, 21W, 04L …
SID_RE = r"(\d{2}[A-Z])"
NAME_RE = r"([A-Z][A-Za-z0-9'\-]{1,24})"

BASIN_FROM_SID = {
    "W": "west_north_pacific",
    "S": "south_indian",
    "P": "south_pacific",
    "B": "north_indian",  # Bay of Bengal
    "A": "north_indian",  # Arabian Sea
    "L": "atlantic",
    "E": "east_pacific",
    "C": "central_pacific",
    "Q": "south_atlantic",
}

NHC_KIND = {
    "TD": "tropical depression",
    "TS": "tropical storm",
    "HU": "hurricane",
    "TY": "typhoon",
    "ST": "super typhoon",
    "TC": "tropical cyclone",
    "SD": "subtropical depression",
    "SS": "subtropical storm",
    "PT": "post-tropical cyclone",
    "PC": "post-tropical cyclone",
    "DB": "disturbance",
    "LO": "low",
    "WV": "tropical wave",
    "EX": "extratropical cyclone",
}


def fetch(url: str, dest: Path | None = None, timeout=45) -> bytes | None:
    try:
        req = urllib.request.Request(url, headers=UA)
        with urllib.request.urlopen(req, timeout=timeout) as r:
            data = r.read()
        if dest is not None:
            dest.write_bytes(data)
        return data
    except Exception as e:
        print("fetch fail", url, e, file=sys.stderr)
        return None


def load_json(p: Path):
    try:
        return json.loads(p.read_text())
    except Exception:
        return None


def _fnum(v):
    if v is None or v == "":
        return None
    if isinstance(v, (int, float)) and not isinstance(v, bool):
        return float(v)
    s = str(v).strip().upper().replace(" ", "")
    m = re.match(r"^([+-]?\d+(?:\.\d+)?)([NSWE])?$", s)
    if not m:
        return None
    x = float(m.group(1))
    hemi = m.group(2)
    if hemi in ("S", "W"):
        x = -x
    return x


def _clean_name(name: str) -> str:
    n = re.sub(r"\s+", " ", (name or "").replace("\n", " ")).strip(" \t.-")
    return n


def _is_junk_name(name: str) -> bool:
    n = (name or "").strip()
    if not n or len(n) < 3:
        return True
    if JUNK_NAME.search(n):
        return True
    if re.search(r"\d", n) and not re.search(r"\d{2}[A-Z]\b", n, re.I):
        # "004", random numbers — allow only official ids inside names we already parsed
        if re.match(r"^\d+$", n):
            return True
    return False


def _kind_norm(s: str) -> str:
    k = re.sub(r"\s+", " ", (s or "").strip()).lower()
    k = k.replace("tropical cyclone", "tropical cyclone")
    return k or "tropical cyclone"


def _sid_basin(sid: str, fallback: str = "") -> str:
    if sid and sid[-1].upper() in BASIN_FROM_SID:
        return BASIN_FROM_SID[sid[-1].upper()]
    return fallback or "unknown"


def parse_ll_token(lat_s, hemi_ns, lon_s, hemi_ew):
    try:
        lat = float(lat_s)
        lon = float(lon_s)
    except Exception:
        return None, None
    if (hemi_ns or "").upper() == "S":
        lat = -lat
    if (hemi_ew or "").upper() == "W":
        lon = -lon
    if not (-90 <= lat <= 90 and -180 <= lon <= 180):
        return None, None
    return round(lat, 2), round(lon, 2)


def parse_packed_latlon(lat_tok: str, lon_tok: str):
    """JTWC packed tenths: 050S / 110S / 1690E / 1796W / 997E."""
    lat_tok = lat_tok.replace(" ", "")
    lon_tok = lon_tok.replace(" ", "")
    m1 = re.match(r"^(\d{2,4})([NS])$", lat_tok, re.I)
    m2 = re.match(r"^(\d{2,5})([EW])$", lon_tok, re.I)
    if not m1 or not m2:
        return None, None
    lat = int(m1.group(1)) / 10.0
    lon = int(m2.group(1)) / 10.0
    return parse_ll_token(lat, m1.group(2), lon, m2.group(2))


def parse_zulu_time(z: str, year: int, month: int | None = None) -> str:
    """'050600Z' + year/month → ISO UTC."""
    m = re.match(r"^(\d{2})(\d{4})Z$", z or "")
    if not m or not year:
        return ""
    day = int(m.group(1))
    hh, mm = int(m.group(2)[:2]), int(m.group(2)[2:])
    mon = month or 1
    try:
        return datetime(year, mon, day, hh, mm, tzinfo=timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    except Exception:
        # month wrap (warning near month end)
        mon2 = mon + 1 if mon < 12 else 1
        yr2 = year if mon < 12 else year + 1
        try:
            return datetime(yr2, mon2, day, hh, mm, tzinfo=timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
        except Exception:
            return ""


def infer_year_month(text: str, fallback: datetime | None = None):
    now = fallback or datetime.now(timezone.utc)
    m = re.search(r"\b(\d{2})(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)(\d{2})\b", text, re.I)
    months = "JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC".split()
    if m:
        mon = months.index(m.group(2).upper()) + 1
        yr = 2000 + int(m.group(3))
        return yr, mon
    m = re.search(r"\b(20\d{2})(\d{2})(\d{2})\d{2}\b", text)
    if m:
        return int(m.group(1)), int(m.group(2))
    return now.year, now.month


def parse_nhc(path: Path) -> list:
    data = load_json(path)
    if not isinstance(data, dict):
        return []
    storms = data.get("activeStorms") or data.get("active_storms") or []
    out = []
    for s in storms:
        if not isinstance(s, dict):
            continue
        name = _clean_name(s.get("name") or s.get("stormName") or "")
        sid = _clean_name(s.get("id") or s.get("binNumber") or s.get("stormId") or "")
        if _is_junk_name(name) and not sid:
            continue
        klass = str(s.get("classification") or s.get("type") or s.get("class") or "").strip()
        kind = NHC_KIND.get(klass.upper(), _kind_norm(klass) if klass else "tropical cyclone")
        # skip non-cyclone leftovers
        if kind in ("disturbance", "low", "tropical wave"):
            continue
        lat = _fnum(s.get("latitudeNumeric") if s.get("latitudeNumeric") is not None else (s.get("latitude") or s.get("lat")))
        lon = _fnum(s.get("longitudeNumeric") if s.get("longitudeNumeric") is not None else (s.get("longitude") or s.get("lon")))
        wind = _fnum(s.get("intensity") or s.get("windSpeed") or s.get("maxWind") or s.get("wind"))
        gust = _fnum(s.get("gust") or s.get("gustSpeed") or s.get("intensityGust"))
        pres = _fnum(s.get("pressure") or s.get("minimumPressure") or s.get("mslp"))
        mov_deg = _fnum(s.get("movementDir") or s.get("movementAzimuth") or s.get("heading"))
        mov_kt = _fnum(s.get("movementSpeed") or s.get("movementKts") or s.get("fwdSpeed"))
        adv = s.get("lastUpdate") or s.get("advisoryTime") or s.get("dateTime") or s.get("synopticTime") or ""
        if isinstance(adv, str) and adv.endswith(".000Z"):
            adv = adv.replace(".000Z", "Z")
        basin = "nhc"
        if sid:
            # al052024 / ep012026
            m = re.match(r"^(al|ep|cp|wp|sh|io)", sid, re.I)
            if m:
                basin = {
                    "al": "atlantic", "ep": "east_pacific", "cp": "central_pacific",
                    "wp": "west_north_pacific", "sh": "south_pacific", "io": "north_indian",
                }.get(m.group(1).lower(), basin)
        forecast, track = [], []
        fc = s.get("forecastTrack") or s.get("forecast") or {}
        pts = []
        if isinstance(fc, dict):
            pts = fc.get("forecast") or fc.get("points") or fc.get("track") or []
        elif isinstance(fc, list):
            pts = fc
        for p in pts or []:
            if not isinstance(p, dict):
                continue
            plat = _fnum(p.get("lat") or p.get("latitude") or p.get("latitudeNumeric"))
            plon = _fnum(p.get("lon") or p.get("longitude") or p.get("longitudeNumeric"))
            if plat is None or plon is None:
                continue
            entry = {
                "lat": plat,
                "lon": plon,
                "wind_kt": _fnum(p.get("wind") or p.get("intensity") or p.get("maxWind")),
                "tau_h": _fnum(p.get("fcstTime") or p.get("tau") or p.get("hour") or p.get("fhr")),
                "time": p.get("validTime") or p.get("dateTime") or "",
            }
            forecast.append({k: v for k, v in entry.items() if v is not None and v != ""})
        hist = s.get("track") or s.get("history") or s.get("pastTrack") or []
        if isinstance(hist, dict):
            hist = hist.get("points") or hist.get("track") or []
        for p in hist or []:
            if not isinstance(p, dict):
                continue
            plat = _fnum(p.get("lat") or p.get("latitude"))
            plon = _fnum(p.get("lon") or p.get("longitude"))
            if plat is None or plon is None:
                continue
            track.append({k: v for k, v in {
                "lat": plat, "lon": plon,
                "wind_kt": _fnum(p.get("wind") or p.get("intensity")),
                "time": p.get("dateTime") or p.get("synopticTime") or "",
            }.items() if v is not None and v != ""})
        rec = {
            "name": name or sid or "Storm",
            "id": sid.upper() if sid else "",
            "basin": basin,
            "kind": kind,
            "advisory_time": str(adv),
            "lat": lat, "lon": lon,
            "wind_kt": int(wind) if wind is not None else None,
            "gust_kt": int(gust) if gust is not None else None,
            "pressure_mb": int(pres) if pres is not None else None,
            "movement_deg": int(mov_deg) if mov_deg is not None else None,
            "movement_kt": int(mov_kt) if mov_kt is not None else None,
            "forecast": forecast,
            "track": track,
            "source": "NHC CurrentStorms.json",
            "source_url": "https://www.nhc.noaa.gov/CurrentStorms.json",
        }
        out.append(rec)
    return out


def rss_root(path: Path):
    try:
        return ET.parse(path).getroot()
    except Exception:
        return None


def rss_items_text(path: Path) -> str:
    try:
        tree = ET.parse(path)
    except Exception:
        return path.read_text(errors="replace") if path.exists() else ""
    parts = []
    for el in tree.iter():
        tag = el.tag.lower().split("}")[-1]
        if tag in ("title", "description", "summary") and (el.text or "").strip():
            parts.append(el.text.strip())
    return "\n".join(parts)


def basin_note_from_rss(path: Path, prefix: str) -> tuple[int, str]:
    text = rss_items_text(path)
    if not text:
        return -1, ""
    compact = re.sub(r"\s+", " ", text)
    if EMPTY_HINT.search(text) or re.search(r"hurricane season runs", text, re.I):
        # season boilerplate is not an active storm
        if not re.search(KIND_RE + r"\s+" + SID_RE, text, re.I):
            return 0, f"{prefix}: season / no active storms"
    if EMPTY_HINT.search(text):
        return 0, f"{prefix}: {compact[:240]}"
    n = 1 if re.search(KIND_RE + r"\s+" + SID_RE, text, re.I) else 0
    return n, f"{prefix}: {compact[:240]}"


def parse_jtwc_text(path: Path) -> tuple[bool, str]:
    if not path or not path.exists():
        return False, ""
    text = path.read_text(errors="replace")
    note = re.sub(r"\s+", " ", text)[:280]
    if EMPTY_HINT.search(text) and not re.search(KIND_RE + r"\s+" + SID_RE, text, re.I):
        return True, note
    return False, note


def extract_jtwc_warnings(rss_path: Path) -> list[dict]:
    """Pull real TC warning entries + product stems from the JTWC RSS."""
    root = rss_root(rss_path)
    blobs = []
    if root is not None:
        for item in root.iter():
            tag = item.tag.lower().split("}")[-1]
            if tag != "item":
                continue
            title, desc = "", ""
            for ch in item.iter():
                ct = ch.tag.lower().split("}")[-1]
                if ct == "title" and ch.text:
                    title = ch.text
                if ct == "description" and (ch.text or "").strip():
                    desc = ch.text
            blobs.append(title + "\n" + desc)
    else:
        blobs = [rss_path.read_text(errors="replace")] if rss_path.exists() else []

    found = []
    seen_sid = set()
    entry_re = re.compile(
        rf"({KIND_RE})\s+{SID_RE}\s+\({NAME_RE}\)\s+Warning\s*(?:#\s*)?(\d+)?",
        re.I,
    )
    link_re = re.compile(
        r"https?://[^\s\"'<>]+?/(?:jtwc/)?products/([a-z]{2}\d{4})(?:web)?\.txt",
        re.I,
    )
    # also relative /jtwc/products/sh0527web.txt
    link_re2 = re.compile(r"/jtwc/products/([a-z]{2}\d{4})(?:web)?\.txt", re.I)

    for blob in blobs:
        # Skip whole blob only if it has no named warning
        for m in entry_re.finditer(blob):
            kind, sid, name, nr = m.group(1), m.group(2).upper(), _clean_name(m.group(3)), m.group(4)
            if _is_junk_name(name):
                continue
            # look ahead for product link near this match
            nxt = entry_re.search(blob, m.end())
            window = blob[m.start(): nxt.start() if nxt else m.start() + 1600]
            stem = None
            lm = link_re.search(window) or link_re2.search(window)
            if lm:
                stem = lm.group(1).lower()
            rec = {
                "name": name.title() if name.isupper() else name,
                "id": sid,
                "kind": _kind_norm(kind),
                "warning_nr": int(nr) if nr else None,
                "product": stem,
                "final": bool(re.search(r"final\s+warning", window, re.I)),
            }
            key = sid
            if key in seen_sid:
                continue
            seen_sid.add(key)
            found.append(rec)
    return found


def parse_warning_text(text: str, meta: dict) -> dict:
    year, month = infer_year_month(text)
    rec = {
        "name": meta.get("name") or "",
        "id": meta.get("id") or "",
        "kind": meta.get("kind") or "tropical cyclone",
        "basin": _sid_basin(meta.get("id") or ""),
        "advisory_time": "",
        "lat": None, "lon": None,
        "wind_kt": None, "gust_kt": None, "pressure_mb": None,
        "movement_deg": None, "movement_kt": None,
        "movement": "",
        "final_warning": bool(meta.get("final")) or bool(re.search(r"THIS IS THE FINAL WARNING", text, re.I)),
        "dissipating": bool(re.search(r"DISSIPATING AS A SIGNIFICANT TROPICAL CYCLONE", text, re.I)),
        "forecast": [],
        "track": [],
        "r34_nm": None, "r50_nm": None, "r64_nm": None,
        "source": "JTWC warning",
        "source_url": meta.get("source_url") or "",
        "warning_nr": meta.get("warning_nr"),
    }
    nr = re.search(r"WARNING\s+NR\s+0*(\d+)", text, re.I)
    if nr:
        rec["warning_nr"] = int(nr.group(1))
    hm = re.search(
        rf"({KIND_RE})\s+{SID_RE}\s+\({NAME_RE}\)",
        text, re.I,
    )
    if hm:
        rec["kind"] = _kind_norm(hm.group(1))
        rec["id"] = hm.group(2).upper()
        rec["name"] = hm.group(3).title() if hm.group(3).isupper() else hm.group(3)
        rec["basin"] = _sid_basin(rec["id"], rec["basin"])

    # current official warning position (first WARNING POSITION block)
    pm = re.search(
        r"WARNING POSITION:\s*(\d{2})(\d{4})Z\s+---\s+NEAR\s+(\d+(?:\.\d+)?)([NS])\s+(\d+(?:\.\d+)?)([EW])",
        text, re.I,
    )
    if pm:
        rec["advisory_time"] = parse_zulu_time(pm.group(1) + pm.group(2) + "Z", year, month)
        rec["lat"], rec["lon"] = parse_ll_token(pm.group(3), pm.group(4), pm.group(5), pm.group(6))

    mm = re.search(r"MOVEMENT PAST SIX HOURS\s*-\s*(\d+)\s*DEGREES?\s+AT\s+(\d+)\s*KTS?", text, re.I)
    if mm:
        rec["movement_deg"] = int(mm.group(1))
        rec["movement_kt"] = int(mm.group(2))

    wm = re.search(r"MAX SUSTAINED WINDS\s*-\s*(\d+)\s*KT(?:,\s*GUSTS\s*(\d+)\s*KT)?", text, re.I)
    if wm:
        rec["wind_kt"] = int(wm.group(1))
        if wm.group(2):
            rec["gust_kt"] = int(wm.group(2))

    pr = re.search(r"MINIMUM CENTRAL PRESSURE AT\s+\d+Z\s+IS\s+(\d+)\s*MB", text, re.I)
    if pr:
        rec["pressure_mb"] = int(pr.group(1))

    def radii_max(label_kt: str):
        block = re.search(
            rf"RADIUS OF {label_kt} KT WINDS\s*-\s*([0-9 \w\n\r]+?)(?:RADIUS OF|REPEAT POSIT|FORECASTS|VECTOR TO|EXTENDED|---)",
            text, re.I | re.S,
        )
        if not block:
            return None
        nums = [int(x) for x in re.findall(r"(\d+)\s*NM", block.group(1), re.I)]
        nums = [n for n in nums if n > 0]
        return max(nums) if nums else None

    rec["r34_nm"] = radii_max("034")
    rec["r50_nm"] = radii_max("050")
    rec["r64_nm"] = radii_max("064")

    # forecast points
    for fm in re.finditer(
        r"(?:(\d+)\s*HRS?,\s*)?VALID AT:\s*(\d{2})(\d{4})Z\s+---\s+(\d+(?:\.\d+)?)([NS])\s+(\d+(?:\.\d+)?)([EW])\s+MAX SUSTAINED WINDS\s*-\s*(\d+)\s*KT(?:,\s*GUSTS\s*(\d+)\s*KT)?",
        text, re.I,
    ):
        tau, d, hm, la, ns, lo, ew, wind, gust = fm.groups()
        lat, lon = parse_ll_token(la, ns, lo, ew)
        if lat is None:
            continue
        rec["forecast"].append({k: v for k, v in {
            "tau_h": int(tau) if tau else None,
            "time": parse_zulu_time(d + hm + "Z", year, month),
            "lat": lat, "lon": lon,
            "wind_kt": int(wind),
            "gust_kt": int(gust) if gust else None,
        }.items() if v is not None and v != ""})

    return rec


def parse_tcw_track(text: str, year_hint: int | None = None) -> list:
    """Trailing history: 0526120506  50S 863E  75  → storm, YY, MM, DD, HH."""
    out, seen = [], set()
    for m in re.finditer(
        r"(?m)^\s*(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})\s+(\d{2,4})([NS])\s*(\d{2,5})([EW])\s+(\d{1,3})\s*$",
        text,
    ):
        _storm, yy, mo, dd, hh = (int(m.group(i)) for i in range(1, 6))
        if not (1 <= mo <= 12 and 0 <= hh <= 23 and 1 <= dd <= 31):
            continue
        year = 2000 + yy
        lat, lon = parse_packed_latlon(m.group(6) + m.group(7), m.group(8) + m.group(9))
        if lat is None:
            continue
        try:
            iso = datetime(year, mo, dd, hh, 0, tzinfo=timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
        except Exception:
            iso = ""
        key = (iso, lat, lon)
        if key in seen:
            continue
        seen.add(key)
        out.append({"time": iso, "lat": lat, "lon": lon, "wind_kt": int(m.group(10))})
    return out


def parse_ab_fallback(text: str, basin_hint: str) -> list:
    """Named TCs from ABPW/ABIO when a warning fetch failed."""
    out = []
    # AT 05DEC26 0000Z, TROPICAL CYCLONE 06P (XAVIER) WAS LOCATED
    # NEAR 11.0S 169.0E, ... TRACKED WESTWARD AT 15 KNOTS ...
    # MAXIMUM SUSTAINED SURFACE WINDS WERE ESTIMATED AT 35 KNOTS GUSTING TO 45 KNOTS.
    pat = re.compile(
        rf"AT\s+(\d{{2}})([A-Z]{{3}})(\d{{2}})\s+(\d{{4}})Z,\s*({KIND_RE})\s+{SID_RE}\s+\({NAME_RE}\)\s+WAS LOCATED\s+NEAR\s+(\d+(?:\.\d+)?)([NS])\s+(\d+(?:\.\d+)?)([EW])([^\.]*(?:\.[^\.]+){{0,3}})",
        re.I | re.S,
    )
    months = "JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC".split()
    for m in pat.finditer(text):
        name = _clean_name(m.group(7))
        if _is_junk_name(name):
            continue
        mon = months.index(m.group(2).upper()) + 1
        year = 2000 + int(m.group(3))
        hhmm = m.group(4)
        iso = parse_zulu_time(m.group(1) + hhmm + "Z", year, mon)
        lat, lon = parse_ll_token(m.group(8), m.group(9), m.group(10), m.group(11))
        rest = m.group(12) or ""
        mov = re.search(r"AT\s+(\d+)\s+KNOTS", rest, re.I)
        # direction word is not converted to degrees (never invent)
        wind = re.search(r"WINDS WERE ESTIMATED AT\s+(\d+)\s+KNOTS(?:\s+GUSTING TO\s+(\d+)\s+KNOTS)?", rest, re.I)
        rec = {
            "name": name.title() if name.isupper() else name,
            "id": m.group(6).upper(),
            "kind": _kind_norm(m.group(5)),
            "basin": _sid_basin(m.group(6).upper(), basin_hint),
            "advisory_time": iso,
            "lat": lat, "lon": lon,
            "wind_kt": int(wind.group(1)) if wind else None,
            "gust_kt": int(wind.group(2)) if wind and wind.group(2) else None,
            "pressure_mb": None,
            "movement_deg": None,
            "movement_kt": int(mov.group(1)) if mov else None,
            "forecast": [],
            "track": [],
            "source": "JTWC significant tropical weather advisory",
            "source_url": "",
        }
        out.append(rec)
    return out


def compact_storm(s: dict) -> dict:
    """Drop empty fields so the client can hide empty rows easily."""
    out = {}
    for k, v in s.items():
        if v is None or v == "" or v == []:
            continue
        out[k] = v
    return out


def kyiv_now(utc: datetime) -> str:
    return utc.astimezone(KYIV).isoformat(timespec="seconds")


def outlook_text(empty: bool) -> dict:
    if empty:
        return {
            "uk": "У зонах Національного центру ураганів і Об’єднаного центру попередження про тайфуни зараз немає активних тропічних циклонів.",
            "ru": "В зонах Национального центра ураганов и Объединённого центра предупреждения о тайфунах сейчас нет активных тропических циклонов.",
            "en": "There are no active tropical cyclones in National Hurricane Center or Joint Typhoon Warning Center basins right now.",
        }
    return {
        "uk": "Див. список активних тропічних циклонів нижче.",
        "ru": "См. список активных тропических циклонов ниже.",
        "en": "See the list of active tropical cyclones below.",
    }


def main():
    src_dir = Path(sys.argv[1] if len(sys.argv) > 1 else "a/data/_cyc")
    out_path = Path(sys.argv[2] if len(sys.argv) > 2 else "a/data/cyclones_now.json")
    src_dir.mkdir(parents=True, exist_ok=True)
    fetched = {}
    for key, url in URLS.items():
        dest = src_dir / (key + (".json" if key == "nhc" else Path(url).suffix or ".txt"))
        if key in ("at", "ep", "cp", "jtwc"):
            dest = src_dir / (key + ".xml")
        if key in ("abpw", "abio"):
            dest = src_dir / (key + ".txt")
        data = fetch(url, dest)
        fetched[key] = dest if data is not None else None

    any_ok = any(fetched.values())
    if not any_ok:
        print("all fetches failed; leaving previous file in place", file=sys.stderr)
        sys.exit(0)

    active: list[dict] = []
    if fetched["nhc"]:
        active.extend(parse_nhc(fetched["nhc"]))

    basins = {}
    for key, basin, prefix in (
        ("at", "atlantic", "NHC Atlantic"),
        ("ep", "east_pacific", "NHC East Pacific"),
        ("cp", "central_pacific", "NHC Central Pacific"),
    ):
        if fetched[key]:
            n, note = basin_note_from_rss(fetched[key], prefix)
            basins[basin] = {"active": 0 if n <= 0 else n, "note": note}
        else:
            basins[basin] = {"active": None, "note": ""}

    jtwc_meta = []
    if fetched["jtwc"]:
        jtwc_meta = extract_jtwc_warnings(fetched["jtwc"])

    for meta in jtwc_meta:
        stem = meta.get("product")
        text = ""
        tcw = ""
        if stem:
            web_url = JTWC_PROD + stem + "web.txt"
            raw = fetch(web_url, src_dir / (stem + "web.txt"))
            if raw:
                text = raw.decode("utf-8", "replace")
                meta["source_url"] = web_url
            raw_tcw = fetch(JTWC_PROD + stem + ".tcw", src_dir / (stem + ".tcw"))
            if raw_tcw:
                tcw = raw_tcw.decode("utf-8", "replace")
        if not text and tcw:
            text = tcw
        if text:
            rec = parse_warning_text(text, meta)
            if tcw:
                rec["track"] = parse_tcw_track(tcw)
            active.append(rec)
        else:
            # keep the named warning even without body, but only with a real name/id
            if not _is_junk_name(meta.get("name") or ""):
                active.append({
                    "name": meta["name"], "id": meta.get("id") or "",
                    "kind": meta.get("kind") or "tropical cyclone",
                    "basin": _sid_basin(meta.get("id") or ""),
                    "source": "JTWC RSS",
                    "source_url": meta.get("source_url") or URLS["jtwc"],
                    "final_warning": bool(meta.get("final")),
                })

    # ABPW/ABIO basin notes + fallback if a named TC is missing
    have_ids = {(s.get("id") or "").upper() for s in active}
    have_names = {(s.get("name") or "").lower() for s in active}
    for key, basin in (
        ("abpw", "west_north_pacific"),
        ("abpw", "south_pacific"),
        ("abio", "north_indian"),
        ("abio", "south_indian"),
    ):
        path = fetched["abpw"] if key == "abpw" else fetched["abio"]
        empty, note = parse_jtwc_text(path) if path else (False, "")
        # count only real named TCs already parsed that belong to this basin
        n_here = sum(1 for s in active if s.get("basin") == basin)
        basins[basin] = {"active": n_here, "note": note or key}
        if path and path.exists():
            for rec in parse_ab_fallback(path.read_text(errors="replace"), basin):
                sid = (rec.get("id") or "").upper()
                nm = (rec.get("name") or "").lower()
                if sid in have_ids or nm in have_names:
                    continue
                # only add if we somehow missed the warning
                have_ids.add(sid)
                have_names.add(nm)
                rec["source_url"] = URLS[key]
                active.append(rec)

    # de-dupe by id then name; prefer records with a position + wind
    def score(s):
        return (
            1 if s.get("lat") is not None else 0,
            1 if s.get("wind_kt") is not None else 0,
            1 if s.get("pressure_mb") is not None else 0,
            len(s.get("forecast") or []),
            len(s.get("track") or []),
        )

    by = {}
    for s in active:
        if _is_junk_name(s.get("name") or "") and not s.get("id"):
            continue
        if not s.get("name") and not s.get("id"):
            continue
        k = (s.get("id") or "").upper() or (s.get("name") or "").lower()
        if k not in by or score(s) > score(by[k]):
            by[k] = s
    active = [compact_storm(by[k]) for k in by]
    # stable: west to east, then name
    active.sort(key=lambda s: (s.get("lon") is None, s.get("lon") or 0, s.get("name") or ""))

    now = datetime.now(timezone.utc)
    payload = {
        "updated_utc": now.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "updated_kyiv": kyiv_now(now),
        "active": active,
        "active_count": len(active),
        "outlook": outlook_text(len(active) == 0),
        "basins": basins,
        "sources": list(URLS.values()),
    }
    out_path.parent.mkdir(parents=True, exist_ok=True)
    tmp = out_path.with_suffix(".tmp")
    tmp.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n")
    tmp.replace(out_path)
    print("wrote", out_path, "active", len(active), [s.get("name") for s in active])


if __name__ == "__main__":
    main()
