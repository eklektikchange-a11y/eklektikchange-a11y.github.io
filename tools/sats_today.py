#!/usr/bin/env python3
"""Build a compact on-orbit satellite catalog for Eklektik World (a/sats.json).

Source: CelesTrak GP GROUP=active (TLE) + SATCAT (owner, type, launch date/site).
License/credit: CelesTrak data is used with a text credit in the app «i» sources view.
The app does not call CelesTrak from the browser (no CORS). This tool downloads
the catalogs and writes a compact file that is lazy-loaded only in space view.

Count = number of objects in CelesTrak's Active Satellites group (on-orbit objects
with current TLEs: payloads, rocket bodies, and debris that have not decayed).

Usage:
  python3 sats_today.py -o a/sats.json
  python3 sats_today.py --tle active.tle --satcat satcat.csv -o a/sats.json
Writes the file only when the set of objects or TLEs changed (the fetched_at
field alone does not trigger a rewrite, unless --force).
"""
from __future__ import annotations

import argparse, json, os, sys, tempfile, time, urllib.request
from datetime import datetime, timezone, timedelta
from pathlib import Path

TLE_URL = "https://celestrak.org/NORAD/elements/gp.php?GROUP=active&FORMAT=tle"
SATCAT_URL = "https://celestrak.org/pub/satcat.csv"
UA = {"User-Agent": "EklektikWorld/sats1 (https://eklektikchange-a11y.github.io/)"}
ISS_NORAD = 25544

PIN_CATNR = [43181, 25544, 20580, 48274]  # always re-fetch these individually right before packing
CATNR_URL = "https://celestrak.org/NORAD/elements/gp.php?CATNR=%d&FORMAT=tle"


def epoch_key(l1: str) -> tuple:
    """Comparable (year, doy, elset) for 'keep the newest TLE'."""
    try:
        s = l1[18:32].strip()
        yy = int(s[0:2])
        doy = float(s[2:])
        year = 2000 + yy if yy < 57 else 1900 + yy
        elset = int((l1[64:68].replace(" ", "") or "0"))
        return (year, doy, elset)
    except Exception:
        return (0, 0.0, 0)


def elset_tag(l1: str) -> str:
    return (l1[64:69] if len(l1) >= 69 else l1[64:]).strip()


def dedupe_newest(sats: list) -> list:
    by: dict[int, tuple] = {}
    order: list[int] = []
    for rec in sats:
        nid = rec[3]
        if nid not in by:
            order.append(nid)
            by[nid] = rec
        elif epoch_key(rec[1]) > epoch_key(by[nid][1]):
            by[nid] = rec
    return [by[i] for i in order]


def merge_catnr(sats: list, extra: list, label: str) -> list:
    by = {rec[3]: rec for rec in sats}
    order = [rec[3] for rec in sats]
    for rec in extra:
        nid = rec[3]
        if nid not in by:
            # keep the same set unless the object is a pinned on-orbit sat missing from GROUP=active
            if nid in PIN_CATNR:
                sys.stderr.write("%s %d not in GROUP=active, adding (still on orbit)\n" % (label, nid))
                order.append(nid)
                by[nid] = rec
            continue
        if epoch_key(rec[1]) > epoch_key(by[nid][1]):
            sys.stderr.write("%s %d newer: epoch %s elset %s (was %s %s)\n" % (
                label, nid, tle_epoch_iso(rec[1]), elset_tag(rec[1]),
                tle_epoch_iso(by[nid][1]), elset_tag(by[nid][1])))
            by[nid] = rec
        else:
            sys.stderr.write("%s %d kept group TLE epoch %s elset %s (catnr %s %s)\n" % (
                label, nid, tle_epoch_iso(by[nid][1]), elset_tag(by[nid][1]),
                tle_epoch_iso(rec[1]), elset_tag(rec[1])))
    return [by[i] for i in order if i in by]

TYPES = {"PAY": 0, "PAYLOAD": 0, "R/B": 1, "DEB": 2, "UNK": 3}


def fetch(url: str, tries: int = 5) -> bytes:
    err = None
    for k in range(tries):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=180) as r:
                return r.read()
        except Exception as e:
            err = e
            time.sleep(4 * (k + 1))
    raise RuntimeError("fetch failed %s: %s" % (url, err))


def tle_epoch_iso(l1: str) -> str:
    # cols 19-32: YYDDD.FFFFFFFF
    try:
        s = l1[18:32].strip()
        yy = int(s[0:2])
        doy = float(s[2:])
        year = 2000 + yy if yy < 57 else 1900 + yy
        dt = datetime(year, 1, 1, tzinfo=timezone.utc) + timedelta(days=doy - 1)
        return dt.strftime("%Y-%m-%dT%H:%M:%SZ")
    except Exception:
        return ""


def parse_tle(raw: bytes) -> list[tuple[str, str, str, int]]:
    text = raw.decode("ascii", "replace").replace("\r\n", "\n").replace("\r", "\n")
    lines = [ln.rstrip() for ln in text.split("\n") if ln.strip()]
    out = []
    i = 0
    while i + 2 < len(lines):
        name, l1, l2 = lines[i].strip(), lines[i + 1], lines[i + 2]
        i += 3
        if not l1.startswith("1 ") or not l2.startswith("2 "):
            continue
        try:
            nid = int(l1[2:7])
        except ValueError:
            continue
        if len(l1) < 69:
            l1 = l1.ljust(69)
        if len(l2) < 69:
            l2 = l2.ljust(69)
        out.append((name, l1, l2, nid))
    return out


def parse_satcat(raw: bytes) -> dict[int, tuple[int, str, str, str]]:
    """norad -> (type, owner, site, launch_date YYYY-MM-DD)."""
    text = raw.decode("utf-8", "replace").replace("\r\n", "\n").replace("\r", "\n")
    rows = text.split("\n")
    if not rows:
        return {}
    header = [h.strip() for h in rows[0].split(",")]
    def idx(name, default=None):
        try:
            return header.index(name)
        except ValueError:
            return default
    i_id = idx("NORAD_CAT_ID", 2)
    i_ty = idx("OBJECT_TYPE", 3)
    i_ow = idx("OWNER", 5)
    i_ld = idx("LAUNCH_DATE", 6)
    i_ls = idx("LAUNCH_SITE", 7)
    out = {}
    for ln in rows[1:]:
        if not ln.strip():
            continue
        # SATCAT is simple CSV without quoted commas in these fields
        p = ln.split(",")
        if len(p) <= max(i_id, i_ty, i_ow, i_ld, i_ls):
            continue
        try:
            nid = int(p[i_id].strip())
        except ValueError:
            continue
        typ = TYPES.get(p[i_ty].strip().upper(), 3)
        own = p[i_ow].strip()
        site = p[i_ls].strip()
        date = p[i_ld].strip()
        if date and len(date) >= 10:
            date = date[:10]
        else:
            date = ""
        out[nid] = (typ, own, site, date)
    return out


def pack(sats, cat, fetched_at: str) -> dict:
    owners: list[str] = []
    sites: list[str] = []
    omap: dict[str, int] = {}
    smap: dict[str, int] = {}

    def oid(code: str) -> int:
        if not code:
            return -1
        if code not in omap:
            omap[code] = len(owners)
            owners.append(code)
        return omap[code]

    def sid(code: str) -> int:
        if not code:
            return -1
        if code not in smap:
            smap[code] = len(sites)
            sites.append(code)
        return smap[code]

    tle_parts = []
    meta = []
    epochs = []
    ids = []
    for name, l1, l2, nid in sats:
        typ, own, site, date = cat.get(nid, (3, "", "", ""))
        tle_parts.append(name)
        tle_parts.append(l1)
        tle_parts.append(l2)
        # date as YYYYMMDD int, 0 if missing
        di = 0
        if date and len(date) >= 10 and date[0:4].isdigit():
            try:
                di = int(date[0:4] + date[5:7] + date[8:10])
            except ValueError:
                di = 0
        meta.append([typ, oid(own), sid(site), di])
        ids.append(nid)
        ep = tle_epoch_iso(l1)
        if ep:
            epochs.append(ep)

    epoch = max(epochs) if epochs else fetched_at
    return {
        "t": epoch,
        "fetched_at": fetched_at,
        "n": len(sats),
        "iss": ISS_NORAD if ISS_NORAD in ids else (ids[0] if ids else 0),
        "src": "CelesTrak GP GROUP=active + SATCAT",
        "o": owners,
        "p": sites,
        "m": meta,
        "tle": "\n".join(tle_parts) + "\n",
    }



def write_count(data: dict, dest: Path = Path("a/data/sats_now.json")) -> None:
    """Tiny snapshot of the catalog count for the Earth-facts sheet (no 2.7 MB download)."""
    rec = {
        "v": 1,
        "n": int(data.get("n") or 0),
        "t": data.get("t") or "",
        "fetched_at": data.get("fetched_at") or "",
        "src": data.get("src") or "CelesTrak GP GROUP=active + SATCAT",
    }
    if rec["n"] <= 0:
        return
    dest.parent.mkdir(parents=True, exist_ok=True)
    blob = json.dumps(rec, ensure_ascii=True, separators=(",", ":")) + "\n"
    fd, tmp = tempfile.mkstemp(prefix="sats_now.", suffix=".json", dir=str(dest.parent))
    try:
        os.write(fd, blob.encode("utf-8"))
        os.close(fd)
        os.replace(tmp, dest)
    except Exception:
        try:
            os.close(fd)
        except Exception:
            pass
        try:
            os.remove(tmp)
        except Exception:
            pass
        raise
    sys.stderr.write("wrote %s  n=%d  fetched_at=%s\n" % (dest, rec["n"], rec["fetched_at"]))

def essential(d: dict) -> dict:
    """Fields that should trigger a rewrite (ignore fetched_at)."""
    return {k: d[k] for k in ("t", "n", "iss", "o", "p", "m", "tle") if k in d}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("-o", "--out", default="a/sats.json")
    ap.add_argument("--tle", default="")
    ap.add_argument("--satcat", default="")
    ap.add_argument("--force", action="store_true")
    args = ap.parse_args()
    fetched_at = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

    if args.tle:
        tle_raw = Path(args.tle).read_bytes()
    else:
        sys.stderr.write("fetching TLE…\n")
        tle_raw = fetch(TLE_URL)
    if args.satcat:
        cat_raw = Path(args.satcat).read_bytes()
    else:
        sys.stderr.write("fetching SATCAT…\n")
        cat_raw = fetch(SATCAT_URL)

    sats = dedupe_newest(parse_tle(tle_raw))
    cat = parse_satcat(cat_raw)
    if not sats:
        sys.stderr.write("no satellites parsed\n")
        return 1
    # Right before packing: re-fetch pinned NORAD catalogs so we ship the newest TLE (t414u: 43181).
    pin_recs = []
    for nid in PIN_CATNR:
        sys.stderr.write("fetching CATNR=%d…\n" % nid)
        try:
            raw = fetch(CATNR_URL % nid, tries=5)
            pin_recs.extend(parse_tle(raw))
        except Exception as e:
            sys.stderr.write("CATNR %d fetch failed: %s\n" % (nid, e))
    sats = merge_catnr(sats, pin_recs, "CATNR")
    hit = sum(1 for _n, _a, _b, i in sats if i in cat)
    sys.stderr.write("sats %d  satcat-matched %d  owners-in-cat %d\n" % (len(sats), hit, len(cat)))

    data = pack(sats, cat, fetched_at)
    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    if out.exists() and not args.force:
        try:
            old = json.loads(out.read_text())
            if essential(old) == essential(data):
                sys.stderr.write("unchanged, skip write (%s)\n" % out)
                write_count(old)
                return 0
        except Exception:
            pass
    blob = json.dumps(data, ensure_ascii=True, separators=(",", ":"))
    # atomic write
    fd, tmp = tempfile.mkstemp(prefix="sats.", suffix=".json", dir=str(out.parent))
    try:
        os.write(fd, blob.encode("utf-8"))
        os.close(fd)
        os.replace(tmp, out)
    except Exception:
        try:
            os.close(fd)
        except Exception:
            pass
        try:
            os.remove(tmp)
        except Exception:
            pass
        raise
    sys.stderr.write("wrote %s  %d bytes  n=%d  t=%s\n" % (out, len(blob), data["n"], data["t"]))
    write_count(data)
    return 0


if __name__ == "__main__":
    sys.exit(main())
