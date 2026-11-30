#!/usr/bin/env python3
"""Live air / sea traffic counts for the Earth card -> a/data/traffic_now.json.

planes: aircraft airborne right now (air=1, gnd=0) as tracked by Flightradar24's public
        map feed. The feed returns max 1500 aircraft per box, so the globe is split
        adaptively until every box is under the cap, then unique ids are counted.
        Fallback: OpenSky Network /api/states/all (on_ground == false).
ships:  unique vessels (MMSI) whose AIS position reached aisstream.io during a short
        listening window. Only runs when env AISSTREAM_KEY is set; otherwise omitted.
A block is dropped (row hidden in the app) when it cannot be measured; a previous
real value is kept for up to 3 h, never invented.
"""
import json, os, sys, time, urllib.request, datetime as dt

OUT = sys.argv[1] if len(sys.argv) > 1 else "a/data/traffic_now.json"
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"
NOW = dt.datetime.now(dt.timezone.utc).replace(microsecond=0)
ISO = NOW.strftime("%Y-%m-%dT%H:%M:%SZ")


def http_json(url, headers=None, timeout=40):
    h = {"User-Agent": UA, "Accept": "application/json"}
    h.update(headers or {})
    with urllib.request.urlopen(urllib.request.Request(url, headers=h), timeout=timeout) as r:
        return json.load(r)


def fr24_airborne():
    seen, reqs = {}, [0]
    full = [None]
    hdr = {"Referer": "https://www.flightradar24.com/", "Origin": "https://www.flightradar24.com"}

    def walk(n, s, w, e, depth=0):
        u = ("https://data-cloud.flightradar24.com/zones/fcgi/feed.js?bounds=%.4f,%.4f,%.4f,%.4f"
             "&faa=1&satellite=1&mlat=1&flarm=1&adsb=1&gnd=0&air=1&vehicles=0&estimated=1"
             "&maxage=14400&gliders=1&stats=0&limit=1500") % (n, s, w, e)
        d = None
        for attempt in range(3):
            try:
                d = http_json(u, hdr, 30)
                break
            except Exception as ex:
                if attempt == 2:
                    raise
                time.sleep(2 + attempt * 3)
        reqs[0] += 1
        if full[0] is None and isinstance(d.get("full_count"), int):
            full[0] = d["full_count"]
        items = {k: v for k, v in d.items() if isinstance(v, list)}
        if len(items) >= 1450 and depth < 8:
            mn, mw = (n + s) / 2, (w + e) / 2
            for b in ((n, mn, w, mw), (n, mn, mw, e), (mn, s, w, mw), (mn, s, mw, e)):
                time.sleep(0.25)
                walk(*b, depth=depth + 1)
        else:
            for k, v in items.items():
                if len(v) > 14 and v[14] == 0:  # on_ground flag
                    seen[k] = 1

    walk(90, -90, -180, 180)
    n = len(seen)
    print("fr24 airborne", n, "full_count", full[0], "requests", reqs[0])
    if not (1500 <= n <= 60000):
        raise RuntimeError("implausible fr24 count %r" % n)
    return {"n": n, "src": "fr24", "at": ISO, "tracked": full[0]}


def opensky_airborne():
    d = http_json("https://opensky-network.org/api/states/all", timeout=90)
    st = d.get("states") or []
    n = sum(1 for s in st if len(s) > 8 and s[8] is False)
    print("opensky airborne", n, "of", len(st))
    if not (1500 <= n <= 60000):
        raise RuntimeError("implausible opensky count %r" % n)
    at = dt.datetime.fromtimestamp(d.get("time") or NOW.timestamp(), dt.timezone.utc)
    return {"n": n, "src": "opensky", "at": at.strftime("%Y-%m-%dT%H:%M:%SZ")}


def aisstream_ships(key, seconds):
    import asyncio
    import websockets

    mmsi = set()

    async def run():
        async with websockets.connect("wss://stream.aisstream.io/v0/stream", max_size=2**22,
                                      open_timeout=30) as ws:
            await ws.send(json.dumps({
                "APIKey": key,
                "BoundingBoxes": [[[-90, -180], [90, 180]]],
                "FilterMessageTypes": ["PositionReport", "StandardClassBPositionReport",
                                       "ExtendedClassBPositionReport"],
            }))
            end = time.time() + seconds
            while time.time() < end:
                try:
                    raw = await asyncio.wait_for(ws.recv(), timeout=max(1, end - time.time()))
                except asyncio.TimeoutError:
                    break
                try:
                    m = json.loads(raw)
                except Exception:
                    continue
                if m.get("error"):
                    raise RuntimeError("aisstream: %s" % m.get("error"))
                md = m.get("MetaData") or {}
                v = md.get("MMSI")
                if isinstance(v, int) and 100000000 <= v <= 999999999:
                    mmsi.add(v)

    asyncio.run(run())
    n = len(mmsi)
    print("aisstream unique vessels", n, "in", seconds, "s")
    if n < 1000:
        raise RuntimeError("implausible aisstream count %r" % n)
    at = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")  # end of listening window
    return {"n": n, "src": "aisstream", "at": at, "window_min": round(seconds / 60)}


def main():
    prev = {}
    try:
        prev = json.load(open(OUT))
    except Exception:
        pass

    def keep(block):
        b = prev.get(block)
        try:
            age = NOW - dt.datetime.strptime(b["at"], "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=dt.timezone.utc)
            return b if age.total_seconds() < 3 * 3600 else None
        except Exception:
            return None

    out = {"v": 1, "updated_utc": ISO}
    planes = None
    for fn in (fr24_airborne, opensky_airborne):
        try:
            planes = fn()
            break
        except Exception as ex:
            print(fn.__name__, "failed:", ex, file=sys.stderr)
    planes = planes or keep("planes")
    if planes:
        out["planes"] = planes

    key = os.environ.get("AISSTREAM_KEY", "").strip()
    ships = None
    if key:
        try:
            ships = aisstream_ships(key, int(os.environ.get("AIS_SECONDS", "480")))
        except Exception as ex:
            print("aisstream failed:", ex, file=sys.stderr)
        ships = ships or keep("ships")
    if ships:
        out["ships"] = ships

    os.makedirs(os.path.dirname(OUT) or ".", exist_ok=True)
    with open(OUT, "w") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
        f.write("\n")
    print(json.dumps(out))


if __name__ == "__main__":
    main()
