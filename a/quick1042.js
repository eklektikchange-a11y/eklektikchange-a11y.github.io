/* t1042u: saved places, recent destinations and local Odesa street search. */
(function () {
  'use strict';
  if (window.__ewQuick) return;
  var PK = 'ew_presets_v1', RK = 'ew_recent_v1';
  var streets = null, loading = null, nav = null;
  var mainPanel = null, sheetPanel = null, editor = null;

  function lang() {
    var l = '';
    try { if (window.__ewLang) l = window.__ewLang(); } catch (e) {}
    if (!l) try { l = localStorage.getItem('ew_lang') || ''; } catch (e) {}
    return l === 'uk' || l === 'en' ? l : 'ru';
  }
  var D = {
    home: ['Дом', 'Дім', 'Home'],
    work: ['Работа', 'Робота', 'Work'],
    recent: ['Недавние', 'Нещодавні', 'Recent'],
    clear: ['Очистить', 'Очистити', 'Clear'],
    set: ['Указать', 'Вказати', 'Set'],
    edit: ['Изменить', 'Змінити', 'Edit'],
    gps: ['Моё местоположение', 'Моє місцезнаходження', 'Current location'],
    center: ['Центр карты', 'Центр карти', 'Map center'],
    search: ['Введите улицу или адрес', 'Введіть вулицю або адресу', 'Enter a street or address'],
    close: ['Закрыть', 'Закрити', 'Close'],
    remove: ['Удалить сохранённое место', 'Видалити збережене місце', 'Remove saved place'],
    odesa: ['Одесса', 'Одеса', 'Odesa'],
    was: ['ранее', 'раніше', 'formerly'],
    street: ['Улица · номер дома уточняется онлайн', 'Вулиця · номер будинку уточнюється онлайн', 'Street · house number searched online'],
    point: ['Точка на карте', 'Точка на карті', 'Map point'],
    noGps: ['Геолокация недоступна. Выберите центр карты или найдите адрес.', 'Геолокація недоступна. Виберіть центр карти або знайдіть адресу.', 'Location unavailable. Use the map center or search for an address.'],
    searching: ['Ищем…', 'Шукаємо…', 'Searching…'],
    none: ['Ничего не найдено', 'Нічого не знайдено', 'No results'],
    wait: ['Определяем местоположение…', 'Визначаємо місцезнаходження…', 'Determining location…'],
    saveFail: ['Не удалось сохранить на этом устройстве', 'Не вдалося зберегти на цьому пристрої', 'Could not save on this device']
  };
  function tr(k) { var l = lang(); return D[k][l === 'uk' ? 1 : l === 'en' ? 2 : 0]; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function read(k, fallback) {
    try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? fallback : v; }
    catch (e) { return fallback; }
  }
  function write(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); return true; }
    catch (e) { if (nav) nav.toast(tr('saveFail')); return false; }
  }
  function valid(p) { return p && p.lat != null && p.lon != null && isFinite(+p.lat) && isFinite(+p.lon); }
  function dist(a, b) {
    return Math.hypot((a.lat - b.lat) * 110540, (a.lon - b.lon) * 111320 * Math.cos(a.lat * Math.PI / 180));
  }
  function generic(n) {
    return !n || /^(точка на карте|точка на карті|map point)$/i.test(String(n).trim());
  }
  function presets() {
    var p = read(PK, {});
    if (!p || typeof p !== 'object' || Array.isArray(p)) p = {};
    return { home: valid(p.home) ? p.home : null, work: valid(p.work) ? p.work : null };
  }
  function recent() {
    var a = read(RK, []);
    return Array.isArray(a) ? a.filter(valid).slice(0, 8) : [];
  }
  function clean(p) {
    return { lat: +p.lat, lon: +p.lon, name: String(p.name || tr('point')).slice(0, 160) };
  }
  function record(d) {
    if (!valid(d)) return;
    var p = clean(d); p.ts = Date.now();
    var a = recent().filter(function (o) {
      if (dist(o, p) <= 60) return false;
      if (!generic(o.name) && !generic(p.name) && String(o.name).trim().toLowerCase() === p.name.trim().toLowerCase()) return false;
      return true;
    });
    a.unshift(p);
    write(RK, a.slice(0, 8));
    refresh();
  }
  function renameRecent(d, name) {
    if (!valid(d) || !name) return;
    var a = recent(), changed = false;
    a.forEach(function (o) {
      if (dist(o, d) <= 1 && generic(o.name)) { o.name = String(name).slice(0, 160); changed = true; }
    });
    if (changed) { write(RK, a); refresh(); }
  }
  function savePreset(k, p) {
    if (!valid(p)) return;
    var all = presets();
    all[k] = clean(p);
    write(PK, all);
    refresh();
    if (!p.name || generic(p.name)) {
      var saved = all[k];
      var url = 'https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&addressdetails=1&lat=' + saved.lat + '&lon=' + saved.lon + '&accept-language=' + lang();
      fetch(url).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
        if (!j) return;
        var a = j.address || {}, road = a.road || a.pedestrian || a.footway || '';
        var name = road ? road + (a.house_number ? ', ' + a.house_number : '') : String(j.display_name || '').split(',').slice(0, 2).join(',');
        var now = presets();
        if (name && now[k] && now[k].lat === saved.lat && now[k].lon === saved.lon && now[k].name === saved.name) {
          now[k].name = name; write(PK, now); refresh();
        }
      }).catch(function () {});
    }
  }

  /* Shared Russian/Ukrainian normalization. */
  function fold(s) {
    s = String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    s = s.replace(/[’'\x60ʼ‘]/g, '');
    s = s.replace(/[іїый]/g, 'и').replace(/[єэё]/g, 'е').replace(/ґ/g, 'г')
      .replace(/[ьъ]/g, '').replace(/я/g, 'а').replace(/ю/g, 'у');
    s = s.replace(/[^a-zа-я0-9/]+/g, ' ');
    return s.replace(/\s+/g, ' ').trim();
  }
  var TYPES = /^(вулиця|улица|вул|ул|провулок|переулок|пров|пер|проспект|просп|пр|бульвар|бульв|площа|площадь|пл|street|st|avenue|ave|г|м|одеса|одесса|одессе|одесі|odesa|odessa)$/;
  function tokens(s) {
    return String(s || '').toLowerCase().replace(/пр-т/g, 'пр').split(/[\s,.;]+/).filter(Boolean);
  }
  function house(q) {
    var m = String(q || '').match(/(?:^|[\s,])(\d+[A-Za-zА-Яа-яІіЇїЄєҐґ]?(?:\/\d+[A-Za-zА-Яа-я]?)?)(?=$|[\s,])/);
    return m ? m[1].toLowerCase() : '';
  }
  function queryParts(q) {
    var raw = String(q || '').trim(), hn = house(raw);
    var ts = tokens(raw), out = [];
    var removed = false;
    ts.forEach(function (t) {
      if (TYPES.test(t)) return;
      if (hn && !removed && t === hn) { removed = true; return; }
      var f = fold(t);
      if (f) out.push(f);
    });
    return { tokens: out, hn: hn };
  }
  function key(s) {
    return tokens(s).filter(function (t) { return !TYPES.test(t); }).map(fold).join(' ');
  }
  function load() {
    if (streets) return Promise.resolve(streets);
    if (loading) return loading;
    loading = fetch('a/odesa_streets.json?v=t1042u').then(function (r) {
      if (!r.ok) throw new Error('streets');
      return r.json();
    }).then(function (d) {
      if (!d || !Array.isArray(d.streets)) throw new Error('streets');
      streets = d.streets.map(function (e, i) {
        var names = [e[0], e[3] || e[0], e[4] || ''].filter(Boolean);
        var als = e[5] || [];
        return {
          i: i, uk: e[0], lat: e[1], lon: e[2], ru: e[3] || e[0], en: e[4] || '',
          aliases: als, priority: e[6],
          main: names.map(fold), alt: als.map(fold)
        };
      });
      window.dispatchEvent(new Event('ew-streets-ready'));
      return streets;
    }).catch(function () { loading = null; return []; });
    return loading;
  }
  function matchTokens(text, qs) {
    var best = 0;
    for (var i = 0; i < qs.length; i++) {
      var q = qs[i], at = text.indexOf(q);
      if (at < 0) return -1;
      if (at === 0 || text.charAt(at - 1) === ' ') best += 3;
      else best += 1;
    }
    return best;
  }
  function search(q, limit) {
    q = String(q || '').trim();
    if (q.length < 2) return [];
    if (!streets) { load(); return []; }
    var qp = queryParts(q), qs = qp.tokens;
    if (!qs.length) return [];
    var whole = qs.join(' '), out = [];
    for (var i = 0; i < streets.length; i++) {
      var s = streets[i], best = -1, alias = '', j, m;
      for (j = 0; j < s.main.length; j++) {
        m = matchTokens(s.main[j], qs);
        if (m >= 0) {
          var sc = 30 + m + (key(s.uk) === whole ? 20 : 0);
          if (sc > best) { best = sc; alias = ''; }
        }
      }
      for (j = 0; j < s.alt.length; j++) {
        m = matchTokens(s.alt[j], qs);
        if (m >= 0) {
          var as = 29 + m + (key(s.aliases[j]) === whole ? 20 : 0);
          if (as > best) { best = as; alias = s.aliases[j]; }
        }
      }
      if (best >= 0) {
        best -= s.priority * 1.5;
        best -= Math.min(6, dist(s, { lat: 46.482, lon: 30.723 }) / 3000);
        out.push({ s: s, score: best, alias: alias });
      }
    }
    out.sort(function (a, b) { return b.score - a.score || a.s.i - b.s.i; });
    var l = lang();
    var selected = out.slice(0, limit || 5);
    return selected.map(function (x) {
      var s = x.s, name = l === 'ru' ? s.ru : l === 'en' && s.en ? s.en : s.uk;
      var sub = tr('odesa');
      if (x.alias) sub += ' · ' + tr('was') + ' ' + x.alias;
      if (selected.some(function (o) { return o !== x && o.s.uk === s.uk; })) {
        var km = dist(s, { lat: 46.482, lon: 30.723 }) / 1000;
        sub += ' · ' + km.toFixed(1) + (l === 'en' ? ' km from center' : l === 'uk' ? ' км від центру' : ' км от центра');
      }
      if (qp.hn) sub += ' · ' + tr('street');
      return {
        id: 'od-' + s.i, localOdesa: true, title: name, name: name,
        street: name, canonical: s.uk, aliases: [s.uk, s.ru, s.en].concat(s.aliases).filter(Boolean),
        sub: sub, city: tr('odesa'), lat: s.lat, lon: s.lon,
        hn: '', house: false, requestedHouse: qp.hn, osmType: '', osmId: '', geom: null
      };
    });
  }
  function sameStreet(local, remote) {
    if (!local || !remote) return false;
    var rk = key(remote.street || remote.name || remote.title || '');
    if (!rk) return false;
    var names = local.aliases || [local.name || local.title];
    for (var i = 0; i < names.length; i++) {
      if (key(names[i]) === rk) return dist(local, remote) < 15000;
    }
    return false;
  }
  function remoteQuery(q) {
    var qp = queryParts(q);
    if (!qp.hn || !streets) return '';
    var first = search(q, 1)[0];
    return first ? first.canonical + ', ' + qp.hn + ', Одеса' : '';
  }
  var ICONS = {
    home: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M3.5 11 12 4l8.5 7M5.5 9.5V20h13V9.5M10 20v-6h4v6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    work: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="3.5" y="7" width="17" height="13" rx="2" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M9 7V4.5h6V7M3.5 12.5h17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
    edit: '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="m5 19 1-4L16.5 4.5a2 2 0 0 1 3 3L9 18l-4 1Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
    clock: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 7.5V12l3 2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>'
  };
  function css() {
    if (document.getElementById('ew-quick-css')) return;
    var s = document.createElement('style');
    s.id = 'ew-quick-css';
    s.textContent = [
      '.ewq,.ewq-editor{box-sizing:border-box;color:#f4f7fc;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text",system-ui,sans-serif;text-shadow:0 1px 3px rgba(0,0,0,.7)}',
      '.ewq *,.ewq-editor *{box-sizing:border-box}',
      '.ewq-main{margin-top:6px;padding:10px;border-radius:14px;background:rgba(8,14,26,.82);-webkit-backdrop-filter:blur(14px) saturate(1.3);backdrop-filter:blur(14px) saturate(1.3);border:1px solid rgba(255,255,255,.16);box-shadow:0 10px 28px rgba(0,0,0,.35);max-height:calc(100dvh - 150px);overflow-y:auto;overscroll-behavior:contain}',
      '.ewq-sheet{margin-top:10px;max-height:48vh;overflow-y:auto;overscroll-behavior:contain}',
      '.ewq-chips{display:flex;gap:8px}',
      '.ewq-chip{display:flex;align-items:center;flex:1 1 0;min-width:0;border:1px solid rgba(255,255,255,.17);border-radius:12px;background:linear-gradient(180deg,rgba(255,255,255,.10),rgba(255,255,255,.04));box-shadow:inset 0 1px 0 rgba(255,255,255,.08);overflow:hidden}',
      '.ewq button,.ewq-editor button,.ewq-pinsave button{font-family:inherit;color:inherit;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}',
      '.ewq .ewq-go{display:flex;align-items:center;gap:9px;flex:1;min-width:0;min-height:44px;padding:6px 4px 6px 11px;border:0;background:transparent;text-align:left;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}',
      '.ewq-go>svg{flex:none;color:#a7f3d0}',
      '.ewq-label{display:flex;flex-direction:column;min-width:0;gap:1px}',
      '.ewq-label b{font-size:14px;font-weight:600;line-height:1.2}',
      '.ewq-label small{font-size:11px;color:#b4c1d5;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.3}',
      '.ewq .ewq-edit{display:flex;align-items:center;justify-content:center;flex:none;width:32px;height:40px;padding:0;border:0;background:transparent;color:#aab8cc}',
      '.ewq-head{display:flex;align-items:center;justify-content:space-between;padding:12px 3px 4px;color:#b4c1d5;font-size:12px;font-weight:500}',
      '.ewq .ewq-clear{border:0;background:transparent;padding:3px 4px;color:#aab8cc;font-size:12px}',
      '.ewq .ewq-rec,.ewq-editor .ewq-result{display:flex;align-items:center;gap:10px;width:100%;min-height:42px;padding:9px 4px;border:0;border-top:1px solid rgba(255,255,255,.09);background:transparent;text-align:left;font-size:14px}',
      '.ewq-rec svg{flex:none;color:#9fb0c9}.ewq-rec span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.ewq-backdrop{position:fixed;inset:0;z-index:120;background:rgba(0,0,0,.38);display:flex;align-items:flex-start;justify-content:center;padding:calc(18px + env(safe-area-inset-top,0px)) 10px 10px}',
      '.ewq-editor{width:100%;max-width:440px;max-height:calc(100dvh - 30px);overflow-y:auto;padding:14px;border-radius:20px;background:rgba(9,14,26,.96);-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);border:1px solid rgba(150,180,230,.24);box-shadow:0 18px 50px rgba(0,0,0,.55)}',
      '.ewq-etop{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;font-size:17px;font-weight:600}',
      '.ewq-editor .ewq-x{width:32px;height:32px;border-radius:50%;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.06);font-size:18px;padding:0}',
      '.ewq-actions{display:flex;gap:8px;margin:10px 0}',
      '.ewq-editor .ewq-action,.ewq-pinsave button{flex:1;border:1px solid rgba(255,255,255,.17);border-radius:11px;background:rgba(255,255,255,.07);padding:10px 8px;font-size:13px}',
      '.ewq-ewrap{position:relative}.ewq-editor input{width:100%;height:44px;padding:0 46px 0 12px;border-radius:12px;border:1px solid rgba(140,175,230,.3);background:rgba(255,255,255,.06);color:#fff;font:500 16px system-ui,sans-serif;outline:none}',
      '.ewq-editor .ewq-remove{display:block;margin:8px auto 0;border:0;background:transparent;color:#b4c1d5;font-size:12px;padding:8px}',
      '.ewq-msg{padding:10px 3px;color:#b4c1d5;font-size:13px}',
      '.ewq-editor .ewq-result{flex-direction:column;align-items:flex-start;gap:2px}',
      '.ewq-result small{font-size:12px;color:#aab8cc}',
      '.ewq-pinsave{display:flex;gap:8px;margin-top:10px;padding-top:9px;border-top:1px solid rgba(255,255,255,.12)}',
      '.ewq-pinsave button{display:flex;align-items:center;justify-content:center;gap:6px;padding:7px 8px;color:#e8eef9;font-size:12px}',
      '.ewq-pinsave svg{width:15px;height:15px;color:#a7f3d0}',
      '.ewq-awrap{position:relative}.ewq-awrap>.ewnav-ainp{padding-right:48px}',
      '.ewnav-mic.ewq-amic{position:absolute;right:4px;top:50%;transform:translateY(-50%);margin:0}',
      '.ewnav-mic[hidden]{display:none!important}',
      '.ewnav-mic.on{background:rgba(220,55,65,.78)!important;border-color:rgba(255,150,150,.6)!important}',
      '.ewnav-detour{display:none;align-self:center;align-items:center;justify-content:center;gap:5px;flex:none;height:34px;margin-left:8px;padding:0 11px;border-radius:17px;border:1px solid rgba(255,255,255,.22);background:linear-gradient(180deg,rgba(255,255,255,.13),rgba(255,255,255,.05));box-shadow:inset 0 1px 0 rgba(255,255,255,.10);color:#f4f7fc;font:600 13px -apple-system,BlinkMacSystemFont,system-ui,sans-serif;white-space:nowrap;cursor:pointer;touch-action:manipulation}',
      '.ewnav-detour[disabled]{opacity:.55;cursor:default}',
      '.ewnav-detour svg{width:16px;height:16px;color:#a7f3d0}',
      '@media(orientation:portrait){.ewnav-detour{align-self:center;margin:0 0 5px;height:30px}}',
      '@media(orientation:landscape){.ewnav-detour{order:10;margin:0 0 0 8px}}',
      '@media(orientation:landscape) and (max-height:560px){.ewq-main{max-height:calc(100dvh - 76px)}.ewq-sheet{max-height:42vh}.ewq-backdrop{padding-top:6px}}',
      'body:has(.sp-root) .ewq-backdrop{display:none}'
    ].join('\n');
    document.head.appendChild(s);
  }

  function choose(p, mode) {
    if (!nav || !valid(p)) return;
    nav.choose({ lat: +p.lat, lon: +p.lon, name: p.name || '' }, mode);
  }
  function fill(panel, mode) {
    var ps = presets(), rs = recent();
    var sig = JSON.stringify([ps, rs, lang(), mode]);
    if (panel._sig === sig) { panel._mode = mode; return; }
    panel._sig = sig; panel._mode = mode;
    var h = '<div class="ewq-chips">';
    ['home', 'work'].forEach(function (k) {
      var p = ps[k];
      h += '<div class="ewq-chip"><button type="button" class="ewq-go" data-preset="' + k + '">' + ICONS[k] +
        '<span class="ewq-label"><b>' + esc(tr(k)) + '</b><small>' + esc(p ? p.name : tr('set')) + '</small></span></button>' +
        '<button type="button" class="ewq-edit" data-edit="' + k + '" aria-label="' + esc(tr('edit') + ': ' + tr(k)) + '" title="' + esc(tr('edit')) + '">' + ICONS.edit + '</button></div>';
    });
    h += '</div>';
    if (rs.length) {
      h += '<div class="ewq-head"><span>' + esc(tr('recent')) + '</span><button type="button" class="ewq-clear">' + esc(tr('clear')) + '</button></div>';
      rs.forEach(function (p, i) {
        h += '<button type="button" class="ewq-rec" data-recent="' + i + '">' + ICONS.clock + '<span>' + esc(p.name) + '</span></button>';
      });
    }
    panel.innerHTML = h;
    panel.querySelectorAll('[data-preset]').forEach(function (b) {
      var k = b.getAttribute('data-preset'), tm = null, held = false, x = 0, y = 0;
      function stop() { clearTimeout(tm); tm = null; }
      b.addEventListener('pointerdown', function (e) {
        held = false; x = e.clientX; y = e.clientY; stop();
        tm = setTimeout(function () { held = true; openEditor(k); }, 600);
      });
      b.addEventListener('pointermove', function (e) { if (Math.abs(e.clientX - x) + Math.abs(e.clientY - y) > 12) stop(); });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { b.addEventListener(ev, stop); });
      b.addEventListener('contextmenu', function (e) { e.preventDefault(); stop(); if (!held) { held = true; openEditor(k); } });
      b.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        if (held) { held = false; return; }
        var p = presets()[k];
        if (p) choose(p, panel._mode); else openEditor(k);
      });
    });
    panel.querySelectorAll('[data-edit]').forEach(function (b) {
      b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); openEditor(b.getAttribute('data-edit')); });
    });
    panel.querySelectorAll('[data-recent]').forEach(function (b) {
      b.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        choose(rs[+b.getAttribute('data-recent')], panel._mode);
      });
    });
    var c = panel.querySelector('.ewq-clear');
    if (c) c.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation(); write(RK, []); refresh();
    });
  }
  function makePanel(cls) {
    var p = document.createElement('div');
    p.className = 'ewq notr ' + cls;
    ['pointerdown', 'touchstart', 'click'].forEach(function (ev) {
      p.addEventListener(ev, function (e) { e.stopPropagation(); }, { passive: true });
    });
    return p;
  }
  function refresh() {
    if (!nav) return;
    css();
    var b = document.querySelector('.qs-box');
    if (b) {
      var inp = b.querySelector('input.srch-in') || b.querySelector('input');
      var show = b.style.display !== 'none' && inp && !String(inp.value || '').trim();
      if (!mainPanel) mainPanel = makePanel('ewq-main');
      if (show) {
        fill(mainPanel, 'main');
        if (mainPanel.parentNode !== b) {
          if (b.firstElementChild) b.insertBefore(mainPanel, b.firstElementChild.nextSibling);
          else b.appendChild(mainPanel);
        }
        if (mainPanel.style.display === 'none') mainPanel.style.display = '';
      } else if (mainPanel.style.display !== 'none') mainPanel.style.display = 'none';
    }
    var sh = nav.sheet();
    if (sh && sh.el) {
      if (!sheetPanel) sheetPanel = makePanel('ewq-sheet');
      if (sheetPanel.parentNode !== sh.el) sh.el.insertBefore(sheetPanel, sh.res);
      var visible = sh.el.style.display !== 'none' && !String(sh.input.value || '').trim();
      if (visible) fill(sheetPanel, sh.mode);
      var display = visible ? '' : 'none';
      if (sheetPanel.style.display !== display) sheetPanel.style.display = display;
    }
    var pc = nav.pin();
    if (pc) {
      var row = pc.querySelector('.ewq-pinsave');
      if (!row) {
        row = document.createElement('div');
        row.className = 'ewq-pinsave notr';
        ['home', 'work'].forEach(function (k) {
          var bt = document.createElement('button');
          bt.type = 'button'; bt.setAttribute('data-save', k);
          bt.addEventListener('click', function (e) {
            e.stopPropagation();
            if (pc._dest) { savePreset(k, pc._dest); nav.closePin(); }
          });
          row.appendChild(bt);
        });
        pc.appendChild(row);
      }
      if (row._lang !== lang()) {
        row._lang = lang();
        row.querySelectorAll('button').forEach(function (bt) {
          var k = bt.getAttribute('data-save');
          bt.innerHTML = ICONS[k] + '<span>' + esc(tr(k)) + '</span>';
        });
      }
    }
  }

  function closeEditor() {
    if (!editor) return;
    if (nav && nav.stopMic) nav.stopMic(editor.querySelector('input'));
    clearTimeout(editor._timer);
    editor._gen++;
    editor.remove(); editor = null;
    refresh();
  }
  function openEditor(k) {
    if (editor) closeEditor();
    css();
    var back = document.createElement('div');
    back.className = 'ewq-backdrop notr';
    back._gen = 0;
    var existing = presets()[k];
    back.innerHTML = '<div class="ewq-editor" role="dialog" aria-modal="true" aria-label="' + esc(tr(k)) + '">' +
      '<div class="ewq-etop"><span>' + esc(tr(k)) + '</span><button type="button" class="ewq-x" aria-label="' + esc(tr('close')) + '">×</button></div>' +
      '<div class="ewq-ewrap"><input type="text" autocomplete="off" enterkeyhint="search" placeholder="' + esc(tr('search')) + '"></div>' +
      '<div class="ewq-actions"><button type="button" class="ewq-action" data-a="gps">' + esc(tr('gps')) + '</button><button type="button" class="ewq-action" data-a="center">' + esc(tr('center')) + '</button></div>' +
      '<div class="ewq-results"></div>' +
      (existing ? '<button type="button" class="ewq-remove">' + esc(tr('remove')) + '</button>' : '') + '</div>';
    document.body.appendChild(back);
    editor = back;
    var inp = back.querySelector('input'), res = back.querySelector('.ewq-results');
    ['pointerdown', 'touchstart', 'click', 'keydown'].forEach(function (ev) {
      back.addEventListener(ev, function (e) { e.stopPropagation(); });
    });
    back.addEventListener('click', function (e) { if (e.target === back) closeEditor(); });
    back.querySelector('.ewq-x').addEventListener('click', closeEditor);
    back.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeEditor(); });
    function save(p) { if (editor !== back) return; savePreset(k, p); closeEditor(); }
    back.querySelector('[data-a="center"]').addEventListener('click', function () {
      var c = nav.center(); if (c) save({ lat: c.lat, lon: c.lon, name: '' });
    });
    back.querySelector('[data-a="gps"]').addEventListener('click', function () {
      var p = nav.position();
      if (p) { save({ lat: p.lat, lon: p.lon, name: '' }); return; }
      if (!navigator.geolocation) { res.innerHTML = '<div class="ewq-msg">' + esc(tr('noGps')) + '</div>'; return; }
      res.innerHTML = '<div class="ewq-msg">' + esc(tr('wait')) + '</div>';
      navigator.geolocation.getCurrentPosition(function (c) {
        save({ lat: c.coords.latitude, lon: c.coords.longitude, name: '' });
      }, function () {
        if (editor === back) res.innerHTML = '<div class="ewq-msg">' + esc(tr('noGps')) + '</div>';
      }, { enableHighAccuracy: true, timeout: 8000, maximumAge: 15000 });
    });
    var rm = back.querySelector('.ewq-remove');
    if (rm) rm.addEventListener('click', function () {
      var all = presets(); all[k] = null; write(PK, all); closeEditor();
    });
    function render(list, msg) {
      if (editor !== back) return;
      res.innerHTML = '';
      list.forEach(function (p) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'ewq-result';
        b.innerHTML = '<span>' + esc(p.name) + '</span>' + (p.sub ? '<small>' + esc(p.sub) + '</small>' : '');
        b.addEventListener('click', function () { save(p); });
        res.appendChild(b);
      });
      if (msg) {
        var m = document.createElement('div'); m.className = 'ewq-msg'; m.textContent = msg; res.appendChild(m);
      }
    }
    function run() {
      clearTimeout(back._timer);
      var q = inp.value.trim(), gen = ++back._gen;
      if (q.length < 2) { render(recent(), ''); return; }
      var local = search(q, 5);
      render(local, local.length ? '' : tr('searching'));
      back._timer = setTimeout(function () {
        var rq = remoteQuery(q) || q;
        fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&addressdetails=1&q=' + encodeURIComponent(rq) + '&accept-language=' + lang())
          .then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; })
          .then(function (j) {
            if (editor !== back || gen !== back._gen) return;
            var out = search(q, 5);
            (Array.isArray(j) ? j : []).forEach(function (x) {
              var a = x.address || {}, parts = String(x.display_name || '').split(',').map(function (v) { return v.trim(); });
              var road = a.road || a.pedestrian || '';
              var name = road && a.house_number ? road + ', ' + a.house_number : (x.name || parts[0] || '');
              var p = { lat: +x.lat, lon: +x.lon, name: name, sub: parts.slice(1, 3).join(', ') };
              if (!valid(p)) return;
              if (out.some(function (o) { return (!a.house_number && sameStreet(o, p)) || dist(o, p) < 30; })) return;
              out.push(p);
            });
            render(out.slice(0, 8), out.length ? '' : tr('none'));
          });
      }, 450);
    }
    inp.addEventListener('input', run);
    back._run = run;
    if (nav.addMic) nav.addMic(back.querySelector('.ewq-ewrap'), inp);
    render(recent(), '');
    load();
  }

  var scheduled = 0;
  function schedule() {
    if (scheduled) return;
    scheduled = setTimeout(function () { scheduled = 0; refresh(); }, 60);
  }
  function attach(api) {
    nav = api;
    css();
    document.addEventListener('input', function (e) {
      if (e.target && e.target.matches && e.target.matches('.qs-box input,.ewnav-ainp')) refresh();
    }, true);
    document.addEventListener('focusin', function (e) {
      if (e.target && e.target.matches && e.target.matches('.qs-box input,.ewnav-ainp')) { load(); refresh(); }
    }, true);
    var mo = new MutationObserver(function (records) {
      for (var i = 0; i < records.length; i++) {
        var r = records[i], t = r.target;
        if (t.nodeType !== 1) continue;
        if (t.classList.contains('qs-box') || t.classList.contains('ewnav-asheet') || t.classList.contains('ewnav-pincard')) { schedule(); return; }
        if (r.type === 'childList') {
          for (var j = 0; j < r.addedNodes.length; j++) {
            var n = r.addedNodes[j];
            if (n.nodeType === 1 && (n.classList.contains('qs-box') || (n.querySelector && n.querySelector('.qs-box')))) { schedule(); return; }
          }
        }
      }
    });
    mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class'] });
    window.addEventListener('ew-lang', schedule);
    window.addEventListener('storage', function (e) { if (e.key === PK || e.key === RK) refresh(); });
    refresh();
    setTimeout(load, 1800);
  }
  window.addEventListener('ew-streets-ready', function () {
    if (editor && editor.querySelector('input').value.trim().length >= 2) editor._run();
  });
  window.__ewQuick = {
    load: load, search: search, sameStreet: sameStreet, remoteQuery: remoteQuery,
    record: record, renameRecent: renameRecent, attach: attach, refresh: refresh,
    savePreset: savePreset, presets: presets, recent: recent
  };
})();
