/* t701w: user location, routing, speedometer.
   watchPosition (high accuracy). Pulsing dot + accuracy circle + heading cone.
   «Моє місце» recentres. Route from POI / pin sheet / port viewer / search results
   and from a long-press pin. OSRM driving. Speedometer only while a route is active. */
(function () {
  'use strict';
  if (window.__ewNav) return;

  var T = {
    uk: {
      me: 'Моє місце', route: 'Маршрут', cancel: 'Скасувати',
      denied: 'Геолокацію вимкнено. Дозвольте доступ до місця в налаштуваннях браузера, щоб бачити себе на карті й прокладати маршрут.',
      unavail: 'Не вдалося визначити місце. Перевірте, чи ввімкнена геолокація.',
      need: 'Щоб прокласти маршрут, потрібне ваше місце. Увімкніть геолокацію і спробуйте ще раз.',
      wait: 'Визначаємо місце…', routing: 'Будуємо маршрут…',
      fail: 'Не вдалося прокласти маршрут. Спробуйте ще раз.',
      off: 'З’їхали з маршруту — перебудовуємо…',
      km: 'км', m: 'м', min: 'хв', h: 'год', kmh: 'км/год',
      pin: 'Точка на карті', drive: 'Авто'
    },
    ru: {
      me: 'Моё место', route: 'Маршрут', cancel: 'Отменить',
      denied: 'Геолокация выключена. Разрешите доступ к местоположению в настройках браузера, чтобы видеть себя на карте и прокладывать маршрут.',
      unavail: 'Не удалось определить место. Проверьте, включена ли геолокация.',
      need: 'Чтобы проложить маршрут, нужно ваше место. Включите геолокацию и попробуйте ещё раз.',
      wait: 'Определяем место…', routing: 'Строим маршрут…',
      fail: 'Не удалось проложить маршрут. Попробуйте ещё раз.',
      off: 'Съехали с маршрута — перестраиваем…',
      km: 'км', m: 'м', min: 'мин', h: 'ч', kmh: 'км/ч',
      pin: 'Точка на карте', drive: 'Авто'
    },
    en: {
      me: 'My location', route: 'Route', cancel: 'Cancel',
      denied: 'Location is off. Allow location access in the browser settings to see yourself on the map and plan a route.',
      unavail: 'Could not find your location. Check that location services are on.',
      need: 'A route needs your location. Turn on location and try again.',
      wait: 'Finding your location…', routing: 'Building the route…',
      fail: 'Could not build the route. Try again.',
      off: 'Off route — recalculating…',
      km: 'km', m: 'm', min: 'min', h: 'h', kmh: 'km/h',
      pin: 'Point on the map', drive: 'Driving'
    }
  };

  function L() {
    var l = 'ru';
    try { if (window.__ewLang) l = window.__ewLang(); } catch (e) {}
    return l === 'uk' || l === 'en' ? l : 'ru';
  }
  function t(k) { return T[L()][k]; }
  function reduce() {
    try { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; }
  }

  var map = null;
  var watchId = null;
  var pos = null;          // {lat, lon, acc, heading, speed, t}
  var prevPos = null;
  var denied = false;
  var wantCenter = false;
  var pendingRoute = null; // destination waiting for a fix

  var routeOn = false;
  var dest = null;         // {lat, lon, name}
  var routeCoords = null;  // [[lon,lat],...]
  var routeDist = 0, routeDur = 0;
  var rerouteAt = 0;
  var offSince = 0;
  var routing = false;

  var speedKmh = 0;
  var ui = {};

  var SRC_ACC = 'ew-nav-acc', LYR_ACC = 'ew-nav-acc-fill', LYR_ACC_LINE = 'ew-nav-acc-line';
  var SRC_RT = 'ew-nav-route', LYR_RT_CASE = 'ew-nav-route-case', LYR_RT = 'ew-nav-route-line';

  /* t718u: no location messages while the splash (.sp-root) is on screen. */
  function splashOn() {
    try { return !!document.querySelector('.sp-root'); } catch (e) { return false; }
  }

  function toast(msg) {
    if (splashOn()) return;
    var el = ui.toast;
    if (!el) {
      el = document.createElement('div');
      el.className = 'ewnav-toast notr';
      document.body.appendChild(el);
      ui.toast = el;
    }
    el.textContent = msg;
    el.style.display = 'block';
    clearTimeout(el._tm);
    el._tm = setTimeout(function () { el.style.display = 'none'; }, 5200);
  }

  function fmtDist(m) {
    if (m == null || !isFinite(m)) return '';
    if (m < 1000) return Math.round(m) + ' ' + t('m');
    var km = m / 1000;
    var s = km >= 10 ? String(Math.round(km)) : km.toFixed(1);
    if (L() !== 'en') s = s.replace('.', ',');
    return s + ' ' + t('km');
  }
  function fmtDur(sec) {
    if (sec == null || !isFinite(sec)) return '';
    var m = Math.max(1, Math.round(sec / 60));
    if (m < 60) return m + ' ' + t('min');
    var h = Math.floor(m / 60), mm = m % 60;
    return h + ' ' + t('h') + (mm ? ' ' + mm + ' ' + t('min') : '');
  }

  function hav(a, b) {
    var R = 6371000, dLat = (b.lat - a.lat) * Math.PI / 180, dLon = (b.lon - a.lon) * Math.PI / 180;
    var la1 = a.lat * Math.PI / 180, la2 = b.lat * Math.PI / 180;
    var s = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(la1) * Math.cos(la2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
  }
  function bearing(a, b) {
    var la1 = a.lat * Math.PI / 180, la2 = b.lat * Math.PI / 180, dLon = (b.lon - a.lon) * Math.PI / 180;
    var y = Math.sin(dLon) * Math.cos(la2);
    var x = Math.cos(la1) * Math.sin(la2) - Math.sin(la1) * Math.cos(la2) * Math.cos(dLon);
    return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
  }

  /* distance from point to route, metres, and nearest index */
  function distToRoute(p, coords) {
    if (!coords || coords.length < 2) return 1e9;
    var best = 1e9;
    var kx = 111320 * Math.cos(p.lat * Math.PI / 180), ky = 110540;
    for (var i = 1; i < coords.length; i++) {
      var ax = (coords[i - 1][0] - p.lon) * kx, ay = (coords[i - 1][1] - p.lat) * ky;
      var bx = (coords[i][0] - p.lon) * kx, by = (coords[i][1] - p.lat) * ky;
      var dx = bx - ax, dy = by - ay;
      var len2 = dx * dx + dy * dy;
      var u = len2 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len2)) : 0;
      var qx = ax + u * dx, qy = ay + u * dy;
      var d = Math.sqrt(qx * qx + qy * qy);
      if (d < best) best = d;
    }
    return best;
  }

  function circlePoly(lon, lat, radiusM, n) {
    n = n || 64;
    var coords = [], kx = 111320 * Math.cos(lat * Math.PI / 180), ky = 110540;
    for (var i = 0; i <= n; i++) {
      var a = i / n * Math.PI * 2;
      coords.push([lon + Math.cos(a) * radiusM / kx, lat + Math.sin(a) * radiusM / ky]);
    }
    return { type: 'Feature', geometry: { type: 'Polygon', coordinates: [coords] }, properties: {} };
  }

  function ensureAcc() {
    if (!map || !pos) return;
    var r = Math.max(8, Math.min(pos.acc || 30, 400));
    var data = { type: 'FeatureCollection', features: [circlePoly(pos.lon, pos.lat, r)] };
    try {
      if (map.getSource(SRC_ACC)) map.getSource(SRC_ACC).setData(data);
      else map.addSource(SRC_ACC, { type: 'geojson', data: data });
      if (!map.getLayer(LYR_ACC)) {
        map.addLayer({
          id: LYR_ACC, type: 'fill', source: SRC_ACC,
          paint: { 'fill-color': '#3b82f6', 'fill-opacity': 0.16 }
        });
      }
      if (!map.getLayer(LYR_ACC_LINE)) {
        map.addLayer({
          id: LYR_ACC_LINE, type: 'line', source: SRC_ACC,
          paint: { 'line-color': '#60a5fa', 'line-opacity': 0.55, 'line-width': 1.2 }
        });
      }
    } catch (e) {}
  }

  function ensureRouteLayer() {
    if (!map) return;
    var data = routeCoords ? {
      type: 'FeatureCollection',
      features: [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: routeCoords } }]
    } : { type: 'FeatureCollection', features: [] };
    try {
      if (map.getSource(SRC_RT)) map.getSource(SRC_RT).setData(data);
      else map.addSource(SRC_RT, { type: 'geojson', data: data });
      if (!map.getLayer(LYR_RT_CASE)) {
        map.addLayer({
          id: LYR_RT_CASE, type: 'line', source: SRC_RT,
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: { 'line-color': '#0b3b66', 'line-width': 9, 'line-opacity': 0.9 }
        });
      }
      if (!map.getLayer(LYR_RT)) {
        map.addLayer({
          id: LYR_RT, type: 'line', source: SRC_RT,
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: { 'line-color': '#38bdf8', 'line-width': 5, 'line-opacity': 0.98 }
        });
      }
    } catch (e) {}
  }

  function ensureDot() {
    if (ui.dot) return;
    var d = document.createElement('div');
    d.className = 'ewnav-dot notr';
    d.innerHTML = '<div class="ewnav-cone"></div><div class="ewnav-pulse"></div><div class="ewnav-core"></div>';
    d.style.display = 'none';
    var host = map && map.getContainer ? map.getContainer() : document.body;
    host.appendChild(d);
    ui.dot = d;
    ui.cone = d.querySelector('.ewnav-cone');
  }

  function placeDot() {
    if (!map || !pos || !ui.dot) return;
    var p;
    try { p = map.project([pos.lon, pos.lat]); } catch (e) { return; }
    ui.dot.style.display = 'block';
    ui.dot.style.transform = 'translate(' + p.x + 'px,' + p.y + 'px)';
    var hdg = pos.heading;
    if (hdg == null || !isFinite(hdg)) {
      ui.cone.style.display = 'none';
    } else {
      ui.cone.style.display = 'block';
      var brg = 0;
      try { brg = map.getBearing(); } catch (e) {}
      ui.cone.style.transform = 'translate(-50%, -100%) rotate(' + (hdg - brg) + 'deg)';
    }
  }

  function onFix(c) {
    var now = Date.now();
    var next = {
      lat: c.coords.latitude,
      lon: c.coords.longitude,
      acc: c.coords.accuracy,
      heading: (c.coords.heading != null && isFinite(c.coords.heading) && c.coords.heading >= 0) ? c.coords.heading : null,
      speed: (c.coords.speed != null && isFinite(c.coords.speed) && c.coords.speed >= 0) ? c.coords.speed : null,
      t: now
    };
    if (next.heading == null && prevPos) {
      var moved = hav(prevPos, next);
      if (moved > 4) next.heading = bearing(prevPos, next);
      else next.heading = prevPos.heading;
    }
    // speed km/h
    var kmh = null;
    if (next.speed != null) kmh = next.speed * 3.6;
    else if (prevPos) {
      var dt = (now - prevPos.t) / 1000;
      if (dt > 0.4 && dt < 30) kmh = hav(prevPos, next) / dt * 3.6;
    }
    if (kmh != null && isFinite(kmh)) {
      if (kmh < 1.2) kmh = 0;
      speedKmh = speedKmh * 0.35 + kmh * 0.65;
    }
    prevPos = next;
    pos = next;
    denied = false;
    ensureDot();
    ensureAcc();
    placeDot();
    if (wantCenter) { wantCenter = false; recenter(true); }
    if (pendingRoute) {
      var d = pendingRoute; pendingRoute = null;
      startRoute(d);
    }
    if (routeOn) {
      updateSpeedo();
      checkOffRoute();
      updateRemain();
    }
  }

  /* t718u: iOS (Safari and Home Screen apps) often answers the automatic request made on
     load, without a user tap, with PERMISSION_DENIED and shows no prompt. watchPosition then
     never delivers anything again, but the old code kept that watch id, so «Моє місце» never
     started a new request from the user's tap. Now a denied/failed watch is released, and the
     next tap on «Моє місце» (a real user gesture) starts a fresh request. */
  var OPTS = { enableHighAccuracy: true, maximumAge: 2000, timeout: 20000 };
  var quiet = false;       // current watch was started on load / resume, not by the user
  var asked = false;       // the user tapped «Моє місце» or asked for a route at least once
  var watchGen = 0;
  var lastFixAt = 0;

  function releaseWatch() {
    if (watchId != null) {
      try { navigator.geolocation.clearWatch(watchId); } catch (e) {}
      watchId = null;
    }
    watchGen++;
  }

  function onQuietErr(err) {
    if (err && err.code === 1) { denied = true; releaseWatch(); return; }
    // timeout / unavailable on the quiet watch: keep it only if we already have a fix
    if (!pos) releaseWatch();
  }

  function onErr(err) {
    if (err && err.code === 1) {
      denied = true;
      releaseWatch();
      if (!quiet || asked) toast(t('denied'));
    } else {
      if (!pos) releaseWatch();
      if (!pos && (!quiet || asked)) toast(t('unavail'));
    }
    if (pendingRoute) {
      pendingRoute = null;
      if (!(err && err.code === 1)) toast(t('need'));
    }
    wantCenter = false;
  }

  function watch(isQuiet) {
    quiet = isQuiet;
    var gen = ++watchGen;
    var ok = function (c) { if (gen === watchGen) { lastFixAt = Date.now(); onFix(c); } };
    var bad = isQuiet ? onQuietErr : onErr;
    var err = function (e) { if (gen === watchGen) bad(e); };
    try {
      watchId = navigator.geolocation.watchPosition(ok, err, OPTS);
    } catch (e) { watchId = null; if (!isQuiet) toast(t('unavail')); }
  }

  /* user-initiated request (button tap / route request) */
  function startWatch() {
    if (!navigator.geolocation) { toast(t('unavail')); return; }
    asked = true;
    if (watchId != null && !quiet) return;          // a user watch is already running
    if (watchId != null && quiet && pos) { quiet = false; return; } // quiet watch is delivering fixes
    releaseWatch();                                  // dead, denied or silent watch: ask again from this tap
    denied = false;
    watch(false);
  }

  /* automatic request: only when it cannot raise a prompt (permission already granted) */
  function quietWatch() {
    if (!navigator.geolocation || watchId != null || pos) return;
    var go = function () { if (watchId == null && !pos && !asked) { denied = false; watch(true); } };
    try {
      if (navigator.permissions && navigator.permissions.query) {
        navigator.permissions.query({ name: 'geolocation' }).then(function (st) {
          if (st && st.state === 'granted') go();
        }).catch(function () {});
      }
    } catch (e) {}
  }

  function recenter(force) {
    if (!map || !pos) return;
    var z = 15.5;
    try { z = Math.max(map.getZoom(), 15.2); } catch (e) {}
    var opt = { center: [pos.lon, pos.lat], zoom: z, essential: true, duration: reduce() ? 0 : 900 };
    try { map.easeTo(opt); } catch (e) {}
  }

  function askLocate() {
    startWatch();
    if (pos) recenter(true);
    else { wantCenter = true; toast(t('wait')); }
  }

  function osrm(a, b) {
    var url = 'https://router.project-osrm.org/route/v1/driving/' +
      a.lon.toFixed(6) + ',' + a.lat.toFixed(6) + ';' +
      b.lon.toFixed(6) + ',' + b.lat.toFixed(6) +
      '?overview=full&geometries=geojson&steps=false';
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error('osrm');
      return r.json();
    }).then(function (j) {
      if (!j || j.code !== 'Ok' || !j.routes || !j.routes[0]) throw new Error('noroute');
      return j.routes[0];
    });
  }

  function fitRoute() {
    if (!map || !routeCoords || routeCoords.length < 2) return;
    var xs = routeCoords.map(function (c) { return c[0]; });
    var ys = routeCoords.map(function (c) { return c[1]; });
    var b = [[Math.min.apply(null, xs), Math.min.apply(null, ys)], [Math.max.apply(null, xs), Math.max.apply(null, ys)]];
    var sheet = 180;
    try {
      var sh = document.querySelector('.sheet23') || document.querySelector('.sh-head');
      if (sh) {
        var host = sh.closest ? (sh.classList.contains('sheet23') ? sh : sh.parentElement) : null;
        if (host) {
          var rr = host.getBoundingClientRect();
          if (rr.height > 80 && rr.top > window.innerHeight * 0.35) sheet = Math.min(320, window.innerHeight - rr.top + 12);
        }
      }
    } catch (e) {}
    try {
      map.fitBounds(b, {
        padding: { top: 110, bottom: Math.max(200, sheet), left: 36, right: 70 },
        duration: reduce() ? 0 : 1400, maxZoom: 16, essential: true
      });
    } catch (e) {}
  }

  function showRouteUi() {
    ui.panel.style.display = 'flex';
    ui.speedo.style.display = 'block';
    paintPanel();
    drawGauge();
  }
  function hideRouteUi() {
    if (ui.panel) ui.panel.style.display = 'none';
    if (ui.speedo) ui.speedo.style.display = 'none';
  }

  function paintPanel() {
    if (!ui.panel) return;
    var name = dest && dest.name ? dest.name : '';
    ui.pTitle.textContent = name || t('route');
    ui.pMeta.textContent = fmtDist(routeDist) + (routeDur ? ' · ' + fmtDur(routeDur) : '') + ' · ' + t('drive');
    ui.pCancel.textContent = t('cancel');
    ui.pCancel.setAttribute('aria-label', t('cancel'));
  }

  function updateRemain() {
    if (!routeOn || !pos || !dest) return;
    // remaining along straight-line fraction is rough; use remaining route length from nearest point if possible
    if (!routeCoords || routeCoords.length < 2) return;
    var bestI = 0, best = 1e9;
    for (var i = 0; i < routeCoords.length; i++) {
      var d = hav(pos, { lon: routeCoords[i][0], lat: routeCoords[i][1] });
      if (d < best) { best = d; bestI = i; }
    }
    var left = 0;
    for (var k = bestI + 1; k < routeCoords.length; k++) {
      left += hav({ lon: routeCoords[k - 1][0], lat: routeCoords[k - 1][1] }, { lon: routeCoords[k][0], lat: routeCoords[k][1] });
    }
    var frac = routeDist > 0 ? Math.max(0, Math.min(1, left / routeDist)) : 0;
    ui.pMeta.textContent = fmtDist(left) + ' · ' + fmtDur(routeDur * frac) + ' · ' + t('drive');
  }

  function startRoute(d) {
    if (!d || d.lat == null || d.lon == null) return;
    dest = { lat: +d.lat, lon: +d.lon, name: d.name || '' };
    startWatch();
    if (!pos) { pendingRoute = dest; toast(t('wait')); return; }
    routing = true;
    toast(t('routing'));
    osrm(pos, dest).then(function (r) {
      routing = false;
      routeCoords = r.geometry.coordinates;
      routeDist = r.distance;
      routeDur = r.duration;
      routeOn = true;
      offSince = 0;
      ensureRouteLayer();
      showRouteUi();
      fitRoute();
      closePinCard();
    }).catch(function () {
      routing = false;
      toast(t('fail'));
    });
  }

  function cancelRoute() {
    routeOn = false;
    dest = null;
    routeCoords = null;
    routeDist = 0; routeDur = 0;
    pendingRoute = null;
    ensureRouteLayer();
    hideRouteUi();
  }

  function checkOffRoute() {
    if (!routeOn || !pos || !dest || routing) return;
    var d = distToRoute(pos, routeCoords);
    var now = Date.now();
    if (d > 80) {
      if (!offSince) offSince = now;
      if (now - offSince > 6000 && now - rerouteAt > 12000) {
        rerouteAt = now;
        routing = true;
        toast(t('off'));
        osrm(pos, dest).then(function (r) {
          routing = false;
          if (!routeOn) return;
          routeCoords = r.geometry.coordinates;
          routeDist = r.distance;
          routeDur = r.duration;
          offSince = 0;
          ensureRouteLayer();
          paintPanel();
        }).catch(function () { routing = false; });
      }
    } else offSince = 0;
  }

  /* ---------- speedometer ---------- */
  function drawGauge() {
    var cv = ui.gauge;
    if (!cv) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 3);
    var W = 132, H = 132;
    if (cv.width !== W * dpr) { cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; }
    var g = cv.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    var cx = 66, cy = 70, R = 54;
    // outer bezel
    var bez = g.createLinearGradient(10, 8, 120, 124);
    bez.addColorStop(0, '#d7dee8'); bez.addColorStop(0.45, '#8d98a8'); bez.addColorStop(1, '#3c4656');
    g.beginPath(); g.arc(cx, cy, R + 8, 0, Math.PI * 2);
    g.fillStyle = bez; g.fill();
    // face
    var face = g.createRadialGradient(cx - 12, cy - 16, 8, cx, cy, R);
    face.addColorStop(0, '#1c2838'); face.addColorStop(1, '#070d16');
    g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2);
    g.fillStyle = face; g.fill();
    g.lineWidth = 1; g.strokeStyle = 'rgba(180,210,240,0.25)'; g.stroke();

    var max = 180;
    var a0 = Math.PI * 0.75, a1 = Math.PI * 2.25;
    function ang(v) { return a0 + (Math.max(0, Math.min(max, v)) / max) * (a1 - a0); }

    // ticks
    for (var v = 0; v <= max; v += 10) {
      var a = ang(v), major = v % 20 === 0;
      var r1 = R - 6, r2 = R - (major ? 16 : 11);
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      g.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
      g.strokeStyle = v >= 140 ? '#fb7185' : 'rgba(226,236,248,0.9)';
      g.lineWidth = major ? 2 : 1;
      g.stroke();
      if (major) {
        g.fillStyle = v >= 140 ? '#fda4af' : '#dbe7f5';
        g.font = '600 9px system-ui, sans-serif';
        g.textAlign = 'center'; g.textBaseline = 'middle';
        var lr = R - 24;
        g.fillText(String(v), cx + Math.cos(a) * lr, cy + Math.sin(a) * lr);
      }
    }
    // unit
    g.fillStyle = 'rgba(186,210,235,0.8)';
    g.font = '600 9px system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText(t('kmh'), cx, cy + 28);

    // digital
    var shown = Math.round(speedKmh);
    g.fillStyle = '#f8fbff';
    g.font = '700 18px ui-monospace, SFMono-Regular, Menlo, monospace';
    g.fillText(String(shown), cx, cy + 12);

    // needle
    var na = ang(speedKmh);
    g.save();
    g.translate(cx, cy);
    g.rotate(na);
    g.beginPath();
    g.moveTo(-8, 0);
    g.lineTo(0, -3.2);
    g.lineTo(R - 20, 0);
    g.lineTo(0, 3.2);
    g.closePath();
    var nd = g.createLinearGradient(0, -3, 0, 3);
    nd.addColorStop(0, '#fecaca'); nd.addColorStop(0.5, '#ef4444'); nd.addColorStop(1, '#991b1b');
    g.fillStyle = nd; g.fill();
    g.restore();
    // hub
    g.beginPath(); g.arc(cx, cy, 6.5, 0, Math.PI * 2);
    g.fillStyle = '#e5e7eb'; g.fill();
    g.beginPath(); g.arc(cx, cy, 3.2, 0, Math.PI * 2);
    g.fillStyle = '#111827'; g.fill();
    // glass highlight
    g.beginPath();
    g.ellipse(cx - 14, cy - 22, 26, 12, -0.5, 0, Math.PI * 2);
    g.fillStyle = 'rgba(255,255,255,0.06)'; g.fill();
  }
  function updateSpeedo() { if (routeOn) drawGauge(); }

  /* ---------- pin from long press ---------- */
  var pinMk = null;
  function closePinCard() {
    if (ui.pinCard) ui.pinCard.style.display = 'none';
    if (pinMk && pinMk.parentNode) pinMk.parentNode.removeChild(pinMk);
    pinMk = null;
  }
  function showPin(lngLat) {
    closePinCard();
    var host = map.getContainer();
    pinMk = document.createElement('div');
    pinMk.className = 'ewnav-pin notr';
    pinMk.innerHTML = '<div class="ewnav-pin-h"></div>';
    host.appendChild(pinMk);
    pinMk._ll = lngLat;
    placePin();
    var card = ui.pinCard;
    card.style.display = 'block';
    ui.pinTitle.textContent = t('pin');
    ui.pinSub.textContent = lngLat.lat.toFixed(5) + ', ' + lngLat.lng.toFixed(5);
    ui.pinRoute.textContent = t('route');
    card._dest = { lat: lngLat.lat, lon: lngLat.lng, name: t('pin') };
  }
  function placePin() {
    if (!pinMk || !map) return;
    var p = map.project([pinMk._ll.lng, pinMk._ll.lat]);
    pinMk.style.transform = 'translate(' + p.x + 'px,' + p.y + 'px)';
  }

  /* ---------- UI chrome ---------- */
  function css() {
    if (document.getElementById('ewnav-css')) return;
    var s = document.createElement('style');
    s.id = 'ewnav-css';
    s.textContent = [
      '.ewnav-me{position:fixed;z-index:6;width:var(--ew-rail-size,38px);height:var(--ew-rail-size,38px);border-radius:12px;padding:0;display:flex;align-items:center;justify-content:center;cursor:pointer;color:#fff;background:rgba(12,22,44,.74);-webkit-backdrop-filter:blur(12px) saturate(1.2);backdrop-filter:blur(12px) saturate(1.2);border:1px solid rgba(130,170,230,.28);box-shadow:0 6px 16px rgba(0,0,0,.35),inset 0 1px 0 rgba(160,200,255,.22);touch-action:manipulation}',
      'body:has(.sp-root) .ewnav-me,body:has(.sp-root) .ewnav-toast,body:has(.sp-root) .ewnav-panel,body:has(.sp-root) .ewnav-speedo,body:has(.sp-root) .ewnav-pincard,body:has(.sp-root) .ewnav-dot,body:has(.sp-root) .ewnav-pin{display:none!important;visibility:hidden!important}',
      '.ewnav-me.on{box-shadow:0 0 0 1.5px #38bdf8,0 0 14px 2px rgba(56,189,248,.45),inset 0 1px 0 rgba(160,200,255,.22)}',
      '.ewnav-dot{position:absolute;left:0;top:0;width:0;height:0;z-index:4;pointer-events:none}',
      '.ewnav-core{position:absolute;left:-8px;top:-8px;width:16px;height:16px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#e0f2fe,#38bdf8 45%,#1d4ed8);border:2.5px solid #fff;box-shadow:0 0 0 1px rgba(15,40,80,.35),0 2px 8px rgba(0,0,0,.45)}',
      '.ewnav-pulse{position:absolute;left:-8px;top:-8px;width:16px;height:16px;border-radius:50%;background:rgba(56,189,248,.45);animation:ewnavpulse 2.2s ease-out infinite}',
      '@keyframes ewnavpulse{0%{transform:scale(1);opacity:.7}70%{transform:scale(2.6);opacity:0}100%{transform:scale(2.6);opacity:0}}',
      '@media (prefers-reduced-motion:reduce){.ewnav-pulse{animation:none;opacity:.25;transform:scale(1.8)}}',
      '.ewnav-cone{position:absolute;left:0;top:0;width:54px;height:62px;transform-origin:50% 100%;display:none;background:conic-gradient(from -28deg at 50% 100%, rgba(56,189,248,0) 0deg, rgba(125,211,252,.55) 18deg, rgba(56,189,248,.15) 40deg, rgba(56,189,248,0) 56deg);clip-path:polygon(50% 100%, 0 0, 100% 0);pointer-events:none}',
      '.ewnav-toast{position:fixed;left:50%;bottom:calc(28px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:80;max-width:min(420px,calc(100vw - 32px));padding:12px 14px;border-radius:14px;background:rgba(8,14,32,.94);color:#e8eef9;border:1px solid rgba(140,175,230,.28);box-shadow:0 10px 28px rgba(0,0,0,.45);font:500 14px/1.4 system-ui,sans-serif;display:none}',
      '.ewnav-panel{position:fixed;left:12px;right:72px;top:calc(10px + env(safe-area-inset-top,0px));z-index:7;display:none;align-items:center;gap:10px;padding:10px 12px;border-radius:16px;background:rgba(8,14,32,.9);border:1px solid rgba(140,175,230,.28);box-shadow:0 8px 22px rgba(0,0,0,.4);color:#e8eef9;font-family:system-ui,sans-serif}',
      '.ewnav-pt{font-size:14px;font-weight:700;line-height:1.25;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.ewnav-pm{font-size:12.5px;color:#a3b3cf;margin-top:2px}',
      '.ewnav-cancel{flex:0 0 auto;margin-left:auto;height:36px;padding:0 12px;border-radius:18px;border:1px solid rgba(130,170,230,.28);background:rgba(12,22,44,.74);color:#e8eef9;font:600 13px system-ui,sans-serif;cursor:pointer}',
      '.ewnav-speedo{position:fixed;left:10px;bottom:calc(18px + env(safe-area-inset-bottom,0px));z-index:7;display:none;filter:drop-shadow(0 8px 16px rgba(0,0,0,.45))}',
      '.ewnav-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:36px;padding:0 14px;border-radius:18px;border:1px solid rgba(130,170,230,.32);background:rgba(12,22,44,.8);color:#a7f3d0;font:600 14px system-ui,sans-serif;cursor:pointer;touch-action:manipulation}',
      '.ewnav-q{flex:none;margin-left:6px;height:30px;padding:0 10px;border-radius:15px;border:1px solid rgba(130,170,230,.28);background:rgba(12,22,44,.7);color:#a7f3d0;font:600 12px system-ui,sans-serif;cursor:pointer}',
      '.ewnav-pin{position:absolute;left:0;top:0;width:0;height:0;z-index:5;pointer-events:none}',
      '.ewnav-pin-h{position:absolute;left:-11px;top:-30px;width:22px;height:22px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:linear-gradient(145deg,#fde68a,#f59e0b 55%,#b45309);box-shadow:0 3px 8px rgba(0,0,0,.45);border:1.5px solid rgba(255,255,255,.8)}',
      '.ewnav-pincard{position:fixed;left:12px;right:12px;bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:63;display:none;padding:12px 14px;border-radius:16px;background:rgba(8,14,32,.95);border:1px solid rgba(140,175,230,.28);color:#e8eef9;font-family:system-ui,sans-serif;box-shadow:0 -8px 24px rgba(0,0,0,.4)}',
      '.ewnav-pinrow{display:flex;align-items:center;gap:10px}',
      '.ewnav-pint{font-size:16px;font-weight:700}',
      '.ewnav-pins{font-size:12px;color:#a3b3cf;margin-top:2px}',
      '.ewnav-x{margin-left:auto;width:34px;height:34px;border-radius:17px;border:1px solid rgba(140,175,230,.28);background:transparent;color:#a3b3cf;font-size:16px;cursor:pointer}'
    ].join('');
    document.head.appendChild(s);
  }

  function buildUi() {
    css();
    var me = document.createElement('button');
    me.type = 'button';
    me.className = 'ewnav-me notr';
    me.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="12" r="3.2" fill="#7dd3fc"/><circle cx="12" cy="12" r="7" fill="none" stroke="#e8eef9" stroke-width="1.7"/><path d="M12 2.6v2.6M12 18.8v2.6M2.6 12h2.6M18.8 12h2.6" stroke="#e8eef9" stroke-width="1.7" stroke-linecap="round"/></svg>';
    me.addEventListener('click', function (e) { e.stopPropagation(); if (splashOn()) return; askLocate(); });
    document.body.appendChild(me);
    ui.me = me;

    var panel = document.createElement('div');
    panel.className = 'ewnav-panel notr';
    panel.innerHTML = '<div style="min-width:0;flex:1 1 auto"><div class="ewnav-pt"></div><div class="ewnav-pm"></div></div><button type="button" class="ewnav-cancel"></button>';
    document.body.appendChild(panel);
    ui.panel = panel;
    ui.pTitle = panel.querySelector('.ewnav-pt');
    ui.pMeta = panel.querySelector('.ewnav-pm');
    ui.pCancel = panel.querySelector('.ewnav-cancel');
    ui.pCancel.addEventListener('click', cancelRoute);

    var sp = document.createElement('div');
    sp.className = 'ewnav-speedo notr';
    var cv = document.createElement('canvas');
    sp.appendChild(cv);
    document.body.appendChild(sp);
    ui.speedo = sp; ui.gauge = cv;

    var pc = document.createElement('div');
    pc.className = 'ewnav-pincard notr';
    pc.innerHTML = '<div class="ewnav-pinrow"><div><div class="ewnav-pint"></div><div class="ewnav-pins"></div></div><button type="button" class="ewnav-btn ewnav-pinroute"></button><button type="button" class="ewnav-x" aria-label="✕">✕</button></div>';
    document.body.appendChild(pc);
    ui.pinCard = pc;
    ui.pinTitle = pc.querySelector('.ewnav-pint');
    ui.pinSub = pc.querySelector('.ewnav-pins');
    ui.pinRoute = pc.querySelector('.ewnav-pinroute');
    ui.pinRoute.addEventListener('click', function () { if (pc._dest) startRoute(pc._dest); });
    pc.querySelector('.ewnav-x').addEventListener('click', closePinCard);
    placeMe();
    relabel();
  }

  function placeMe() {
    if (!ui.me) return;
    var rail = document.querySelector('.rail');
    var home = document.querySelector('.rail-home');
    var size = 38;
    try { size = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ew-rail-size')) || 38; } catch (e) {}
    ui.me.style.width = size + 'px';
    ui.me.style.height = size + 'px';
    if (home) {
      var r = home.getBoundingClientRect();
      ui.me.style.top = r.top + 'px';
      ui.me.style.left = Math.max(8, r.left - size - 8) + 'px';
      ui.me.style.right = 'auto';
      ui.me.style.display = (r.width > 0 && r.height > 0) ? 'flex' : 'none';
    } else if (rail) {
      var rr = rail.getBoundingClientRect();
      ui.me.style.top = (rr.bottom + 8) + 'px';
      ui.me.style.left = Math.max(8, rr.left) + 'px';
    } else {
      ui.me.style.right = '12px';
      ui.me.style.bottom = '120px';
      ui.me.style.top = 'auto';
    }
    ui.me.classList.toggle('on', !!pos);
    ui.me.setAttribute('aria-label', t('me'));
    ui.me.title = t('me');
  }

  function relabel() {
    if (ui.me) { ui.me.setAttribute('aria-label', t('me')); ui.me.title = t('me'); }
    if (routeOn) paintPanel();
    if (ui.pinCard && ui.pinCard.style.display === 'block') {
      ui.pinTitle.textContent = t('pin');
      ui.pinRoute.textContent = t('route');
      if (ui.pinCard._dest) ui.pinCard._dest.name = t('pin');
    }
    document.querySelectorAll('.ewnav-route').forEach(function (b) { b.textContent = t('route'); });
    if (routeOn) drawGauge();
  }

  /* ---------- inject route buttons ---------- */
  function mkBtn(cls) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'ewnav-btn ewnav-route notr' + (cls ? ' ' + cls : '');
    b.textContent = t('route');
    return b;
  }

  function poiDest(card) {
    var it = card._it;
    if (!it || it.x == null || it.y == null) return null;
    var title = card.querySelector('.ewpoi-title');
    return { lon: +it.x, lat: +it.y, name: title ? title.textContent : '' };
  }

  function injectPoi() {
    document.querySelectorAll('.ewpoi-card').forEach(function (card) {
      if (card.querySelector('.ewnav-route')) return;
      var d = poiDest(card);
      if (!d) return;
      var b = mkBtn();
      b.style.margin = '12px 0 4px';
      b.addEventListener('click', function (e) {
        e.stopPropagation(); startRoute(poiDest(card) || d);
        try { var bk = card.querySelector('.ewpoi-back'); if (bk) bk.click(); } catch (x) {}
      });
      var body = card.querySelector('.ewpoi-body') || card;
      body.appendChild(b);
    });
  }

  function portByTitle(title) {
    var data = window.__ewPortsData;
    if (!data || !title) return null;
    for (var i = 0; i < data.length; i++) {
      var n = data[i].n || {};
      if (n.uk === title || n.ru === title || n.en === title) return data[i];
    }
    return null;
  }
  function placeByTitle(title) {
    var data = window.__ewPlacesData;
    if (!data || !data.items || !title) return null;
    var kinds = data.items.Q1874 || data.items;
    var keys = Object.keys(kinds || {});
    for (var i = 0; i < keys.length; i++) {
      var arr = kinds[keys[i]];
      if (!Array.isArray(arr)) continue;
      for (var j = 0; j < arr.length; j++) {
        var n = arr[j].n || {};
        if (n.uk === title || n.ru === title || n.en === title) return arr[j];
      }
    }
    return null;
  }

  function viewerTitle(pv) {
    var hs = pv.querySelectorAll('div');
    var best = '';
    for (var i = 0; i < hs.length; i++) {
      var st = hs[i].style;
      if (st && (st.fontSize === '22px' || st.fontSize === '21px' || st.fontWeight === '700')) {
        var tx = (hs[i].textContent || '').trim();
        if (tx && tx.length < 120 && hs[i].children.length === 0) { best = tx; break; }
      }
    }
    if (!best) {
      // fallback: largest text node-ish
      var cand = pv.querySelector('[style*="font-size:22px"], [style*="font-size: 22px"], [style*="font-weight:700"]');
      if (cand) best = (cand.textContent || '').trim();
    }
    return best;
  }

  function injectViewer() {
    document.querySelectorAll('.pv-view').forEach(function (pv) {
      if (pv.querySelector('.ewnav-route')) return;
      var title = viewerTitle(pv);
      var p = portByTitle(title);
      var pl = p ? null : placeByTitle(title);
      var d = null;
      if (p) d = { lat: +p.lat, lon: +p.lon, name: title };
      else if (pl) d = { lat: +pl.lat, lon: +pl.lon, name: title };
      if (!d) return;
      var b = mkBtn();
      b.style.margin = '12px 16px 8px';
      b.style.alignSelf = 'flex-start';
      b.addEventListener('click', function (e) {
        e.stopPropagation(); startRoute(d);
        try { var bk = pv.querySelector('.pv-back'); if (bk) bk.click(); } catch (x) {}
      });
      var body = pv.querySelector('.pv-body') || pv;
      // insert after title area: append near end of scroll body if possible
      var scroll = null;
      for (var i = 0; i < pv.children.length; i++) {
        if (pv.children[i].className !== 'pv-head') scroll = pv.children[i];
      }
      (scroll || body).appendChild(b);
    });
  }

  function sheetEl() {
    var h = document.querySelector('.sh-head');
    if (!h) return null;
    return h.parentElement;
  }
  function sheetTitle(sheet) {
    var n = sheet.querySelector('.cn-name');
    if (n && n.textContent.trim()) return n.textContent.trim();
    var big = null;
    sheet.querySelectorAll('div').forEach(function (el) {
      if (big) return;
      var fs = el.style && el.style.fontSize;
      if ((fs === '24px' || fs === '21px') && el.children.length === 0 && el.textContent.trim()) big = el.textContent.trim();
    });
    return big || '';
  }

  var lastSearch = null; // {name, lat, lon, at}
  var lastTap = null;    // {lat, lon, at}

  function selectedPinLL() {
    var el = document.querySelector('.gm.gm-sel');
    if (!el || !map) return null;
    var x, y;
    var m = /translate\(\s*(-?[\d.]+)px\s*,\s*(-?[\d.]+)px\s*\)/.exec(el.style.transform || '');
    if (m) { x = parseFloat(m[1]); y = parseFloat(m[2]); }
    else {
      var c = el.firstElementChild || el;
      var r = c.getBoundingClientRect();
      var mr = map.getCanvas().getBoundingClientRect();
      if (!r.width) return null;
      x = r.left + r.width / 2 - mr.left; y = r.top + r.height / 2 - mr.top;
    }
    try {
      var ll = map.unproject([x, y]);
      if (ll && isFinite(ll.lat) && isFinite(ll.lng)) return { lat: ll.lat, lon: ll.lng };
    } catch (e) {}
    return null;
  }

  function injectSheet() {
    var sheet = document.querySelector('.sheet23') || sheetEl();
    if (!sheet) return;
    var title = sheetTitle(sheet);
    var d = null;
    var pin = selectedPinLL();
    if (pin) {
      d = { lat: pin.lat, lon: pin.lon, name: title };
    } else if (lastSearch && Date.now() - lastSearch.at < 20000 && title && (!lastSearch.name || title.indexOf(lastSearch.name) >= 0 || lastSearch.name.indexOf(title) >= 0)) {
      d = { lat: lastSearch.lat, lon: lastSearch.lon, name: title };
    }
    var existing = sheet.querySelector('.ewnav-route');
    if (!d) { if (existing) existing.remove(); return; }
    if (existing) { existing._dest = d; return; }
    var b = mkBtn();
    b.style.margin = '12px 0 6px';
    b._dest = d;
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      startRoute(b._dest || d);
      try { var c = sheet.querySelector('.sh-close'); if (c) c.click(); } catch (x) {}
    });
    var head = sheet.querySelector('.sh-head');
    if (head && head.nextSibling) sheet.insertBefore(b, head.nextSibling);
    else sheet.appendChild(b);
  }

  var trDict = null, trLoading = false;
  function loadTr() {
    if (trDict || trLoading) return;
    trLoading = true;
    fetch('a/tr.js').then(function (r) { return r.text(); }).then(function (tx) {
      if (window.__TR) { trDict = window.__TR; return; }
      var i = tx.indexOf('i={');
      var j = i >= 0 ? tx.indexOf('}});', i) : -1;
      try { trDict = j > i ? JSON.parse(tx.slice(i + 2, j + 1)) : {}; } catch (e) { trDict = {}; }
    }).catch(function () { trDict = {}; });
  }
  function norm(x) { return String(x || '').trim().toLowerCase().replace(/[’`ʼ]/g, "'"); }
  function cityByName(name) {
    var list = null;
    try { list = window.__citiesAll ? window.__citiesAll() : null; } catch (e) {}
    if (!list || !name) return null;
    var q = norm(name);
    for (var i = 0; i < list.length; i++) {
      var ru = list[i].name, names = [ru];
      var tr = trDict && trDict[ru];
      if (Array.isArray(tr)) names = names.concat(tr);
      for (var j = 0; j < names.length; j++) if (norm(names[j]) === q) return list[i];
    }
    return null;
  }
  function rowLL(row) {
    var ll = row.getAttribute('data-ll') || '';
    var parts = ll.split(',');
    if (parts.length >= 2 && ll !== '' && isFinite(+parts[0]) && isFinite(+parts[1])) return { lat: +parts[0], lon: +parts[1] };
    var nmEl = row.querySelector('span');
    var nm = nmEl ? nmEl.textContent : (row.textContent || '');
    var c = cityByName(nm);
    return c ? { lat: +c.lat, lon: +c.lon } : null;
  }

  function injectSearch() {
    document.querySelectorAll('.qs-item').forEach(function (row) {
      var ll = rowLL(row);
      if (!ll) { if ((row.getAttribute('data-ll') || '') === '') loadTr(); return; }
      if (row.querySelector('.ewnav-q')) return;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'ewnav-q ewnav-route notr';
      b.textContent = t('route');
      var nameEl = row.querySelector('span');
      var nm = ((nameEl ? nameEl.textContent : row.textContent) || '').trim();
      b.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        var cur = rowLL(row) || ll;
        closeSearchBox();
        startRoute({ lat: cur.lat, lon: cur.lon, name: nm.slice(0, 80) });
      });
      b.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
      b.addEventListener('touchstart', function (e) { e.stopPropagation(); }, { passive: true });
      row.appendChild(b);
      row.addEventListener('click', function () {
        var cur = rowLL(row) || ll;
        lastSearch = { lat: cur.lat, lon: cur.lon, name: nm.slice(0, 80), at: Date.now() };
      }, true);
    });
  }

  function closeSearchBox() {
    try {
      var box = document.querySelector('.qs-box');
      if (!box) return;
      var btns = box.querySelectorAll('button');
      for (var i = 0; i < btns.length; i++) {
        var al = btns[i].getAttribute('aria-label') || '';
        if (al === 'Отмена' || al === 'Скасувати' || al === 'Cancel' || al === 'Закрити' || al === 'Закрыть' || al === 'Close') { btns[i].click(); return; }
      }
    } catch (e) {}
  }

  function injectAddr() {
    document.querySelectorAll('.ew-addr700 button[data-i]').forEach(function (row) {
      if (row.querySelector('.ewnav-q')) return;
      var tEl = row.querySelector('.ew-addr700-t span');
      var sEl = row.querySelector('.ew-addr700-sub');
      var title = ((tEl ? tEl.textContent : row.textContent) || '').trim();
      var sub = ((sEl && sEl.textContent) || '').trim();
      if (!title) return;
      var b = document.createElement('span');
      b.setAttribute('role', 'button');
      b.tabIndex = 0;
      b.className = 'ewnav-q ewnav-route ewnav-addr notr';
      b.textContent = t('route');
      function go(e) {
        e.preventDefault(); e.stopPropagation();
        var q = title + (sub ? ', ' + sub.replace(/\s*·\s*/g, ', ') : '');
        toast(t('routing'));
        fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=ua&q=' + encodeURIComponent(q))
          .then(function (r) { if (!r.ok) throw new Error('nomi'); return r.json(); })
          .then(function (j) {
            if (!j || !j[0] || !isFinite(+j[0].lat)) throw new Error('none');
            closeSearchBox();
            startRoute({ lat: +j[0].lat, lon: +j[0].lon, name: title.slice(0, 80) });
          })
          .catch(function () { toast(t('fail')); });
      }
      b.addEventListener('click', go);
      b.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
      b.addEventListener('touchstart', function (e) { e.stopPropagation(); }, { passive: true });
      row.appendChild(b);
    });
  }

  function scan() {
    injectPoi();
    injectViewer();
    injectSheet();
    injectSearch();
    injectAddr();
    placeMe();
  }

  /* ---------- long press ---------- */
  function bindLongPress() {
    if (!map) return;
    var canvas = map.getCanvas();
    var timer = null, sx = 0, sy = 0, moved = false;
    function clear() { if (timer) { clearTimeout(timer); timer = null; } }
    function down(e) {
      if (e.touches && e.touches.length > 1) { clear(); return; }
      var pt = e.touches ? e.touches[0] : e;
      sx = pt.clientX; sy = pt.clientY; moved = false;
      clear();
      timer = setTimeout(function () {
        timer = null;
        if (moved) return;
        var rect = canvas.getBoundingClientRect();
        var ll = map.unproject([sx - rect.left, sy - rect.top]);
        if (!ll) return;
        showPin(ll);
      }, 620);
    }
    function move(e) {
      var pt = e.touches ? e.touches[0] : e;
      if (!pt) return;
      if (Math.abs(pt.clientX - sx) > 12 || Math.abs(pt.clientY - sy) > 12) { moved = true; clear(); }
    }
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', clear);
    canvas.addEventListener('pointercancel', clear);
    canvas.addEventListener('touchstart', down, { passive: true });
    canvas.addEventListener('touchmove', move, { passive: true });
    canvas.addEventListener('touchend', clear);
    map.on('click', function (e) {
      if (e && e.lngLat) lastTap = { lat: e.lngLat.lat, lon: e.lngLat.lng, at: Date.now() };
    });
  }

  function onMapMove() {
    placeDot();
    placePin();
  }

  function boot() {
    var m = window.__map;
    if (!m || !m.getContainer) return false;
    map = m;
    buildUi();
    ensureDot();
    bindLongPress();
    m.on('move', onMapMove);
    m.on('resize', function () { onMapMove(); placeMe(); });
    m.on('styledata', function () {
      if (pos) ensureAcc();
      if (routeOn) ensureRouteLayer();
    });
    var mo = new MutationObserver(function () { scan(); });
    mo.observe(document.body, { childList: true, subtree: true });
    window.addEventListener('ew-lang', relabel);
    window.addEventListener('resize', placeMe);
    setInterval(function () { placeMe(); scan(); }, 1200);
    // t718u: no automatic request on load unless location is already granted, so iOS does not
    // get a request without a user tap (it can answer that with a silent denial). The dot
    // appears after «Моє місце» or a route request; if already granted, it appears by itself.
    quietWatch();
    document.addEventListener('visibilitychange', function () {
      if (document.hidden || !navigator.geolocation) return;
      // iOS can pause location updates while the app is in the background: restart a stale watch.
      if (watchId != null && pos && Date.now() - lastFixAt > 60000) {
        var wasQuiet = quiet && !asked;
        releaseWatch();
        if (wasQuiet) quietWatch(); else watch(false);
        return;
      }
      if (watchId == null && !pos) quietWatch();
    });
    scan();
    return true;
  }

  window.__ewNav = {
    routeTo: startRoute,
    cancel: cancelRoute,
    locate: askLocate
  };

  var tries = 0;
  var tm = setInterval(function () { if (boot() || ++tries > 240) clearInterval(tm); }, 400);
})();
