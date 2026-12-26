/* Eklektik World service worker. Live tiles and APIs are never cached.
 * t749u: two caches —
 *   CACHE (app shell, one per version; bump the name + the ?v= tags below on every deploy) and
 *   RT    (runtime cache, kept across versions so photos/audio/voice clips are not re-downloaded after every deploy).
 * Versioned URLs (?v=...) are immutable: copied from the previous caches on install instead of re-downloading.
 * Unversioned files cached before the current version was activated are revalidated (cheap 304) on first use,
 * so in-place replaced files still show up right after a deploy. Range requests (video/audio streaming) go to the network.
 * Nothing is precached beyond the shell (a/voice/** clips are cached lazily on first use only). */
const CACHE = 'eklektik-world-v23-t1027u';
const RT = 'eklektik-world-rt';
const TILES = 'eklektik-world-tiles-v1';
const META = './__ew_meta';
const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './apple-touch-icon.png',
  './a/icon180_v4.png',
  './a/icon192_v4.png',
  './a/icon512_v4.png',
  './a/icon512_maskable_v4.png',
  './a/maplibre.js',
  './a/liberty.js',
  './a/limb.js',
  './a/tr.js?v=t969u',
  './a/app.js?v=t1006u',
  './a/perf23.js?v=t749u',
  './a/addr700.js?v=t997u',
  './a/poi23.js?v=t921u',
  './a/data/poi/index.json?v=t698u',
  './a/dseg7.woff2',
  './a/ewpins.js?v=t980u',
  './a/ewcompass.js?v=t648u',
  './a/baikonur23.js?v=t1005u',
  './a/gas23.js?v=t755u',
  './a/iss23.js?v=t977u',
  './a/ports23.js?v=t937u',
  './a/places23.js?v=t695u',
  './a/nav23.js?v=t1027u',
  './a/lights_ua.json?v=t999u',
  './a/cams_ua.json?v=t1027u',
  './a/nfs-arrow23.js?v=t1009u',
  './a/ny23.js?v=t962u',
  './a/ny_hat.webp?v=t789u',
  './a/data/odesa_places.json?v=t695u',
  './a/poleN.webp',
  './a/poleS.webp',
  './a/gr.json',
  './a/ph.json',
  './a/data/crime.json?v=t679u'
];

function isVersioned(u) { return /[?&]v=/.test(u); }

/* Conditional GET with the stored ETag (works even when the HTTP cache no longer has the file).
   Resolves to the response to store/serve (the old one on 304), or null on failure. */
async function revalidate(req, old) {
  try {
    const et = old && old.headers.get('etag');
    const lm = old && old.headers.get('last-modified');
    const h = {};
    if (et) h['If-None-Match'] = et; else if (lm) h['If-Modified-Since'] = lm;
    const res = await fetch(typeof req === 'string' ? req : req.url, { headers: h, cache: 'no-store', credentials: 'same-origin' });
    if (res.status === 304 && old) return old;
    if (res.ok && res.type === 'basic') return res;
  } catch (e) {}
  return null;
}

self.addEventListener('install', function (event) {
  event.waitUntil((async function () {
    const cache = await caches.open(CACHE);
    await Promise.all(SHELL.map(async function (url) {
      try {
        if (isVersioned(url)) {
          const old = await caches.match(url);
          if (old) { await cache.put(url, old); return; }
          const res = await fetch(url);
          if (res.ok) await cache.put(url, res);
          return;
        }
        const res = await revalidate(url, await caches.match(url)); /* 304 when unchanged */
        if (res) await cache.put(url, res);
      } catch (e) {}
    }));
    await self.skipWaiting();
  })());
});

let metaP = null;
function getMeta() {
  if (!metaP) metaP = caches.open(RT).then(function (c) { return c.match(META); }).then(function (r) { return r ? r.json() : { act: 0 }; }).catch(function () { return { act: 0 }; });
  return metaP;
}

self.addEventListener('activate', function (event) {
  event.waitUntil((async function () {
    const now = Date.now();
    const rt = await caches.open(RT);
    const keys = await caches.keys();
    const shellPaths = {};
    SHELL.forEach(function (u) { try { const x = new URL(u, self.location.href); shellPaths[x.pathname] = x.search; } catch (e) {} });
    for (const k of keys) {
      if (k === CACHE || k === RT || k === TILES) continue;
      /* one-time move of runtime entries from older per-version caches into RT (unversioned ones get revalidated on first use) */
      if (k.indexOf('eklektik-world-v23-') === 0) {
        try {
          const old = await caches.open(k);
          const reqs = (await old.keys()).slice(0, 600);
          for (const req of reqs) {
            try {
              const u = new URL(req.url);
              if (shellPaths[u.pathname] !== undefined) continue;
              if (await rt.match(req)) continue;
              const res = await old.match(req);
              if (res && res.status === 200) await rt.put(req, res);
            } catch (e) {}
          }
        } catch (e) {}
      }
      await caches.delete(k);
    }
    /* prune RT: keep only the newest ?v= variant per path, drop paths that the shell now owns */
    try {
      const reqs = await rt.keys();
      const lastByPath = {};
      reqs.forEach(function (r, i) { const u = new URL(r.url); if (u.search && isVersioned(u.search)) lastByPath[u.pathname] = i; });
      for (let i = 0; i < reqs.length; i++) {
        const u = new URL(reqs[i].url);
        if (u.pathname.endsWith('/__ew_meta')) continue;
        const shellOwned = shellPaths[u.pathname] !== undefined && shellPaths[u.pathname] !== u.search;
        const staleVer = isVersioned(u.search) && lastByPath[u.pathname] !== i;
        if (shellOwned || staleVer) await rt.delete(reqs[i]);
        /* t764u: RU/UK voices re-recorded (ElevenLabs) — drop old unversioned / older-version clips */
        else if (/\/a\/voice\/ru\//.test(u.pathname) ? u.search.indexOf('v=t784u') < 0 : (/\/a\/voice\//.test(u.pathname) && u.search.indexOf('v=t764u') < 0)) await rt.delete(reqs[i]); /* t774u: RU = Tatyana Voloshina expanded (v=t774u); UK stays Torri Miles v=t764u; EN none */
      }
    } catch (e) {}
    await rt.put(META, new Response(JSON.stringify({ act: now, v: CACHE }), { headers: { 'content-type': 'application/json' } }));
    metaP = Promise.resolve({ act: now });
    await self.clients.claim();
  })());
});

function isLiveData(url) {
  const s = url.href;
  return /\/tiles?\b|arcgisonline|openstreetmap|tile\.|mapbox|nominatim|photon|open-meteo|weather|geocod|wikimedia|wikipedia|\/a\/sun_(today\.(webp|json)|white\.webp)|\/a\/ind\.json|\/a\/front\.json|\/a\/sats\.json|\/a\/live\.json|\/a\/telimg\/latest\.json|\/a\/rovers\/latest\.json|cyclones_now\.json|traffic_now\.json|sats_now\.json|people-in-space\.json|corquaid/i.test(s);
}

async function putRT(req, res) {
  try {
    const h = new Headers(res.headers);
    h.set('x-ew-sw', String(Date.now()));
    const body = await res.blob();
    const c = await caches.open(RT);
    await c.put(req, new Response(body, { status: res.status, statusText: res.statusText, headers: h }));
  } catch (e) {}
}

async function networkFirst(req) {
  try {
    const res = await fetch(req, req.mode === 'navigate' ? { cache: 'no-cache' } : undefined);
    if (res && res.ok && res.type === 'basic') {
      const cache = await caches.open(CACHE);
      cache.put(req, res.clone()).catch(function () {});
    }
    return res;
  } catch (e) {
    const hit = await caches.match(req);
    if (hit) return hit;
    if (req.mode === 'navigate') {
      const fallback = await caches.match('./index.html') || await caches.match('./');
      if (fallback) return fallback;
    }
    throw e;
  }
}

async function fromNet(req) {
  const res = await fetch(req);
  if (res && res.status === 200 && res.type === 'basic') putRT(req, res.clone());
  return res;
}

async function cacheFirst(req, url) {
  const shell = await caches.open(CACHE);
  let hit = await shell.match(req);
  if (hit) return hit;
  const rt = await caches.open(RT);
  hit = await rt.match(req);
  if (hit) {
    if (!isVersioned(url.search)) {
      const meta = await getMeta();
      const t = +(hit.headers.get('x-ew-sw') || 0);
      if (t < (meta.act || 0)) {
        /* cached before this version: revalidate once (304 if unchanged), fall back to the cached copy */
        const res = await revalidate(req, hit);
        if (res && res !== hit) { putRT(req, res.clone()); return res; }
        if (res === hit) { putRT(req, hit.clone()); return hit; } /* 304: mark as checked for this version */
      }
    }
    return hit;
  }
  return fromNet(req);
}

/* t925u: offline-in-road tile/font/sprite cache (OpenFreeMap + ArcGIS World Imagery) */
function isCacheableMapAsset(url) {
  const h = url.hostname.toLowerCase();
  if (h === 'tiles.openfreemap.org') return true;
  if (h === 'server.arcgisonline.com' && url.pathname.indexOf('/World_Imagery/MapServer/tile/') >= 0) return true;
  return false;
}

let tileTrimBusy = false;
async function trimTilesCache() {
  if (tileTrimBusy) return;
  tileTrimBusy = true;
  try {
    const c = await caches.open(TILES);
    const ks = await c.keys();
    if (ks.length > 900) {
      const drop = ks.length - 750;
      for (let i = 0; i < drop; i++) await c.delete(ks[i]);
    }
  } catch (e) {}
  tileTrimBusy = false;
}

async function tileFetch(req, url) {
  const isTileJson = url.hostname.toLowerCase() === 'tiles.openfreemap.org' && url.pathname === '/planet';
  const c = await caches.open(TILES);
  if (isTileJson) {
    try {
      const res = await fetch(req);
      if (res && (res.ok || res.type === 'opaque')) c.put(req, res.clone()).catch(function () {});
      return res;
    } catch (e) {
      const hit = await c.match(req);
      if (hit) return hit;
      throw e;
    }
  }
  const hit = await c.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res && (res.ok || res.type === 'opaque')) {
    c.put(req, res.clone()).then(function () { if (Math.random() < 0.04) trimTilesCache(); }).catch(function () {});
  }
  return res;
}

self.addEventListener('fetch', function (event) {
  const req = event.request;
  if (req.method !== 'GET') return;
  if (req.headers.has('range')) return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) {
    if (isCacheableMapAsset(url)) {
      event.respondWith(tileFetch(req, url));
    }
    return;
  }
  if (isLiveData(url)) return;
  const dest = req.destination;
  const isDoc = dest === 'document' || url.pathname.endsWith('/') || url.pathname.endsWith('.html') || url.pathname.endsWith('sw.js');
  if (isDoc) {
    event.respondWith(networkFirst(req));
    return;
  }
  event.respondWith(cacheFirst(req, url));
});
