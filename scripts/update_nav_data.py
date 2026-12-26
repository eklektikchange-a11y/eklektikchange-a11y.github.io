#!/usr/bin/env python3
"""Refresh Ukraine speed cameras and traffic lights. Keep existing files on bad data."""
import csv
import io
import json
import math
import os
import re
import sys
import tempfile
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATASET = "75f81c43-c1e9-4caa-a396-8b4224823f0f"
MIRRORS = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.private.coffee/api/interpreter",
    "https://overpass.openstreetmap.fr/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
]
UA = "EklektikWorld/1.0 (https://eklektikchange-a11y.github.io/)"


def request(url, data=None, timeout=60):
    req = urllib.request.Request(url, data=data, headers={"User-Agent": UA, "Accept": "*/*"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()


def overpass(query):
    errors = []
    for url in MIRRORS:
        try:
            body = urllib.parse.urlencode({"data": query}).encode()
            d = json.loads(request(url, body, timeout=210))
            if not isinstance(d, dict) or not isinstance(d.get("elements"), list):
                raise ValueError("missing elements")
            if d.get("remark"):
                raise ValueError("Overpass remark: " + str(d["remark"]))
            print("Overpass:", url, len(d["elements"]), "elements", flush=True)
            return d["elements"]
        except Exception as e:
            errors.append(f"{url}: {e}")
            print("Overpass failed:", errors[-1], file=sys.stderr, flush=True)
    raise RuntimeError("; ".join(errors))


def point(lat, lon):
    try:
        lat = float(str(lat).strip().replace(",", "."))
        lon = float(str(lon).strip().replace(",", "."))
    except (TypeError, ValueError):
        return None
    if not (math.isfinite(lat) and math.isfinite(lon)):
        return None
    if not (43.5 <= lat <= 53.0 and 21.5 <= lon <= 41.0):
        return None
    return [round(lat, 5), round(lon, 5)]


def speed(value):
    if not value:
        return 0
    value = str(value).strip()
    m = re.match(r"^(\d+)\s*(mph)?", value)
    if m:
        n = int(m.group(1))
        return round(n * 1.609) if m.group(2) else n
    return {"UA:urban": 50, "UA:rural": 90, "UA:motorway": 130, "UA:trunk": 110}.get(value, 0)


def distance(a, b):
    return math.hypot((a[0] - b[0]) * 110540,
                      (a[1] - b[1]) * 111320 * math.cos(math.radians(a[0])))


class CameraIndex:
    def __init__(self, cameras):
        self.cameras = [list(c) for c in cameras]
        self.grid = {}
        for c in self.cameras:
            self.add_index(c)

    def key(self, p):
        return math.floor(p[0] / 0.001), math.floor(p[1] / 0.001)

    def add_index(self, c):
        self.grid.setdefault(self.key(c), []).append(c)

    def merge(self, c, radius=35):
        y, x = self.key(c)
        best, best_d = None, float("inf")
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                for old in self.grid.get((y + dy, x + dx), []):
                    d = distance(old, c)
                    if d <= radius and d < best_d:
                        best, best_d = old, d
        if best is not None:
            if not best[2] and c[2]:
                best[2] = c[2]
            return
        self.cameras.append(list(c))
        self.add_index(self.cameras[-1])


def fetch_official():
    meta = json.loads(request("https://data.gov.ua/api/3/action/package_show?id=" + DATASET))
    if not meta.get("success"):
        raise ValueError("data.gov.ua returned an unsuccessful response")
    resources = meta["result"].get("resources", [])
    candidates = [
        r for r in resources
        if str(r.get("format", "")).lower() in ("csv", "cvs")
        or urllib.parse.urlparse(r.get("url", "")).path.lower().endswith(".csv")
    ]
    candidates.sort(key=lambda r: r.get("last_modified") or r.get("created") or "", reverse=True)
    errors = []
    for r in candidates:
        try:
            raw = request(r["url"])
            try:
                text = raw.decode("utf-8-sig")
            except UnicodeDecodeError:
                text = raw.decode("cp1251")
            first = text.splitlines()[0] if text else ""
            delimiter = ";" if first.count(";") > first.count(",") else ","
            reader = csv.DictReader(io.StringIO(text), delimiter=delimiter)
            fields = reader.fieldnames or []
            lat_key = next((f for f in fields if f.strip().lower() in ("lat", "latitude")), None)
            lon_key = next((f for f in fields if f.strip().lower() in ("lon", "lng", "longitude")), None)
            if not lat_key or not lon_key:
                raise ValueError("CSV has no latitude/longitude columns")
            cameras = []
            for row in reader:
                flag = str(row.get("isSpeedRecognition", "TRUE")).strip().lower()
                if flag in ("false", "0", "no"):
                    continue
                p = point(row.get(lat_key), row.get(lon_key))
                if p:
                    cameras.append(p + [speed(row.get("maxspeed"))])
            if len(cameras) < 100:
                raise ValueError(f"only {len(cameras)} valid official cameras")
            print("Official MVS:", r["url"], len(cameras), "cameras", flush=True)
            return cameras
        except Exception as e:
            errors.append(str(e))
            print("Official resource failed:", e, file=sys.stderr, flush=True)
    raise RuntimeError("No usable official camera CSV: " + "; ".join(errors))


def element_point(e):
    c = e if "lat" in e and "lon" in e else e.get("center", {})
    return point(c.get("lat"), c.get("lon"))


def validate(data, minimum, name, old):
    if len(data) < minimum:
        raise ValueError(f"{name}: only {len(data)} entries; minimum is {minimum}")
    if old and len(data) < len(old) * 0.75:
        raise ValueError(f"{name}: count dropped from {len(old)} to {len(data)}")


def write_json(path, data):
    content = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    old = path.read_text(encoding="utf-8")
    if json.loads(old) == data:
        print(path.name, "unchanged", len(data))
        return
    if old.endswith("\n"):
        content += "\n"
    fd, tmp = tempfile.mkstemp(prefix=path.name + ".", dir=str(path.parent))
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            f.write(content)
        os.chmod(tmp, path.stat().st_mode & 0o777)
        os.replace(tmp, path)
    finally:
        if os.path.exists(tmp):
            os.unlink(tmp)
    print(path.name, "updated", len(data))


def update_cameras():
    path = ROOT / "a" / "cams_ua.json"
    old = json.loads(path.read_text(encoding="utf-8"))
    official = fetch_official()
    elements = overpass(
        '[out:json][timeout:180];'
        '(node(44.3,22.1,52.4,40.3)[highway=speed_camera];'
        'node(44.3,22.1,52.4,40.3)[enforcement=maxspeed];'
        'relation(44.3,22.1,52.4,40.3)[type=enforcement][enforcement=maxspeed];);out center tags;'
    )
    osm = []
    for e in elements:
        p = element_point(e)
        if p:
            osm.append(p + [speed((e.get("tags") or {}).get("maxspeed"))])
    if len(osm) < 500:
        raise ValueError(f"OSM cameras: only {len(osm)} entries")
    index = CameraIndex(old)
    for c in official:
        index.merge(c)
    for c in osm:
        index.merge(c)
    result = sorted(index.cameras)
    validate(result, 1500, "cameras", old)
    write_json(path, result)


def update_lights():
    path = ROOT / "a" / "lights_ua.json"
    old = json.loads(path.read_text(encoding="utf-8"))
    elements = overpass(
        '[out:json][timeout:180];'
        'node(44.3,22.1,52.4,40.3)[highway=traffic_signals];out body qt;'
    )
    lights = set()
    for e in elements:
        p = element_point(e)
        if p:
            lights.add(tuple(p))
    if len(lights) < 10000:
        raise ValueError(f"traffic lights: only {len(lights)} fresh entries; minimum is 10000")
    # The original database also covers neighbouring areas; retain its existing coverage.
    lights.update(tuple(p) for p in old)
    result = [list(p) for p in sorted(lights)]
    validate(result, 10000, "traffic lights", old)
    write_json(path, result)


def main():
    failed = False
    for name, fn in (("cameras", update_cameras), ("traffic lights", update_lights)):
        try:
            fn()
        except Exception as e:
            failed = True
            print(f"{name}: keeping previous data: {e}", file=sys.stderr, flush=True)
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
