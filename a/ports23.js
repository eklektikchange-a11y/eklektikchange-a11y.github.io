/* t698v: seaports of Odesa Oblast (+ Ochakiv, Mykolaiv Oblast).
   Lazy: a/data/ports.json is fetched when the map is near the region or when a card with the «Порти» block opens.
   Map: gilded 3D anchors slowly spinning around the vertical axis (zoom >= 5) with plain labels; static with reduced motion, paused when hidden/off-screen/below zoom. Card block: tap a port -> fly + pin + photo viewer (window.__ewO4, sticky ← Назад).
   Sources, data years and photo credits live behind the viewer's "i" button. */
(function () {
  'use strict';
  var VER = 't1145u', URL = 'a/data/ports.json?v=' + VER;
  var SRC = 'ew-ports-src', LYR = 'ew-ports-sym';
  var BLUE = '#38bdf8', OPC = '#34d399';
  var map = null, data = null, loading = false, lang = '', selId = null, mounts = [], cssDone = false, hooked = false, waiters = [];
  var D = {
    ru: { sec: 'Порты', obl: 'Одесская область', och: 'и Очаков (Николаевская область)', h: 'Источники', asof: 'Данные на', photo: 'Фото', port: 'Порт',
      founded: 'Основан', opened: 'Открыт для судов', loc: 'Расположение', berths: 'Причалы', depth: 'Глубина', ships: 'Макс. суда', cap: 'Проектная мощность',
      turn: 'Грузооборот', op: 'Оператор', area: 'Площадь', st: 'Состояние', odesa: 'Одесская область', mykolaiv: 'Николаевская область' },
    uk: { sec: 'Порти', obl: 'Одеська область', och: 'та Очаків (Миколаївська область)', h: 'Джерела', asof: 'Дані станом на', photo: 'Фото', port: 'Порт',
      founded: 'Засновано', opened: 'Відкрито для суден', loc: 'Розташування', berths: 'Причали', depth: 'Глибина', ships: 'Макс. судна', cap: 'Проєктна потужність',
      turn: 'Вантажообіг', op: 'Оператор', area: 'Площа', st: 'Стан', odesa: 'Одеська область', mykolaiv: 'Миколаївська область' },
    en: { sec: 'Ports', obl: 'Odesa Oblast', och: 'and Ochakiv (Mykolaiv Oblast)', h: 'Sources', asof: 'Data as of', photo: 'Photo', port: 'Port',
      founded: 'Founded', opened: 'Opened to ships', loc: 'Location', berths: 'Berths', depth: 'Depth', ships: 'Max vessels', cap: 'Design capacity',
      turn: 'Cargo turnover', op: 'Operator', area: 'Area', st: 'Status', odesa: 'Odesa Oblast', mykolaiv: 'Mykolaiv Oblast' }
  };
  function L() {
    var l = 'ru';
    try { if (window.__ewLang) l = window.__ewLang(); } catch (e) {}
    return l === 'uk' || l === 'en' ? l : 'ru';
  }
  function tx(o) { return o ? (typeof o === 'string' ? o : (o[L()] || o.ru || o.uk || '')) : ''; }
  function reduce() { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }
  function find(id) { for (var i = 0; i < (data || []).length; i++) if (data[i].id === id) return data[i]; return null; }

  /* ---- t699u: realistic gilded 3D anchor, pre-rendered frames of a spin around the vertical axis ---- */
/* t699u: procedural 3D gilded anchor — software renderer (painter's algorithm), spin around vertical axis */
window.__ewAnchorMaker = function (opt) {
  opt = opt || {};
  var N = opt.n || 48, W = opt.w || 120, H = opt.h || 144, PR = opt.pr || 2;
  var tris = [];
  function tri(a, b, c, grp) { tris.push([a, b, c, grp || 0]); }
  function quad(a, b, c, d, grp) { tri(a, b, c, grp); tri(a, c, d, grp); }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function norm(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }

  /* tube along polyline pts (closed optional), elliptical cross-section: u axis = radial dir (or fixed), v axis = other */
  function tube(pts, ru, rv, seg, closed, flat, grp) {
    var rings = [], i, j, n = pts.length;
    for (i = 0; i < n; i++) {
      var p = pts[i];
      var t;
      if (closed) t = norm(sub(pts[(i + 1) % n], pts[(i - 1 + n) % n]));
      else if (i === 0) t = norm(sub(pts[1], pts[0]));
      else if (i === n - 1) t = norm(sub(pts[n - 1], pts[n - 2]));
      else t = norm(sub(pts[i + 1], pts[i - 1]));
      var u;
      if (flat) u = [0, 0, 1];
      else {
        var rl = Math.hypot(p[0], p[2]);
        u = rl > 1e-4 ? [p[0] / rl, 0, p[2] / rl] : [1, 0, 0];
      }
      // make u perpendicular to t
      var d = dot(u, t); u = norm([u[0] - t[0] * d, u[1] - t[1] * d, u[2] - t[2] * d]);
      var v = norm(cross(t, u));
      var ring = [];
      for (j = 0; j < seg; j++) {
        var a = j / seg * 6.2831853, c = Math.cos(a) * ru, s = Math.sin(a) * rv;
        ring.push([p[0] + u[0] * c + v[0] * s, p[1] + u[1] * c + v[1] * s, p[2] + u[2] * c + v[2] * s]);
      }
      rings.push(ring);
    }
    var last = closed ? n : n - 1;
    for (i = 0; i < last; i++) {
      var r0 = rings[i], r1 = rings[(i + 1) % n];
      for (j = 0; j < seg; j++) {
        var k = (j + 1) % seg;
        quad(r0[j], r0[k], r1[k], r1[j], grp);
      }
    }
    if (!closed) { // caps
      [[rings[0], pts[0]], [rings[n - 1], pts[n - 1]]].forEach(function (cp) {
        for (j = 0; j < seg; j++) tri(cp[1].slice(), cp[0][j], cp[0][(j + 1) % seg], grp);
      });
    }
  }

  /* shank */
  var pts = [], y;
  for (y = 0; y <= 10; y++) pts.push([0, 0.02 + y * 0.172, 0]);
  tube(pts, 0.062, 0.062, 14, false, false, 0);

  /* ring (shackle) at top, in XY plane */
  var ring = [];
  for (var i = 0; i < 28; i++) { var a = i / 28 * 6.2831853; ring.push([Math.cos(a) * 0.17, 1.90 + Math.sin(a) * 0.17, 0]); }
  tube(ring, 0.045, 0.045, 10, true, false, 0);

  /* stock: perpendicular to the arms plane, along Z, with ball ends */
  var st = [];
  for (i = 0; i <= 8; i++) st.push([0, 1.50, -0.66 + i * 0.165]);
  tube(st, 0.045, 0.045, 12, false, false, 0);
  function sphere(cx, cy, cz, r, grp) {
    var la, lo, LA = 8, LO = 12, grid = [];
    for (la = 0; la <= LA; la++) {
      var row = [], th = la / LA * Math.PI;
      for (lo = 0; lo <= LO; lo++) { var ph = lo / LO * 6.2831853; row.push([cx + r * Math.sin(th) * Math.cos(ph), cy + r * Math.cos(th), cz + r * Math.sin(th) * Math.sin(ph)]); }
      grid.push(row);
    }
    for (la = 0; la < LA; la++) for (lo = 0; lo < LO; lo++) quad(grid[la][lo], grid[la][lo + 1], grid[la + 1][lo + 1], grid[la + 1][lo], grp);
  }
  sphere(0, 1.50, -0.70, 0.075, 0); sphere(0, 1.50, 0.70, 0.075, 0);
  sphere(0, 1.70, 0, 0.07, 0); // collar under ring

  /* arms: arc in XY plane from left tip through crown to right tip */
  var arm = [];
  for (i = 0; i <= 30; i++) {
    var th = (-132 + 264 * i / 30) * Math.PI / 180; // 0 = bottom
    arm.push([Math.sin(th) * 0.66, 0.52 - Math.cos(th) * 0.40, 0]);
  }
  tube(arm, 0.07, 0.05, 12, false, false, 0);
  sphere(0, 0.04, 0, 0.085, 0); // crown

  /* flukes: flat arrow heads in XY plane at arm tips */
  function fluke(sgn) {
    var th = sgn * 132 * Math.PI / 180;
    var tipx = Math.sin(th) * 0.66, tipy = 0.52 - Math.cos(th) * 0.40;
    // tangent direction of arm at tip
    var tx = Math.cos(th) * sgn, ty = Math.sin(th) * sgn; void tx; void ty;
    var dir = norm([Math.cos(th) * 0.66, Math.sin(th) * 0.40, 0]);
    if (sgn < 0) dir = [-dir[0], -dir[1], 0];
    dir = norm([dir[0] * 0.75, dir[1] + 0.55, 0]);
    var side = [-dir[1], dir[0], 0];
    var z = 0.035;
    var tip = [tipx + dir[0] * 0.34, tipy + dir[1] * 0.34];
    var b1 = [tipx - dir[0] * 0.10 + side[0] * 0.19, tipy - dir[1] * 0.10 + side[1] * 0.19];
    var b2 = [tipx - dir[0] * 0.10 - side[0] * 0.19, tipy - dir[1] * 0.10 - side[1] * 0.19];
    var bk = [tipx - dir[0] * 0.02, tipy - dir[1] * 0.02];
    [z, -z].forEach(function (zz, idx) {
      var T = [tip[0], tip[1], zz], A = [b1[0], b1[1], zz], B = [b2[0], b2[1], zz], K = [bk[0], bk[1], zz];
      if (idx === 0) { tri(T, A, K, 1); tri(T, K, B, 1); } else { tri(T, K, A, 1); tri(T, B, K, 1); }
    });
    // side walls
    var e = [[tip, b1], [b1, bk], [bk, b2], [b2, tip]];
    e.forEach(function (s) {
      quad([s[0][0], s[0][1], z], [s[1][0], s[1][1], z], [s[1][0], s[1][1], -z], [s[0][0], s[0][1], -z], 1);
    });
  }
  fluke(1); fluke(-1);

  /* precompute face data per triangle in object space: nothing; compute per frame */
  var cv = document.createElement('canvas'); cv.width = W * PR; cv.height = H * PR;
  var g = cv.getContext('2d', { willReadFrequently: true });
  var frames = [];
  var tilt = 0.30; // camera elevation (rad)
  var L = norm([-0.45, 0.75, 0.55]), V = [0, Math.sin(tilt), Math.cos(tilt)];
  var Hh = norm([L[0] + V[0], L[1] + V[1], L[2] + V[2]]);
  var scale = opt.scale || 52, cx = W * PR / 2, baseY = (H - H * 0.0625) * PR, SK = W / 120;

  function render(ang, on) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, cv.width, cv.height);
    // ground shadow
    g.save(); g.translate(cx, baseY + 2 * SK * PR); g.scale(1, 0.34);
    var rg = g.createRadialGradient(0, 0, 0, 0, 0, 30 * SK * PR);
    rg.addColorStop(0, 'rgba(0,0,0,0.55)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg; g.beginPath(); g.arc(0, 0, 30 * SK * PR, 0, 6.2832); g.fill(); g.restore();

    var ca = Math.cos(ang), sa = Math.sin(ang), ct = Math.cos(tilt), stt = Math.sin(tilt);
    function rot(p) { return [p[0] * ca + p[2] * sa, p[1], -p[0] * sa + p[2] * ca]; }
    function view(p) { // rotate by camera tilt about X
      return [p[0], p[1] * ct - p[2] * stt, p[1] * stt + p[2] * ct];
    }
    var list = [];
    for (var k = 0; k < tris.length; k++) {
      var T = tris[k];
      var a = view(rot(T[0])), b = view(rot(T[1])), c = view(rot(T[2]));
      var n = cross(sub(b, a), sub(c, a));
      var nl = Math.hypot(n[0], n[1], n[2]); if (nl < 1e-9) continue;
      n = [n[0] / nl, n[1] / nl, n[2] / nl];
      if (n[2] <= 0) continue; // back-face cull
      list.push([a, b, c, n, (a[2] + b[2] + c[2]) / 3]);
    }
    list.sort(function (p, q) { return p[4] - q[4]; });
    for (k = 0; k < list.length; k++) {
      var f = list[k], nn = f[3];
      var ndl = Math.max(0, dot(nn, L)), ndh = Math.max(0, dot(nn, Hh));
      var spec = Math.pow(ndh, 42), spec2 = Math.pow(ndh, 6);
      var fres = Math.pow(1 - Math.max(0, nn[2]), 2.2);
      // gold palette
      var amb = 0.40 + 0.20 * (nn[1] * 0.5 + 0.5);
      var r = 175 * amb + 160 * ndl + 255 * spec + 70 * spec2 + 60 * fres;
      var gg = 128 * amb + 130 * ndl + 240 * spec + 52 * spec2 + 40 * fres;
      var bb = 48 * amb + 56 * ndl + 190 * spec + 18 * spec2 + 14 * fres;
      if (on) { r *= 1.08; gg *= 1.08; bb *= 1.1; }
      r = Math.min(255, r) | 0; gg = Math.min(255, gg) | 0; bb = Math.min(255, bb) | 0;
      var col = 'rgb(' + r + ',' + gg + ',' + bb + ')';
      g.beginPath();
      for (var q = 0; q < 3; q++) {
        var p = f[q], sx = cx + p[0] * scale * PR, sy = baseY - p[1] * scale * PR;
        if (q) g.lineTo(sx, sy); else g.moveTo(sx, sy);
      }
      g.closePath(); g.fillStyle = col; g.fill();
      g.strokeStyle = col; g.lineWidth = 0.5; g.stroke();
    }
    return g.getImageData(0, 0, cv.width, cv.height);
  }
  return { n: N, render: function (i) { return render(i / N * 6.2831853, false); }, w: cv.width, h: cv.height, pr: PR };
};

  var AN = 48, SPIN_MS = 9000, FRAME_MS = 66;
  var maker = null, frames = [], cur = -1, raf = 0, building = false, built = false, lastDraw = 0, spinT0 = 0, spinAcc = 0, pausedAt = 0;
  var anim = { draws: 0, running: false, frames: 0 };
  function buildFrames() {
    if (building || built) return;
    building = true;
    try { maker = window.__ewAnchorMaker({ n: AN, w: 26, h: 31, pr: 3, scale: 11.2 }); } catch (e) { building = false; return; }
    frames[0] = maker.render(0);
    var i = 1;
    (function step() {
      var t0 = performance.now();
      while (i < AN && performance.now() - t0 < 12) { frames[i] = maker.render(i); i++; }
      if (i < AN) { setTimeout(step, 0); return; }
      built = true; anim.frames = AN; maker = null; kick();
    })();
  }
  function addIcons() {
    var id = 'ew-port';
    try {
      if (!frames[0]) buildFrames();
      if (frames[0] && !map.hasImage(id)) map.addImage(id, frames[cur > 0 && frames[cur] ? cur : 0], { pixelRatio: 3 });
    } catch (e) {}
  }
  function showFrame(i) {
    if (i === cur || !frames[i]) return;
    try { if (map.hasImage('ew-port')) { map.updateImage('ew-port', frames[i]); cur = i; anim.draws++; } } catch (e) {}
  }
  function spaceHidden() {
    try { if (window.__spaceMode && window.__spaceMode !== 'map') return true; if (window.__space && window.__space.active && window.__space.active()) return true; } catch (e) {}
    return false;
  }
  /* spin only while markers can be seen: layer present and visible, zoom >= 5, at least one port on screen, tab visible, map mode */
  function canSpin() {
    if (!map || !data || !built || reduce() || document.hidden || spaceHidden()) return false;
    try {
      if (!map.getLayer(LYR)) return false;
      if (map.getLayoutProperty(LYR, 'visibility') === 'none') return false;
      if (map.getZoom() < 5) return false;
      var w = map.getCanvas().clientWidth, h = map.getCanvas().clientHeight;
      for (var i = 0; i < data.length; i++) {
        var p = map.project([data[i].lon, data[i].lat]);
        if (p.x > -80 && p.x < w + 80 && p.y > -40 && p.y < h + 120) return true;
      }
    } catch (e) {}
    return false;
  }
  function loop(ts) {
    raf = 0;
    if (!canSpin()) { anim.running = false; pausedAt = ts; showFrame(reduce() ? 0 : cur < 0 ? 0 : cur); return; }
    anim.running = true;
    if (ts - lastDraw >= FRAME_MS) {
      lastDraw = ts;
      if (!spinT0) spinT0 = ts;
      var t = ts - spinT0;
      showFrame(Math.floor(((t % SPIN_MS) / SPIN_MS) * AN) % AN);
    }
    raf = requestAnimationFrame(loop);
  }
  function kick() { if (!raf && canSpin()) { lastDraw = 0; raf = requestAnimationFrame(loop); } }
  try { document.addEventListener('visibilitychange', kick); } catch (e) {}
  try { var mq = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)'); if (mq && mq.addEventListener) mq.addEventListener('change', function () { if (reduce()) showFrame(0); else kick(); }); } catch (e) {}

  /* ---- layer ---- */
  function fc() {
    return {
      type: 'FeatureCollection',
      features: (data || []).map(function (f) {
        var on = f.id === selId;
        var lbl = f.id === 'odesa' ? (tx(f.sn) || tx(f.n)) : mapName(tx(f.sn) || tx(f.n)); return { type: 'Feature', properties: { id: f.id, n: lbl, on: on ? 1 : 0 }, geometry: { type: 'Point', coordinates: [f.lon, f.lat] } };
      })
    };
  }
  /* t755u: map labels are just the place name (no «Порт»/«Port», no oblast note), shown above the anchor */
  function mapName(s) {
    s = String(s || '');
    s = s.replace(/\s*\([^)]*(обл|oblast)[^)]*\)\s*/gi, ' ');
    s = s.replace(/^\s*(порт|port of|port)\s+/i, '').replace(/\s+(port|порт)\s*$/i, '');
    return s.replace(/\s{2,}/g, ' ').trim();
  }
  function tOff(a, b) { return ['case', ['==', ['get', 'on'], 1], ['literal', [0, b]], ['literal', [0, a]]]; }
  var busy = false;
  function ensure() {
    if (!map || !data || busy) return;
    busy = true;
    try {
      addIcons();
      if (map.getSource(SRC)) map.getSource(SRC).setData(fc());
      else map.addSource(SRC, { type: 'geojson', data: fc() });
      if (!map.getLayer(LYR)) {
        map.addLayer({
          id: LYR, type: 'symbol', source: SRC, minzoom: 5,
          layout: {
            'icon-image': 'ew-port', 'icon-allow-overlap': true, 'icon-ignore-placement': true, 'icon-anchor': 'bottom',
            'icon-size': ['interpolate', ['linear'], ['zoom'], 5, ['case', ['==', ['get', 'on'], 1], 0.64, 0.54], 8, ['case', ['==', ['get', 'on'], 1], 0.82, 0.70], 12, ['case', ['==', ['get', 'on'], 1], 1.01, 0.88], 15, ['case', ['==', ['get', 'on'], 1], 1.15, 0.99]],
            'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'viewport', 'text-field': ['get', 'n'], 'text-font': ['Noto Sans Bold'], 'text-size': 11.5, 'text-anchor': 'bottom', 'text-offset': ['interpolate', ['linear'], ['zoom'], 5, tOff(-1.6, -1.88), 8, tOff(-2.0, -2.34), 12, tOff(-2.5, -2.85), 15, tOff(-2.8, -3.22)],
            'text-max-width': 10, 'text-optional': true, 'text-padding': 2, 'text-allow-overlap': false, 'symbol-sort-key': 12
          },
          paint: {
            'text-color': '#ffffff', 'text-halo-color': 'rgba(0,0,0,0.92)', 'text-halo-width': 1.7, 'text-halo-blur': 0,
            'icon-opacity': ['interpolate', ['linear'], ['zoom'], 5, 0, 5.6, 1],
            'text-opacity': ['interpolate', ['linear'], ['zoom'], 8.0, 0, 8.7, 1]
          }
        });
        try {
          var labs = (map.getStyle().layers || []).filter(function (l) { return /label_city|label_town/.test(l.id); });
          labs.forEach(function (l) { try { map.moveLayer(l.id); } catch (e2) {} });
        } catch (e3) {}
      }
    } catch (e) {}
    busy = false;
  }
  function relabel() {
    if (!map || !data) return;
    var l = L(); if (l === lang) return; lang = l;
    try { var s = map.getSource(SRC); if (s) s.setData(fc()); } catch (e) {}
  }

  /* ---- lazy load ---- */
  function near() {
    try { var z = map.getZoom(), c = map.getCenter(); return z >= 4.2 && c.lat > 43 && c.lat < 49 && c.lng > 26 && c.lng < 34; } catch (e) { return false; }
  }
  function load(cb) {
    if (data) { if (cb) cb(); return; }
    if (cb) waiters.push(cb);
    if (loading) return;
    loading = true;
    fetch(URL).then(function (r) { if (!r.ok) throw new Error('ports'); return r.json(); })
      .then(function (j) {
        data = j.items || []; window.__ewPortsData = data; lang = L(); asof = j.asof || '';
        ensure(); renderAll();
        var w = waiters; waiters = []; w.forEach(function (f) { try { f(); } catch (e) {} });
      })
      .catch(function () { loading = false; });
  }
  var asof = '';
  function tick() { if (!map) return; if (!data) { if (near()) load(); } else { if (!map.getLayer(LYR)) ensure(); relabel(); kick(); } }

  /* ---- fly + viewer ---- */
  function fly(f) {
    var m = map || window.__map; if (!m || !f) return;
    try { if (window.__ewOrbCancel) window.__ewOrbCancel(m); } catch (e) {}
    var pad = { top: 90, bottom: 240, left: 24, right: 70 }, red = reduce();
    var opt = { center: [f.lon, f.lat], zoom: f.z || 12, pitch: 55, essential: true, duration: red ? 0 : 1900, padding: pad };
    try { if (red && m.jumpTo) m.jumpTo({ center: opt.center, zoom: opt.zoom, pitch: opt.pitch, padding: pad }); else m.flyTo(opt); }
    catch (e) { try { m.flyTo({ center: opt.center, zoom: opt.zoom, essential: true, duration: 1800, padding: pad }); } catch (e2) {} }
  }
  function open(f) {
    if (!f || !window.__ewO4) return;
    var l = L(), d = D[l], rows = [];
    if (f.founded) rows.push({ k: d.founded, v: tx(f.founded) });
    if (f.opened) rows.push({ k: d.opened, v: tx(f.opened) });
    (f.rows || []).forEach(function (r) { var v = tx(r.v); if (v) rows.push({ k: d[r.k] || r.k, v: v }); });
    if (f.st) rows.push({ k: d.st, v: tx(f.st.l), s: tx(f.st.d), c: f.st.c === 'op' ? OPC : undefined });
    var lines = (f.src || []).map(function (s) { return { t: tx(s.t), u: s.u }; });
    var ph = f.pc ? d.photo + ': ' + f.pc.a + ', ' + f.pc.l + ', Wikimedia Commons' : '';
    selId = f.id; ensure(); fly(f);
    window.__ewO4([{
      kicker: d.port + ' · ' + d[f.oblast], title: tx(f.n), sub: tx(f.desc), src: f.photo || '', contain: false, nt: true,
      rows: rows, gsrc: { h: d.h, asof: d.asof + ': ' + ((data && asof) || '2026-12-07'), lines: lines, photo: ph }
    }], 0);
  }
  window.__hitPorts = function (pt) {
    if (!map || !data || !map.getLayer(LYR) || map.getZoom() < 5.2) { return false; }
    var best = null, bd = 26 * 26; /* t709u: comfortable ~52 px tap circle around the smaller anchor */
    data.forEach(function (f) {
      var p = map.project([f.lon, f.lat]), dd = Math.pow(p.x - pt.x, 2) + Math.pow(p.y - 8 - pt.y, 2);
      if (dd < bd) { bd = dd; best = f; }
    });
    if (!best) { if (selId) { selId = null; try { map.getSource(SRC).setData(fc()); } catch (e) {} } return false; }
    open(best);
    return true;
  };

  /* ---- card block ---- */
  function css() {
    if (cssDone) return; cssDone = true;
    var s = document.createElement('style');
    s.textContent =
      '.ewports-sec{margin-top:18px}' +
      '.ewports-h{font-size:12.5px;letter-spacing:1.4px;text-transform:uppercase;color:#7dd3fc;font-weight:800;margin-bottom:2px;padding-left:8px;border-left:3px solid #38bdf8;line-height:1.3}' +
      '.ewports-hs{color:#7a8bab;font-size:11.5px;margin:0 0 6px 11px}' +
      '.ewports-row{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;padding:9px 0;border-top:1px solid rgba(140,175,230,.16)}' +
      '.ewports-b{padding:0;border:none;background:transparent;cursor:pointer;font-family:inherit;color:#a7f3d0;font-size:14px;font-weight:600;text-decoration:underline;text-decoration-color:rgba(167,243,208,.4);text-underline-offset:3px;touch-action:manipulation;text-align:left}' +
      '.ewports-w{color:#a3b3cf;font-size:12.5px;text-align:right;max-width:44%;line-height:1.35;padding-top:1px}';
    document.head.appendChild(s);
  }
  function render(m) {
    if (!m.el || !data) return;
    m.el.innerHTML = '';
    var d = D[L()];
    var sec = document.createElement('div'); sec.className = 'ewports-sec notr';
    var h = document.createElement('div'); h.className = 'ewports-h'; h.textContent = d.sec + ' · ' + data.length; sec.appendChild(h);
    var hs = document.createElement('div'); hs.className = 'ewports-hs';
    var nOd = data.filter(function (f) { return f.oblast === 'odesa'; }).length;
    hs.textContent = d.obl + ' · ' + nOd + (nOd < data.length ? ' ' + d.och : ''); sec.appendChild(hs);
    data.forEach(function (f) {
      var row = document.createElement('div'); row.className = 'ewports-row';
      var b = document.createElement('button'); b.type = 'button'; b.className = 'ewports-b'; b.textContent = tx(f.sn) || tx(f.n);
      b.onclick = function (ev) { ev.stopPropagation(); open(f); };
      var w = document.createElement('div'); w.className = 'ewports-w'; w.textContent = tx(f.w);
      row.appendChild(b); row.appendChild(w); sec.appendChild(row);
    });
    m.el.appendChild(sec);
  }
  function renderAll() { mounts = mounts.filter(function (m) { return m.el && m.el.isConnected; }); mounts.forEach(render); }
  function mount(el) {
    if (!el) return; css();
    var m = null; for (var i = 0; i < mounts.length; i++) if (mounts[i].el === el) m = mounts[i];
    if (!m) { m = { el: el }; mounts.push(m); }
    if (!hooked) { hooked = true; window.addEventListener('ew-lang', function () { renderAll(); relabel(); }); }
    load(function () { render(m); });
  }
  function unmount(el) { mounts = mounts.filter(function (m) { return m.el !== el; }); }
  window.__ewPortsAnim = function () { return { running: anim.running, draws: anim.draws, frame: cur, built: built, reduced: reduce() }; };
  window.__ewPorts = { mount: mount, unmount: unmount, open: function (id) { load(function () { open(find(id)); }); }, ready: function () { return !!data; } };

  function boot() {
    var m = window.__map;
    if (!m || !m.getStyle) return false;
    map = m;
    m.on('moveend', tick); m.on('move', kick); m.on('styledata', function () { if (data && !m.getLayer(LYR)) ensure(); });
    setInterval(tick, 900); tick();
    return true;
  }
  var tries = 0, t = setInterval(function () { if (boot() || ++tries > 200) clearInterval(t); }, 500);
})();
