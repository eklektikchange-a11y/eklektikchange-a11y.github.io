#!/usr/bin/env python3
"""Refresh a/telimg/latest.json and small webp thumbs from official ESA feeds.

Preserves human translations in tools/telimg_i18n.json (keyed kind:id).
New ids are stored with English titles only; the app uses a generic
translated label for UA/RU until a translation is added.

Normal commit only (no force, no SW bump): the app fetches latest.json
with cache: no-store, and sw.js treats it as live data.
"""
from __future__ import annotations

import argparse, hashlib, html, io, json, re, ssl, time, urllib.request
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from html.parser import HTMLParser
from pathlib import Path
from xml.etree import ElementTree as ET

try:
    from PIL import Image
except ImportError:
    Image = None

UA = {
    "User-Agent": "EklektikWorld/1.0 (telescopes snapshot; educational PWA)",
    "Accept": "*/*",
}
CTX = ssl.create_default_context()

FEEDS = {
    "hst": "https://esahubble.org/images/feed/",
    "jwst": "https://esawebb.org/images/feed/",
}
CDN = {
    "hst": "https://cdn.esahubble.org/archives/images",
    "jwst": "https://cdn.esawebb.org/archives/images",
}
# Prefer photographic official releases; skip graphics and non-images.
SKIP_RE = re.compile(
    r"newsletter|workshop|banner|logo|poster|infographic|artist.?s concept|"
    r"artist.?s impression|illustration|schematic|org chart|composition of |"
    r"spectrum of|annotated image|collage of cutouts",
    re.I,
)
# For Hubble card, skip frames that are Webb-only (they belong on the JWST card).
HST_SKIP_WEBB_ONLY = re.compile(
    r"\(Webb (NIRCam|MIRI)|NIRCam and MIRI image|Webb NIRCam image|Webb MIRI",
    re.I,
)
# Keep one frame per release family where many near-duplicates exist.
# Skip official composites that have burned-in English labels.
SKIP_IDS = {"heic2612a", "heic2612b", "weic2624c", "weic2621c", "weic2621b", "heic2609a"}
PREFER_ID = {
    "hst": [
        "potm2611a", "potm2610a", "heic2614b", "opo2623", "potm2609a",
        "potm2608a", "potm2607a", "heic2610a", "potm2606a", "heic2609b",
    ],
    "jwst": [
        "weic2624a", "AT2025abao", "weic2622c", "weic2622d",
        "potm2610a", "weic2621d", "weic2620a", "potm2609a", "weic2619a",
    ],
}
MAX_EACH = 12
THUMB_W = 360


def fetch(url: str, tries: int = 4, timeout: int = 40) -> bytes:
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


class Stripper(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts: list[str] = []
        self.ignore = 0

    def handle_starttag(self, tag, attrs):
        if tag in ("script", "style"):
            self.ignore += 1

    def handle_endtag(self, tag):
        if tag in ("script", "style") and self.ignore:
            self.ignore -= 1
        if tag in ("p", "div", "br", "li"):
            self.parts.append(" ")

    def handle_data(self, data):
        if not self.ignore:
            self.parts.append(data)

    def text(self) -> str:
        return re.sub(r"\s+", " ", " ".join(self.parts)).strip()


def strip_html(s: str) -> str:
    p = Stripper()
    p.feed(s)
    t = p.text()
    t = re.sub(r"\[Image description:.*?\]", "", t, flags=re.S | re.I)
    t = re.sub(r"\[.*?Image description.*?\]", "", t, flags=re.S | re.I)
    return re.sub(r"\s+", " ", t).strip()


def iso_date(pub: str) -> str:
    if not pub:
        return ""
    try:
        dt = parsedate_to_datetime(pub)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.astimezone(timezone.utc).date().isoformat()
    except Exception:
        m = re.search(r"(\d{4})-(\d{2})-(\d{2})", pub)
        return m.group(0) if m else ""


def parse_feed(kind: str, body: bytes) -> list[dict]:
    root = ET.fromstring(body)
    out = []
    for it in root.findall("./channel/item"):
        title = (it.findtext("title") or "").strip()
        link = (it.findtext("link") or "").strip()
        desc = it.findtext("description") or ""
        pub = it.findtext("pubDate") or ""
        mid = re.search(r"/images/([^/]+)/?", link)
        iid = mid.group(1) if mid else ""
        if not iid:
            continue
        raw = html.unescape(desc)
        m = re.search(r'src="(https://cdn\.[^"]+)"', raw)
        news = m.group(1) if m else ""
        if iid in SKIP_IDS or SKIP_RE.search(title) or SKIP_RE.search(iid) or SKIP_RE.search(strip_html(raw)[:400]):
            continue
        if kind == "hst" and HST_SKIP_WEBB_ONLY.search(title) and "Hubble" not in title:
            continue
        cdn = CDN[kind]
        src = "%s/screen/%s.jpg" % (cdn, iid)
        thumb_cdn = "%s/thumb700x/%s.jpg" % (cdn, iid)
        out.append({
            "id": iid,
            "title_en": title,
            "link": link,
            "date": iso_date(pub),
            "src": src,
            "thumb_cdn": thumb_cdn,
            "news": news,
        })
    return out


def family(iid: str) -> str:
    m = re.match(r"^([a-zA-Z]+\d+)", iid)
    return m.group(1).lower() if m else iid.lower()


def pick(kind: str, items: list[dict]) -> list[dict]:
    prefer = {i: n for n, i in enumerate(PREFER_ID.get(kind) or [])}
    chosen: list[dict] = []
    seen_fam: set[str] = set()
    # Official preferred list first (stable order), then any newer ids.
    by_id = {it["id"]: it for it in items}
    for iid in PREFER_ID.get(kind) or []:
        if iid in by_id:
            chosen.append(by_id[iid])
            seen_fam.add(family(iid))
    for it in items:
        if it["id"] in {c["id"] for c in chosen}:
            continue
        # Put brand-new releases (not yet in the prefer list) at the front,
        # but keep one frame per family so a release with many crops doesn't
        # crowd the row.
        fam = family(it["id"])
        # allow two frames when they are clearly different instruments / views
        # already listed; for auto-added, one per family.
        if fam in seen_fam:
            continue
        chosen.insert(0, it)
        seen_fam.add(fam)
        if len(chosen) >= MAX_EACH:
            break
    return chosen[:MAX_EACH]


def to_webp(data: bytes, dest: Path, width: int = THUMB_W) -> bool:
    if Image is None:
        raise SystemExit("Pillow is required")
    im = Image.open(io.BytesIO(data))
    im = im.convert("RGB")
    w, h = im.size
    if w > width:
        nh = max(1, int(round(h * width / w)))
        im = im.resize((width, nh), Image.Resampling.LANCZOS)
    dest.parent.mkdir(parents=True, exist_ok=True)
    im.save(dest, "WEBP", quality=78, method=4)
    return dest.is_file()


def load_i18n(path: Path) -> dict:
    if not path.is_file():
        return {}
    return json.loads(path.read_text(encoding="utf-8"))


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("-o", "--out", default="a/telimg")
    ap.add_argument("--i18n", default="tools/telimg_i18n.json")
    ap.add_argument("--force-thumbs", action="store_true")
    args = ap.parse_args()
    out_dir = Path(args.out)
    i18n = load_i18n(Path(args.i18n))
    payload = {"t": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), "src": "ESA/Hubble, ESA/Webb official image feeds", "hst": [], "jwst": []}
    for kind, url in FEEDS.items():
        items = parse_feed(kind, fetch(url))
        chosen = pick(kind, items)
        row = []
        for it in chosen:
            key = "%s:%s" % (kind, it["id"])
            tr = i18n.get(key) or {}
            title = tr.get("title")
            sub = tr.get("sub")
            if not (isinstance(title, list) and len(title) == 3):
                title = ["", it["title_en"], ""]
            if not (isinstance(sub, list) and len(sub) == 3):
                sub = ["", "", ""]
            local_name = "%s/%s.webp" % (kind, it["id"])
            dest = out_dir / local_name
            if args.force_thumbs or not dest.is_file():
                data = None
                for u in (it["thumb_cdn"], it["news"], it["src"]):
                    if not u:
                        continue
                    try:
                        data = fetch(u, tries=3, timeout=50)
                        if data and len(data) > 800:
                            break
                    except Exception:
                        data = None
                if data:
                    try:
                        to_webp(data, dest)
                    except Exception as e:
                        print("thumb fail", it["id"], e)
            rec = {
                "id": it["id"],
                "date": it["date"],
                "link": it["link"],
                "src": it["src"],
                "thumb": "a/telimg/" + local_name,
                "thumbCdn": it["thumb_cdn"],
                "title": title,
                "sub": sub,
            }
            row.append(rec)
        payload[kind] = row
        print(kind, "items", len(row), [x["id"] for x in row])
    out_dir.mkdir(parents=True, exist_ok=True)
    destj = out_dir / "latest.json"
    destj.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("wrote", destj, "bytes", destj.stat().st_size)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
