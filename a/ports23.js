/* t698v: seaports of Odesa Oblast (+ Ochakiv, Mykolaiv Oblast).
   Lazy: a/data/ports.json is fetched when the map is near the region or when a card with the «Порти» block opens.
   Map: 3D pins (zoom >= 5) with plain labels. Card block: tap a port -> fly + pin + photo viewer (window.__ewO4, sticky ← Назад).
   Sources, data years and photo credits live behind the viewer's "i" button. */
(function () {
  'use strict';
  var VER = 't698v', URL = 'a/data/ports.json?v=' + VER;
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

  /* ---- 3D pin with an anchor glyph ---- */
  function icon(on) {
    var s = 72, c = document.createElement('canvas'); c.width = c.height = s;
    var g = c.getContext('2d');
    g.save(); g.translate(36, 62); g.scale(1, 0.38);
    g.beginPath(); g.arc(0, 0, on ? 17 : 13, 0, 6.2832); g.fillStyle = 'rgba(0,0,0,' + (on ? 0.45 : 0.32) + ')'; g.fill(); g.restore();
    g.beginPath();
    g.moveTo(36, 58); g.bezierCurveTo(18, 40, 14, 24, 14, 22); g.bezierCurveTo(14, 10.5, 24, 4, 36, 4);
    g.bezierCurveTo(48, 4, 58, 10.5, 58, 22); g.bezierCurveTo(58, 24, 54, 40, 36, 58); g.closePath();
    var lg = g.createLinearGradient(22, 4, 54, 58);
    lg.addColorStop(0, '#f4fbff'); lg.addColorStop(0.22, BLUE); lg.addColorStop(0.7, '#0a1424'); lg.addColorStop(1, '#050912');
    g.fillStyle = lg; g.fill();
    g.lineWidth = on ? 2.6 : 1.6; g.strokeStyle = on ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.45)'; g.stroke();
    g.beginPath(); g.ellipse(28, 16, 7, 9, -0.4, 0, 6.2832); g.fillStyle = 'rgba(255,255,255,0.28)'; g.fill();
    g.beginPath(); g.arc(36, 22, 9.4, 0, 6.2832); g.fillStyle = 'rgba(8,14,28,0.93)'; g.fill();
    g.lineWidth = 1.4; g.strokeStyle = BLUE; g.stroke();
    // anchor
    g.strokeStyle = '#e8f6ff'; g.fillStyle = '#e8f6ff'; g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = 1.5;
    g.beginPath(); g.arc(36, 17.3, 1.5, 0, 6.2832); g.stroke();
    g.beginPath(); g.moveTo(36, 18.8); g.lineTo(36, 27.2); g.moveTo(32.9, 21.3); g.lineTo(39.1, 21.3); g.stroke();
    g.beginPath(); g.moveTo(31.2, 23.8); g.quadraticCurveTo(32, 27.8, 36, 27.8); g.quadraticCurveTo(40, 27.8, 40.8, 23.8); g.stroke();
    return { width: s, height: s, data: g.getImageData(0, 0, s, s).data };
  }
  function addIcons() {
    ['', '-on'].forEach(function (s) {
      var id = 'ew-port' + s;
      try { if (!map.hasImage(id)) map.addImage(id, icon(s === '-on'), { pixelRatio: 2 }); } catch (e) {}
    });
  }

  /* ---- layer ---- */
  function fc() {
    return {
      type: 'FeatureCollection',
      features: (data || []).map(function (f) {
        var on = f.id === selId;
        return { type: 'Feature', properties: { id: f.id, ic: on ? 'ew-port-on' : 'ew-port', n: tx(f.sn) || tx(f.n), on: on ? 1 : 0 }, geometry: { type: 'Point', coordinates: [f.lon, f.lat] } };
      })
    };
  }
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
            'icon-image': ['get', 'ic'], 'icon-allow-overlap': true, 'icon-ignore-placement': true, 'icon-anchor': 'bottom',
            'icon-size': ['interpolate', ['linear'], ['zoom'], 5, 0.5, 8, 0.66, 12, 0.86, 15, 1],
            'text-field': ['get', 'n'], 'text-font': ['Noto Sans Regular'], 'text-size': 12, 'text-anchor': 'top', 'text-offset': [0, 0.15],
            'text-max-width': 10, 'text-optional': true, 'text-padding': 2, 'text-allow-overlap': false
          },
          paint: {
            'text-color': '#eef6ff', 'text-halo-color': 'rgba(6,12,24,0.92)', 'text-halo-width': 1.5, 'text-halo-blur': 0.3,
            'icon-opacity': ['interpolate', ['linear'], ['zoom'], 5, 0, 5.6, 1],
            'text-opacity': ['interpolate', ['linear'], ['zoom'], 5.4, 0, 6.2, 1]
          }
        });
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
  function tick() { if (!map) return; if (!data) { if (near()) load(); } else { if (!map.getLayer(LYR)) ensure(); relabel(); } }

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
    var best = null, bd = 26 * 26;
    data.forEach(function (f) {
      var p = map.project([f.lon, f.lat]), dd = Math.pow(p.x - pt.x, 2) + Math.pow(p.y - 18 - pt.y, 2);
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
  window.__ewPorts = { mount: mount, unmount: unmount, open: function (id) { load(function () { open(find(id)); }); }, ready: function () { return !!data; } };

  function boot() {
    var m = window.__map;
    if (!m || !m.getStyle) return false;
    map = m;
    m.on('moveend', tick); m.on('styledata', function () { if (data && !m.getLayer(LYR)) ensure(); });
    setInterval(tick, 900); tick();
    return true;
  }
  var tries = 0, t = setInterval(function () { if (boot() || ++tries > 200) clearInterval(t); }, 500);
})();
