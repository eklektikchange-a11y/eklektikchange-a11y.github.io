#!/usr/bin/env python3
"""Merge NHC + JTWC snapshots into a/data/cyclones_now.json for the Earth card.

Treats empty-basin messages as a valid empty list, not an error.
If every fetch fails, keep the previous file (the Action should not overwrite it).
"""
from __future__ import annotations

import json, os, re, sys, urllib.request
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

EMPTY_HINT = re.compile(
    r"there are no tropical cyclones|no tropical cyclones at this time|"
    r"tropical cyclone summary:\s*none|no active tropical warnings|"
    r"no active (tropical )?(cyclone|warning|system)|"
    r"none\s*$",
    re.I,
)


def fetch(url: str, dest: Path, timeout=45) -> bool:
    try:
        req = urllib.request.Request(url, headers=UA)
        with urllib.request.urlopen(req, timeout=timeout) as r:
            data = r.read()
        dest.write_bytes(data)
        return True
    except Exception as e:
        print("fetch fail", url, e, file=sys.stderr)
        return False


def load_json(p: Path):
    try:
        return json.loads(p.read_text())
    except Exception:
        return None


def parse_nhc(path: Path, basin: str, source: str) -> list:
    data = load_json(path)
    if not isinstance(data, dict):
        return []
    storms = data.get("activeStorms") or data.get("active_storms") or []
    out = []
    for s in storms:
        if not isinstance(s, dict):
            continue
        name = s.get("name") or s.get("stormName") or s.get("id") or "Storm"
        kind = (s.get("classification") or s.get("type") or s.get("class") or "tropical cyclone")
        lat = s.get("latitude") or s.get("lat")
        lon = s.get("longitude") or s.get("lon")
        adv = s.get("lastUpdate") or s.get("advisoryTime") or s.get("dateTime") or ""
        out.append({
            "name": str(name).strip(),
            "basin": basin,
            "kind": str(kind).strip(),
            "advisory_time": str(adv),
            "lat": lat if isinstance(lat, (int, float)) else None,
            "lon": lon if isinstance(lon, (int, float)) else None,
            "source": source,
        })
    return out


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
    if EMPTY_HINT.search(text):
        return 0, f"{prefix}: {compact[:240]}"
    # presence of a named storm is left to CurrentStorms.json; RSS used as empty confirmation
    return 0 if "no tropical" in text.lower() else 1, f"{prefix}: {compact[:240]}"


def parse_jtwc_text(path: Path) -> tuple[bool, str]:
    """Returns (known_empty, note). known_empty True means SUMMARY: NONE / no warnings."""
    if not path.exists():
        return False, ""
    text = path.read_text(errors="replace")
    note = re.sub(r"\s+", " ", text)[:280]
    if EMPTY_HINT.search(text):
        return True, note
    return False, note


def parse_jtwc_rss(path: Path) -> list:
    text = rss_items_text(path)
    if not text or EMPTY_HINT.search(text):
        return []
    # Only list an entry if the RSS clearly names an active warning.
    # Do not invent storms from leftover words.
    storms = []
    # Typical JTWC titles like "TROPICAL CYCLONE 04W (NAME) WARNING"
    for m in re.finditer(
        r"(TROPICAL CYCLONE|TYPHOON|HURRICANE|TROPICAL STORM|TROPICAL DEPRESSION)\s+(\d+\w)?\s*\(?([A-Z][A-Z0-9\-\s]{2,40})?\)?\s*(WARNING|ADVISORY)?",
        text,
        re.I,
    ):
        kind = m.group(1).title()
        name = (m.group(3) or m.group(2) or kind).strip("() ")
        if re.search(r"\bNONE\b", name, re.I):
            continue
        storms.append({
            "name": name.title() if name.isupper() else name,
            "basin": "jtwc",
            "kind": kind.lower(),
            "advisory_time": "",
            "lat": None,
            "lon": None,
            "source": "JTWC RSS",
        })
    # de-dupe by name
    seen, uniq = set(), []
    for s in storms:
        k = s["name"].lower()
        if k in seen:
            continue
        seen.add(k)
        uniq.append(s)
    return uniq


def kyiv_now(utc: datetime) -> str:
    return utc.astimezone(KYIV).isoformat(timespec="seconds")


def outlook_text(empty: bool) -> dict:
    if empty:
        return {
            "uk": "Утворення тропічного циклону в зонах відповідальності Національного центру ураганів протягом семи днів не очікується. У зонах Об’єднаного центру попередження про тайфуни активних систем немає."
            if False else
            "У зонах Національного центру ураганів і Об’єднаного центру попередження про тайфуни зараз немає активних тропічних циклонів.",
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
        fetched[key] = fetch(url, dest) and dest
        if fetched[key]:
            fetched[key] = dest
        else:
            fetched[key] = None

    any_ok = any(fetched.values())
    if not any_ok:
        print("all fetches failed; leaving previous file in place", file=sys.stderr)
        sys.exit(0)

    active = []
    if fetched["nhc"]:
        # NHC JSON is basin-agnostic; tag as nhc
        active.extend(parse_nhc(fetched["nhc"], "nhc", "NHC CurrentStorms.json"))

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

    jtwc_empty = True
    jtwc_rss_storms = []
    if fetched["jtwc"]:
        jtwc_rss_storms = parse_jtwc_rss(fetched["jtwc"])
        jtwc_empty = not jtwc_rss_storms

    for key, basin, label in (
        ("abpw", "west_north_pacific", "JTWC ABPW"),
        ("abpw", "south_pacific", "JTWC ABPW"),
        ("abio", "north_indian", "JTWC ABIO"),
        ("abio", "south_indian", "JTWC ABIO"),
    ):
        if fetched[key if key != "abpw" or basin != "south_pacific" else "abpw"]:
            path = fetched["abpw"] if basin in ("west_north_pacific", "south_pacific") else fetched["abio"]
            empty, note = parse_jtwc_text(path) if path else (False, "")
            basins[basin] = {"active": 0 if empty and not jtwc_rss_storms else (1 if jtwc_rss_storms else 0), "note": note or label}
            if not empty:
                jtwc_empty = False
        else:
            basins[basin] = {"active": None, "note": ""}

    if jtwc_rss_storms:
        active.extend(jtwc_rss_storms)

    # de-dupe
    seen, uniq = set(), []
    for s in active:
        k = (s.get("name") or "").lower()
        if not k or k in seen:
            continue
        seen.add(k)
        uniq.append(s)
    active = uniq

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
    print("wrote", out_path, "active", len(active))


if __name__ == "__main__":
    main()
