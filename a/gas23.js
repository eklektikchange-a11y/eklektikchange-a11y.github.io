/* t689u: offshore gas & gas-condensate fields of the Black Sea and Azov Sea.
   Lazy: the JSON (a/data/gasfields.json) is fetched only once the map is near the region.
   Markers = (t755u) bare platform silhouette with an animated pumpjack, status beacon/stripe; plain labels in the selected language.
   Tap -> the usual photo viewer (window.__ewO4) with rows; sources/as-of dates live behind the viewer's "i" button. */
(function () {
  'use strict';
  var VER = 't704u', URL = 'a/data/gasfields.json?v=' + VER;
  var SRC = 'ew-gas-src', LYR = 'ew-gas-sym';
  var COL = { op: '#34d399', dev: '#fbbf24', occ: '#f87171', off: '#94a3b8' };
  var map = null, data = null, loading = false, lang = '', lastLangCheck = 0;
  var D = {
    ru: { st: 'Статус', op: 'Оператор', disc: 'Открыто', start: 'Начало добычи', type: 'Тип', res: 'Запасы',
      g: 'газ', gc: 'газоконденсат', black: 'Чёрное море', azov: 'Азовское море', ua: 'Украина', ro: 'Румыния', tr: 'Турция', bg: 'Болгария',
      h: 'Источники', asof: 'Данные на', photo: 'Фото' },
    uk: { st: 'Статус', op: 'Оператор', disc: 'Відкрито', start: 'Початок видобутку', type: 'Тип', res: 'Запаси',
      g: 'газ', gc: 'газоконденсат', black: 'Чорне море', azov: 'Азовське море', ua: 'Україна', ro: 'Румунія', tr: 'Туреччина', bg: 'Болгарія',
      h: 'Джерела', asof: 'Дані станом на', photo: 'Фото' },
    en: { st: 'Status', op: 'Operator', disc: 'Discovered', start: 'Production start', type: 'Type', res: 'Reserves',
      g: 'gas', gc: 'gas condensate', black: 'Black Sea', azov: 'Sea of Azov', ua: 'Ukraine', ro: 'Romania', tr: 'Türkiye', bg: 'Bulgaria',
      h: 'Sources', asof: 'Data as of', photo: 'Photo' }
  };
  function L() {
    var l = 'ru';
    try { if (window.__ewLang) l = window.__ewLang(); } catch (e) {}
    return l === 'uk' || l === 'en' ? l : 'ru';
  }
  function tx(o) { return o ? (o[L()] || o.ru || '') : ''; }

  /* ---- t755u: bare offshore-platform silhouette (no disc) with a working pumpjack, flare flicker and lapping water.
     Drawn live into one small canvas per status colour; ~15 fps, only while a platform is on screen, the tab is visible
     and the map (not space) is shown; static frame with reduced motion. ---- */
  var S = 96, PR = 3, cvs = {}, PERIOD = 3200, FRAME_MS = 66;
  function draw(k, ph) {
    var color = COL[k];
    var c = cvs[k];
    if (!c) { c = cvs[k] = document.createElement('canvas'); c.width = c.height = S; }
    var g = c.getContext('2d');
    g.clearRect(0, 0, S, S);
    g.lineCap = 'round'; g.lineJoin = 'round';
    var TAU = 6.2832, phi = ph * TAU;
    // pumpjack kinematics (pivot P, beam angle th, crank C)
    var Px = 64, Py = 37, th = -0.3 * Math.sin(phi), ct = Math.cos(th), st = Math.sin(th);
    var Rx = Px + 18 * ct, Ry = Py + 18 * st, Lx = Px - 15 * ct, Ly = Py - 15 * st;
    var Cx = 51, Cy = 51, kx = Cx + 5.5 * Math.cos(phi), ky = Cy + 5.5 * Math.sin(phi);
    var rodY = 46 + 18.5 * th;
    function lines(halo) {
      var W = halo ? 2.6 : 0;
      function seg(w, pts) { g.lineWidth = w + W; g.beginPath(); g.moveTo(pts[0], pts[1]); for (var i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.stroke(); }
      // legs + bracing
      seg(2.6, [24, 64, 21, 86]); seg(2.6, [48, 64, 48, 86]); seg(2.6, [72, 64, 75, 86]);
      seg(1.2, [23.5, 69, 48, 79]); seg(1.2, [48, 69, 23, 79]); seg(1.2, [48, 69, 73.5, 79]); seg(1.2, [73, 69, 48, 79]);
      // derrick lattice
      seg(2, [17, 58, 28, 13, 39, 58]);
      seg(1.2, [20.2, 46, 35.8, 46]); seg(1.2, [22.6, 36, 33.4, 36]); seg(1.2, [24.6, 27, 31.4, 27]);
      seg(1, [20.2, 46, 33.4, 36, 24.6, 27]); seg(1, [35.8, 46, 22.6, 36, 31.4, 27]); seg(1, [17, 58, 35.8, 46]);
      // flare boom
      seg(1.8, [13, 57, 5, 38]); seg(1, [10, 50, 6.5, 44.5]);
      // pumpjack: samson post, beam, horse head, pitman, bridle + rod, wellhead
      seg(2, [57, 58, Px, Py, 71, 58]);
      seg(3, [Lx, Ly, Rx, Ry]);
      g.lineWidth = 4.6 + W; g.beginPath(); g.arc(Px, Py, 18.5, th - 0.26, th + 0.26); g.stroke();
      seg(1.6, [kx, ky, Lx, Ly]);
      seg(1.1, [82.5, Py, 82.5, rodY]); seg(2.2, [80, rodY, 85, rodY]); seg(1.6, [82.5, rodY, 82.5, 55]);
    }
    function fills(halo) {
      var e = halo ? 1.3 : 0;
      g.fillRect(11 - e, 58 - e, 75 + 2 * e, 5.5 + 2 * e);              // deck
      g.fillRect(46 - e, 50.5 - e, 10 + 2 * e, 7.5 + 2 * e);            // gearbox
      g.fillRect(79.5 - e, 53 - e, 6 + 2 * e, 5 + 2 * e);               // wellhead
      g.beginPath(); g.arc(kx, ky, 3.4 + e, 0, TAU); g.fill();          // crank counterweight
      g.fillRect(25 - e, 10 - e, 6 + 2 * e, 4 + 2 * e);                 // crown block
    }
    // dark halo for legibility over sea / satellite
    g.strokeStyle = 'rgba(3,9,20,0.78)'; g.fillStyle = 'rgba(3,9,20,0.78)';
    lines(true); fills(true);
    // steel
    g.strokeStyle = '#edf2fa'; g.fillStyle = '#edf2fa';
    lines(false); fills(false);
    // status stripe on the deck edge + gearbox shade
    g.fillStyle = color; g.fillRect(11, 61.5, 75, 2);
    g.fillStyle = 'rgba(60,72,92,0.55)'; g.fillRect(47.5, 52, 7, 4.5);
    // oil slug rising in the riser (amber pulse travelling up the right leg toward the wellhead)
    var oy = 86 - ((ph * 2) % 1) * 30;
    var og = g.createRadialGradient(77, oy, 0, 77, oy, 4);
    og.addColorStop(0, 'rgba(255,196,90,0.95)'); og.addColorStop(1, 'rgba(255,150,40,0)');
    g.fillStyle = og; g.beginPath(); g.arc(77, oy, 4, 0, TAU); g.fill();
    // flare: flickering flame at the boom tip
    var fl = 1 + 0.16 * Math.sin(phi * 3) + 0.08 * Math.sin(phi * 7 + 1.3);
    g.save(); g.translate(5, 37); g.scale(fl * 0.9, fl);
    var fg = g.createRadialGradient(0, -2, 0, 0, -2, 7.5);
    fg.addColorStop(0, 'rgba(255,248,214,1)'); fg.addColorStop(0.35, 'rgba(255,190,70,0.95)'); fg.addColorStop(0.75, 'rgba(255,96,24,0.55)'); fg.addColorStop(1, 'rgba(255,70,10,0)');
    g.fillStyle = fg; g.beginPath(); g.moveTo(0, 2); g.bezierCurveTo(-5.5, -1, -3.5, -7, 0, -11); g.bezierCurveTo(3.5, -7, 5.5, -1, 0, 2); g.fill();
    g.restore();
    // status beacon on the derrick crown (soft pulse)
    var bp = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(phi * 2));
    var bg = g.createRadialGradient(28, 7.5, 0, 28, 7.5, 6);
    bg.addColorStop(0, color); bg.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalAlpha = bp; g.fillStyle = bg; g.beginPath(); g.arc(28, 7.5, 6, 0, TAU); g.fill(); g.globalAlpha = 1;
    g.fillStyle = color; g.beginPath(); g.arc(28, 7.5, 2, 0, TAU); g.fill();
    // water: two lapping wave lines
    for (var w = 0; w < 2; w++) {
      var y0 = 86 + w * 4.5, sh = (ph + w * 0.37) * TAU;
      g.lineWidth = w ? 1.1 : 1.5; g.strokeStyle = w ? 'rgba(150,210,255,0.45)' : 'rgba(170,222,255,0.8)';
      g.beginPath();
      for (var x = 6; x <= 90; x += 3) { var y = y0 + 1.4 * Math.sin(x / 7 + sh); if (x === 6) g.moveTo(x, y); else g.lineTo(x, y); }
      g.stroke();
    }
    return { width: S, height: S, data: g.getImageData(0, 0, S, S).data };
  }
  var KS = ['op', 'dev', 'occ', 'off'];
  function addIcons() {
    KS.forEach(function (k) {
      var id = 'ew-gas-' + k;
      try { if (!map.hasImage(id)) map.addImage(id, draw(k, 0.25), { pixelRatio: PR }); } catch (e) {}
    });
  }
  var raf = 0, lastDraw = 0, t0 = 0, anim = { draws: 0, running: false };
  window.__ewGasAnim = anim;
  function spaceHidden() {
    try { if (window.__spaceMode && window.__spaceMode !== 'map') return true; if (window.__space && window.__space.active && window.__space.active()) return true; } catch (e) {}
    return false;
  }
  function reduce() { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }
  function visibleKinds() {
    if (!map || !data || reduce() || document.hidden || spaceHidden()) return null;
    try {
      if (!map.getLayer(LYR) || map.getZoom() < 4.3) return null;
      var w = map.getCanvas().clientWidth, h = map.getCanvas().clientHeight, ks = {}, any = false;
      for (var i = 0; i < data.length; i++) {
        var p = map.project([data[i].lon, data[i].lat]);
        if (p.x > -40 && p.x < w + 40 && p.y > -40 && p.y < h + 40) { ks[data[i].ic] = 1; any = true; }
      }
      return any ? ks : null;
    } catch (e) { return null; }
  }
  function loop(ts) {
    raf = 0;
    var ks = visibleKinds();
    if (!ks) { anim.running = false; return; }
    anim.running = true;
    if (ts - lastDraw >= FRAME_MS) {
      lastDraw = ts;
      if (!t0) t0 = ts;
      var ph = ((ts - t0) % PERIOD) / PERIOD;
      for (var k in ks) { try { if (COL[k] && map.hasImage('ew-gas-' + k)) { map.updateImage('ew-gas-' + k, draw(k, ph)); anim.draws++; } } catch (e) {} }
    }
    raf = requestAnimationFrame(loop);
  }
  function kick() { if (!raf && visibleKinds()) raf = requestAnimationFrame(loop); }
  try { document.addEventListener('visibilitychange', kick); } catch (e) {}

  /* ---- layer ---- */
  function fc() {
    return {
      type: 'FeatureCollection',
      features: (data || []).map(function (f) {
        return { type: 'Feature', properties: { id: f.id, ic: 'ew-gas-' + f.ic, n: tx(f.n) }, geometry: { type: 'Point', coordinates: [f.lon, f.lat] } };
      })
    };
  }
  function ensure() {
    if (!map || !data) return;
    try {
      addIcons();
      if (map.getSource(SRC)) map.getSource(SRC).setData(fc());
      else map.addSource(SRC, { type: 'geojson', data: fc() });
      if (!map.getLayer(LYR)) {
        map.addLayer({
          id: LYR, type: 'symbol', source: SRC, minzoom: 3.6,
          layout: {
            'icon-image': ['get', 'ic'], 'icon-allow-overlap': true, 'icon-ignore-placement': false,
            'icon-size': ['interpolate', ['linear'], ['zoom'], 3.6, 0.6, 6, 0.85, 9, 1.05],
            'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'viewport', 'text-field': ['get', 'n'], 'text-font': ['Noto Sans Bold'], 'text-size': 11.5,
            'text-anchor': 'top', 'text-offset': ['interpolate', ['linear'], ['zoom'], 3.6, ['literal', [0, 0.95]], 6, ['literal', [0, 1.3]], 9, ['literal', [0, 1.6]]], 'text-max-width': 9, 'text-optional': true, 'text-padding': 3
          },
          paint: {
            'text-color': '#ffffff', 'text-halo-color': 'rgba(0,0,0,0.92)', 'text-halo-width': 1.7, 'text-halo-blur': 0,
            'icon-opacity': ['interpolate', ['linear'], ['zoom'], 3.6, 0, 4.3, 1]
          }
        });
      }
    } catch (e) {}
  }
  function relabel() {
    if (!map || !data) return;
    var l = L();
    if (l === lang) return;
    lang = l;
    try { var s = map.getSource(SRC); if (s) s.setData(fc()); } catch (e) {}
  }

  /* ---- lazy load ---- */
  function near() {
    try {
      var z = map.getZoom(), c = map.getCenter();
      return z >= 3 && c.lat > 36 && c.lat < 52 && c.lng > 20 && c.lng < 46;
    } catch (e) { return false; }
  }
  function load() {
    if (data || loading) return;
    loading = true;
    fetch(URL).then(function (r) { if (!r.ok) throw new Error('gas'); return r.json(); })
      .then(function (j) { data = j.items || []; window.__ewGasData = data; lang = L(); ensure(); })
      .catch(function () { loading = false; });
  }
  function tick() { if (!map) return; if (!data) { if (near()) load(); } else { if (!map.getLayer(LYR)) ensure(); relabel(); kick(); } }

  /* ---- viewer ---- */
  function find(id) { for (var i = 0; i < (data || []).length; i++) if (data[i].id === id) return data[i]; return null; }
  function open(f) {
    if (!f || !window.__ewO4) return;
    var l = L(), d = D[l], rows = [];
    rows.push({ k: d.st, v: tx(f.st.l), s: tx(f.st.d), c: COL[f.ic] });
    if (f.op) rows.push({ k: d.op, v: tx(f.op) });
    if (f.disc) rows.push({ k: d.disc, v: String(f.disc) });
    if (f.start) rows.push({ k: d.start, v: typeof f.start === 'object' ? tx(f.start) : String(f.start) });
    if (f.type) rows.push({ k: d.type, v: d[f.type] });
    if (f.res) rows.push({ k: d.res, v: tx(f.res) });
    var lines = (f.src || []).map(function (s) { return { t: s.t, u: s.u }; });
    var ph = '';
    if (f.photo && f.photoCredit) {
      ph = d.photo + ': ' + f.photoCredit.a + ', ' + f.photoCredit.l + ', Wikimedia Commons' + (f.photoNote ? ' — ' + tx(f.photoNote) : '');
    }
    window.__ewO4([{
      kicker: d[f.sea] + ' · ' + d[f.cc], title: tx(f.n), sub: tx(f.pur), src: f.photo || '', contain: false, nt: true,
      rows: rows, gasCard: true, gsrc: { h: d.h, asof: d.asof + ': ' + f.asof, lines: lines, photo: ph }
    }], 0);
  }
  window.__hitGas = function (pt) {
    if (!map || !data || !map.getLayer(LYR) || map.getZoom() < 3.9) return false;
    var best = null, bd = 22 * 22;
    data.forEach(function (f) {
      var p = map.project([f.lon, f.lat]), dd = Math.pow(p.x - pt.x, 2) + Math.pow(p.y - pt.y, 2);
      if (dd < bd) { bd = dd; best = f; }
    });
    if (!best) return false;
    open(best);
    return true;
  };

  function boot() {
    var m = window.__map;
    if (!m || !m.getStyle) return false;
    map = m;
    m.on('moveend', tick); m.on('move', kick); m.on('styledata', function () { if (data && !m.getLayer(LYR)) ensure(); });
    setInterval(tick, 900);
    tick();
    return true;
  }
  var tries = 0, t = setInterval(function () { if (boot() || ++tries > 200) clearInterval(t); }, 500);
})();
