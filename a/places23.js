/* t695u: tappable city-card lists (rail / bus / stadiums) — Odesa first.
   Count opens a list (sticky ← Назад). Tap an item: 1.9s fly, premium 3D marker
   + plain label, photo viewer with description / hours / address; sources behind i. */
(function () {
  'use strict';
  var VER = 't695u', URL = 'a/data/odesa_places.json?v=' + VER;
  var SRC = 'ew-plc-src', LYR = 'ew-plc-sym';
  var COL = { rail: '#fbbf24', bus: '#5eead4', stad: '#34d399' };
  var TITLES = {
    rail: { ru: 'Ж/д вокзалы и станции', uk: 'Залізничні вокзали і станції', en: 'Railway stations' },
    bus: { ru: 'Автовокзалы', uk: 'Автовокзали', en: 'Bus stations' },
    stad: { ru: 'Крупные стадионы', uk: 'Великі стадіони', en: 'Major stadiums' }
  };
  var D = {
    ru: { back: 'Назад', h: 'Источники', asof: 'Данные на', photo: 'Фото', addr: 'Адрес', hours: 'Часы работы', cap: 'Вместимость', ppl: 'зрителей' },
    uk: { back: 'Назад', h: 'Джерела', asof: 'Дані станом на', photo: 'Фото', addr: 'Адреса', hours: 'Години роботи', cap: 'Місткість', ppl: 'глядачів' },
    en: { back: 'Back', h: 'Sources', asof: 'Data as of', photo: 'Photo', addr: 'Address', hours: 'Hours', cap: 'Capacity', ppl: 'spectators' }
  };
  var map = null, data = null, loading = false, kind = null, cityQ = null, selId = null, ov = null;

  function L() {
    var l = 'ru';
    try { if (window.__ewLang) l = window.__ewLang(); } catch (e) {}
    return l === 'uk' || l === 'en' ? l : 'ru';
  }
  function tx(o) { return o ? (o[L()] || o.ru || o.uk || '') : ''; }
  function reduce() {
    try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; }
  }
  function cityItems(q, k) {
    if (!data || !q || !k) return null;
    var c = data.items && data.items[q];
    if (!c || !c[k]) return null;
    return c[k];
  }
  function find(q, k, id) {
    var arr = cityItems(q, k) || [];
    for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i];
    return null;
  }

  /* ---- 3D pin icon ---- */
  function icon(color, on) {
    var s = 72, c = document.createElement('canvas'); c.width = c.height = s;
    var g = c.getContext('2d');
    // ground shadow
    g.save();
    g.translate(36, 62);
    g.scale(1, 0.38);
    g.beginPath(); g.arc(0, 0, on ? 16 : 13, 0, 6.2832);
    g.fillStyle = 'rgba(0,0,0,' + (on ? 0.42 : 0.3) + ')'; g.fill();
    g.restore();
    // teardrop body
    function pinPath() {
      g.beginPath();
      g.moveTo(36, 58);
      g.bezierCurveTo(18, 40, 14, 24, 14, 22);
      g.bezierCurveTo(14, 10.5, 24, 4, 36, 4);
      g.bezierCurveTo(48, 4, 58, 10.5, 58, 22);
      g.bezierCurveTo(58, 24, 54, 40, 36, 58);
      g.closePath();
    }
    pinPath();
    var lg = g.createLinearGradient(22, 4, 54, 58);
    lg.addColorStop(0, '#f8fbff');
    lg.addColorStop(0.22, color);
    lg.addColorStop(0.7, '#0b1220');
    lg.addColorStop(1, '#060a14');
    g.fillStyle = lg; g.fill();
    g.lineWidth = on ? 2.4 : 1.6;
    g.strokeStyle = on ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.45)';
    g.stroke();
    // glossy highlight
    g.beginPath();
    g.ellipse(28, 16, 7, 9, -0.4, 0, 6.2832);
    g.fillStyle = 'rgba(255,255,255,0.28)'; g.fill();
    // inner disc
    g.beginPath(); g.arc(36, 22, 9.2, 0, 6.2832);
    g.fillStyle = 'rgba(8,14,28,0.92)'; g.fill();
    g.lineWidth = 1.4; g.strokeStyle = color; g.stroke();
    g.fillStyle = color; g.strokeStyle = color; g.lineCap = 'round'; g.lineJoin = 'round';
    if (color === COL.rail) {
      // train
      g.lineWidth = 1.6;
      g.strokeRect(30.2, 17.2, 11.6, 8.2);
      g.beginPath(); g.moveTo(30.2, 21); g.lineTo(41.8, 21); g.stroke();
      g.beginPath(); g.arc(33.2, 26.2, 1.35, 0, 6.2832); g.arc(38.8, 26.2, 1.35, 0, 6.2832); g.fill();
    } else if (color === COL.bus) {
      g.lineWidth = 1.6;
      g.strokeRect(29.8, 16.8, 12.4, 9);
      g.fillRect(31, 18.1, 4.2, 3.1); g.fillRect(36.6, 18.1, 4.2, 3.1);
      g.beginPath(); g.arc(33.1, 26.4, 1.3, 0, 6.2832); g.arc(39, 26.4, 1.3, 0, 6.2832); g.fill();
    } else {
      // stadium bowl
      g.lineWidth = 1.5;
      g.beginPath(); g.ellipse(36, 22.2, 8, 4.2, 0, 0, 6.2832); g.stroke();
      g.beginPath(); g.ellipse(36, 23.4, 5.2, 2.5, 0, 0, 6.2832); g.stroke();
    }
    return { width: s, height: s, data: g.getImageData(0, 0, s, s).data };
  }
  function addIcons() {
    if (!map) return;
    ['rail', 'bus', 'stad'].forEach(function (k) {
      ['', '-on'].forEach(function (s) {
        var id = 'ew-plc-' + k + s;
        try { if (map.hasImage(id)) map.removeImage(id); } catch (e) {}
        try { map.addImage(id, icon(COL[k], s === '-on'), { pixelRatio: 2 }); } catch (e) {}
      });
    });
  }
  function fc() {
    var arr = (kind && cityQ) ? (cityItems(cityQ, kind) || []) : [];
    return {
      type: 'FeatureCollection',
      features: arr.map(function (f) {
        var on = f.id === selId;
        return {
          type: 'Feature',
          properties: { id: f.id, ic: 'ew-plc-' + kind + (on ? '-on' : ''), n: tx(f.n), on: on ? 1 : 0 },
          geometry: { type: 'Point', coordinates: [f.lon, f.lat] }
        };
      })
    };
  }
  function ensureLayer() {
    if (!map) return;
    try {
      addIcons();
      if (map.getSource(SRC)) map.getSource(SRC).setData(fc());
      else map.addSource(SRC, { type: 'geojson', data: fc() });
      if (!map.getLayer(LYR)) {
        map.addLayer({
          id: LYR, type: 'symbol', source: SRC,
          layout: {
            'icon-image': ['get', 'ic'], 'icon-allow-overlap': true, 'icon-ignore-placement': true,
            'icon-anchor': 'bottom',
            'icon-size': ['interpolate', ['linear'], ['zoom'], 12, 0.62, 15, 0.9, 17, 1.05],
            'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'viewport', 'text-field': ['get', 'n'], 'text-font': ['Noto Sans Bold'],
            'text-size': 12, 'text-anchor': 'top', 'text-offset': [0, 0.15],
            'text-max-width': 10, 'text-optional': true, 'text-padding': 2,
            'text-allow-overlap': false
          },
          paint: {
            'text-color': '#ffffff',
            'text-halo-color': 'rgba(0,0,0,0.92)',
            'text-halo-width': 1.7, 'text-halo-blur': 0
          }
        });
      } else {
        map.getSource(SRC).setData(fc());
      }
    } catch (e) {}
  }
  function clearMarks() {
    selId = null;
    try {
      if (map && map.getSource(SRC)) map.getSource(SRC).setData({ type: 'FeatureCollection', features: [] });
    } catch (e) {}
  }

  function fly(item) {
    if (!item || item.lat == null || item.lon == null) return;
    var m = map || window.__map;
    if (!m) return;
    try { if (window.__ewOrbCancel) window.__ewOrbCancel(m); } catch (e) {}
    var pad = { top: 90, bottom: 240, left: 24, right: 70 }, red = reduce();
    var opt = { center: [+item.lon, +item.lat], zoom: 16, pitch: 55, essential: true, duration: red ? 0 : 1900, padding: pad };
    try {
      if (red && m.jumpTo) m.jumpTo({ center: opt.center, zoom: opt.zoom, pitch: opt.pitch, padding: pad });
      else m.flyTo(opt);
    } catch (e) {
      try { m.flyTo({ center: opt.center, zoom: 16, essential: true, duration: 1800, padding: pad }); } catch (e2) {}
    }
  }

  function openItem(item) {
    if (!item || !window.__ewO4) return;
    var l = L(), d = D[l], rows = [];
    if (item.addr) rows.push({ k: d.addr, v: tx(item.addr) });
    if (item.hours) rows.push({ k: d.hours, v: tx(item.hours) });
    if (item.cap) rows.push({ k: d.cap, v: String(item.cap).replace(/\B(?=(\d{3})+(?!\d))/g, l === 'en' ? ',' : ' ') + ' ' + d.ppl });
    var lines = (item.src || []).map(function (s) { return { t: s.t, u: s.u }; });
    var ph = '';
    if (item.photo && item.photoCredit) {
      ph = d.photo + ': ' + item.photoCredit.a + ', ' + item.photoCredit.l + ', Wikimedia Commons';
    }
    selId = item.id;
    ensureLayer();
    fly(item);
    window.__ewO4([{
      kicker: tx(TITLES[kind] || {}) + (tx(item.n) ? '' : ''),
      title: tx(item.n),
      sub: tx(item.d) || undefined,
      src: item.photo || '',
      contain: false,
      nt: true,
      rows: rows,
      gsrc: { h: d.h, asof: d.asof + ': ' + ((data && data.asof) || '2026-12-07'), lines: lines, photo: ph }
    }], 0);
  }

  /* ---- list overlay ---- */
  function closeList() {
    if (ov && ov.parentNode) try { ov.parentNode.removeChild(ov); } catch (e) {}
    ov = null;
    kind = null; cityQ = null;
    clearMarks();
    document.removeEventListener('keydown', onEsc);
  }
  function onEsc(e) { if (e.key === 'Escape' && ov) closeList(); }

  function paintList() {
    if (!ov) return;
    var l = L(), d = D[l], arr = cityItems(cityQ, kind) || [];
    var title = tx(TITLES[kind] || {});
    ov.innerHTML = '';
    var wrap = document.createElement('div');
    wrap.style.cssText = 'position:fixed;left:0;right:0;top:0;bottom:0;height:100%;z-index:60;background:#050a18;color:#e8eef9;font-family:inherit;-webkit-text-size-adjust:100%;display:flex;flex-direction:column;box-sizing:border-box;';
    wrap.addEventListener('click', function (e) { e.stopPropagation(); });
    var head = document.createElement('div');
    head.style.cssText = 'flex:0 0 auto;position:sticky;top:0;z-index:2;background:#050a18;padding:calc(10px + env(safe-area-inset-top, 0px)) calc(14px + env(safe-area-inset-right, 0px)) 10px calc(14px + env(safe-area-inset-left, 0px));box-shadow:0 8px 18px rgba(0,0,0,0.55);border-bottom:1px solid rgba(140,175,230,0.16)';
    var inner = document.createElement('div');
    inner.style.cssText = 'max-width:720px;margin:0 auto;display:flex;align-items:center;gap:10px';
    var back = document.createElement('button');
    back.type = 'button';
    back.setAttribute('aria-label', d.back);
    back.style.cssText = 'flex:0 0 auto;display:flex;align-items:center;gap:6px;height:40px;padding:0 14px 0 10px;border-radius:20px;cursor:pointer;color:#e8eef9;font-family:inherit;font-size:15px;font-weight:600;touch-action:manipulation;background:rgba(12,22,44,0.74);border:1px solid rgba(130,170,230,0.2);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px)';
    back.innerHTML = '<span style="font-size:18px;line-height:1">←</span>' + d.back;
    back.addEventListener('click', closeList);
    var h = document.createElement('div');
    h.className = 'notr';
    h.style.cssText = 'flex:1 1 auto;min-width:0;text-align:right;font-size:17px;font-weight:700';
    h.textContent = title;
    inner.appendChild(back); inner.appendChild(h); head.appendChild(inner);
    var body = document.createElement('div');
    body.style.cssText = 'flex:1 1 auto;overflow:auto;-webkit-overflow-scrolling:touch;padding:8px calc(14px + env(safe-area-inset-right, 0px)) calc(24px + env(safe-area-inset-bottom, 0px)) calc(14px + env(safe-area-inset-left, 0px))';
    var list = document.createElement('div');
    list.style.cssText = 'max-width:720px;margin:0 auto';
    arr.forEach(function (it) {
      var row = document.createElement('button');
      row.type = 'button';
      row.className = 'notr';
      row.style.cssText = 'display:flex;justify-content:space-between;align-items:flex-start;gap:12px;width:100%;padding:12px 0;border:none;border-top:1px solid rgba(140,175,230,0.16);background:transparent;cursor:pointer;font-family:inherit;text-align:right;touch-action:manipulation';
      var name = document.createElement('div');
      name.style.cssText = 'flex:1 1 auto;color:#a7f3d0;font-size:15px;font-weight:600;text-decoration:underline;text-decoration-color:rgba(167,243,208,0.4);text-underline-offset:3px;text-align:left';
      name.textContent = tx(it.n);
      var sub = document.createElement('div');
      sub.style.cssText = 'flex:0 1 42%;color:#a3b3cf;font-size:13px;line-height:1.35;text-align:right';
      sub.textContent = it.addr ? tx(it.addr) : (it.cap ? (String(it.cap).replace(/\B(?=(\d{3})+(?!\d))/g, l === 'en' ? ',' : ' ') + ' ' + d.ppl) : '');
      row.appendChild(name); row.appendChild(sub);
      row.addEventListener('click', function () { openItem(it); });
      list.appendChild(row);
    });
    body.appendChild(list);
    wrap.appendChild(head); wrap.appendChild(body);
    ov.appendChild(wrap);
  }

  function openList(q, k) {
    var arr = cityItems(q, k);
    if (!arr || !arr.length) return;
    cityQ = q; kind = k; selId = null;
    if (!ov) {
      ov = document.createElement('div');
      ov.className = 'ew-plc-list';
      document.body.appendChild(ov);
      document.addEventListener('keydown', onEsc);
    }
    paintList();
    ensureLayer();
  }

  window.__hitPlaces = function (pt) {
    if (!map || !kind || !cityQ || !map.getLayer(LYR)) return false;
    var arr = cityItems(cityQ, kind) || [], best = null, bd = 28 * 28;
    arr.forEach(function (f) {
      var p = map.project([f.lon, f.lat]), dd = Math.pow(p.x - pt.x, 2) + Math.pow(p.y - pt.y, 2);
      if (dd < bd) { bd = dd; best = f; }
    });
    if (!best) return false;
    openItem(best);
    return true;
  };

  window.__ewPlaces = {
    count: function (q, k) {
      var a = cityItems(q, k);
      return a ? a.length : 0;
    },
    list: function (q, k) {
      var a = cityItems(q, k);
      return a && a.length ? a : null;
    },
    openList: function (q, k) {
      if (data) openList(q, k);
      else load(function () { openList(q, k); });
    },
    ready: function () { return !!data; }
  };

  function load(cb) {
    if (data) { if (cb) cb(); return; }
    if (loading) { if (cb) { var t = setInterval(function () { if (data) { clearInterval(t); cb(); } }, 80); } return; }
    loading = true;
    fetch(URL).then(function (r) { if (!r.ok) throw new Error('plc'); return r.json(); })
      .then(function (j) {
        data = j || {};
        window.__ewPlacesData = data;
        try { window.dispatchEvent(new Event('ew-lang')); } catch (e) {}
        if (cb) cb();
      })
      .catch(function () { loading = false; });
  }

  function boot() {
    var m = window.__map;
    if (!m || !m.getStyle) return false;
    map = m;
    m.on('styledata', function () { if (kind && cityQ) ensureLayer(); });
    return true;
  }
  var tries = 0, t = setInterval(function () { if (boot() || ++tries > 200) clearInterval(t); }, 500);
  load();
  window.addEventListener('ew-lang', function () { if (ov) paintList(); if (kind && cityQ) ensureLayer(); });
})();
