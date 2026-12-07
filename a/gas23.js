/* t689u: offshore gas & gas-condensate fields of the Black Sea and Azov Sea.
   Lazy: the JSON (a/data/gasfields.json) is fetched only once the map is near the region.
   Markers = subtle platform glyph on a dark disc with a status ring; plain labels in the selected language.
   Tap -> the usual photo viewer (window.__ewO4) with rows; sources/as-of dates live behind the viewer's "i" button. */
(function () {
  'use strict';
  var VER = 't689u', URL = 'a/data/gasfields.json?v=' + VER;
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

  /* ---- icon: discreet platform glyph, drawn once per status colour ---- */
  function icon(color) {
    var s = 56, c = document.createElement('canvas'); c.width = c.height = s;
    var g = c.getContext('2d');
    g.beginPath(); g.arc(28, 28, 25, 0, 6.2832); g.fillStyle = 'rgba(8,16,34,0.82)'; g.fill();
    g.lineWidth = 2.4; g.strokeStyle = color; g.globalAlpha = 0.95; g.stroke(); g.globalAlpha = 1;
    g.strokeStyle = 'rgba(236,243,255,0.96)'; g.fillStyle = 'rgba(236,243,255,0.96)';
    g.lineCap = 'round'; g.lineJoin = 'round';
    // derrick (small lattice tower)
    g.lineWidth = 1.7;
    g.beginPath(); g.moveTo(21, 31); g.lineTo(25.5, 14); g.lineTo(30, 31); g.stroke();
    g.beginPath(); g.moveTo(22.8, 25); g.lineTo(28.2, 25); g.moveTo(24, 20); g.lineTo(27, 20); g.stroke();
    // flare boom
    g.beginPath(); g.moveTo(34, 31); g.lineTo(38.5, 19); g.stroke();
    // deck
    g.fillRect(14, 31, 28, 3.4);
    // legs
    g.lineWidth = 2;
    g.beginPath(); g.moveTo(18, 34.4); g.lineTo(16.5, 43); g.moveTo(28, 34.4); g.lineTo(28, 43); g.moveTo(38, 34.4); g.lineTo(39.5, 43); g.stroke();
    // waterline
    g.lineWidth = 1.5; g.globalAlpha = 0.65;
    g.beginPath(); g.moveTo(12, 43.5); g.quadraticCurveTo(20, 41.5, 28, 43.5); g.quadraticCurveTo(36, 45.5, 44, 43.5); g.stroke();
    return { width: s, height: s, data: g.getImageData(0, 0, s, s).data };
  }
  function addIcons() {
    ['op', 'dev', 'occ', 'off'].forEach(function (k) {
      var id = 'ew-gas-' + k;
      try { if (!map.hasImage(id)) map.addImage(id, icon(COL[k]), { pixelRatio: 2 }); } catch (e) {}
    });
  }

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
            'icon-size': ['interpolate', ['linear'], ['zoom'], 3.6, 0.5, 6, 0.72, 9, 0.9],
            'text-field': ['get', 'n'], 'text-font': ['Noto Sans Regular'], 'text-size': 11.5,
            'text-anchor': 'top', 'text-offset': [0, 1.15], 'text-max-width': 9, 'text-optional': true, 'text-padding': 3
          },
          paint: {
            'text-color': '#dbe8ff', 'text-halo-color': 'rgba(6,14,30,0.9)', 'text-halo-width': 1.4, 'text-halo-blur': 0.4,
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
  function tick() { if (!map) return; if (!data) { if (near()) load(); } else { if (!map.getLayer(LYR)) ensure(); relabel(); } }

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
      rows: rows, gsrc: { h: d.h, asof: d.asof + ': ' + f.asof, lines: lines, photo: ph }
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
    m.on('moveend', tick); m.on('styledata', function () { if (data && !m.getLayer(LYR)) ensure(); });
    setInterval(tick, 900);
    tick();
    return true;
  }
  var tries = 0, t = setInterval(function () { if (boot() || ++tries > 200) clearInterval(t); }, 500);
})();
