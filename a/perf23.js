/* t749u: startup/stability helpers (no visual changes).
 * - Phones: caps MapLibre's out-of-view tile caches per source type (GPU/heap memory; WebKit kills tabs under memory pressure).
 * - WebGL context loss watchdog for the main map (recover instead of a frozen/white screen).
 * - Audio memory: the 55 s Mercury bed and decoded planet/moon music (~42 MB PCM each) are kept only while space mode is in use.
 * Everything is wrapped in try/catch: a failure here never affects the app. */
(function () {
  "use strict";
  var W = window;
  if (W.__ewPerf23) return;
  W.__ewPerf23 = { v: "t749u" };
  var ua = navigator.userAgent || "";
  var touchMac = /Macintosh/.test(ua) && (navigator.maxTouchPoints || 0) > 1;
  var phone = /iPhone|iPad|iPod|Android/.test(ua) || touchMac ||
    (function () { try { return matchMedia("(pointer:coarse)").matches && Math.min(screen.width, screen.height) < 900; } catch (e) { return false; } })();
  W.__ewPerf23.phone = phone;

  /* ---------- 1. tile cache caps (phones only) ---------- */
  var CAP = { raster: 48, "raster-dem": 24, vector: 24, geojson: 12, image: 4, video: 4 };
  function capTiles(map) {
    try {
      var st = map.style, tm = st && (st.tileManagers || st.sourceCaches);
      if (!tm) return;
      for (var k in tm) {
        var c = tm[k];
        if (!c || c.__ew749) continue;
        var t = c._source && c._source.type;
        var cap = CAP[t] || 24;
        c._maxTileCacheSize = cap;
        c.__ew749 = 1;
        try { if (map.transform && c.updateCacheSize) c.updateCacheSize(map.transform); } catch (e) {}
      }
    } catch (e) {}
  }

  /* ---------- 2. WebGL context loss watchdog ---------- */
  var lostAt = 0, wdT = 0;
  function navOn() { try { return !!(W.__ewNav && W.__ewNav.state && W.__ewNav.state().routeOn); } catch (e) { return false; } }
  function watchGL(map) {
    var cv;
    try { cv = map.getCanvas(); } catch (e) { return; }
    if (!cv || cv.__ew749) return;
    cv.__ew749 = 1;
    cv.addEventListener("webglcontextlost", function () {
      lostAt = Date.now();
      try { (W.__ewErrLog = W.__ewErrLog || []).push({ t: lostAt, m: "map webglcontextlost" }); } catch (e) {}
      arm();
    }, false);
    cv.addEventListener("webglcontextrestored", function () {
      lostAt = 0; clearTimeout(wdT);
      try { map.resize(); map.triggerRepaint(); } catch (e) {}
    }, false);
    function arm() {
      clearTimeout(wdT);
      wdT = setTimeout(function step() {
        if (!lostAt) return;
        if (document.hidden) { wdT = setTimeout(step, 2000); return; } /* iOS restores on return to foreground */
        var dt = Date.now() - lostAt;
        if (dt < 9000) { try { map.resize(); map.triggerRepaint(); } catch (e) {} wdT = setTimeout(step, 1500); return; }
        /* still lost after ~9 s in the foreground: the map would stay blank. Reload once (not in the middle of a route). */
        if (navOn()) { wdT = setTimeout(step, 5000); return; }
        try { if (sessionStorage.getItem("ew_glreload") && Date.now() - (+sessionStorage.getItem("ew_glreload")) < 60000) return; sessionStorage.setItem("ew_glreload", String(Date.now())); } catch (e) {}
        location.reload();
      }, 3000);
    }
    document.addEventListener("visibilitychange", function () { if (!document.hidden && lostAt) arm(); });
  }

  /* ---------- 3. audio memory ---------- */
  var mapSince = 0, lastMode = "map";
  function audioTick() {
    var S = W.__SND;
    if (!S) return;
    var mode = W.__spaceMode || "map";
    try {
      if (mode !== "map") {
        mapSince = 0;
        if (lastMode === "map" && S.loadMercury && !S.mercBuf) S.loadMercury(); /* ready before the first Mercury pick */
      } else {
        if (!mapSince) mapSince = Date.now();
        if (Date.now() - mapSince > 15000) {
          if (S.mercBuf && !S.mercVoice && !S.mercWant) S.mercBuf = null;
          var bb = S.bodyBufs, keep = S.bodyKey;
          if (bb) for (var k in bb) if (k !== keep) { delete bb[k]; }
          if (S.__bbo) S.__bbo = S.__bbo.filter(function (x) { return x === keep; });
        }
      }
    } catch (e) {}
    lastMode = mode;
  }

  /* ---------- boot ---------- */
  var tries = 0;
  var bootT = setInterval(function () {
    var m = W.__map;
    if (!m) { if (++tries > 400) clearInterval(bootT); return; }
    clearInterval(bootT);
    try { watchGL(m); } catch (e) {}
    if (phone) {
      capTiles(m);
      try { m.on("styledata", function () { capTiles(m); }); m.on("sourcedata", function (e) { if (e && e.sourceDataType === "metadata") capTiles(m); }); } catch (e) {}
    }
  }, 250);
  setInterval(function () { if (!document.hidden) audioTick(); }, 2000);
})();
