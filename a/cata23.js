/* t690y: Odesa catacombs map layer + entrance viewer. Lazy: loaded only from the Odesa city card.
   Data a/data/catacombs.json (fetched on first show). Geometry = schematic zone band + real entrance points (see "i"). */
(function () {
  'use strict';
  var VER = 't1175u', URL_DATA = 'a/data/catacombs.json?v=' + VER;
  var S_ZONE = 'ew-cata-zone', S_PTS = 'ew-cata-pts', S_ZL = 'ew-cata-zl';
  var AMB = '#ffb454', AMB2 = '#ffd9a0', SLATE = '#9fb0cc';
  var map = null, data = null, loading = false, on = false, raf = 0, lang = '', want = null, chip = null, viewer = null, t0 = performance.now();
  var UI = {
    ru: { back: 'Назад', i: 'Источники', src: 'Источники', geom: 'Что показывает геометрия', photo: 'Фото', chip: 'Катакомбы', hide: 'Скрыть катакомбы' },
    uk: { back: 'Назад', i: 'Джерела', src: 'Джерела', geom: 'Що показує геометрія', photo: 'Фото', chip: 'Катакомби', hide: 'Сховати катакомби' },
    en: { back: 'Back', i: 'Sources', src: 'Sources', geom: 'What the geometry shows', photo: 'Photo', chip: 'Catacombs', hide: 'Hide catacombs' }
  };
  function L() { var l = ''; try { l = window.__ewOdLang ? window.__ewOdLang() : document.documentElement.getAttribute('data-lg'); } catch (e) {} return l === 'uk' || l === 'en' ? l : 'ru'; }
  function fam() { try { var e = document.querySelector('.ods-cata') || document.querySelector('.st-k') || document.querySelector('.notr'); var f = e && getComputedStyle(e).fontFamily; if (f) return f; } catch (x) {} return 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif'; }
  function tx(o) { return o ? (o[L()] || o.ru || '') : ''; }
  function reduced() { try { return !!matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  function emit() { try { window.dispatchEvent(new CustomEvent('ew-cata-state', { detail: { on: on } })); } catch (e) {} }

  /* ---------- icons (arched tunnel mouth on a dark disc) ---------- */
  function icon(kind) {
    var s = 72, c = document.createElement('canvas'); c.width = c.height = s; var g = c.getContext('2d'), m = s / 2;
    var open = kind === 'open', ring = open ? AMB : SLATE, R = open ? 28 : 22;
    g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 8; g.shadowOffsetY = 3;
    var gr = g.createRadialGradient(m - 6, m - 8, 3, m, m, R + 2); gr.addColorStop(0, '#1d2c4d'); gr.addColorStop(1, '#0a1226');
    g.beginPath(); g.arc(m, m, R, 0, 6.2832); g.fillStyle = gr; g.fill(); g.shadowColor = 'transparent';
    g.lineWidth = open ? 3 : 2.4; g.strokeStyle = ring; g.globalAlpha = 0.95; g.stroke(); g.globalAlpha = 1;
    g.beginPath(); g.arc(m, m, R - 4, 3.6, 5.5); g.lineWidth = 1.4; g.strokeStyle = 'rgba(255,255,255,0.28)'; g.stroke();
    var k = R / 28; g.save(); g.translate(m, m + 2 * k); g.scale(k, k);
    g.beginPath(); g.moveTo(-12, 12); g.lineTo(-12, -2); g.arc(0, -2, 12, Math.PI, 0); g.lineTo(12, 12); g.closePath();
    g.fillStyle = '#050810'; g.fill(); g.lineWidth = 2.2; g.strokeStyle = open ? AMB2 : '#d3ddef'; g.lineJoin = 'round'; g.stroke();
    g.beginPath(); g.moveTo(-6, 12); g.lineTo(-6, 0); g.arc(0, 0, 6, Math.PI, 0); g.lineTo(6, 12);
    g.lineWidth = 1.4; g.strokeStyle = open ? 'rgba(255,200,120,0.75)' : 'rgba(200,214,238,0.6)'; g.stroke();
    var lg = g.createRadialGradient(0, 4, 0, 0, 4, 7); lg.addColorStop(0, open ? 'rgba(255,190,100,0.9)' : 'rgba(190,205,235,0.55)'); lg.addColorStop(1, 'rgba(255,190,100,0)');
    g.fillStyle = lg; g.fillRect(-8, -3, 16, 16); g.restore();
    return { width: s, height: s, data: g.getImageData(0, 0, s, s).data };
  }
  function addIcons() {
    ['open', 'osm'].forEach(function (k) { var id = 'ew-cata-' + k; try { if (!map.hasImage(id)) map.addImage(id, icon(k), { pixelRatio: 2 }); } catch (e) {} });
  }

  /* ---------- sources ---------- */
  function ptsFC() {
    return { type: 'FeatureCollection', features: (data.items || []).filter(function (f) { return f.k !== 'zone'; }).map(function (f) {
      return { type: 'Feature', properties: { id: f.id, k: f.k, ic: 'ew-cata-' + f.k, n: tx(f.n) }, geometry: { type: 'Point', coordinates: [f.lon, f.lat] } };
    }) };
  }
  function zlFC() {
    var z = (data.items || []).filter(function (f) { return f.k === 'zone'; })[0];
    return { type: 'FeatureCollection', features: z ? [{ type: 'Feature', properties: { id: 'zone', n: tx(z.n) }, geometry: { type: 'Point', coordinates: [z.lon, z.lat] } }] : [] };
  }
  function ensure() {
    if (!map || !data) return;
    addIcons();
    if (map.getSource(S_ZONE)) { map.getSource(S_PTS).setData(ptsFC()); map.getSource(S_ZL).setData(zlFC()); }
    else {
      map.addSource(S_ZONE, { type: 'geojson', data: data.zone });
      map.addSource(S_PTS, { type: 'geojson', data: ptsFC() });
      map.addSource(S_ZL, { type: 'geojson', data: zlFC() });
    }
    var font = ['Noto Sans Bold'];
    if (!map.getLayer('ew-cata-fill')) map.addLayer({ id: 'ew-cata-fill', type: 'fill', source: S_ZONE, paint: { 'fill-color': AMB, 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 8, 0.05, 13, 0.1] } });
    if (!map.getLayer('ew-cata-glow')) map.addLayer({ id: 'ew-cata-glow', type: 'line', source: S_ZONE, layout: { 'line-join': 'round' }, paint: { 'line-color': AMB, 'line-width': 9, 'line-blur': 7, 'line-opacity': 0.22 } });
    if (!map.getLayer('ew-cata-line')) map.addLayer({ id: 'ew-cata-line', type: 'line', source: S_ZONE, layout: { 'line-join': 'round' }, paint: { 'line-color': AMB2, 'line-width': 1.3, 'line-opacity': 0.85, 'line-dasharray': [3, 2.2] } });
    if (!map.getLayer('ew-cata-zl')) map.addLayer({ id: 'ew-cata-zl', type: 'symbol', source: S_ZL, minzoom: 8.5, maxzoom: 14.5, layout: { 'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'viewport', 'text-field': ['get', 'n'], 'text-font': font, 'text-size': 12.5, 'text-letter-spacing': 0.04, 'text-max-width': 11, 'text-allow-overlap': false }, paint: { 'text-color': '#ffffff', 'text-halo-color': 'rgba(0,0,0,0.92)', 'text-halo-width': 1.7, 'text-halo-blur': 0 } });
    if (!map.getLayer('ew-cata-halo')) map.addLayer({ id: 'ew-cata-halo', type: 'circle', source: S_PTS, filter: ['==', ['get', 'k'], 'open'], paint: { 'circle-radius': 18, 'circle-color': 'rgba(255,180,84,0.0)', 'circle-stroke-color': AMB, 'circle-stroke-width': 1.6, 'circle-stroke-opacity': 0.5, 'circle-pitch-alignment': 'map' } });
    var lay = function (id, k, extra) {
      return { id: id, type: 'symbol', source: S_PTS, filter: ['==', ['get', 'k'], k], layout: {
        'icon-image': ['get', 'ic'], 'icon-allow-overlap': true, 'icon-size': ['interpolate', ['linear'], ['zoom'], 8, k === 'open' ? 0.62 : 0.5, 12, k === 'open' ? 0.8 : 0.66, 16, k === 'open' ? 0.95 : 0.8],
        'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'viewport', 'text-field': ['get', 'n'], 'text-font': font, 'text-size': 11.5, 'text-anchor': 'top', 'text-offset': [0, 1.25], 'text-max-width': 9, 'text-optional': true, 'text-padding': 3 },
        paint: Object.assign({ 'text-color': '#ffffff', 'text-halo-color': 'rgba(0,0,0,0.92)', 'text-halo-width': 1.7, 'text-halo-blur': 0 }, extra) };
    };
    if (!map.getLayer('ew-cata-sym2')) map.addLayer(lay('ew-cata-sym2', 'osm', { 'text-opacity': ['interpolate', ['linear'], ['zoom'], 12, 0, 12.8, 1] }));
    if (!map.getLayer('ew-cata-sym')) map.addLayer(lay('ew-cata-sym', 'open', {}));
    lang = L();
  }
  function remove() {
    if (!map) return;
    ['ew-cata-sym', 'ew-cata-sym2', 'ew-cata-halo', 'ew-cata-zl', 'ew-cata-line', 'ew-cata-glow', 'ew-cata-fill'].forEach(function (id) { try { if (map.getLayer(id)) map.removeLayer(id); } catch (e) {} });
    [S_ZONE, S_PTS, S_ZL].forEach(function (id) { try { if (map.getSource(id)) map.removeSource(id); } catch (e) {} });
  }

  /* ---------- subtle pulse (zone glow + entrance halos) ---------- */
  var lastF = 0;
  function frame(now) {
    if (!on) { raf = 0; return; }
    raf = requestAnimationFrame(frame);
    if (document.hidden || now - lastF < 40 || !map) return; lastF = now;
    var t = (now - t0) / 1000, s = 0.5 + 0.5 * Math.sin(t * 1.35);
    try {
      if (map.getLayer('ew-cata-glow')) map.setPaintProperty('ew-cata-glow', 'line-opacity', 0.14 + 0.2 * s);
      if (map.getLayer('ew-cata-halo')) {
        var p = (t * 0.55) % 1;
        map.setPaintProperty('ew-cata-halo', 'circle-radius', 15 + 14 * p);
        map.setPaintProperty('ew-cata-halo', 'circle-stroke-opacity', 0.55 * (1 - p));
      }
      if (lang !== L()) { lang = L(); map.getSource(S_PTS).setData(ptsFC()); map.getSource(S_ZL).setData(zlFC()); drawChip(); }
    } catch (e) {}
  }
  function startAnim() { if (reduced()) { try { map.setPaintProperty('ew-cata-glow', 'line-opacity', 0.3); map.setPaintProperty('ew-cata-halo', 'circle-radius', 20); } catch (e) {} } if (!raf) raf = requestAnimationFrame(frame); }

  /* ---------- chip (hide control while layer is on) ---------- */
  function drawChip() {
    if (!on) { if (chip) { chip.remove(); chip = null; } return; }
    var u = UI[L()];
    if (!chip) {
      chip = document.createElement('button'); chip.className = 'notr ew-cata-chip'; chip.type = 'button';
      chip.style.cssText = 'position:fixed;left:calc(12px + env(safe-area-inset-left,0px));top:calc(12px + env(safe-area-inset-top,0px));z-index:30;display:flex;align-items:center;gap:8px;height:36px;padding:0 12px 0 14px;border-radius:18px;border:1px solid rgba(255,180,84,0.45);background:rgba(12,22,44,0.78);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);color:#ffe3b8;font-size:13.5px;font-weight:600;line-height:1;cursor:pointer;touch-action:manipulation;box-shadow:0 6px 18px rgba(0,0,0,0.35)';
      chip.style.fontFamily = fam();
      chip.addEventListener('click', function (e) { e.stopPropagation(); hide(); });
      document.body.appendChild(chip);
    }
    chip.setAttribute('aria-label', u.hide);
    chip.innerHTML = '<span style="width:8px;height:8px;border-radius:4px;background:' + AMB + ';box-shadow:0 0 8px ' + AMB + '"></span><span>' + u.chip + '</span><span style="opacity:.75;font-size:15px;margin-left:2px">✕</span>';
  }

  /* ---------- show / hide ---------- */
  function sheetPad() { try { var h = window.__sheetH && window.__sheetH(); return h && h.open ? Math.min(h.h || 0, 520) : 0; } catch (e) { return 0; } }
  function fly() {
    try {
      var b = null; (data.items || []).forEach(function (f) { if (f.id === 'osm-e') return; if (!b) b = [[f.lon, f.lat], [f.lon, f.lat]]; b[0][0] = Math.min(b[0][0], f.lon); b[0][1] = Math.min(b[0][1], f.lat); b[1][0] = Math.max(b[1][0], f.lon); b[1][1] = Math.max(b[1][1], f.lat); });
      (data.zone.geometry.coordinates[0] || []).forEach(function (c) { b[0][0] = Math.min(b[0][0], c[0]); b[0][1] = Math.min(b[0][1], c[1]); b[1][0] = Math.max(b[1][0], c[0]); b[1][1] = Math.max(b[1][1], c[1]); });
      map.fitBounds(b, { padding: { top: 70, left: 28, right: 64, bottom: sheetPad() + 28 }, maxZoom: 12.2, duration: reduced() ? 0 : 1700, pitch: 0, bearing: 0, essential: true });
    } catch (e) {}
  }
  function load(cb) {
    if (data) return cb();
    if (loading) { want = cb; return; }
    loading = true;
    fetch(URL_DATA).then(function (r) { if (!r.ok) throw new Error('cata'); return r.json(); })
      .then(function (j) { data = j; window.__ewCataData = j; loading = false; cb(); if (want) { var w = want; want = null; w(); } })
      .catch(function () { loading = false; });
  }
  function show() {
    if (!map) map = window.__map; if (!map) return;
    load(function () {
      try { var sh = window.__sheetH && window.__sheetH(); if (sh && sh.full && window.__sheetPeek) window.__sheetPeek(); } catch (e0) {}
      on = true; try { ensure(); } catch (e) { try { console.warn('cata ensure', e && e.message); } catch (e2) {} } startAnim(); drawChip(); setTimeout(fly, 380); emit();
    });
  }
  function hide() { on = false; remove(); drawChip(); closeViewer(); emit(); }
  function toggle() { if (on) hide(); else show(); }
  map = window.__map || null;
  // keep the layer across style reloads
  setInterval(function () { try { if (on && map && data && !map.getLayer('ew-cata-sym')) ensure(); } catch (e) {} }, 1500);

  /* ---------- hit test ---------- */
  window.__hitCata = function (pt) {
    if (!on || !map || !data || !map.getLayer('ew-cata-sym')) return false;
    var hits = [], z = [];
    try { hits = map.queryRenderedFeatures([[pt.x - 22, pt.y - 22], [pt.x + 22, pt.y + 22]], { layers: ['ew-cata-sym', 'ew-cata-sym2'] }) || []; } catch (e) {}
    if (!hits.length) { try { z = map.queryRenderedFeatures([[pt.x - 16, pt.y - 10], [pt.x + 16, pt.y + 10]], { layers: ['ew-cata-zl'] }) || []; } catch (e) {} if (z.length) { openItem('zone'); return true; } return false; }
    var best = hits[0], bd = 1e9;
    hits.forEach(function (h) { var p = map.project(h.geometry.coordinates), d = Math.pow(p.x - pt.x, 2) + Math.pow(p.y - pt.y, 2); if (d < bd) { bd = d; best = h; } });
    openItem(best.properties.id); return true;
  };

  /* ---------- viewer ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function closeViewer() { if (viewer) { try { document.removeEventListener('keydown', viewer.key); } catch (e) {} viewer.el.remove(); viewer = null; } }
  function find(id) { var a = (data && data.items) || []; for (var i = 0; i < a.length; i++) if (a[i].id === id) return a[i]; return null; }
  function openItem(id) {
    var run = function () {
      var f = find(id); if (!f) return; closeViewer();
      var u = UI[L()], el = document.createElement('div'), showI = false;
      el.className = 'pv-view notr ew-cata-view';
      el.style.cssText = 'position:fixed;left:0;right:0;top:0;bottom:0;height:100%;z-index:61;background:#050a18;color:#e8eef9;display:flex;flex-direction:column;box-sizing:border-box;-webkit-text-size-adjust:100%';
      el.style.fontFamily = fam();
      function html() {
        var l = L(); u = UI[l];
        var rows = (f.rows || []).map(function (r) { return '<div style="display:flex;gap:14px;padding:9px 0;border-bottom:1px solid rgba(140,175,230,0.16);font-size:14px;line-height:1.4"><div style="flex:0 0 38%;color:#a3b3cf">' + esc(tx(r.k)) + '</div><div style="flex:1 1 0;min-width:0;text-align:right;overflow-wrap:anywhere;color:#e8eef9">' + esc(tx(r.v)) + '</div></div>'; }).join('');
        var srcs = (f.k === 'osm' ? [] : (f.src || [])).map(function (s) { return '<div style="margin-top:7px">' + esc(tx(s)) + '</div>'; }).join('');
        var ph = f.ph ? '<div style="margin-top:7px">' + esc(u.photo + ': ' + f.ph.a + ', ' + f.ph.l + ', Wikimedia Commons — ' + f.ph.file) + '</div>' : '';
        var geom = f.k === 'zone' && data.geom ? '<div style="margin-top:10px;color:#e8eef9;font-weight:600">' + esc(u.geom) + '</div><div style="margin-top:4px">' + esc(data.geom[l] || data.geom.ru) + '</div>' : '';
        var panel = showI ? '<div class="ew-cata-src" style="padding:12px 14px;border-radius:12px;background:rgba(255,255,255,0.04);border:1px solid rgba(140,175,230,0.16);font-size:13px;line-height:1.5;color:#a3b3cf"><div style="color:#e8eef9;font-weight:700;font-size:14px">' + esc(u.src) + '</div>' + srcs + ph + geom + '</div>' : '';
        var img = f.ph ? '<img class="pv-img" src="' + esc(f.ph.src + '?v=' + VER) + '" alt="" decoding="async" style="display:block;width:100%;height:auto;max-height:62svh;object-fit:cover;border-radius:12px;background:#0d1a33">' : '';
        el.innerHTML =
          '<div class="pv-head" style="flex:0 0 auto;position:sticky;top:0;z-index:2;background:#050a18;padding:calc(10px + env(safe-area-inset-top,0px)) calc(14px + env(safe-area-inset-right,0px)) 10px calc(14px + env(safe-area-inset-left,0px));box-shadow:0 8px 18px rgba(0,0,0,0.55);border-bottom:1px solid rgba(140,175,230,0.16)"><div style="max-width:720px;margin:0 auto;display:flex;align-items:center;gap:10px">' +
          '<button class="pv-back" aria-label="' + esc(u.back) + '" style="flex:0 0 auto;display:flex;align-items:center;gap:6px;height:40px;padding:0 14px 0 10px;border-radius:20px;cursor:pointer;color:#e8eef9;font-family:inherit;font-size:15px;font-weight:600;touch-action:manipulation;background:rgba(12,22,44,0.74);border:1px solid rgba(130,170,230,0.2)"><span style="font-size:18px;line-height:1">←</span>' + esc(u.back) + '</button>' +
          (f.k === 'osm' ? '' : '<button class="pv-i notr" aria-label="i" aria-pressed="' + showI + '" style="flex:0 0 auto;margin-left:auto;width:40px;height:40px;padding:0;border-radius:20px;cursor:pointer;color:' + (showI ? '#ffd9a0' : '#e8eef9') + ';font-family:Georgia,serif;font-style:italic;font-size:19px;font-weight:700;touch-action:manipulation;background:rgba(12,22,44,0.74);border:1px solid ' + (showI ? 'rgba(255,180,84,0.6)' : 'rgba(130,170,230,0.2)') + '">i</button>') + '</div></div>' +
          '<div class="ew-cata-sc" style="flex:1 1 auto;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:16px calc(16px + env(safe-area-inset-right,0px)) calc(24px + env(safe-area-inset-bottom,0px)) calc(16px + env(safe-area-inset-left,0px))"><div style="max-width:720px;margin:0 auto;display:flex;flex-direction:column;gap:12px;width:100%;box-sizing:border-box">' +
          img +
          '<div style="color:#ffb454;font-size:14px;font-weight:600;line-height:1.4;margin-top:2px">' + esc(tx(f.kick)) + '</div>' +
          '<div style="font-size:19px;font-weight:700;line-height:1.3">' + esc(tx(f.n)) + '</div>' +
          '<div style="color:#a3b3cf;font-size:14px;line-height:1.55">' + esc(tx(f.sub)) + '</div>' +
          (rows ? '<div class="ew-cata-rows" style="display:flex;flex-direction:column;margin-top:4px;border-top:1px solid rgba(140,175,230,0.16)">' + rows + '</div>' : '') +
          panel + '</div></div>';
        el.querySelector('.pv-back').onclick = closeViewer;
        var ib=el.querySelector('.pv-i'); if(ib) ib.onclick = function () { showI = !showI; var sc = el.querySelector('.ew-cata-sc').scrollTop; html(); el.querySelector('.ew-cata-sc').scrollTop = sc; if (showI) { var p = el.querySelector('.ew-cata-src'); if (p && p.scrollIntoView) p.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } };
      }
      html();
      el.addEventListener('click', function (e) { e.stopPropagation(); });
      var sy = null;
      el.addEventListener('touchstart', function (e) { var sc = el.querySelector('.ew-cata-sc'); var t = e.touches && e.touches[0]; sy = t && sc && sc.scrollTop <= 0 ? [t.clientX, t.clientY] : null; }, { passive: true });
      el.addEventListener('touchend', function (e) { var m = sy; sy = null; var r = e.changedTouches && e.changedTouches[0]; if (!m || !r) return; var dx = r.clientX - m[0], dy = r.clientY - m[1]; if (dy > 90 && Math.abs(dy) > Math.abs(dx) * 1.5) closeViewer(); }, { passive: true });
      var key = function (e) { if (e.key === 'Escape') closeViewer(); }; document.addEventListener('keydown', key);
      document.body.appendChild(el); viewer = { el: el, key: key };
    };
    load(run);
  }

  window.__ewCata = { show: show, hide: hide, toggle: toggle, isOn: function () { return on; }, open: openItem };
  if (window.__ewCataPending) { var a = window.__ewCataPending; window.__ewCataPending = null; if (a === 'toggle') toggle(); else if (a === 'show') show(); else if (a && a.open) openItem(a.open); }
})();
