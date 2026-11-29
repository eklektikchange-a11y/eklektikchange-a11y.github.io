#!/usr/bin/env python3
"""Refresh a/live.json with current official, embeddable ISS live streams.

Sources (no YouTube Data API key):
  - NASA channel @NASA /live and /streams (UCLA_DiR1FfKNvjuUpBHmylQ)
  - Sen 4K ISS cameras @Sen /live and /streams (UCkvW_7kp9LJrztmgA4q4bJQ)

A candidate is kept only when we can show it is an official 24/7 ISS camera
stream, live right now, and embeddable:
  * oEmbed returns a title from NASA or Sen
  * the watch page (or player JSON) has isLiveNow=true
  * playability is not UNPLAYABLE / private / not embeddable
  * the title matches the official ISS camera streams (not a launch or briefing)

Previously listed ids are always re-checked so a transient bot wall on one
request does not wipe a still-live stream from the file.

Writes a/live.json only when the id list or titles changed, unless --force.
The app fetches the file with cache: no-store; sw.js treats it as live data.
"""
from __future__ import annotations

import argparse, json, re, sys, time, urllib.parse, urllib.request
from datetime import datetime, timezone
from pathlib import Path

UA = {
    "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
    "Accept-Language": "en-US,en;q=0.9",
}

NASA_CH = "UCLA_DiR1FfKNvjuUpBHmylQ"
SEN_CH = "UCkvW_7kp9LJrztmgA4q4bJQ"
CHANNELS = [
    {"id": NASA_CH, "handle": "@NASA", "by": "NASA"},
    {"id": SEN_CH, "handle": "@Sen", "by": "Sen"},
]
# Last known official 24/7 camera lives; always re-verified.
SEEDS = ["M3HKLzjvKPc", "ROboUHfPUrU", "fO9e9jnhYK8"]

ISS_TITLE = re.compile(
    r"(live\s+(video|high-definition\s+views)\s+from\s+the\s+international\s+space\s+station"
    r"|official\s+nasa\s+stream"
    r"|4k video of earth and space"
    r"|livestream of earth by sen"
    r"|sen.?s?\s+4k\s+video cameras on the iss)",
    re.I,
)
NOT_ISS = re.compile(
    r"\b(launch|liftoff|briefing|news conference|preview|highlights|arrives?|arrival|"
    r"docking|undock|rendezvous|capture|media telecon|image release)\b",
    re.I,
)


def fetch(url: str, tries: int = 4, timeout: int = 40) -> tuple[str, bytes]:
    err = None
    for k in range(tries):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.geturl(), r.read()
        except Exception as e:
            err = e
            time.sleep(2 * (k + 1))
    raise RuntimeError("fetch failed %s: %s" % (url, err))


def fetch_text(url: str) -> tuple[str, str]:
    final, body = fetch(url)
    return final, body.decode("utf-8", "replace")


def oembed(vid: str) -> dict | None:
    url = "https://www.youtube.com/oembed?format=json&url=" + urllib.parse.quote(
        "https://www.youtube.com/watch?v=" + vid
    )
    try:
        _, body = fetch(url, tries=3, timeout=20)
        return json.loads(body.decode())
    except Exception:
        return None


def extract_json_assignment(html: str, name: str):
    marker = name + " = "
    i = html.find(marker)
    if i < 0:
        return None
    i += len(marker)
    if i >= len(html) or html[i] != "{":
        return None
    depth = 0
    for j in range(i, len(html)):
        c = html[j]
        if c == "{":
            depth += 1
        elif c == "}":
            depth -= 1
            if depth == 0:
                try:
                    return json.loads(html[i : j + 1])
                except Exception:
                    return None
    return None


def title_of(obj: dict) -> str:
    t = obj.get("title")
    if isinstance(t, str) and t:
        return t
    if isinstance(t, dict):
        if isinstance(t.get("simpleText"), str):
            return t["simpleText"]
        runs = t.get("runs")
        if isinstance(runs, list):
            return "".join(str(r.get("text", "")) for r in runs if isinstance(r, dict))
    return ""


def extract_pairs(obj, titles: dict):
    if isinstance(obj, dict):
        vid = obj.get("videoId")
        t = title_of(obj)
        if isinstance(vid, str) and re.fullmatch(r"[\w-]{11}", vid) and t:
            titles.setdefault(vid, t)
        for v in obj.values():
            extract_pairs(v, titles)
    elif isinstance(obj, list):
        for v in obj:
            extract_pairs(v, titles)


def iss_title_ok(title: str) -> bool:
    if not title:
        return False
    if ISS_TITLE.search(title):
        return True
    if re.search(r"international space station|\bISS\b", title, re.I) and re.search(
        r"live video|high-definition views|24/7|cameras on the (iss|station)|livestream of earth",
        title,
        re.I,
    ) and not NOT_ISS.search(title):
        return True
    return False


def discover() -> tuple[list[str], dict]:
    queued: list[str] = []
    titles: dict[str, str] = {}

    def add(vid: str):
        if vid and vid not in queued:
            queued.append(vid)

    for ch in CHANNELS:
        try:
            final, html = fetch_text("https://www.youtube.com/" + ch["handle"] + "/live")
            m = re.search(r"/watch\?v=([\w-]{11})", final) or re.search(
                r'canonical" href="https://www\.youtube\.com/watch\?v=([\w-]{11})', html
            ) or re.search(r'"videoId":"([\w-]{11})"', html)
            if m:
                add(m.group(1))
            pr = extract_json_assignment(html, "ytInitialPlayerResponse")
            if pr:
                vd = pr.get("videoDetails") or {}
                vid = vd.get("videoId")
                if isinstance(vid, str):
                    add(vid)
                    if vd.get("title"):
                        titles[vid] = vd["title"]
            print(" /live", ch["handle"], "canonical", m.group(1) if m else None)
        except Exception as e:
            print("warn: /live", ch["handle"], e, file=sys.stderr)
        try:
            _, html = fetch_text("https://www.youtube.com/" + ch["handle"] + "/streams")
            data = extract_json_assignment(html, "ytInitialData")
            tab = {}
            if data:
                extract_pairs(data, tab)
            titles.update(tab)
            iss_ids = [v for v, t in tab.items() if iss_title_ok(t)]
            for vid in iss_ids:
                add(vid)
            print(" /streams", ch["handle"], "iss-titled", iss_ids)
        except Exception as e:
            print("warn: /streams", ch["handle"], e, file=sys.stderr)
    return queued, titles


def inspect(vid: str) -> dict | None:
    oe = oembed(vid)
    title = (oe or {}).get("title") or ""
    author = (oe or {}).get("author_name") or ""
    html = ""
    try:
        _, html = fetch_text("https://www.youtube.com/watch?v=" + vid)
    except Exception as e:
        print("warn: watch", vid, e, file=sys.stderr)
    pr = extract_json_assignment(html, "ytInitialPlayerResponse") if html else None
    vd = (pr or {}).get("videoDetails") or {}
    ms = ((pr or {}).get("microformat") or {}).get("playerMicroformatRenderer") or {}
    ls = (pr or {}).get("playabilityStatus") or {}
    live = ms.get("liveBroadcastDetails") or {}
    title = title or vd.get("title") or ""
    author = author or vd.get("author") or ""
    channel = vd.get("channelId") or ms.get("externalChannelId") or ""
    raw_live = bool(re.search(r'"isLiveNow"\s*:\s*true', html or ""))
    raw_unavail = bool(re.search(
        r"This live stream recording is not available", html or "", re.I
    ))
    raw_private = "This video is private" in (html or "")
    raw_embed_no = bool(re.search(r'"playableInEmbed"\s*:\s*false', html or ""))
    status = ls.get("status")
    is_live = bool(live.get("isLiveNow") or vd.get("isLive") or raw_live)
    if status == "UNPLAYABLE" or raw_unavail:
        is_live = False
        status = "UNPLAYABLE"
    if raw_private:
        is_live = False
        status = "PRIVATE"
    # Bot interstitial is not a property of the video.
    if status == "LOGIN_REQUIRED" and "private" not in str(ls.get("reason") or "").lower():
        status = "OK" if is_live and title else status
    embed = ls.get("playableInEmbed")
    if embed is None:
        embed = ms.get("isEmbeddable")
    if embed is None:
        embed = not raw_embed_no
    if not channel:
        au = (oe or {}).get("author_url") or ""
        if "/@NASA" in au or "/channel/" + NASA_CH in au:
            channel = NASA_CH
        elif "/@Sen" in au or "/channel/" + SEN_CH in au:
            channel = SEN_CH
        elif author.strip().lower() == "nasa":
            channel = NASA_CH
        elif author.strip().lower() == "sen":
            channel = SEN_CH
    rec = {
        "id": vid,
        "title": title,
        "by": author,
        "channel": channel,
        "live": bool(is_live),
        "status": status or ("OK" if is_live and title else "UNKNOWN"),
        "embed": bool(embed),
        "oembed": bool(oe and oe.get("title")),
        "start": live.get("startTimestamp"),
    }
    return rec


def official_iss(rec: dict) -> bool:
    if not iss_title_ok(rec.get("title") or ""):
        return False
    ch = rec.get("channel") or ""
    by = (rec.get("by") or "").strip().lower()
    if ch not in (NASA_CH, SEN_CH) and by not in ("nasa", "sen"):
        return False
    if not rec.get("live"):
        return False
    if rec.get("status") not in ("OK", None, ""):
        return False
    if rec.get("embed") is False:
        return False
    if not rec.get("oembed"):
        return False
    return True


def rank(rec: dict) -> tuple:
    title = (rec.get("title") or "").lower()
    ch = rec.get("channel")
    if ch == NASA_CH and "live video from the international space station" in title:
        pri = 0
    elif ch == NASA_CH and "high-definition" in title:
        pri = 1
    elif ch == NASA_CH:
        pri = 2
    else:
        pri = 3
    return (pri, rec.get("start") or "")


def item_from(rec: dict) -> dict:
    ch = rec.get("channel") or (NASA_CH if (rec.get("by") or "").lower() == "nasa" else SEN_CH)
    return {
        "id": rec["id"],
        "title": rec["title"],
        "by": "NASA" if ch == NASA_CH else "Sen",
        "channel": ch,
        "kind": "iss-official" if ch == NASA_CH else "iss-sen",
        "live": True,
        "embed": True,
        "start": rec.get("start"),
    }


def build(prev: dict | None = None) -> dict:
    queued, titles = discover()
    for vid in SEEDS:
        if vid not in queued:
            queued.append(vid)
    if prev:
        for it in prev.get("items") or []:
            vid = it.get("id")
            if vid and vid not in queued:
                queued.append(vid)
    items = []
    seen = set()
    for vid in queued:
        if vid in seen:
            continue
        seen.add(vid)
        rec = inspect(vid)
        if rec and not official_iss(rec) and vid in SEEDS:
            time.sleep(1.2)
            rec2 = inspect(vid)
            if rec2:
                rec = rec2
        if not rec:
            continue
        if not rec.get("title") and titles.get(vid):
            rec["title"] = titles[vid]
        print("inspect", vid, rec.get("status"), "live=" + str(rec.get("live")), (rec.get("title") or "")[:90])
        if official_iss(rec):
            items.append(item_from(rec))
    items.sort(key=rank)
    return {
        "v": 1,
        "t": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "nasaLive": "https://www.nasa.gov/live/",
        "channel": NASA_CH,
        "items": items,
    }


def ids_of(doc: dict) -> list:
    return [it.get("id") for it in (doc.get("items") or []) if it.get("id")]


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("-o", "--output", default="a/live.json")
    ap.add_argument("--force", action="store_true")
    args = ap.parse_args()
    out = Path(args.output)
    prev = None
    if out.exists():
        try:
            prev = json.loads(out.read_text(encoding="utf-8"))
        except Exception:
            prev = None
    doc = build(prev)
    ids = ids_of(doc)
    print("live ISS streams:", ids)
    if not ids:
        print("no verified live ISS streams found", file=sys.stderr)
        if out.exists() and not args.force:
            print("keeping existing", out)
            return 0
        return 1
    if out.exists() and not args.force and prev:
        if ids_of(prev) == ids and [
            (it.get("id"), it.get("title")) for it in prev.get("items") or []
        ] == [(it.get("id"), it.get("title")) for it in doc["items"]]:
            print("unchanged")
            return 0
    out.parent.mkdir(parents=True, exist_ok=True)
    tmp = out.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(doc, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    tmp.replace(out)
    print("wrote", out, "n=", len(ids))
    return 0


if __name__ == "__main__":
    sys.exit(main())
