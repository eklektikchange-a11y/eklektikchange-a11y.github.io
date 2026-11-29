#!/usr/bin/env python3
"""Build a compact Ukraine front-line GeoJSON for Eklektik World.

Source: DeepStateMap.live public snapshot (https://deepstatemap.live/api/history/last).
License (https://deepstatemap.live/license-en.html): visual/textual materials may be
used with a text reference or a direct link; this tool does not proxy or republish
the API. The app credits DeepStateMap.live only in the «i» sources view.

We keep only polygons of temporarily occupied Ukrainian territory:
  geoJSON.status.occupied, territories.crimea, territories.ordlo, territories.tuzla.
Gray/unknown belts along the front are stored separately as «contested».
The front line is the land contact between Ukrainian-controlled territory
and wartime occupied or contested belts (status.occupied ∪ status.unknown).
Crimea, ORDLO and Tuzla are filled as occupied but their coasts and old
borders are not drawn as the front. A small morphological swell (~1.3 km)
swallows coastal/lagoon slivers so the stroke is not invented, only cleaned.
Ukraine land (Crimea included) is the clip. Geometry is never invented.

Usage:
  python3 front_today.py -o a/front.json
  python3 front_today.py --src snapshot.json -o a/front.json
Writes the file only when the DeepState id or geometry changed.
"""
from __future__ import annotations

import argparse, json, math, os, re, sys, tempfile, time, urllib.request
from datetime import datetime, timezone, timedelta
from pathlib import Path

from shapely.geometry import mapping, shape, GeometryCollection, LineString, MultiLineString, MultiPolygon, Polygon
from shapely.ops import unary_union, linemerge

DS_URL = "https://deepstatemap.live/api/history/last"
UA = {"User-Agent": "EklektikWorld/front1 (https://eklektikchange-a11y.github.io/)"}
OCC_CODES = {
    "status.occupied",
    "territories.crimea",
    "territories.ordlo",
    "territories.tuzla",
}
GRAY_CODES = {"status.unknown"}
# swell swallowed into occupied so lagoon/coast slivers do not become a false front
SWELL_DEG = 0.012        # ~1.3 km
CLIP_BUF_DEG = 0.02      # keep coastal occupied fill on the shore
FILL_SIMPLIFY = 0.0022   # ~200 m
LINE_SIMPLIFY = 0.0010   # ~100 m
COORD_NDIGITS = 5

HERE = Path(__file__).resolve().parent
LAND_CANDIDATES = [
    HERE / "ukraine_land.geojson",
    Path("/workspace/globe/ml/front1/ukraine_land.geojson"),
    Path("/workspace/globe/ml/v5/ukr_land.geojson"),
]


def fetch(url, tries=4):
    err = None
    for k in range(tries):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.load(r)
        except Exception as e:
            err = e
            time.sleep(3 * (k + 1))
    raise RuntimeError("fetch failed %s: %s" % (url, err))


def code_of(name: str) -> str:
    if not name:
        return ""
    if "geoJSON." in name:
        return name.split("geoJSON.")[-1].strip().split()[0]
    return ""


def as_poly(g):
    if g is None or g.is_empty:
        return None
    if not g.is_valid:
        g = g.buffer(0)
    if g.is_empty:
        return None
    if isinstance(g, (Polygon, MultiPolygon)):
        return g
    return None


def union_codes(features, codes):
    geoms = []
    for f in features:
        geom = (f or {}).get("geometry") or {}
        if geom.get("type") not in ("Polygon", "MultiPolygon"):
            continue
        c = code_of(((f.get("properties") or {}).get("name")) or "")
        if c not in codes:
            continue
        try:
            g = as_poly(shape(geom))
        except Exception:
            continue
        if g is not None:
            geoms.append(g)
    if not geoms:
        return None
    return as_poly(unary_union(geoms))


def load_land(path: Path):
    d = json.loads(path.read_text(encoding="utf-8"))
    if d.get("type") == "FeatureCollection":
        geoms = [shape(f["geometry"]) for f in d["features"]]
        g = unary_union(geoms)
    elif d.get("type") == "Feature":
        g = shape(d["geometry"])
    else:
        g = shape(d)
    g = as_poly(g)
    if g is None:
        raise SystemExit("ukraine land polygon is empty: %s" % path)
    return g


def parse_ds_datetime(raw: str, now=None):
    """Parse DeepState '27.11 o 22:41' (Kyiv) into date + display fields."""
    now = now or datetime.now(timezone(timedelta(hours=2)))  # Europe/Kyiv winter
    s = (raw or "").strip()
    m = re.search(r"(\d{1,2})\.(\d{1,2})(?:\.(\d{4}))?\s*[oоOО]?\s*(\d{1,2}):(\d{2})", s)
    if not m:
        # fallback: ISO-like
        m2 = re.search(r"(\d{4})-(\d{2})-(\d{2})", s)
        if m2:
            return {
                "date": "%s-%s-%s" % (m2.group(1), m2.group(2), m2.group(3)),
                "date_display": "%s.%s.%s" % (m2.group(3), m2.group(2), m2.group(1)),
                "time": "",
                "raw": raw,
            }
        return {"date": now.strftime("%Y-%m-%d"), "date_display": now.strftime("%d.%m.%Y"), "time": "", "raw": raw}
    day, month, year, hh, mm = m.group(1), m.group(2), m.group(3), m.group(4), m.group(5)
    if year:
        y = int(year)
    else:
        y = now.year
        # if the stamp would be weeks in the future, it belongs to last year
        try:
            cand = datetime(y, int(month), int(day), tzinfo=now.tzinfo)
            if cand - now > timedelta(days=14):
                y -= 1
        except ValueError:
            pass
    return {
        "date": "%04d-%02d-%02d" % (y, int(month), int(day)),
        "date_display": "%02d.%02d.%04d" % (int(day), int(month), y),
        "time": "%02d:%02d" % (int(hh), int(mm)),
        "raw": raw,
    }


def km2(g, lat=48.0):
    if g is None or g.is_empty:
        return 0.0
    return g.area * (111.32 * 111.32 * math.cos(math.radians(lat)))


def round_coords(obj, n=COORD_NDIGITS):
    if isinstance(obj, (list, tuple)):
        if obj and isinstance(obj[0], (int, float)):
            return [round(float(obj[0]), n), round(float(obj[1]), n)]
        return [round_coords(x, n) for x in obj]
    if isinstance(obj, dict):
        return {k: (round_coords(v, n) if k == "coordinates" or k == "geometry" or isinstance(v, (dict, list)) else v) for k, v in obj.items()}
    return obj


def feat(kind, geom):
    if geom is None or geom.is_empty:
        return None
    if geom.geom_type == "GeometryCollection":
        parts = [g for g in geom.geoms if not g.is_empty]
        geom = unary_union(parts) if parts else None
        if geom is None or geom.is_empty:
            return None
    gj = mapping(geom)
    gj = round_coords(gj)
    return {"type": "Feature", "properties": {"kind": kind}, "geometry": gj}


def contact_line(wartime, occupied_all, land):
    """Land contact: wartime (occupied+contested) boundary next to Ukrainian-held land.

    occupied_all (including Crimea/ORDLO) is swollen slightly so coasts, lakes and
    lagoon slivers are not treated as a front. The returned line is a subset of
    the source wartime boundary, not a new shape.
    """
    if wartime is None or wartime.is_empty:
        return None
    core = occupied_all.buffer(SWELL_DEG) if occupied_all is not None else wartime.buffer(SWELL_DEG)
    gov = as_poly(land.difference(core))
    if gov is None or gov.is_empty:
        return None
    line = wartime.boundary.intersection(gov.buffer(SWELL_DEG + 0.006))
    if line.is_empty:
        return None
    if line.geom_type == "GeometryCollection":
        segs = [g for g in line.geoms if g.geom_type in ("LineString", "MultiLineString") and not g.is_empty]
        if not segs:
            return None
        line = unary_union(segs)
    if line.geom_type in ("LineString", "MultiLineString"):
        try:
            merged = linemerge(line)
            if not merged.is_empty:
                line = merged
        except Exception:
            pass
    line = line.simplify(LINE_SIMPLIFY, preserve_topology=True)
    return line if not line.is_empty else None


def build(raw, land):
    features = ((raw.get("map") or {}).get("features")) or []
    occ = union_codes(features, OCC_CODES)
    gray = union_codes(features, GRAY_CODES)
    wartime_occ = union_codes(features, {"status.occupied"})
    if occ is None:
        raise SystemExit("no occupied polygons in snapshot")
    clip = land.buffer(CLIP_BUF_DEG)
    occ_c = as_poly(occ.intersection(clip))
    gray_c = as_poly(gray.intersection(clip)) if gray is not None else None
    wart_c = as_poly(wartime_occ.intersection(clip)) if wartime_occ is not None else None
    if occ_c is None:
        raise SystemExit("occupied area fell outside Ukraine land after clip")
    if gray_c is not None:
        gray_c = as_poly(gray_c.difference(occ_c))
    occ_s = occ_c.simplify(FILL_SIMPLIFY, preserve_topology=True)
    gray_s = gray_c.simplify(FILL_SIMPLIFY, preserve_topology=True) if gray_c is not None else None
    wart_src = wart_c
    if gray_c is not None and not gray_c.is_empty:
        wart_src = as_poly(unary_union([g for g in (wart_c, gray_c) if g is not None]))
    all_occ = occ_c if gray_c is None or gray_c.is_empty else as_poly(unary_union([occ_c, gray_c]))
    front = contact_line(wart_src, all_occ, land)
    dt = parse_ds_datetime(str(raw.get("datetime") or ""))
    feats = []
    fo = feat("occupied", occ_s)
    if fo:
        feats.append(fo)
    fg = feat("contested", gray_s)
    if fg:
        feats.append(fg)
    fl = feat("front", front)
    if fl:
        feats.append(fl)
    meta = {
        "source": "DeepStateMap.live",
        "source_url": "https://deepstatemap.live",
        "source_id": raw.get("id"),
        "datetime_raw": dt["raw"],
        "date": dt["date"],
        "date_display": dt["date_display"],
        "time": dt["time"],
        "tz": "Europe/Kyiv",
        "area_km2": int(round(km2(occ_s))),
        "contested_km2": int(round(km2(gray_s))) if gray_s is not None else 0,
    }
    return {
        "type": "FeatureCollection",
        "properties": meta,
        "features": feats,
    }, meta


def same_payload(a, b):
    if not a or not b:
        return False
    pa, pb = a.get("properties") or {}, b.get("properties") or {}
    return pa.get("source_id") == pb.get("source_id") and a.get("features") == b.get("features")


def atomic_write(path: Path, data: dict):
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(prefix="front.", suffix=".json", dir=str(path.parent))
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
            f.write("\n")
        os.replace(tmp, path)
    except Exception:
        try:
            os.unlink(tmp)
        except OSError:
            pass
        raise


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("-o", required=True, help="output GeoJSON path")
    ap.add_argument("--src", help="local DeepState snapshot JSON (skip fetch)")
    ap.add_argument("--adm0", help="Ukraine land GeoJSON (Crimea included)")
    ap.add_argument("--force", action="store_true", help="rewrite even if unchanged")
    args = ap.parse_args()
    land_path = Path(args.adm0) if args.adm0 else next((p for p in LAND_CANDIDATES if p.exists()), None)
    if land_path is None:
        raise SystemExit("Ukraine land GeoJSON not found; pass --adm0")
    if args.src:
        raw = json.loads(Path(args.src).read_text(encoding="utf-8"))
    else:
        raw = fetch(DS_URL)
    land = load_land(land_path)
    out, meta = build(raw, land)
    dest = Path(args.o)
    prev = None
    if dest.exists() and not args.force:
        try:
            prev = json.loads(dest.read_text(encoding="utf-8"))
        except Exception:
            prev = None
    if same_payload(prev, out) and not args.force:
        print("unchanged id=%s date=%s %s area=%s km2 file=%s" % (
            meta["source_id"], meta["date_display"], meta["time"], meta["area_km2"], dest))
        return 0
    atomic_write(dest, out)
    size = dest.stat().st_size
    print("wrote %s  %d bytes  id=%s  %s %s Kyiv  occupied≈%s km²  contested≈%s km²  features=%d" % (
        dest, size, meta["source_id"], meta["date_display"], meta["time"],
        meta["area_km2"], meta["contested_km2"], len(out["features"])))
    return 0


if __name__ == "__main__":
    sys.exit(main())
