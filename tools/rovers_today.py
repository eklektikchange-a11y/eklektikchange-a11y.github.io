#!/usr/bin/env python3
"""Snapshot the latest NASA raw images for Curiosity and Perseverance.

Runtime fetch is preferred in the app; this file is the offline fallback.
Stores small webp thumbs and official full-size URLs. Normal commit only.
"""
from __future__ import annotations

import argparse, io, json, re, ssl, time, urllib.request
from datetime import datetime, timezone
from pathlib import Path

try:
    from PIL import Image
except ImportError:
    Image = None

UA = {"User-Agent": "EklektikWorld/1.0 (rover snapshot; educational PWA)", "Accept": "application/json"}
CTX = ssl.create_default_context()
FEEDS = {
    "perseverance": "https://mars.nasa.gov/rss/api/?feed=raw_images&category=mars2020&feedtype=json&num=80",
    "curiosity": "https://mars.nasa.gov/rss/api/?feed=raw_images&category=msl&feedtype=json&num=80",
}
PREFER = re.compile(r"NAVCAM|NAV_CAM|NAV_LEFT|NAV_RIGHT|MCZ|MASTCAM|MAST_CAM|MAST_LEFT|MAST_RIGHT|ZCAM|FHAZ|RHAZ|HAZCAM|MAHLI|WATSON|SUPERCAM|CHEMCAM|PIXL", re.I)
SCENE = re.compile(r"NAVCAM|NAV_CAM|NAV_LEFT|NAV_RIGHT|MCZ|MASTCAM|MAST_CAM|MAST_LEFT|MAST_RIGHT|ZCAM|FHAZ|RHAZ|HAZCAM|MAHLI|WATSON", re.I)
SKIP = re.compile(r"SKYCAM|CACHECAM|EDL_|LCAM|ENTRYCAM", re.I)
MAX_EACH = 16
THUMB_W = 360


def fetch(url: str, tries: int = 4, timeout: int = 50) -> bytes:
    err = None
    for k in range(tries):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=timeout, context=CTX) as r:
                return r.read()
        except Exception as e:
            err = e
            time.sleep(1.5 * (k + 1))
    raise RuntimeError("fetch failed %s: %s" % (url, err))


def cam_name(im: dict) -> str:
    c = im.get("camera") if im else None
    if isinstance(c, dict):
        return str(c.get("instrument") or c.get("filter_name") or c.get("short_name") or "").strip()
    return str(c or im.get("instrument") or "").strip()


def parse_images(j: dict) -> list[dict]:
    arr = (j or {}).get("images") or []
    out = []
    seen = set()
    for im in arr:
        files = im.get("image_files") or {}
        src = files.get("full_res") or files.get("large") or files.get("medium") or ""
        if not src:
            continue
        cam = cam_name(im)
        if SKIP.search(cam) and any(PREFER.search(cam_name(x)) for x in arr):
            continue
        iid = str(im.get("imageid") or src)
        if iid in seen:
            continue
        seen.add(iid)
        date = str(im.get("date_taken_utc") or im.get("date_received") or "")
        out.append({
            "id": iid,
            "src": src,
            "thumbRemote": files.get("medium") or files.get("large") or files.get("small") or src,
            "date": date,
            "sol": im.get("sol") if isinstance(im.get("sol"), int) else None,
            "cam": cam,
        })
    def rank(cam: str) -> int:
        if SCENE.search(cam): return 0
        if PREFER.search(cam): return 1
        return 2
    out.sort(key=lambda x: (rank(x["cam"]),), reverse=False)
    out.sort(key=lambda x: x["date"] or "", reverse=True)
    # stable: date desc, and within a date scene cameras first — do it in one key
    out.sort(key=lambda x: ((x["date"] or "")[:19], -rank(x["cam"])), reverse=True)
    # actually want date desc AND rank asc. Use tuple:
    out.sort(key=lambda x: ((x["date"] or "")[:10], -rank(x["cam"]), x["date"] or ""), reverse=True)
    days = sorted({(x["date"] or "")[:10] for x in out if x.get("date")}, reverse=True)
    if not days:
        return out[:MAX_EACH]
    latest = days[0]
    of_day = [x for x in out if (x["date"] or "").startswith(latest)]
    of_day.sort(key=lambda x: (rank(x["cam"]), x["date"] or ""), reverse=False)
    # Fill with earlier scene-camera days so the row is not only micro-images.
    if len(of_day) < 12:
        for d in days[1:]:
            extra = [x for x in out if (x["date"] or "").startswith(d) and SCENE.search(x["cam"])]
            extra.sort(key=lambda x: x["date"] or "", reverse=True)
            of_day.extend(extra)
            if len(of_day) >= 12:
                break
    return of_day[:MAX_EACH]


def safe_id(s: str) -> str:
    s = re.sub(r"[^A-Za-z0-9._-]+", "_", s)[:80]
    return s or "img"


def to_webp(data: bytes, dest: Path, width: int = THUMB_W) -> None:
    if Image is None:
        raise SystemExit("Pillow is required")
    im = Image.open(io.BytesIO(data))
    im = im.convert("RGB")
    w, h = im.size
    if w > width:
        nh = max(1, int(round(h * width / w)))
        im = im.resize((width, nh), Image.Resampling.LANCZOS)
    dest.parent.mkdir(parents=True, exist_ok=True)
    im.save(dest, "WEBP", quality=76, method=4)


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("-o", "--out", default="a/rovers")
    ap.add_argument("--force-thumbs", action="store_true")
    args = ap.parse_args()
    out_dir = Path(args.out)
    payload = {
        "t": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "src": "NASA Mars official raw-image API (mars.nasa.gov)",
        "curiosity": {"images": []},
        "perseverance": {"images": []},
    }
    for key, url in FEEDS.items():
        j = json.loads(fetch(url))
        imgs = parse_images(j)
        row = []
        for it in imgs:
            local = "thumbs/%s/%s.webp" % (key, safe_id(it["id"]))
            dest = out_dir / local
            if args.force_thumbs or not dest.is_file():
                try:
                    data = fetch(it["thumbRemote"], tries=3, timeout=50)
                    if data and len(data) > 400:
                        to_webp(data, dest)
                except Exception as e:
                    print("thumb fail", key, it["id"][:40], e)
            rec = {
                "id": it["id"],
                "src": it["src"],
                "thumb": ("a/rovers/" + local) if dest.is_file() else it["thumbRemote"],
                "thumbRemote": it["thumbRemote"],
                "date": it["date"],
                "sol": it["sol"],
                "cam": it["cam"],
            }
            row.append(rec)
        sols = [x["sol"] for x in row if x.get("sol") is not None]
        dates = [(x["date"] or "")[:10] for x in row if x.get("date")]
        payload[key] = {
            "sol": max(sols) if sols else None,
            "date": max(dates) if dates else "",
            "images": row,
        }
        print(key, "n", len(row), "sol", payload[key]["sol"], "date", payload[key]["date"])
    out_dir.mkdir(parents=True, exist_ok=True)
    destj = out_dir / "latest.json"
    destj.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("wrote", destj, "bytes", destj.stat().st_size)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
