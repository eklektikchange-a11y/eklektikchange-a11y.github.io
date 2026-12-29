/* t701w + t728u: user location, routing, active-navigation HUD (A→B, countdown, speed-only speedometer,
   speed limits / road signs / hazards from OSM, OSRM-estimated traffic, Ioniq marker, voice in/out).
   t701w: user location, routing, speedometer.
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
      km: 'км', m: 'м', sec: 'сек', min: 'хв', h: 'год', kmh: 'км/год',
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
      km: 'км', m: 'м', sec: 'сек', min: 'мин', h: 'ч', kmh: 'км/ч',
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
      km: 'km', m: 'm', sec: 's', min: 'min', h: 'h', kmh: 'km/h',
      pin: 'Point on the map', drive: 'Driving'
    }
  };


  var T2 = {
    uk: { vOn: 'Голосові підказки увімкнено', vMute: 'Вимкнути голос', vUnmute: 'Увімкнути голос', built: 'Маршрут побудовано', arrived: 'Ви прибули', rerouted: 'Маршрут перебудовано',
      overV: 'Перевищення швидкості. Обмеження {n}', slowDown: 'Знизьте швидкість', slowTo: 'Знизьте швидкість до {n}', limAhead: 'Попереду обмеження {n}', limN: 'Обмеження {n}', slow: 'повільно',
      k_cam: 'Камера контролю швидкості', k_phantom: 'Фантомний патруль', phantomSub: 'Підвищте увагу, не розганяйтеся', offBadge: 'Офлайн · маршрут збережено', offNoNet: 'Немає зв’язку — веду за збереженим маршрутом', k_rail: 'Залізничний переїзд', k_works: 'Дорожні роботи', k_hazard: 'Небезпека на дорозі', k_accident: 'ДТП попереду', k_school: 'Обережно, діти', k_bump: 'Штучна нерівність',
      k_curveL: 'Небезпечний поворот ліворуч', k_curveR: 'Небезпечний поворот праворуч', k_stop: 'Знак STOP — зупиніться', k_lights: 'Світлофор', k_limit: 'Обмеження швидкості',
      mic: 'Голосовий ввід', micNo: 'Голосовий ввід недоступний у цьому браузері.', micDenied: 'Немає доступу до мікрофона. Дозвольте його в налаштуваннях.', micNone: 'Не почули — спробуйте ще раз.', micFail: 'Не вдалося розпізнати мовлення.' },
    ru: { vOn: 'Голосовые подсказки включены', vMute: 'Выключить голос', vUnmute: 'Включить голос', built: 'Маршрут построен', arrived: 'Вы прибыли', rerouted: 'Маршрут перестроен',
      overV: 'Превышение скорости. Ограничение {n}', slowDown: 'Снизьте скорость', slowTo: 'Снизьте скорость до {n}', limAhead: 'Впереди ограничение {n}', limN: 'Ограничение {n}', slow: 'медленно',
      k_cam: 'Камера контроля скорости', k_phantom: 'Фантомный патруль', phantomSub: 'Повысьте внимание, не разгоняйтесь', offBadge: 'Офлайн · маршрут сохранён', offNoNet: 'Нет связи — продолжаю по сохранённому маршруту', k_rail: 'Железнодорожный переезд', k_works: 'Дорожные работы', k_hazard: 'Опасность на дороге', k_accident: 'ДТП впереди', k_school: 'Осторожно, дети', k_bump: 'Искусственная неровность',
      k_curveL: 'Опасный поворот налево', k_curveR: 'Опасный поворот направо', k_stop: 'Знак STOP — остановитесь', k_lights: 'Светофор', k_limit: 'Ограничение скорости',
      mic: 'Голосовой ввод', micNo: 'Голосовой ввод недоступен в этом браузере.', micDenied: 'Нет доступа к микрофону. Разрешите его в настройках.', micNone: 'Не расслышали — попробуйте ещё раз.', micFail: 'Не удалось распознать речь.' },
    en: { vOn: 'Voice guidance on', vMute: 'Mute voice', vUnmute: 'Unmute voice', built: 'Route ready', arrived: 'You have arrived', rerouted: 'Route recalculated',
      overV: 'You are speeding. Limit {n}', slowDown: 'Slow down', slowTo: 'Slow down to {n}', limAhead: 'Speed limit {n} ahead', limN: 'Limit {n}', slow: 'slow',
      k_cam: 'Speed camera', k_phantom: 'Phantom patrol', phantomSub: 'Stay alert, keep speed down', offBadge: 'Offline · route cached', offNoNet: 'No connection — keeping saved route', k_rail: 'Railway crossing', k_works: 'Roadworks', k_hazard: 'Road hazard', k_accident: 'Accident ahead', k_school: 'Caution, children', k_bump: 'Speed bump',
      k_curveL: 'Sharp bend to the left', k_curveR: 'Sharp bend to the right', k_stop: 'STOP sign — stop', k_lights: 'Traffic lights', k_limit: 'Speed limit',
      mic: 'Voice input', micNo: 'Voice input is not available in this browser.', micDenied: 'No microphone access. Allow it in settings.', micNone: 'Didn’t catch that — try again.', micFail: 'Could not recognise speech.' }
  };
  ['uk', 'ru', 'en'].forEach(function (l) { for (var k in T2[l]) T[l][k] = T2[l][k]; });
  var W2 = { uk: { inM: 'Через {n} метрів', inKm: 'Через {n}' }, ru: { inM: 'Через {n} метров', inKm: 'Через {n}' }, en: { inM: 'In {n} meters', inKm: 'In {n}' } };
  var MAN = {
    uk: { left: 'Поверніть ліворуч', right: 'Поверніть праворуч', 'slight left': 'Тримайтеся ліворуч', 'slight right': 'Тримайтеся праворуч', 'sharp left': 'Різко поверніть ліворуч', 'sharp right': 'Різко поверніть праворуч',
      uturn: 'Розверніться', straight: 'Їдьте прямо', cont: 'Продовжуйте прямо', round: 'На колі — {n}-й з’їзд', round0: 'В’їжджайте на коло', arrive: 'Ви прибули', depart: 'Рушайте', on: 'на' },
    ru: { left: 'Поверните налево', right: 'Поверните направо', 'slight left': 'Держитесь левее', 'slight right': 'Держитесь правее', 'sharp left': 'Резко поверните налево', 'sharp right': 'Резко поверните направо',
      uturn: 'Развернитесь', straight: 'Езжайте прямо', cont: 'Продолжайте прямо', round: 'На кольце — {n}-й съезд', round0: 'Въезжайте на кольцо', arrive: 'Вы прибыли', depart: 'Начните движение', on: 'на' },
    en: { left: 'Turn left', right: 'Turn right', 'slight left': 'Keep left', 'slight right': 'Keep right', 'sharp left': 'Turn sharp left', 'sharp right': 'Turn sharp right',
      uturn: 'Make a U-turn', straight: 'Go straight', cont: 'Continue straight', round: 'At the roundabout, take exit {n}', round0: 'Enter the roundabout', arrive: 'You have arrived', depart: 'Start driving', on: 'onto' }
  };


  /* t753u: routes without geolocation — point A can be chosen by hand */
  var T3 = {
    uk: { fromHere: 'Звідси', setA: 'Звідки поїдемо (точка А)', aSearch: 'Пошук місця або адреси', aMe: 'Моє місце',
      aMap: 'Вказати на карті', aCenter: 'Центр карти', aTap: 'Торкніться карти, щоб поставити точку А', aCancelPick: 'Скасувати',
      aHint: 'Геолокація вимкнена. Точка А — центр карти; торкніться А, щоб змінити.', aNone: 'Нічого не знайдено',
      aSearching: 'Шукаємо…', preview: 'Перегляд', aPoint: 'Точка А', changeA: 'Змінити точку А', noRes: 'Немає результатів', aNoGps: 'Геолокація недоступна. Виберіть точку А зі списку, пошуком або на карті.' },
    ru: { fromHere: 'Отсюда', setA: 'Откуда едем (точка А)', aSearch: 'Поиск места или адреса', aMe: 'Моё место',
      aMap: 'Указать на карте', aCenter: 'Центр карты', aTap: 'Коснитесь карты, чтобы поставить точку А', aCancelPick: 'Отменить',
      aHint: 'Геолокация выключена. Точка А — центр карты; коснитесь А, чтобы изменить.', aNone: 'Ничего не найдено',
      aSearching: 'Ищем…', preview: 'Просмотр', aPoint: 'Точка А', changeA: 'Изменить точку А', noRes: 'Нет результатов', aNoGps: 'Геолокация недоступна. Выберите точку А из списка, поиском или на карте.' },
    en: { fromHere: 'Start here', setA: 'Starting point (A)', aSearch: 'Search for a place or address', aMe: 'My location',
      aMap: 'Pick on the map', aCenter: 'Map centre', aTap: 'Tap the map to set point A', aCancelPick: 'Cancel',
      aHint: 'Location is off. Point A is the map centre; tap A to change it.', aNone: 'Nothing found',
      aSearching: 'Searching…', preview: 'Preview', aPoint: 'Point A', changeA: 'Change point A', noRes: 'No results', aNoGps: 'Location is unavailable. Choose point A from the list, by search or on the map.' }
  };
  ['uk', 'ru', 'en'].forEach(function (l) { for (var k in T3[l]) T[l][k] = T3[l][k]; });
  /* t755u: explicit labels in the countdown card */
  var T4 = { uk: { arrAt: 'Прибуття', distL: 'всього', remL: 'залиш.' }, ru: { arrAt: 'Прибытие', distL: 'всего', remL: 'ост.' }, en: { arrAt: 'Arrival', distL: 'total', remL: 'left' } };
  ['uk', 'ru', 'en'].forEach(function (l) { for (var k in T4[l]) T[l][k] = T4[l][k]; });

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
  /* t828u: calibrated compass + gyroscope heading with tilt damping and GPS-bias auto-calibration */
  var sensor = {
    started: false,
    rawHdg: null,      // raw magnetic compass heading (deg, 0..360)
    smoothHdg: null,   // low-pass filtered compass heading
    bias: 0,           // auto-calibrated offset (GPS true heading - compass heading) for in-car metal interference
    acc: null,         // compass accuracy in degrees
    lastPaint: 0,
    tiltBeta: 0,
    tiltGamma: 0
  };
  function normDeg(a) { return ((a % 360) + 360) % 360; }
  function angDelta(to, from) { return ((to - from) % 360 + 540) % 360 - 180; }
  function screenAng() {
    try {
      if (screen && screen.orientation && typeof screen.orientation.angle === 'number') return screen.orientation.angle;
      if (typeof window.orientation === 'number') return window.orientation;
    } catch (e) {}
    return 0;
  }
  function onOrient(e) {
    if (!e) return;
    var h = null;
    if (typeof e.webkitCompassHeading === 'number' && isFinite(e.webkitCompassHeading) && e.webkitCompassHeading >= 0) {
      var acc = (typeof e.webkitCompassAccuracy === 'number' && isFinite(e.webkitCompassAccuracy)) ? e.webkitCompassAccuracy : 15;
      if (acc < 0 || acc > 40) return; // ignore uncalibrated/wild magnetic spikes
      sensor.acc = acc;
      h = normDeg(e.webkitCompassHeading + screenAng());
    } else if (e.absolute === true && typeof e.alpha === 'number' && isFinite(e.alpha)) {
      h = normDeg(360 - e.alpha + screenAng());
    }
    if (h == null) return;
    if (typeof e.beta === 'number' && isFinite(e.beta)) sensor.tiltBeta = e.beta;
    if (typeof e.gamma === 'number' && isFinite(e.gamma)) sensor.tiltGamma = e.gamma;
    sensor.rawHdg = h;
    // Stronger damping when phone is tilted upright in a car mount (gyroscope stabilization)
    var steep = Math.abs(sensor.tiltBeta) > 48 || Math.abs(sensor.tiltGamma) > 35;
    var alpha = steep ? 0.14 : 0.24;
    if (sensor.smoothHdg == null) sensor.smoothHdg = h;
    else {
      var d = angDelta(h, sensor.smoothHdg);
      if (Math.abs(d) > 1.2) sensor.smoothHdg = normDeg(sensor.smoothHdg + d * alpha);
    }
    var now = Date.now();
    if (now - sensor.lastPaint >= 55) {
      sensor.lastPaint = now;
      if (pos && map && ui.dot) placeDot();
    }
  }
  function startSensors() {
    if (sensor.started || sensor.asked) return;
    sensor.asked = true;
    var bind = function () {
      if (sensor.started) return;
      sensor.started = true;
      window.addEventListener('deviceorientationabsolute', onOrient, true);
      window.addEventListener('deviceorientation', onOrient, true);
    };
    try {
      if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        DeviceOrientationEvent.requestPermission().then(function (st) {
          if (st === 'granted') bind();
        }).catch(function () {});
      } else if (typeof DeviceOrientationEvent !== 'undefined') {
        bind();
      }
    } catch (e) {}
  }
  function calibratedCompass() {
    if (sensor.smoothHdg == null) return null;
    return normDeg(sensor.smoothHdg + sensor.bias);
  }
  function bestHeading() {
    var gpsH = (pos && pos.heading != null && isFinite(pos.heading)) ? pos.heading : null;
    var cmpH = calibratedCompass();
    if (speedKmh >= 6 && gpsH != null) return gpsH;
    if (cmpH != null) return cmpH;
    if (gpsH != null) return gpsH;
    return (nav ? segBrg(progI || 1) : null);
  }
  function syncCarVsAPin() {
    if (ui.dot) ui.dot.classList.toggle('car', !!(routeOn && follow.started));
    placeAPin();
    placeDot();
  }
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
  var SRC_RT = 'ew-nav-route', LYR_RT_CASE = 'ew-nav-route-case', LYR_RT = 'ew-nav-route-line', LYR_RT_GLOW = 'ew-nav-route-glow', LYR_RT_PULSE = 'ew-nav-route-pulse';
  var SRC_ALT = 'ew-nav-alt', LYR_ALT_CASE = 'ew-nav-alt-case', LYR_ALT = 'ew-nav-alt-line';
  var altRoutes = [], altIdx = 0, _altBound = false;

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
    /* t834u: position toast cleanly 8px below active top nav panel so it never overlaps */
    if (ui.panel && ui.panel.style.display !== 'none') {
      var pr = ui.panel.getBoundingClientRect();
      if (pr && pr.bottom > 0) el.style.setProperty('top', Math.round(pr.bottom + 8) + 'px', 'important');
      else el.style.removeProperty('top');
    } else {
      el.style.removeProperty('top');
    }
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
    var sc = Math.max(0, Math.round(sec));
    if (sc < 60) return sc + ' ' + t('sec');
    var m = Math.round(sc / 60);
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

  /* t1003u: snap active-nav car/camera/arrow to road centerline and lock heading to straight road tangent */
  var _snapCache = { t: -1, p: null };
  function snapToRoute(p) {
    if (!p || !routeOn || !follow.started || !nav || !nav.coords || nav.coords.length < 2) return null;
    if (_snapCache.t === p.t && _snapCache.gen === ovWin.gen && _snapCache.nav === nav && _snapCache.p) return _snapCache.p;
    var pr = progI ? projRoute(p, Math.max(1, progI - 25), Math.min(nav.coords.length - 1, progI + 500)) : projRoute(p);
    if (pr.d > 45 && progI) pr = projRoute(p);
    if (pr.d > 35) { _snapCache = { t: p.t, nav: nav, gen: ovWin.gen, p: null }; return null; }
    var c = nav.coords, i = Math.max(1, Math.min(c.length - 1, pr.i)), u = pr.u;
    var slon = c[i - 1][0] + (c[i][0] - c[i - 1][0]) * u;
    var slat = c[i - 1][1] + (c[i][1] - c[i - 1][1]) * u;
    // Smooth lookahead tangent (~18m ahead) so short vertex zigzags never wiggle the car or arrow
    var pNow = { lon: slon, lat: slat };
    var pAhd = pointAt(Math.min(nav.total, pr.along + 18));
    var brg = hav(pNow, pAhd) >= 3 ? bearing(pNow, pAhd) : segBrg(i);
    var res = { lon: slon, lat: slat, d: pr.d, along: pr.along, i: i, u: u, brg: brg };
    _snapCache = { t: p.t, nav: nav, gen: ovWin.gen, p: res };
    return res;
  }
  function navHeading(snapped, fallback) {
    if (snapped && snapped.brg != null && isFinite(snapped.brg)) {
      if (speedKmh >= 2.5 || fallback == null || !isFinite(fallback)) return snapped.brg;
      if (Math.abs(angDelta(fallback, snapped.brg)) < 110) return snapped.brg;
    }
    return fallback;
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
          paint: { 'fill-color': '#10b981', 'fill-opacity': 0.08 }
        });
      }
      if (!map.getLayer(LYR_ACC_LINE)) {
        map.addLayer({
          id: LYR_ACC_LINE, type: 'line', source: SRC_ACC,
          paint: { 'line-color': '#34d399', 'line-opacity': 0.34, 'line-width': 1.0 }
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
      else map.addSource(SRC_RT, { type: 'geojson', data: data, lineMetrics: true });
      if (!map.getLayer(LYR_RT_CASE)) {
        map.addLayer({
          id: LYR_RT_CASE, type: 'line', source: SRC_RT,
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: { 'line-color': '#04101f', 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 7, 15, 10, 18, 14], 'line-opacity': 0.62 }
        }, map.getLayer(LYR_RT) ? LYR_RT : undefined);
      }
    } catch (e) {}
    renderAlts();
    renderTraffic();
    renderSigns();
  }
  /* t1012u: 2-3 alternative routes on map + compact chooser chips before «Поехали» */
  function renderAlts() {
    if (!map) return;
    var show = !!(routeOn && !follow.started && altRoutes.length > 1);
    var feats = [];
    if (show) {
      for (var i = 0; i < altRoutes.length; i++) {
        if (i === altIdx) continue;
        var g = altRoutes[i] && altRoutes[i].geometry && altRoutes[i].geometry.coordinates;
        if (g && g.length >= 2) {
          feats.push({ type: 'Feature', properties: { idx: i }, geometry: { type: 'LineString', coordinates: g } });
        }
      }
    }
    var data = { type: 'FeatureCollection', features: feats };
    try {
      if (map.getSource(SRC_ALT)) map.getSource(SRC_ALT).setData(data);
      else if (feats.length) map.addSource(SRC_ALT, { type: 'geojson', data: data });
      var before = map.getLayer(LYR_RT_GLOW) ? LYR_RT_GLOW : (map.getLayer(LYR_RT_CASE) ? LYR_RT_CASE : (map.getLayer(LYR_RT) ? LYR_RT : undefined));
      if (feats.length && !map.getLayer(LYR_ALT_CASE)) {
        map.addLayer({
          id: LYR_ALT_CASE, type: 'line', source: SRC_ALT,
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: { 'line-color': '#061224', 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 7, 15, 10, 18, 13], 'line-opacity': 0.58 }
        }, before);
      }
      if (feats.length && !map.getLayer(LYR_ALT)) {
        map.addLayer({
          id: LYR_ALT, type: 'line', source: SRC_ALT,
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: { 'line-color': '#8cb4de', 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 4, 15, 6, 18, 8], 'line-opacity': 0.82 }
        }, before);
      }
      if (!_altBound && map.getLayer(LYR_ALT)) {
        _altBound = true;
        var onAltTap = function (e) {
          if (!routeOn || follow.started || altRoutes.length < 2) return;
          var ft = e && e.features && e.features[0];
          var idx = ft && ft.properties ? Number(ft.properties.idx) : -1;
          if (idx >= 0 && idx < altRoutes.length) {
            try { if (e.originalEvent) e.originalEvent.stopPropagation(); } catch (x) {}
            selectAlt(idx);
          }
        };
        map.on('click', LYR_ALT, onAltTap);
        map.on('click', LYR_ALT_CASE, onAltTap);
      }
    } catch (e) {}
  }
  function paintAlts() {
    if (!ui.alts) return;
    if (!routeOn || follow.started || altRoutes.length < 2) {
      ui.alts.style.display = 'none';
      ui.alts.innerHTML = '';
      return;
    }
    var minDur = Infinity, minDist = Infinity, fastI = 0, shortI = 0;
    for (var i = 0; i < altRoutes.length; i++) {
      if (altRoutes[i].duration < minDur) { minDur = altRoutes[i].duration; fastI = i; }
      if (altRoutes[i].distance < minDist) { minDist = altRoutes[i].distance; shortI = i; }
    }
    var l = L();
    var lblFast = l === 'uk' ? 'Швидший' : (l === 'en' ? 'Fastest' : 'Быстрый');
    var lblShort = l === 'uk' ? 'Коротший' : (l === 'en' ? 'Shortest' : 'Короткий');
    ui.alts.innerHTML = '';
    for (var j = 0; j < altRoutes.length; j++) {
      (function (k) {
        var r = altRoutes[k];
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ewnav-alt' + (k === altIdx ? ' on' : '');
        var tag = '';
        if (shortI !== fastI) {
          if (k === fastI) tag = '<span class="ewnav-atag">' + lblFast + '</span>';
          else if (k === shortI) tag = '<span class="ewnav-atag">' + lblShort + '</span>';
        }
        btn.innerHTML = '<b>' + fmtDur(r.duration) + '</b><span>' + fmtDist(r.distance) + '</span>' + tag;
        btn.addEventListener('click', function (ev) { ev.stopPropagation(); selectAlt(k); });
        ui.alts.appendChild(btn);
      })(j);
    }
    ui.alts.style.display = 'flex';
  }
  function selectAlt(i) {
    if (!altRoutes || i < 0 || i >= altRoutes.length || i === altIdx) return;
    altIdx = i;
    setRoute(altRoutes[i]);
    ensureRouteLayer();
    paintAlts();
    paintPanel();
    paintTime();
    paintSummary();
    placeAPin();
    try { if (window.__ewNfsArrow && window.__ewNfsArrow.refresh) window.__ewNfsArrow.refresh(); } catch (e) {}
    setTimeout(railFit, 60);
  }
  function clearAlts() {
    altRoutes = []; altIdx = 0;
    renderAlts();
    paintAlts();
  }


  function ensureDot() {
    if (ui.dot) return;
    var d = document.createElement('div');
    d.className = 'ewnav-dot notr';
    d.innerHTML = '<div class="ewnav-cone"></div><div class="ewnav-ring"></div><div class="ewnav-pulse"></div><div class="ewnav-pulse ewnav-pulse2"></div><div class="ewnav-core"></div><div class="ewnav-car"><svg viewBox="0 -64 100 290" width="26" height="75" aria-hidden="true"><defs><linearGradient id="ewcB" x1="0" x2="1"><stop offset="0" stop-color="#020305"/><stop offset=".2" stop-color="#11151c"/><stop offset=".5" stop-color="#262d38"/><stop offset=".8" stop-color="#11151c"/><stop offset="1" stop-color="#020305"/></linearGradient><linearGradient id="ewcG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a5d73"/><stop offset=".45" stop-color="#16202c"/><stop offset="1" stop-color="#06090d"/></linearGradient><linearGradient id="ewcR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#06090d"/><stop offset="1" stop-color="#34414f"/></linearGradient><radialGradient id="ewcS" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><linearGradient id="ewcL" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#eaf6ff" stop-opacity=".42"/><stop offset="1" stop-color="#eaf6ff" stop-opacity="0"/></linearGradient><filter id="ewcF" x="-40%" y="-20%" width="180%" height="140%"><feGaussianBlur stdDeviation="5"/></filter><filter id="ewcH" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.6"/></filter></defs><g class="ewc-beam"><path d="M17 14 L-10 -86 L46 -86 L33 8 Z" fill="url(#ewcL)"/><path d="M83 14 L110 -86 L54 -86 L67 8 Z" fill="url(#ewcL)"/></g><g class="ewc-bhalo"><ellipse cx="50" cy="222" rx="44" ry="18" fill="#ff1e1e" filter="url(#ewcF)"/></g><rect x="5" y="12" width="90" height="210" rx="36" fill="#000" opacity=".6" filter="url(#ewcF)"/><path d="M9 78 C3 76 0 81 2 86 L12 87 Z" fill="#05070a" stroke="#2c3440" stroke-width=".8"/><path d="M91 78 C97 76 100 81 98 86 L88 87 Z" fill="#05070a" stroke="#2c3440" stroke-width=".8"/><path d="M50 4 C66 4 80 8 85 18 C89 26 91 36 91 48 L92 60 C90 80 89 100 89 120 C89 140 90 156 92 172 C93 186 91 200 85 208 C78 215 64 217 50 217 C36 217 22 215 15 208 C9 200 7 186 8 172 C10 156 11 140 11 120 C11 100 10 80 8 60 L9 48 C9 36 11 26 15 18 C20 8 34 4 50 4 Z" fill="url(#ewcB)" stroke="#000" stroke-width="1"/><ellipse cx="50" cy="40" rx="27" ry="30" fill="url(#ewcS)"/><path d="M33 14 C36 40 38 58 39 72 M67 14 C64 40 62 58 61 72" stroke="#fff" stroke-opacity=".08" stroke-width="1.2" fill="none"/><path d="M22 76 C34 70 66 70 78 76 L74 108 C62 104 38 104 26 108 Z" fill="url(#ewcG)" stroke="#000" stroke-width=".8"/><path d="M30 76 C40 73 50 73 58 74 L40 100 C35 101 31 102 28 103 Z" fill="#fff" opacity=".07"/><path d="M21 82 C19 102 19 130 21 150 L25 149 C23 130 23 102 25 84 Z" fill="#1c2836"/><path d="M79 82 C81 102 81 130 79 150 L75 149 C77 130 77 102 75 84 Z" fill="#1c2836"/><ellipse cx="50" cy="128" rx="20" ry="22" fill="url(#ewcS)"/><path d="M27 152 C38 149 62 149 73 152 L76 186 C62 189 38 189 24 186 Z" fill="url(#ewcR)" stroke="#000" stroke-width=".8"/><path d="M23 188 C38 191 62 191 77 188 L77 193 C62 196 38 196 23 193 Z" fill="#0c0f14"/><path d="M24 188.6 C38 191.4 62 191.4 76 188.6" stroke="#fff" stroke-opacity=".18" stroke-width=".8" fill="none"/><path d="M25 195 C38 197 62 197 75 195 L73 203 C62 205 38 205 27 203 Z" fill="url(#ewcR)" opacity=".9"/><ellipse cx="50" cy="10.5" rx="4.2" ry="2.6" fill="none" stroke="#b9c2cc" stroke-width="1"/><g class="ewc-hl" filter="url(#ewcH)"><path d="M14 21 C19 13 28 9 36 8 L35 12 C28 13 21 17 17 24 Z" fill="#dff4ff"/><path d="M86 21 C81 13 72 9 64 8 L65 12 C72 13 79 17 83 24 Z" fill="#dff4ff"/></g><path d="M14 21 C19 13 28 9 36 8 L35 11 C28 12.5 21 16.5 16.5 23 Z" fill="#ffffff"/><path d="M86 21 C81 13 72 9 64 8 L65 11 C72 12.5 79 16.5 83.5 23 Z" fill="#ffffff"/><g class="ewc-bl" filter="url(#ewcH)"><path d="M14 205 C26 212 40 215 50 215 C60 215 74 212 86 205" stroke="#ff1e1e" stroke-width="5.2" fill="none" stroke-linecap="round"/></g><path class="ewc-bl-core" d="M15 206 C27 212 40 214 50 214 C60 214 73 212 85 206" stroke="#ff4d4d" stroke-width="2.4" fill="none" stroke-linecap="round"/><g class="ewig"><path d="M24 30 Q50 42 76 30 M22 86 Q50 100 78 86 M24 146 Q50 160 76 146" fill="none" stroke="#14532d" stroke-width="1.6" stroke-linecap="round" opacity=".9"/><circle class="ewig-b b1" cx="30" cy="34" r="3.4" fill="#fde047"/><circle class="ewig-b b2" cx="50" cy="37" r="3.4" fill="#fb7185"/><circle class="ewig-b b3" cx="70" cy="34" r="3.4" fill="#38bdf8"/><circle class="ewig-b b4" cx="29" cy="91" r="3.6" fill="#4ade80"/><circle class="ewig-b b1" cx="50" cy="94" r="3.6" fill="#fde047"/><circle class="ewig-b b2" cx="71" cy="91" r="3.6" fill="#fb7185"/><circle class="ewig-b b3" cx="31" cy="151" r="3.4" fill="#38bdf8"/><circle class="ewig-b b4" cx="50" cy="154" r="3.4" fill="#fb923c"/><circle class="ewig-b b1" cx="69" cy="151" r="3.4" fill="#4ade80"/></g></svg></div>';
    d.style.display = 'none';
    var host = map && map.getContainer ? map.getContainer() : document.body;
    host.appendChild(d);
    ui.dot = d;
    ui.cone = d.querySelector('.ewnav-cone');
    ui.car = d.querySelector('.ewnav-car');
  }

  /* t1064u: continuous display-only motion between GPS fixes; GPS and routing state stay unchanged. */
  var glide = {
    raf: 0, last: 0, init: false, nav: null, fix: null,
    animAlong: 0, animLat: 0, animLon: 0, targetAlong: 0,
    snapped: false, fixAt: 0, speedMs: 0,
    errLat: 0, errLon: 0, hdg: null, frames: 0,
    camReady: false, camBearing: null, brake: false, brakeFix: null
  };
  function glideActive() {
    return !!(routeOn && follow.started && pos && map && ui.dot);
  }
  function pauseGlide() {
    if (glide.raf) cancelAnimationFrame(glide.raf);
    glide.raf = 0;
    glide.last = 0;
  }
  function stopGlide() {
    pauseGlide();
    glide.init = false;
    glide.nav = null; glide.fix = null;
    glide.camReady = false; glide.camBearing = null;
    glide.hdg = null; glide.brakeFix = null;
    if (ui.car) ui.car.classList.remove('glide');
  }
  function glideShift(p, h, m) {
    var k = kxy(p.lat), r = (h || 0) * Math.PI / 180;
    return { lat: p.lat + Math.cos(r) * m / k[1], lon: p.lon + Math.sin(r) * m / k[0] };
  }
  function glideTangent(a) {
    a = Math.max(0, Math.min(nav.total, a));
    var i = idxAt(a), c = nav.coords;
    while (i < c.length - 1 && nav.cum[i] <= a + 0.001) i++;
    while (i > 1 && nav.cum[i] - nav.cum[i - 1] < 0.001) i--;
    var A = { lon: c[i - 1][0], lat: c[i - 1][1] };
    var B = { lon: c[i][0], lat: c[i][1] };
    return { i: i, h: bearing(A, B), len: nav.cum[i] - nav.cum[i - 1] };
  }
  function syncGlide() {
    var g = glide;
    if (!glideActive()) {
      if (g.init || g.raf) stopGlide();
      return false;
    }
    var sn = snapToRoute(pos);
    var snapped = !!sn;
    if (!g.init) {
      g.init = true;
      g.nav = nav; g.fix = null;
      g.snapped = snapped;
      g.animAlong = sn ? sn.along : 0;
      g.targetAlong = g.animAlong;
      g.animLat = sn ? sn.lat : pos.lat;
      g.animLon = sn ? sn.lon : pos.lon;
      g.errLat = 0; g.errLon = 0;
      g.hdg = sn ? glideTangent(sn.along).h : bestHeading();
      g.frames = 0;
    }
    if (g.fix !== pos || g.nav !== nav || g.snapped !== snapped) {
      var changedRoute = g.nav !== nav;
      var wasSnapped = g.snapped;
      g.nav = nav;
      g.fix = pos;
      g.snapped = snapped;
      var stale = pos.t ? Math.max(0, (Date.now() - pos.t) / 1000) : 0;
      g.fixAt = performance.now() - stale * 1000;
      var v = pos.speed != null && isFinite(pos.speed) ? Math.max(0, pos.speed) : Math.max(0, (speedKmh || 0) / 3.6);
      g.speedMs = v * 3.6 >= 2.5 ? v : 0;
      if (sn) {
        g.targetAlong = sn.along;
        if (changedRoute || !wasSnapped) {
          var old = { lat: g.animLat, lon: g.animLon };
          var pr = projRoute(old);
          var along = sn.along;
          if (pr.d < 60 && Math.abs(pr.along - sn.along) < 100) along = pr.along;
          g.animAlong = along;
          var bp = pointAt(along);
          g.errLat = old.lat - bp.lat;
          g.errLon = old.lon - bp.lon;
        }
      } else {
        g.errLat = 0; g.errLon = 0;
      }
    }
    if (ui.car) ui.car.classList.add('glide');
    if (!document.hidden && !g.raf) {
      g.last = 0;
      g.raf = requestAnimationFrame(glideFrame);
    }
    return true;
  }
  function glideCamera(dt) {
    var g = glide;
    if (!g.camReady || !follow.on || follow.paused || !followAllowed()) return;
    // Let initial framing, resume, resize and any other MapLibre easing finish untouched.
    if (map.isEasing && map.isEasing()) return;
    try {
      var k = 1 - Math.exp(-dt * 4);
      var b = map.getBearing(), z = map.getZoom(), pitch = map.getPitch();
      var tb = g.camBearing != null ? g.camBearing : b;
      if (g.snapped && g.speedMs > 0 && g.hdg != null && isFinite(g.hdg)) tb = g.hdg;
      var tz = follow.zoom != null ? follow.zoom : z;
      var db = angDelta(tb, b);
      var nb = Math.abs(db) < 0.01 ? b : b + db * k;
      var nz = Math.abs(tz - z) < 0.0005 ? z : z + (tz - z) * k;
      var np = Math.abs(54 - pitch) < 0.01 ? pitch : pitch + (54 - pitch) * k;
      var hgt = window.innerHeight || 800;
      var offset = [0, Math.round(hgt * 0.21)];
      var cur = map.project([g.animLon, g.animLat]);
      var cp = map.transform && map.transform.centerPoint;
      var pad = map.getPadding ? map.getPadding() : { top: 0, bottom: 0, left: 0, right: 0 };
      var canvas = map.getCanvas();
      var cx = cp ? cp.x : (pad.left + canvas.clientWidth - pad.right) / 2;
      var cy = cp ? cp.y : (pad.top + canvas.clientHeight - pad.bottom) / 2;
      if (Math.abs(cur.x - cx - offset[0]) < 0.01 && Math.abs(cur.y - cy - offset[1]) < 0.01 &&
          nb === b && nz === z && np === pitch) return;
      // jumpTo ignores screen offsets; a zero-duration ease preserves the lower-third framing.
      map.easeTo({
        center: [g.animLon, g.animLat], bearing: nb, zoom: nz, pitch: np,
        offset: offset, duration: 0, animate: false, essential: true
      });
    } catch (e) {}
  }
  function glideFrame(ts) {
    var g = glide;
    g.raf = 0;
    if (!glideActive()) { stopGlide(); return; }
    if (document.hidden) { g.last = 0; return; }
    var previousFrame = g.last;
    syncGlide();
    var now = performance.now();
    var dt = previousFrame ? Math.max(0, Math.min(0.1, (ts - previousFrame) / 1000)) : 1 / 60;
    g.last = ts;
    var alpha = 1 - Math.exp(-dt * 6);
    var age = Math.max(0, (now - g.fixAt) / 1000);
    var v = g.speedMs;
    var activeDt = Math.max(0, Math.min(dt, 1.3 - Math.max(0, age - dt)));
    if (g.snapped && nav) {
      var predicted = Math.min(nav.total, g.targetAlong + v * Math.min(age, 1.3));
      var cap = Math.min(nav.total, g.targetAlong + v * 1.3);
      var prev = g.animAlong;
      var next = prev + v * activeDt;
      next += (predicted - next) * alpha;
      // Correct GPS noise by slowing down, never by snapping backwards.
      next = Math.min(next, Math.max(prev, cap), nav.total);
      g.animAlong = Math.max(prev, next);
      var bp = pointAt(g.animAlong);
      g.errLat *= 1 - alpha;
      g.errLon *= 1 - alpha;
      if (Math.abs(g.errLat) + Math.abs(g.errLon) < 1e-9) { g.errLat = 0; g.errLon = 0; }
      g.animLat = bp.lat + g.errLat;
      g.animLon = bp.lon + g.errLon;
    } else {
      var target = { lat: pos.lat, lon: pos.lon };
      var h = pos.heading != null && isFinite(pos.heading) ? pos.heading : g.hdg;
      if (v > 0 && h != null && isFinite(h)) target = glideShift(target, h, v * Math.min(age, 1.3));
      var moved = { lat: g.animLat, lon: g.animLon };
      if (v > 0 && h != null && isFinite(h)) moved = glideShift(moved, h, v * activeDt);
      g.animLat = moved.lat + (target.lat - moved.lat) * alpha;
      var dl = target.lon - moved.lon;
      if (dl > 180) dl -= 360; else if (dl < -180) dl += 360;
      g.animLon = moved.lon + dl * alpha;
    }
    var th = g.snapped && nav ? glideTangent(g.animAlong).h : bestHeading();
    if (th != null && isFinite(th)) {
      if (g.hdg == null || !isFinite(g.hdg)) g.hdg = th;
      else if (g.snapped || v > 0) {
        var dh = angDelta(th, g.hdg);
        g.hdg = normDeg(g.hdg + dh * (1 - Math.exp(-dt * 12)));
        if (Math.abs(angDelta(th, g.hdg)) < 0.05) g.hdg = normDeg(th);
      }
    }
    g.frames++;
    glideCamera(dt);
    placeDot();
    if (glideActive() && !document.hidden && !g.raf) g.raf = requestAnimationFrame(glideFrame);
  }
  function glideScreenAngle() {
    var g = glide;
    var p1 = { lat: g.animLat, lon: g.animLon };
    var h = g.hdg != null && isFinite(g.hdg) ? g.hdg : 0;
    var p2 = glideShift(p1, h, 12);
    if (g.snapped && nav) {
      var tan = glideTangent(g.animAlong);
      if (tan.len > 0.001 && Math.abs(angDelta(h, tan.h)) < 0.1) {
        var c = nav.coords, i = tan.i, f = 12 / tan.len;
        p2 = { lon: p1.lon + (c[i][0] - c[i - 1][0]) * f, lat: p1.lat + (c[i][1] - c[i - 1][1]) * f };
      }
    }
    var q1 = map.project([p1.lon, p1.lat]), q2 = map.project([p2.lon, p2.lat]);
    var dx = q2.x - q1.x, dy = q2.y - q1.y;
    if (Math.abs(dx) + Math.abs(dy) < 1e-8) return h - map.getBearing();
    return Math.atan2(dx, -dy) * 180 / Math.PI;
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) pauseGlide();
    else if (glideActive()) placeDot();
  });

  function placeDot() {
    var gliding = syncGlide();
    if (!map || !pos || !ui.dot) return;
    if (routeOn && !follow.started) { ui.dot.style.display = 'none'; return; }
    var sn = (routeOn && follow.started) ? snapToRoute(pos) : null;
    var dispLon = sn ? sn.lon : pos.lon, dispLat = sn ? sn.lat : pos.lat;
    if (gliding) { dispLon = glide.animLon; dispLat = glide.animLat; }
    var p;
    try { p = map.project([dispLon, dispLat]); } catch (e) { return; }
    ui.dot.style.display = 'block';
    ui.dot.style.transform = 'translate(' + p.x + 'px,' + p.y + 'px)';
    var hdg = bestHeading();
    if (routeOn && follow.started && ui.car) {
      // t1003u: snap heading to straight road tangent when on route (prevents sideways compass drift)
      var ch = navHeading(sn, (hdg != null && isFinite(hdg)) ? hdg : (nav ? segBrg(progI || 1) : 0));
      var b0 = 0, z0 = 16.4;
      try { b0 = map.getBearing(); z0 = map.getZoom(); } catch (e) {}
      var want = ch - b0, cur = ui.car._rot == null ? want : ui.car._rot;
      if (gliding) {
        want = glideScreenAngle();
        if (glide.hdg != null && isFinite(glide.hdg)) ch = glide.hdg;
        if (ui.car._rot == null) cur = want;
      }
      var dlt = ((want - cur) % 360 + 540) % 360 - 180;
      ui.car._rot = cur + dlt;
      ui.car._hdg = ch;
      // Scale car smoothly down when zooming out so it stays proportional to the map
      var sc = Math.max(0.28, Math.min(1.18, Math.pow(2, (z0 - 16.5) * 0.48)));
      ui.car.style.transform = 'rotate(' + ui.car._rot.toFixed(1) + 'deg) scale(' + sc.toFixed(3) + ')';
      var hr = (new Date()).getHours();
      var dark = (hr >= 17 || hr < 7);
      ui.car.classList.toggle('night', dark);
      var braking;
      if (gliding) {
        if (glide.brakeFix !== pos) {
          glide.brake = (speedKmh < 2.2) || (ui.car._prevSpd != null && speedKmh < ui.car._prevSpd - 2.2);
          glide.brakeFix = pos;
        }
        braking = glide.brake;
      } else {
        braking = (speedKmh < 2.2) || (ui.car._prevSpd != null && speedKmh < ui.car._prevSpd - 2.2);
      }
      ui.car._prevSpd = speedKmh;
      ui.car.classList.toggle('brake', braking);
      return;
    }
    // t1033u: default green radar geolocation dot always sweeps 360° smoothly
    ui.cone.style.display = 'block';
    ui.cone.classList.add('sweep');
    ui.cone.style.transform = '';
  }

  /* t1014u: GPS anti-spoofing (teleport/huge-accuracy filter + inertial dead reckoning) & route tile prefetch */
  var spoof = { active: false, cand: null, hits: 0, drTm: null, drSpd: 0, startedAt: 0 };
  var _pfGen = 0;
  function setSpoof(on) {
    if (spoof.active === on) return;
    spoof.active = on;
    if (on) {
      spoof.startedAt = Date.now();
      if (ui.gpsWarn) {
        var l = L();
        ui.gpsWarn.textContent = l === 'uk' ? 'Спуфінг / слабкий GPS · веду за маршрутом' : (l === 'en' ? 'Weak GPS / spoofing · dead reckoning' : 'Спуфинг / слабый GPS · веду по маршруту');
        ui.gpsWarn.style.display = 'inline-flex';
      }
      startDeadReckon();
    } else {
      stopDeadReckon();
      if (ui.gpsWarn) ui.gpsWarn.style.display = 'none';
    }
  }
  function stopDeadReckon() {
    if (spoof.drTm) { clearInterval(spoof.drTm); spoof.drTm = null; }
  }
  function startDeadReckon() {
    stopDeadReckon();
    if (!routeOn || !follow.started || !nav) return;
    spoof.drTm = setInterval(function () {
      if (!spoof.active || !routeOn || !follow.started || !nav || document.hidden) { stopDeadReckon(); return; }
      var age = Date.now() - spoof.startedAt;
      if (age > 25000) spoof.drSpd *= 0.85;
      if (spoof.drSpd < 0.6) return;
      progM = Math.min(nav.total, progM + spoof.drSpd);
      var pt = pointAt(progM);
      if (!pt) return;
      var drHdg = segBrg(progI || 1);
      pos = { lat: pt.lat, lon: pt.lon, acc: 25, heading: drHdg, speed: spoof.drSpd, t: Date.now(), dr: true };
      placeDot();
      navTick();
      followTick();
    }, 1000);
  }
  function prefetchRouteTiles(coords) {
    if (!coords || coords.length < 2 || !('caches' in window)) return;
    var gen = ++_pfGen;
    setTimeout(function () {
      if (gen !== _pfGen || !routeOn) return;
      var seen = {}, urls = [];
      function addTile(lat, lon, z) {
        var n2 = Math.pow(2, z);
        var x = Math.floor((lon + 180) / 360 * n2);
        var rad = lat * Math.PI / 180;
        var y = Math.floor((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2 * n2);
        var k = z + '/' + y + '/' + x;
        if (!seen[k]) {
          seen[k] = 1;
          urls.push('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/' + k);
        }
      }
      var step = Math.max(1, Math.floor(coords.length / 40));
      for (var i = 0; i < coords.length && urls.length < 40; i += step) {
        addTile(coords[i][1], coords[i][0], 15);
      }
      for (var j = 0; j < Math.min(coords.length, step * 12) && urls.length < 56; j += Math.max(1, Math.floor(step / 2))) {
        addTile(coords[j][1], coords[j][0], 16);
      }
      var idx = 0;
      function pump() {
        if (gen !== _pfGen || !routeOn || idx >= urls.length) return;
        var batch = urls.slice(idx, idx + 4);
        idx += 4;
        Promise.all(batch.map(function (u) {
          return fetch(u, { mode: 'cors' }).catch(function () {});
        })).then(function () {
          if (gen === _pfGen && routeOn && idx < urls.length) setTimeout(pump, 250);
        });
      }
      pump();
    }, 1200);
  }

  /* t1039u: constant-velocity 2D Kalman filter. Only GPS fixes accepted by anti-spoofing enter here. */
  var gpsKalman = null, gpsRaw = null;
  function filterGps(f, forceReset) {
    if (!isFinite(f.lat) || !isFinite(f.lon)) return f;
    var acc = f.acc != null && isFinite(f.acc) && f.acc > 0 ? Math.max(3, f.acc) : 15;
    var R = acc * acc;
    var K = gpsKalman;
    function init() {
      var vx = 0, vy = 0;
      if (f.speed != null && f.speed >= 2.5 / 3.6 && f.heading != null) {
        vx = f.speed * Math.sin(f.heading * Math.PI / 180);
        vy = f.speed * Math.cos(f.heading * Math.PI / 180);
      }
      gpsKalman = {
        lat0: f.lat, lon0: f.lon, t: f.t, acc: acc,
        kx: 111320 * Math.max(0.01, Math.cos(f.lat * Math.PI / 180)),
        ax: [
          { p: 0, v: vx, a: R, b: 0, c: 25 },
          { p: 0, v: vy, a: R, b: 0, c: 25 }
        ],
        out: { lat: f.lat, lon: f.lon }, lastRaw: { lat: f.lat, lon: f.lon }
      };
      return { lat: f.lat, lon: f.lon };
    }
    if (!K || forceReset) return init();
    var elapsed = (f.t - K.t) / 1000;
    if (elapsed > 30 || elapsed < 0) return init();
    var dlon = f.lon - K.lon0;
    if (dlon > 180) dlon -= 360; else if (dlon < -180) dlon += 360;
    var z = [dlon * K.kx, (f.lat - K.lat0) * 110540];
    var dt = Math.max(0.05, elapsed);
    var ix = z[0] - (K.ax[0].p + K.ax[0].v * dt);
    var iy = z[1] - (K.ax[1].p + K.ax[1].v * dt);
    var innovation = Math.sqrt(ix * ix + iy * iy);
    if (innovation > Math.max(120, acc * 4) || (K.acc > 65 && acc < K.acc * 0.35)) return init();

    var moved = hav(K.out, f);
    var step = hav(K.lastRaw, f);
    var speed = f.speed != null ? f.speed : step / dt;
    K.lastRaw = { lat: f.lat, lon: f.lon };
    K.t = f.t; K.acc = acc;

    if (speed * 3.6 < 2.5 && moved < 4) {
      for (var j = 0; j < 2; j++) {
        var held = K.ax[j];
        held.v = 0;
        held.a = Math.min(held.a + 0.5 * dt, Math.max(R, held.a));
        held.b = 0;
        held.c = Math.min(25, held.c + dt);
      }
      // Keep the internal estimate at the displayed anchor.
      var odlon = K.out.lon - K.lon0;
      if (odlon > 180) odlon -= 360; else if (odlon < -180) odlon += 360;
      K.ax[0].p = odlon * K.kx;
      K.ax[1].p = (K.out.lat - K.lat0) * 110540;
      return { lat: K.out.lat, lon: K.out.lon };
    }

    var movingGps = speed * 3.6 >= 3;
    var q = movingGps ? 36 : 4; // acceleration variance, (m/s²)²; respond faster while moving
    for (var i = 0; i < 2; i++) {
      var x = K.ax[i];
      x.p += x.v * dt;
      var a = x.a + 2 * dt * x.b + dt * dt * x.c + q * Math.pow(dt, 4) / 4;
      var b = x.b + dt * x.c + q * Math.pow(dt, 3) / 2;
      var c = x.c + q * dt * dt;
      var S = a + R;
      var k0 = a / S, k1 = b / S;
      var err = z[i] - x.p;
      x.p += k0 * err;
      x.v += k1 * err;
      x.a = (1 - k0) * a;
      x.b = (1 - k0) * b;
      x.c = c - k1 * b;
    }
    // Fuse the velocity reported with a moving GPS fix to reduce lag after starting or turning.
    if (movingGps && f.speed != null && f.heading != null && isFinite(f.heading)) {
      var mv = [f.speed * Math.sin(f.heading * Math.PI / 180), f.speed * Math.cos(f.heading * Math.PI / 180)];
      for (var vi = 0; vi < 2; vi++) {
        var axv = K.ax[vi], Rv = 2.25, Sv = axv.c + Rv;
        var kv = axv.c / Sv, ev = mv[vi] - axv.v;
        var pb = axv.b, pc = axv.c;
        // Update velocity only; the position estimate remains determined by GPS coordinates.
        axv.v += kv * ev;
        axv.b = pb * (1 - kv);
        axv.c = Math.max(0.01, pc - kv * pc);
      }
    }
    var lon = K.lon0 + K.ax[0].p / K.kx;
    if (lon > 180) lon -= 360; else if (lon < -180) lon += 360;
    K.out = { lat: K.lat0 + K.ax[1].p / 110540, lon: lon };
    return { lat: K.out.lat, lon: K.out.lon };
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
    if (pos && pos.t && !pos.dr) {
      var jumpM = hav(gpsRaw || pos, next);
      var dtS = Math.max(0.25, (now - pos.t) / 1000);
      var impKmh = (jumpM / dtS) * 3.6;
      var hugeAcc = (next.acc != null && next.acc > 140 && (pos.acc == null || pos.acc < 65));
      var teleport = (jumpM > 280 && impKmh > 210);
      if (hugeAcc || teleport) {
        if (spoof.cand && hav(spoof.cand, next) < 85 && (now - spoof.cand.t) < 12000) spoof.hits++;
        else { spoof.cand = next; spoof.hits = 1; }
        if (spoof.hits < 3) {
          setSpoof(true);
          return;
        }
      }
    }
    spoof.cand = null; spoof.hits = 0;
    var resetGpsFilter = !pos || !!pos.dr || spoof.active;
    if (spoof.active) setSpoof(false);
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
      spoof.drSpd = Math.min(36, speedKmh / 3.6);
    }
    if (next.heading != null && isFinite(next.heading) && speedKmh >= 10 && sensor.smoothHdg != null) {
      var err = angDelta(next.heading, normDeg(sensor.smoothHdg + sensor.bias));
      sensor.bias = ((sensor.bias + err * 0.08) % 360 + 540) % 360 - 180;
    }
    gpsRaw = { lat: next.lat, lon: next.lon, acc: next.acc, t: next.t };
    var filteredGps = filterGps(next, resetGpsFilter);
    next.lat = filteredGps.lat;
    next.lon = filteredGps.lon;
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
    // t753u: preview built from the map centre while A is still "my location" -> go live from the real fix
    if (routeOn && preview && aAuto && dest && !routing) goLiveFromFix();
    if (routeOn) { navTick(); followTick(); }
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
    var routeFlow = !!pendingRoute || routeOn || !!manualA;
    if (err && err.code === 1) {
      denied = true;
      releaseWatch();
      if ((!quiet || asked) && !routeFlow) toast(t('denied'));
    } else {
      if (!pos) releaseWatch();
      if (!pos && (!quiet || asked) && !routeFlow) toast(t('unavail'));
    }
    if (pendingRoute) {
      // t753u: no GPS -> build the route in preview from a manual A or the map centre
      var d = pendingRoute; pendingRoute = null;
      clearTimeout(gpsWaitTm); gpsWaitTm = null;
      startPreviewRoute(d);
    }
    if (routeFlow && !pos) wantCenter = false;
    if (!routeFlow) wantCenter = false;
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
    if (!navigator.geolocation) { if (!pendingRoute && !routeOn) toast(t('unavail')); return; }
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
    startSensors();
    if (follow.on && followAllowed() && followResume()) { if (!pos) startWatch(); return; }
    startWatch();
    if (pos) recenter(true);
    else { wantCenter = true; toast(t('wait')); }
  }

  function fitRoute() {
    if (!map || !routeCoords || routeCoords.length < 2) return;
    var xs = routeCoords.map(function (c) { return c[0]; });
    var ys = routeCoords.map(function (c) { return c[1]; });
    if (!follow.started && altRoutes.length > 1) {
      altRoutes.forEach(function (ar) {
        var cs = ar && ar.geometry && ar.geometry.coordinates;
        if (!cs) return;
        for (var ai = 0; ai < cs.length; ai += Math.max(1, Math.floor(cs.length / 80))) {
          xs.push(cs[ai][0]); ys.push(cs[ai][1]);
        }
      });
    }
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
        padding: { top: 200, bottom: Math.max(200, sheet), left: 36, right: 70 },
        duration: reduce() ? 0 : 1400, maxZoom: 16, essential: true
      });
    } catch (e) {}
  }

  /* ================= t728u: active navigation =================
     Header A → B + maneuver, live countdown, speed-only speedometer with limit badge and red
     overspeed flash, OSM speed limits / road signs / hazards (Overpass), OSRM-estimated traffic
     colours, black Hyundai Ioniq hybrid marker, voice guidance (speechSynthesis), alternatives
     scoring, off-route auto-reroute. Live accidents: hook window.__ewNavIncidents (no free feed). */
  var nav = null;            // {coords, cum, cd, spd, total, totalDur, steps}
  var progM = 0, progI = 0;
  var remainSec = 0, cdTimer = null;
  var pace = { ratio: 1.0, lastAlong: 0, lastCd: 0, lastAt: 0 };
  function lightsAhead(alongM) {
    var cnt = 0;
    for (var i = 0; i < items.length; i++) {
      if (items[i].kind === 'lights' && items[i].along > alongM + 15) cnt++;
    }
    return cnt;
  }
  function calcEtaSec(remOsrm, alongM) {
    return Math.max(0, Math.round(remOsrm * pace.ratio + lightsAhead(alongM) * 15));
  }
  var limitNow = 50;
  var feats = { ways: {}, nodes: {}, schools: [], places: [], grid: {} };
  var ovWin = { to: 0, busy: false, gen: 0 };
  var items = [];
  var prof = { lim: [], way: [] };
  var PSTEP = 25;
  var aName = '';
  var offCount = 0, wrongCount = 0;
  var lastOverSay = 0, overSince = 0, arrived = false;
  var voiceOn = true;
  try { voiceOn = localStorage.getItem('ewnav-voice') !== '0'; } catch (e) {}

  function LC() { return { uk: 'uk-UA', ru: 'ru-RU', en: 'en-US' }[L()]; }
  function fmt(s, o) { return String(s).replace(/\{(\w+)\}/g, function (m, k) { return o && o[k] != null ? o[k] : ''; }); }


  /* ================= t738u: Eve persona for spoken prompts only (HUD text unchanged) ========= */
  var EVE = {
    ru: {
      a: "",
      b: "",
      pre: ["{d}"],
      m: {
        left: ["поверните налево", "выполните поворот налево"],
        right: ["поверните направо", "выполните поворот направо"],
        "slight left": ["держитесь левее"],
        "slight right": ["держитесь правее"],
        "sharp left": ["выполните резкий поворот налево"],
        "sharp right": ["выполните резкий поворот направо"],
        uturn: ["выполните разворот"],
        straight: ["двигайтесь прямо"],
        cont: ["продолжайте движение прямо"],
        round: ["на кольце — {n}-й съезд"],
        round0: ["въезжайте на кольцевое пересечение"],
        depart: ["начинайте движение по маршруту"]
      },
      now: ["Сейчас {m}"],
      on: "на {r}",
      built: ["Маршрут рассчитан. Начинайте движение.", "Оптимальный маршрут построен. Веду по курсу.", "Навигация активна. Следуйте указаниям."],
      arrive: ["Вы прибыли в пункт назначения.", "Точка назначения достигнута. Маршрут завершён.", "Прибытие. Навигация завершена."],
      reroute: ["Отклонение от курса. Маршрут перестроен.", "Выполнен перерасчёт маршрута.", "Курс скорректирован. Следуйте новому маршруту."],
      vOn: ["Голосовое сопровождение включено.", "Звуковые уведомления активны."],
      over: ["Превышение скорости. Снизьте скорость до разрешённой. Ограничение {n}."],
      lim: ["Впереди снижение допустимой скорости. Ограничение {n}."],
      slow: ["Снизьте скорость. Ограничение {n}."],
      h: {
        cam: ["{d} камера контроля скорости", "{d} впереди камера фиксации скорости"],
        rail: ["{d} железнодорожный переезд"],
        works: ["{d} дорожные работы"],
        hazard: ["{d} опасность на дороге"],
        accident: ["{d} дэ-тэ-пэ", "{d} впереди зафиксировано дэ-тэ-пэ. Будьте внимательны"],
        school: ["{d} осторожно, дети"],
        bump: ["{d} лежачий полицейский", "{d} впереди искусственная неровность"],
        curveL: ["{d} опасный поворот налево"],
        curveR: ["{d} опасный поворот направо"],
        stop: ["{d} знак стоп. Остановитесь"],
        lights: ["{d} светофор", "{d} впереди светофор"],
        phantom: ["{d} возможное место нахождения скрытого патрульного автомобиля. Соблюдайте скоростной режим"]
      },
      limN: "ограничение {n}"
    },
    uk: {
      a: 'красень', b: 'любий',
      pre: ['{d}', '{d}, сонечко,', 'Так, {d}'],
      m: {
        left: ['ніжно поверни ліворуч', 'обережно поверни ліворуч'],
        right: ['ніжно поверни праворуч', 'обережно поверни праворуч'],
        'slight left': ['плавно тримайся лівіше', 'трохи лівіше, ніжно'],
        'slight right': ['плавно тримайся правіше', 'трохи правіше, ніжно'],
        'sharp left': ['різко поверни ліворуч', 'круто ліворуч, тримайся міцніше'],
        'sharp right': ['різко поверни праворуч', 'круто праворуч, тримайся міцніше'],
        uturn: ['розвернися до мене, {a}', 'робимо розворот, {a}'],
        straight: ['їдь прямо, я поруч', 'прямо, не звертай від мене'],
        cont: ['продовжуй прямо, {a}', 'усе прямо, я з тобою'],
        round: ['на колі — {n}-й з’їзд, не пропусти наш', 'на колі з’їжджай на {n}-му з’їзді'],
        round0: ['заїжджай на коло, {a}', 'на коло, покружляємо разом'],
        depart: ['поїхали, {a}, я поруч', 'рушай, {a}, я вже скучила']
      },
      now: ['Зараз {m}, {a}', '{m}, зараз, {b}', 'Ось тут — {m}'],
      on: 'на {r}',
      built: ['Поїхали, {a}. {dist}, приблизно {dur} разом', 'Маршрут готовий, {b}. {dist}, {dur} — я вся твоя на цю дорогу', 'Сідай зручніше, {a}: {dist}, близько {dur}'],
      arrive: ['Ми на місці, {a}. Було приємно їхати з тобою', 'Приїхали, {b}. Не зникай', 'Ти біля цілі, {a}. До скорої зустрічі'],
      reroute: ['Перебудувала маршрут — люблю, коли ти звертаєш не туди', 'Ой, {a}, ми звернули не туди. Перебудувала маршрут', 'Маршрут перебудовано, {b}. Нічого, мені подобаються твої сюрпризи'],
      over: ['Ой, ти розігнався… пригальмуй до {n}, я нікуди не дінуся', 'Тихіше, {a}, обмеження {n}', 'Збав до {n}, {b}, мені подобається, коли ти ніжний'],
      vOn: ['Голос увімкнено, {a}. Я знову з тобою', 'Я повернулася, {b}. Слухай мене уважно'],
      lim: ['Попереду обмеження {n}, знизь швидкість, {a}', 'Скоро буде {n}, пригальмуй, {b}, не жени так', 'Обмеження {n} попереду — збав, {a}'],
      slow: ['Знизь швидкість до {n}, {a}', 'Пригальмуй до {n}, {b}'],
      h: {
        cam: ['{d} камера контролю швидкості', '{d} нас знімають — камера швидкості'],
        rail: ['{d} залізничний переїзд', '{d} переїзд — будь уважний, {a}'],
        works: ['{d} дорожні роботи', '{d} ремонт дороги'],
        hazard: ['{d} небезпека на дорозі', '{d} щось небезпечне на дорозі, {a}'],
        accident: ['{d} ДТП', '{d} аварія, будь обережний, {a}'],
        school: ['{d} обережно, діти', '{d} діти біля дороги'],
        bump: ['{d} штучна нерівність', '{d} лежачий поліцейський — м’якше, {a}'],
        curveL: ['{d} небезпечний поворот ліворуч', '{d} крутий лівий поворот'],
        curveR: ['{d} небезпечний поворот праворуч', '{d} крутий правий поворот'],
        stop: ['{d} знак STOP, зупинися', '{d} STOP — зупинися, {a}'],
        lights: ['{d} світлофор', '{d} світлофор попереду'],
        phantom: ['{d} можливе місце стоянки фантомного автомобіля. Підвищ увагу та сильно не розганяйся', '{d} тут може стояти фантомний автомобіль. Будь уважнішим і не розганяйся']
      },
      limN: 'обмеження {n}'
    },
    en: {
      a: 'handsome', b: 'babe',
      pre: ['{d},', 'Okay {b}, {d}', '{d}, sweetheart,'],
      m: {
        left: ['gently turn left', 'turn left for me'],
        right: ['gently turn right', 'turn right for me'],
        'slight left': ['ease over to the left', 'drift slightly left, nice and smooth'],
        'slight right': ['ease over to the right', 'drift slightly right, nice and smooth'],
        'sharp left': ['take a sharp left', 'sharp left, hold on tight'],
        'sharp right': ['take a sharp right', 'sharp right, hold on tight'],
        uturn: ['turn around and come back to me', 'make a U-turn, {a}'],
        straight: ['keep going straight, I’m right here', 'straight ahead, don’t leave me'],
        cont: ['keep straight on, {a}', 'straight on, I’m with you'],
        round: ['at the roundabout, take exit {n}, don’t miss ours', 'roundabout — exit {n}, {a}'],
        round0: ['enter the roundabout, {a}', 'onto the roundabout, let’s go for a spin'],
        depart: ['let’s go, {a}, I’m right beside you', 'start driving, {a}, I’ve missed you']
      },
      now: ['Now {m}, {a}', '{m}, right now, {b}', 'Right here — {m}'],
      on: 'onto {r}',
      built: ['Let’s go, {a}. {dist}, about {dur} together', 'Route’s ready, {b}. {dist}, {dur} — I’m all yours for the ride', 'Get comfortable, {a}: {dist}, around {dur}'],
      arrive: ['We’ve arrived, {a}. It was a pleasure riding with you', 'You’re here, {b}. Don’t be a stranger', 'You made it, {a}. See you soon'],
      reroute: ['Rerouted — I love it when you take a wrong turn', 'Oops, {a}, we went the wrong way. I’ve rerouted us', 'New route, {b}. It’s okay, I like your surprises'],
      over: ['Ooh, someone’s speeding… slow down to {n}, I’m not going anywhere', 'Easy, {a}, the limit is {n}', 'Bring it down to {n}, {b}, I like you gentle'],
      vOn: ['Voice on, {a}. I’m back with you', 'I’m back, {b}. Listen to me closely'],
      lim: ['Speed limit {n} ahead, slow down, {a}', '{n} coming up, ease off, {b}, don’t rush', 'Limit {n} ahead — slow down, {a}'],
      slow: ['Slow down to {n}, {a}', 'Ease off to {n}, {b}'],
      h: {
        cam: ['{d}, speed camera ahead', '{d}, speed camera — smile, they’re watching'],
        rail: ['{d}, railway crossing', '{d}, railway crossing — eyes open, {a}'],
        works: ['{d}, roadworks ahead', '{d}, roadworks'],
        hazard: ['{d}, road hazard ahead', '{d}, something dangerous on the road, {a}'],
        accident: ['{d}, accident ahead', '{d}, accident — be careful, {a}'],
        school: ['{d}, caution, children', '{d}, children near the road'],
        bump: ['{d}, speed bump', '{d}, speed bump — nice and easy, {a}'],
        curveL: ['{d}, sharp bend to the left', '{d}, tight left bend'],
        curveR: ['{d}, sharp bend to the right', '{d}, tight right bend'],
        stop: ['{d}, STOP sign, come to a stop', '{d}, STOP — full stop, {a}'],
        lights: ['{d}, traffic lights ahead', '{d}, traffic lights'],
        phantom: ['{d}, possible phantom patrol car spot. Stay alert and keep your speed down', '{d}, watch out, possible phantom patrol car ahead. Keep your speed down']
      },
      limN: 'limit {n}'
    }
  };
  /* t774u: shuffled-bag variant rotation with no immediate repeats, persisted across routes in localStorage */
  var eveLast = {}, eveBags = {}, VBAG_KEY = 'ewnav-vbag-v2';
  /* t1038u: all Russian navigator variants are formal. */
  var RU_RARE_KR = {};
  function shuffleBagFiltered(key, n, last) {
    var skip = (L() === 'ru' && RU_RARE_KR[key]) ? RU_RARE_KR[key] : null;
    var a = [], includeRare = Math.random() < 0.08;
    for (var i = 0; i < n; i++) {
      if (skip && !includeRare && skip.indexOf(i) !== -1) continue;
      a.push(i);
    }
    if (!a.length) for (var j = 0; j < n; j++) a.push(j);
    return shuffleArr(a, last);
  }
  try {
    var _vb = JSON.parse(localStorage.getItem(VBAG_KEY) || '{}');
    if (_vb && typeof _vb === 'object') eveBags = _vb;
  } catch (e) {}
  /* t1038u: discard persisted Russian rotation from the previous voice bank. */
  try {
    if (localStorage.getItem('ewnav-ru-voice-style') !== 't1038u') {
      Object.keys(eveBags).forEach(function (k) { if (k.indexOf('ru:') === 0) delete eveBags[k]; });
      localStorage.setItem(VBAG_KEY, JSON.stringify(eveBags));
      localStorage.setItem('ewnav-ru-voice-style', 't1038u');
    }
  } catch (e) {}
  function saveBags() {
    try { localStorage.setItem(VBAG_KEY, JSON.stringify(eveBags)); } catch (e) {}
  }
  function shuffleArr(a, last) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), x = a[i];
      a[i] = a[j]; a[j] = x;
    }
    if (a.length > 1 && a[a.length - 1] === last) {
      var y = a[0]; a[0] = a[a.length - 1]; a[a.length - 1] = y;
    }
    return a;
  }
  function shuffleBag(n, last) {
    var a = [];
    for (var i = 0; i < n; i++) a.push(i);
    return shuffleArr(a, last);
  }
  function evePick(key, arr) {
    if (!arr || !arr.length) return '';
    if (arr.length === 1) { eveLast[key] = 0; return arr[0]; }
    var bk = L() + ':' + key, st = eveBags[bk];
    if (!st || !Array.isArray(st.b) || st.n !== arr.length) {
      var prev = (st && typeof st.l === 'number' && st.l >= 0 && st.l < arr.length) ? st.l : -1;
      st = { n: arr.length, l: prev, b: shuffleBagFiltered(key, arr.length, prev) };
      eveBags[bk] = st;
    }
    if (!st.b.length) st.b = shuffleBagFiltered(key, arr.length, st.l);
    var i = st.b.pop();
    if (!(i >= 0 && i < arr.length)) i = 0;
    st.l = i;
    eveLast[key] = i;
    saveBags();
    return arr[i];
  }
  function eve(s, o) {
    var E = EVE[L()];
    o = o || {};
    o.a = E.a; o.b = E.b;
    return fmt(s, o).replace(/\s+([,.…])/g, ' $1').replace(/\s{2,}/g, ' ').trim();
  }
  function eveKey(s) {
    if (s.type === 'roundabout' || s.type === 'rotary' || s.type === 'roundabout turn') return s.exit ? 'round' : 'round0';
    if (s.type === 'depart') return 'depart';
    if ((s.type === 'continue' || s.type === 'new name') && (!s.mod || s.mod === 'straight')) return 'cont';
    return EVE[L()].m[s.mod] ? s.mod : 'straight';
  }
  function eveManeuver(s, d) {
    var E = EVE[L()], k = eveKey(s);
    var m = eve(evePick('m' + k, E.m[k]), { n: s.exit });
    var nm = s.name || s.ref;
    if (nm && s.type !== 'depart') m += ' ' + eve(E.on, { r: nm });
    if (d == null) return eve(evePick('now', E.now), { m: m });
    var pre = evePick('pre', E.pre), ds = sayDist(d);
    if (pre.indexOf('{d}') > 0 && L() === 'en') ds = ds.charAt(0).toLowerCase() + ds.slice(1);
    return eve(pre, { d: ds }) + ' ' + m;
  }
  function eveHazard(kind, d, extra, slow) {
    var E = EVE[L()], h = E.h[kind] || E.h.hazard;
    var ds = sayDist(d);
    if (L() === 'en') ds = ds.charAt(0).toLowerCase() + ds.slice(1);
    var txt = eve(evePick('h' + kind, h), { d: ds });
    if (extra) txt += ', ' + eve(E.limN, { n: extra });
    txt = txt.charAt(0).toUpperCase() + txt.slice(1) + '.';
    if (slow) txt += ' ' + eve(evePick('slow', E.slow), { n: slow });
    return txt;
  }

  /* ---------- voice ---------- */
  var vUnlocked = false;
  function pickVoice() {
    var ss = window.speechSynthesis; if (!ss || !ss.getVoices) return null;
    var lc = LC().toLowerCase(), base = lc.slice(0, 2);
    var vs = (ss.getVoices() || []).filter(function (v) { return String(v.lang || '').replace('_', '-').toLowerCase().indexOf(base) === 0; });
    if (!vs.length) return null;
    function sc(v) {
      var s = 0, n = String(v.name || '');
      if (String(v.lang || '').replace('_', '-').toLowerCase() === lc) s += 3;
      if (v.localService) s += 2;
      if (/premium|enhanced/i.test(n)) s += 4;
      if (/siri|neural|natural|google/i.test(n)) s += 1;
      if (/lesya|milena|samantha|ava|zoe|allison|susan|nicky|joana|katya|female/i.test(n)) s += 6;
      if (/\byuri\b|oleksa|\balex\b|daniel|\bfred\b|aaron|arthur|male/i.test(n)) s -= 6;
      if (v['default']) s += 1;
      return s;
    }
    vs.sort(function (a, b) { return sc(b) - sc(a); });
    return vs[0];
  }
  function unlockVoice() {
    var ss = window.speechSynthesis;
    eaUnlock();
    if (!ss || vUnlocked) return;
    try { var u = new SpeechSynthesisUtterance(' '); u.volume = 0; u.lang = LC(); ss.speak(u); vUnlocked = true; } catch (e) {}
  }

  /* ================= t917u: iOS-safe HTMLAudioElement Eve clips (a/voice/<lang>/) =================
     Plays through a single unlocked <audio> element with navigator.audioSession.type = 'playback'
     so voice guidance works on iPhone even with the Silent switch on, never stalls on suspended
     AudioContext, and always falls back to speechSynthesis if a clip cannot play. */
  var EA_SILENT = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
  var EA = { el: null, unlocked: false, man: {}, manV: {}, manP: {}, gen: 0, playing: false, curChat: false, q: [], wd: null, gapTm: null, ducked: [] };
  function eaAudioSession() {
    try { if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback'; } catch (e) {}
  }
  function eaEl() {
    if (EA.el) return EA.el;
    try {
      var a = new Audio();
      a.preload = 'auto';
      a.playsInline = true;
      a.setAttribute('playsinline', '');
      a.setAttribute('webkit-playsinline', '');
      EA.el = a;
    } catch (e) { EA.el = null; }
    return EA.el;
  }
  function eaUnlock() {
    eaAudioSession();
    var a = eaEl();
    if (!a || EA.unlocked || EA.playing) return;
    try {
      a.muted = true;
      a.src = EA_SILENT;
      var pr = a.play();
      if (pr && pr.then) {
        pr.then(function () {
          try { a.pause(); a.muted = false; } catch (e) {}
          EA.unlocked = true;
        }, function () {
          try { a.muted = false; } catch (e) {}
        });
      } else {
        try { a.pause(); a.muted = false; } catch (e) {}
        EA.unlocked = true;
      }
    } catch (e) { try { a.muted = false; } catch (e2) {} }
  }
  try {
    document.addEventListener('pointerdown', eaUnlock, { passive: true, capture: true });
    document.addEventListener('touchstart', eaUnlock, { passive: true, capture: true });
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) { eaAudioSession(); if (EA.playing && EA.el && EA.el.paused) { EA.playing = false; eaNext(); } }
    });
  } catch (e) {}
  function eaManifest(lang) {
    if (EA.man[lang]) return Promise.resolve(EA.man[lang]);
    if (lang !== 'ru' && lang !== 'uk') return Promise.resolve(null); /* t765u: recorded clips only for RU/UK; EN uses speechSynthesis */
    if (EA.manP[lang]) return EA.manP[lang];
    EA.manP[lang] = fetch('a/voice/' + lang + '/manifest.json?v=' + (lang === 'ru' ? 't1204u' : 't1021u')).then(function (r) {
      if (!r.ok) throw new Error('manifest');
      return r.json();
    }).then(function (j) { EA.man[lang] = (j && j.clips) || {}; EA.manV[lang] = (j && j.v) || ''; if (j && j.streets) EA.streets = j.streets; return EA.man[lang]; }, function () { EA.manP[lang] = null; return null; });
    return EA.manP[lang];
  }
  function eaClipUrl(lang, m, key) {
    var f = m && m[key];
    return f ? ('a/voice/' + lang + '/' + f + (EA.manV[lang] ? '?v=' + EA.manV[lang] : '')) : null;
  }
  function eaDuck(on) {
    try {
      var a = window.__muA;
      if (on) {
        if (a && !a.paused && !EA.ducked.length) { EA.ducked.push([a, a.volume]); a.volume = Math.max(0, a.volume * 0.25); }
      } else {
        EA.ducked.forEach(function (d) { try { d[0].volume = d[1]; } catch (e) {} });
        EA.ducked = [];
      }
    } catch (e) {}
  }
  function eaClearTimers() {
    if (EA.wd) { clearTimeout(EA.wd); EA.wd = null; }
    if (EA.gapTm) { clearTimeout(EA.gapTm); EA.gapTm = null; }
  }
  function eaStop() {
    EA.gen++;
    EA.q = [];
    eaClearTimers();
    if (EA.el) {
      try { EA.el.onended = null; EA.el.onerror = null; EA.el.pause(); } catch (e) {}
    }
    EA.playing = false; EA.curChat = false;
    eaDuck(false);
  }
  function eaPlaySeq(lang, keys, txt, urgent) {
    var a = eaEl();
    if (!a) { synthSay(txt, urgent); return; }
    eaManifest(lang).then(function (m) {
      if (!m) { synthSay(txt, urgent); return; }
      var urls = [];
      for (var i = 0; i < keys.length; i++) {
        var u = eaClipUrl(lang, m, keys[i]);
        if (!u) { synthSay(txt, urgent); return; }
        urls.push(u);
      }
      if (!voiceOn) return;
      if (urgent) eaStop();
      EA.q.push({ urls: urls, txt: txt, urgent: !!urgent });
      eaNext();
    }, function () { synthSay(txt, urgent); });
  }
  function eaNext() {
    if (EA.playing || !EA.q.length) { if (!EA.q.length && !EA.playing) eaDuck(false); return; }
    var a = eaEl();
    if (!a) { var it0 = EA.q.shift(); if (it0 && it0.txt && !it0.chat) synthSay(it0.txt, it0.urgent); eaNext(); return; }
    var item = EA.q.shift(), gen = EA.gen, idx = 0;
    EA.playing = true; EA.curChat = !!item.chat;
    eaAudioSession();
    eaDuck(true);
    function finish() {
      if (gen !== EA.gen) return;
      eaClearTimers();
      a.onended = null; a.onerror = null;
      EA.playing = false;
      if (EA.curChat) chat.lastAt = Date.now();
      EA.curChat = false;
      eaNext();
    }
    function fail() {
      if (gen !== EA.gen) return;
      eaClearTimers();
      a.onended = null; a.onerror = null;
      if (item.txt && !item.chat && voiceOn) synthSay(item.txt, false);
      EA.playing = false;
      EA.curChat = false;
      eaNext();
    }
    function playOne() {
      if (gen !== EA.gen) return;
      if (!voiceOn) { finish(); return; }
      if (idx >= item.urls.length) { finish(); return; }
      eaClearTimers();
      a.muted = false;
      a.volume = 1;
      a.src = item.urls[idx++];
      a.onended = function () {
        if (gen !== EA.gen) return;
        eaClearTimers();
        if (idx < item.urls.length) EA.gapTm = setTimeout(playOne, 110);
        else finish();
      };
      a.onerror = fail;
      EA.wd = setTimeout(finish, 15000);
      try {
        var pr = a.play();
        if (pr && pr.then) {
          pr.then(function () { EA.unlocked = true; }, fail);
        } else {
          EA.unlocked = true;
        }
      } catch (e) { fail(); }
    }
    playOne();
  }
  function eaPrefetch() {
    var lang = L();
    eaManifest(lang).then(function (m) {
      if (!m) return;
      var keys = {};
      function add(k) { if (k && m[k]) keys[k] = 1; }
      [50, 100, 150, 200, 300, 400, 500, 600, 800, 1000].forEach(function (d) {
        add('pre0_d' + d); if (lang !== 'ru') { add('pre1_d' + d); add('pre2_d' + d); } add('hd_d' + d);
      });
      ['built', 'arrive', 'reroute'].forEach(function (k) {
        for (var i = 0; i < 4; i++) add(k + '_' + i);
      });
      ['cam', 'phantom', 'rail', 'works', 'hazard', 'accident', 'school', 'bump', 'stop', 'lights'].forEach(function (hk) {
        for (var i = 0; i < 3; i++) add('h_' + hk + '_' + i);
      });
      [30, 40, 50, 60, 70, 80, 90, 110].forEach(function (lim) {
        add('limN_n' + lim); if (lang !== 'ru') { add('lim_0_n' + lim); add('slow_0_n' + lim); add('over_0_n' + lim); } else { add('lim_formal'); add('slow_formal'); add('over_formal'); }
      });
      var mTypes = { left: 1, right: 1, slight_left: 1, slight_right: 1, sharp_left: 1, sharp_right: 1, uturn: 1, straight: 1, cont: 1, round0: 1 };
      if (nav && nav.steps) {
        nav.steps.forEach(function (st) {
          if (st.type === 'roundabout' || st.type === 'rotary') {
            if (st.exit >= 1 && st.exit <= 6) { add('m_round_e' + st.exit + '_0'); add('now0_round_e' + st.exit + '_0'); }
          }
        });
      }
      Object.keys(mTypes).forEach(function (mk) {
        add('m_' + mk + '_0'); add('m_' + mk + '_1');
        add('now0_' + mk + '_0'); if (lang !== 'ru') { add('now1_' + mk + '_0'); add('now2_' + mk + '_0'); }
      });
      var urls = Object.keys(keys).map(function (k) { return eaClipUrl(lang, m, k); }).filter(Boolean);
      var gen = offGen, idx = 0;
      function pump() {
        if (gen !== offGen || !routeOn || idx >= urls.length) return;
        var u = urls[idx++];
        fetch(u).catch(function () {}).then(function () { setTimeout(pump, 25); });
      }
      for (var w = 0; w < 3; w++) pump();
    });
  }
  /* ================= t768u: live RU commentary (chat_* clips, Tatyana Voloshina) =================
     Only RU, voice on, live GPS route. Plays a shuffled, non-repeating quip after ~45–75 s of quiet
     driving, never while anything is queued/playing, never near a manoeuvre or a hazard; a real prompt
     (say) cuts it immediately. No speechSynthesis fallback for quips. */
  var chat = { navAt: 0, lastAt: 0, nextGap: 0, bag: null, busy: false };
  function chatGap() { return 45000 + Math.random() * 30000; }
  function chatKey(m) {
    var ks = Object.keys(m).filter(function (k) { return /^chat_\d+$/.test(k); });
    if (!ks.length) return null;
    var st = eveBags['ru:chat'];
    if (!st || !Array.isArray(st.b) || st.n !== ks.length) {
      var prev = (st && typeof st.l === 'string') ? st.l : (chat.last || '');
      st = { n: ks.length, l: prev, b: shuffleArr(ks.slice(), prev) };
      eveBags['ru:chat'] = st;
    }
    st.b = st.b.filter(function (k) { return !!m[k]; });
    if (!st.b.length) st.b = shuffleArr(ks.slice(), st.l);
    var k = st.b.pop();
    st.l = k;
    chat.last = k;
    saveBags();
    return k;
  }
  function chatQuiet() {
    if (L() !== 'ru' || !voiceOn || !routeOn || preview || !pos || ((!aAuto || manualA) && !(manualA && manualA.reverseLive)) || arrived || splashOn()) return false;
    if (EA.playing || EA.q.length) return false;
    try { if (window.speechSynthesis && window.speechSynthesis.speaking) return false; } catch (e) {}
    var s = nextStep(); if (s && s.along - progM < Math.max(250, speedKmh * 6)) return false;
    for (var i = 0; i < items.length; i++) { var d = items[i].along - progM; if (d < -10) continue; if (d > 350) break; if (WARN[items[i].kind]) return false; }
    if (alertCur) return false;
    return true;
  }
  function chatTick() {
    var now = Date.now();
    if (!chat.nextGap) chat.nextGap = chatGap();
    if (!chat.lastAt) chat.lastAt = now; /* first quip ~45–75 s into the drive */
    if (chat.busy || now - Math.max(chat.lastAt, chat.navAt + 15000) < chat.nextGap) return;
    if (!chatQuiet()) return;
    var lang = 'ru', a = eaEl(); if (!a) return;
    chat.busy = true;
    eaManifest(lang).then(function (m) {
      if (!m) throw 0;
      var k = chatKey(m); if (!k) throw 0;
      var u = eaClipUrl(lang, m, k); if (!u) throw 0;
      chat.last = k;
      return u;
    }).then(function (u) {
      chat.busy = false;
      if (!chatQuiet()) return; /* something real came up meanwhile — skip, never overlap */
      chat.lastAt = Date.now(); chat.nextGap = chatGap();
      EA.q.push({ urls: [u], txt: '', chat: true });
      eaNext();
    }, function () { chat.busy = false; chat.lastAt = Date.now(); chat.nextGap = chatGap(); });
  }
  var EA_DISTS = [50, 100, 150, 200, 300, 400, 500, 600, 700, 800, 900, 1000];
  function eaDist(m) {
    var d;
    if (m < 950) d = m >= 200 ? Math.round(m / 100) * 100 : Math.max(50, Math.round(m / 50) * 50);
    else d = Math.round(m / 500) / 2 * 1000;
    return EA_DISTS.indexOf(d) >= 0 ? d : null;
  }
  function eaLim(n) {
    n = Math.round(+n);
    return (n >= 20 && n <= 130 && n % 10 === 0) ? n : null;
  }
  function eaIdx(key) { return eveLast[key] || 0; }
  /* keys for a maneuver phrase; null if it cannot be fully covered by clips */
  function matchStreetKey(name) {
    if (!name || L() !== 'ru' || !EA.streets || !EA.streets.length) return null;
    var lo = String(name).toLowerCase().replace(/ё/g, 'е');
    for (var i = 0; i < EA.streets.length; i++) {
      var toks = EA.streets[i][1];
      for (var j = 0; j < toks.length; j++) {
        if (lo.indexOf(toks[j]) >= 0) return EA.streets[i][0];
      }
    }
    return null;
  }
  function eaManeuverKeys(s, d) {
    var k = eveKey(s), v = eaIdx('m' + k), ex = '';
    if (k === 'round') { var e = +s.exit; if (!(e >= 1 && e <= 6)) return null; ex = '_e' + e; }
    var mk = k.replace(/ /g, '_');
    if (d == null) { if (L() === 'ru') return ['now0_' + mk + '_0' + ex]; var nv = v < 2 ? v : (v % 2); return ['now' + eaIdx('now') + '_' + mk + '_' + nv + ex]; }
    var dd = eaDist(d); if (dd == null) return null;
    var arr = ['pre' + eaIdx('pre') + '_d' + dd, 'm_' + mk + '_' + v + ex];
    var sk = matchStreetKey(s && s.name);
    if (sk) arr.push(sk);
    return arr;
  }

  /* t738u: future real Eve (xAI TTS) clips — window.__ewEveAudio = { '<phrase>': '<audio url>' }
     or a function(text, lang) returning a url / Promise<url>. No key, no paid call is made here. */
  var eveAu = null;
  function eveClip(txt) {
    try {
      var h = window.__ewEveAudio;
      if (!h) return null;
      if (typeof h === 'function') return h(txt, L());
      return h[txt] || h[L() + '|' + txt] || null;
    } catch (e) { return null; }
  }
  function playClip(url, urgent) {
    try {
      if (eveAu) { try { eveAu.pause(); } catch (e) {} eveAu = null; }
      if (urgent && window.speechSynthesis) window.speechSynthesis.cancel();
      eveAu = new Audio(url);
      var pr = eveAu.play();
      if (pr && pr.catch) pr.catch(function () {});
      return true;
    } catch (e) { return false; }
  }
  function clip0(txt) { return !!eveClip(txt); }
  function say(txt, urgent, keys) {
    if (!voiceOn || !txt || splashOn()) return;
    chat.navAt = Date.now(); /* t768u: any real prompt resets the commentary timer and cuts a playing quip */
    if (EA.curChat || EA.q.some(function (x) { return x.chat; })) eaStop();
    if (!clip0(txt) && keys && keys.length && !window.__ewEveAudio) { eaPlaySeq(L(), keys, txt, urgent); return; }
    var clip = eveClip(txt);
    if (clip) {
      if (typeof clip.then === 'function') { clip.then(function (u) { if (!u || !playClip(u, urgent)) synthSay(txt, urgent); }, function () { synthSay(txt, urgent); }); return; }
      if (playClip(clip, urgent)) return;
    }
    synthSay(txt, urgent);
  }
  function synthSay(txt, urgent) {
    if (!window.speechSynthesis) return;
    try {
      if (eveAu) { try { eveAu.pause(); } catch (e) {} eveAu = null; }
      var ss = window.speechSynthesis;
      if (urgent) ss.cancel();
      var u = new SpeechSynthesisUtterance(txt);
      u.lang = LC(); var v = pickVoice(); if (v) u.voice = v;
      u.rate = 0.98; u.pitch = 0.97; u.volume = 1;
      ss.speak(u);
    } catch (e) {}
  }
  function sayDist(m) {
    var w = W2[L()];
    if (m < 950) { var r = m >= 200 ? Math.round(m / 100) * 100 : Math.max(50, Math.round(m / 50) * 50); return fmt(w.inM, { n: r }); }
    var km = Math.round(m / 500) / 2, s = String(km), l = L();
    if (l !== 'en') s = s.replace('.', ',');
    var word;
    if (l === 'en') word = km === 1 ? 'kilometer' : 'kilometers';
    else if (km % 1) word = l === 'uk' ? 'кілометра' : 'километра';
    else { var n10 = km % 10, n100 = km % 100;
      if (n10 === 1 && n100 !== 11) word = l === 'uk' ? 'кілометр' : 'километр';
      else if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) word = l === 'uk' ? 'кілометри' : 'километра';
      else word = l === 'uk' ? 'кілометрів' : 'километров'; }
    return fmt(w.inKm, { n: s + ' ' + word });
  }
  function toggleVoice(e) {
    if (e) e.stopPropagation();
    voiceOn = !voiceOn;
    try { localStorage.setItem('ewnav-voice', voiceOn ? '1' : '0'); } catch (x) {}
    unlockVoice();
    if (!voiceOn) { try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (x) {} eaStop(); }
    else say(eve(evePick('vOn', EVE[L()].vOn)), true, ['vOn_' + eaIdx('vOn')]);
    paintMute();
  }

  /* ---------- geometry along the route ---------- */
  function kxy(lat) { return [111320 * Math.cos(lat * Math.PI / 180), 110540]; }
  function projRoute(p, from, to) {
    var c = nav.coords, k = kxy(p.lat), bd = 1e15, bi = 1, bu = 0;
    from = Math.max(1, from || 1); to = Math.min(c.length - 1, to == null ? c.length - 1 : to);
    for (var i = from; i <= to; i++) {
      var ax = (c[i - 1][0] - p.lon) * k[0], ay = (c[i - 1][1] - p.lat) * k[1];
      var bx = (c[i][0] - p.lon) * k[0], by = (c[i][1] - p.lat) * k[1];
      var dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
      var u = l2 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l2)) : 0;
      var qx = ax + u * dx, qy = ay + u * dy, d = qx * qx + qy * qy;
      if (d < bd) { bd = d; bi = i; bu = u; }
    }
    return { i: bi, u: bu, d: Math.sqrt(bd), along: nav.cum[bi - 1] + bu * (nav.cum[bi] - nav.cum[bi - 1]) };
  }
  function idxAt(a) {
    var c = nav.cum, lo = 1, hi = c.length - 1;
    if (a <= 0) return 1;
    while (lo < hi) { var m = (lo + hi) >> 1; if (c[m] < a) lo = m + 1; else hi = m; }
    return lo;
  }
  function pointAt(a) {
    var i = idxAt(a), c = nav.coords, l = nav.cum[i] - nav.cum[i - 1];
    var u = l > 0 ? Math.max(0, Math.min(1, (a - nav.cum[i - 1]) / l)) : 0;
    return { lon: c[i - 1][0] + (c[i][0] - c[i - 1][0]) * u, lat: c[i - 1][1] + (c[i][1] - c[i - 1][1]) * u, i: i };
  }
  function segBrg(i) {
    var c = nav.coords; i = Math.max(1, Math.min(c.length - 1, i));
    return bearing({ lon: c[i - 1][0], lat: c[i - 1][1] }, { lon: c[i][0], lat: c[i][1] });
  }
  function angDiff(a, b) { var d = Math.abs(((a - b) % 360 + 540) % 360 - 180); return d; }

  /* ---------- route model ---------- */
  /* ================= t925u: offline mode in road =================
     1) Persists active route in localStorage so an offline iOS PWA reload resumes seamlessly.
     2) Prefetches OpenFreeMap vector tiles (z12, z14) + ArcGIS satellite tiles (z15) along the route corridor into SW TILES cache.
     3) Tracks navigator.onLine to pause failed reroutes when offline and show a subtle HUD indicator. */
  var OFF_KEY = 'ewnav-active-route-v1', offGen = 0, lastRawRoute = null, offToastAt = 0, offRestoreTries = 0;
  var isOffline = (typeof navigator !== 'undefined' && navigator.onLine === false);
  function saveOfflineRoute(r) {
    if (r) lastRawRoute = r;
    if (!routeOn || !dest || !lastRawRoute) return;
    try {
      var payload = {
        ts: Date.now(),
        dest: dest,
        originPt: originPt,
        manualA: manualA,
        aAuto: aAuto,
        aCenter: aCenter,
        preview: preview,
        started: !!(follow && follow.started),
        route: lastRawRoute
      };
      var str = JSON.stringify(payload);
      if (str.length < 1800000) localStorage.setItem(OFF_KEY, str);
    } catch (e) {}
  }
  function clearOfflineRoute() {
    lastRawRoute = null;
    try { localStorage.removeItem(OFF_KEY); } catch (e) {}
  }
  function lonLatToTile(lon, lat, z) {
    var n = Math.pow(2, z);
    var x = Math.floor((lon + 180) / 360 * n);
    var lr = lat * Math.PI / 180;
    var y = Math.floor((1 - Math.log(Math.tan(lr) + 1 / Math.cos(lr)) / Math.PI) / 2 * n);
    return [x, y];
  }
  function prefetchRouteTiles() {
    if (!nav || !nav.coords || !nav.coords.length) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    var gen = ++offGen;
    var coords = nav.coords, total = nav.total || 0;
    var stepM = Math.max(450, total / 150);
    var pts = [coords[0]];
    var lastCum = 0;
    for (var i = 1; i < coords.length; i++) {
      if (nav.cum[i] - lastCum >= stepM || i === coords.length - 1) {
        pts.push(coords[i]);
        lastCum = nav.cum[i];
      }
    }
    var seen = {}, vec12 = [], vec14 = [], sat15 = [];
    function addT(arr, z, x, y) {
      var k = z + '/' + x + '/' + y;
      if (seen[k]) return;
      seen[k] = 1;
      arr.push([z, x, y]);
    }
    pts.forEach(function (c) {
      var t12 = lonLatToTile(c[0], c[1], 12);
      addT(vec12, 12, t12[0], t12[1]);
      var t14 = lonLatToTile(c[0], c[1], 14);
      addT(vec14, 14, t14[0], t14[1]);
      addT(vec14, 14, t14[0] + 1, t14[1]); addT(vec14, 14, t14[0] - 1, t14[1]);
      addT(vec14, 14, t14[0], t14[1] + 1); addT(vec14, 14, t14[0], t14[1] - 1);
      var t15 = lonLatToTile(c[0], c[1], 15);
      addT(sat15, 15, t15[0], t15[1]);
    });
    var vecAll = vec12.slice(0, 30).concat(vec14.slice(0, 110));
    var satAll = sat15.slice(0, 90);
    fetch('https://tiles.openfreemap.org/planet').then(function (r) { return r.ok ? r.json() : null; }).then(function (tj) {
      if (gen !== offGen || !routeOn) return;
      var urls = [];
      var tpl = tj && Array.isArray(tj.tiles) && tj.tiles[0] ? tj.tiles[0] : null;
      if (tpl) {
        vecAll.forEach(function (t) {
          urls.push(tpl.replace('{z}', t[0]).replace('{x}', t[1]).replace('{y}', t[2]));
        });
      }
      satAll.forEach(function (t) {
        urls.push('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/' + t[0] + '/' + t[2] + '/' + t[1]);
      });
      var idx = 0;
      function pump() {
        if (gen !== offGen || !routeOn || idx >= urls.length) return;
        var u = urls[idx++];
        fetch(u, { mode: u.indexOf('arcgisonline') >= 0 ? 'no-cors' : 'cors' }).catch(function () {}).then(function () {
          setTimeout(pump, 40);
        });
      }
      for (var w = 0; w < 4; w++) pump();
    }).catch(function () {});
  }
  function restoreOfflineRoute() {
    if (routeOn || !map) return;
    try {
      var raw = localStorage.getItem(OFF_KEY);
      if (!raw) return;
      var st = JSON.parse(raw);
      if (!st || !st.route || !st.dest || !st.ts || (Date.now() - st.ts > 4 * 3600 * 1000)) {
        localStorage.removeItem(OFF_KEY);
        return;
      }
      if (splashOn()) {
        if (++offRestoreTries < 20) setTimeout(restoreOfflineRoute, 1200);
        return;
      }
      dest = st.dest;
      originPt = st.originPt || null;
      manualA = st.manualA || null;
      aAuto = st.aAuto !== false;
      aCenter = !!st.aCenter;
      preview = !!st.preview;
      routeOn = true;
      lastRawRoute = st.route;
      setRoute(st.route);
      ensureRouteLayer();
      showRouteUi();
      placeAPin();
      if (!preview && st.started) {
        startWatch();
        if (follow) { follow.started = true; follow.on = true; }
        updateGoBtn();
        navTick();
      } else {
        fitRoute();
        paintPreview();
      }
    } catch (e) {}
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('offline', function () {
      isOffline = true;
      if (routeOn) { paintSummary(); toast(t('offNoNet')); }
    });
    window.addEventListener('online', function () {
      isOffline = false;
      if (routeOn) { paintSummary(); prefetchRouteTiles(); }
    });
  }

  function setRoute(r) {
    var c = r.geometry.coordinates;
    var ann = r.legs && r.legs[0] && r.legs.length === 1 ? r.legs[0].annotation : null;
    var cum = [0], cd = [0], spd = [];
    var avg = r.duration > 0 ? r.distance / r.duration : 10;
    for (var i = 1; i < c.length; i++) {
      var d = hav({ lon: c[i - 1][0], lat: c[i - 1][1] }, { lon: c[i][0], lat: c[i][1] });
      cum.push(cum[i - 1] + d);
      var du = ann && ann.duration && ann.duration[i - 1] != null ? ann.duration[i - 1] : d / avg;
      cd.push(cd[i - 1] + du);
      spd.push(du > 0 ? d / du * 3.6 : avg * 3.6);
    }
    var sc = cd[cd.length - 1] > 0 ? r.duration / cd[cd.length - 1] : 1;
    for (i = 0; i < cd.length; i++) cd[i] *= sc;
    nav = { coords: c, cum: cum, cd: cd, spd: spd, total: cum[cum.length - 1], totalDur: r.duration, steps: [] };
    var hint = 1, prevS = null;
    (r.legs || []).forEach(function (leg) {
      (leg.steps || []).forEach(function (s) {
        var loc = s.maneuver.location, p = { lon: loc[0], lat: loc[1] };
        var pr = projRoute(p, hint, hint + 600);
        if (pr.d > 25) pr = projRoute(p);
        hint = Math.max(1, pr.i - 1);
        nav.steps.push({ along: pr.along, type: s.maneuver.type, mod: s.maneuver.modifier || '', exit: s.maneuver.exit, name: s.name || '', ref: s.ref || '', lanes: stepLanes(s, prevS), said: {} });
        prevS = s;
      });
    });
    routeCoords = c; routeDist = r.distance; routeDur = r.duration;
    prefetchRouteTiles(c);
    progM = 0; progI = 0; pace = { ratio: 1.0, lastAlong: 0, lastCd: 0, lastAt: 0 }; remainSec = r.duration; arrived = false; saidKind = {}; chat.lastAt = 0;
    offCount = 0; wrongCount = 0;
    fastOffCount = 0; fastOffImmediate = false; fastOffFix = null;
    items = []; prof = { lim: [], way: [] };
    ovWin = { to: 0, busy: false, gen: ovWin.gen + 1, retryAt: 0 };
    buildItems(0, Math.min(nav.total, 12000)); // curves right away, OSM data follows
    injectUaCams();
    injectUaLights();
    remainSec = calcEtaSec(nav.totalDur, 0);
    injectPhantomSpots();
    renderTraffic(); renderSigns();
    loadWindow(0);
    incidents();
    saveOfflineRoute(r);
    prefetchRouteTiles();
  }

  /* t768u: lane guidance for a manoeuvre — OSRM lanes of the intersection at the manoeuvre point
     (step.intersections[0]); else the last lane-tagged intersection of the previous step within ~80 m. */
  function stepLanes(s, prev) {
    function norm(ls) {
      if (!ls || !ls.length || ls.length > 9) return null;
      var out = ls.map(function (l) { return { ind: (l.indications && l.indications.length ? l.indications : ['none']).slice(0, 3), valid: !!l.valid }; });
      if (!out.some(function (l) { return l.valid; }) || out.every(function (l) { return l.valid; }) && out.length < 2) return null;
      return out;
    }
    try {
      var it = s.intersections || [];
      var a = it[0] && norm(it[0].lanes);
      if (a) return a;
      if (prev && prev.intersections) {
        var loc = s.maneuver.location;
        for (var i = prev.intersections.length - 1; i >= 0; i--) {
          var x = prev.intersections[i];
          if (!x.lanes) continue;
          if (hav({ lon: x.location[0], lat: x.location[1] }, { lon: loc[0], lat: loc[1] }) > 80) break;
          var b = norm(x.lanes); if (b) return b;
        }
      }
    } catch (e) {}
    return null;
  }
  var LANE_P = {
    straight: 'M12 29V7', none: 'M12 29V7',
    'slight right': 'M12 29V19L18.5 10', 'slight left': 'M12 29V19L5.5 10',
    right: 'M10 29V16.5a4.5 4.5 0 0 1 4.5-4.5H20', left: 'M14 29V16.5a4.5 4.5 0 0 0-4.5-4.5H4',
    'sharp right': 'M9 29V12l9 9', 'sharp left': 'M15 29V12l-9 9',
    uturn: 'M15 29V13a4 4 0 0 0-8 0v8', merge_to_left: 'M12 29V19L5.5 10', merge_to_right: 'M12 29V19L18.5 10'
  };
  var LANE_H = {
    straight: 'M7 12l5-5.5 5 5.5', none: 'M7 12l5-5.5 5 5.5',
    'slight right': 'M13.6 9.4l5.4.2-.4 5.4', 'slight left': 'M10.4 9.4L5 9.6l.4 5.4',
    right: 'M16.5 7.5L21 12l-4.5 4.5', left: 'M7.5 7.5L3 12l4.5 4.5',
    'sharp right': 'M18.5 15v6.2h-6.2', 'sharp left': 'M5.5 15v6.2h6.2',
    uturn: 'M3.5 18L7 22l3.5-4', merge_to_left: 'M10.4 9.4L5 9.6l.4 5.4', merge_to_right: 'M13.6 9.4l5.4.2-.4 5.4'
  };
  function laneHit(ind, s) {
    var m = s.mod || 'straight';
    if (s.type === 'roundabout' || s.type === 'rotary') return true;
    return ind === m || (m === 'straight' && ind === 'none');
  }
  function laneSvg(l, s) {
    var g = '';
    l.ind.forEach(function (ind) {
      var pth = LANE_P[ind] || LANE_P.straight, hd = LANE_H[ind] || LANE_H.straight;
      var on = l.valid && (l.ind.length === 1 || laneHit(ind, s));
      var col = on ? '#ffffff' : 'rgba(255,255,255,.32)';
      g += '<g fill="none" stroke="' + col + '" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"' + (on ? ' filter="url(#ewlg)"' : '') + '><path d="' + pth + '"/><path d="' + hd + '"/></g>';
    });
    return '<svg viewBox="0 0 24 32" width="26" height="34" aria-hidden="true"><defs><filter id="ewlg" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="0" stdDeviation="1.1" flood-color="#5ee7ff" flood-opacity=".9"/></filter></defs>' + g + '</svg>';
  }
  function paintLanes(s) {
    if (!ui.lanes) return;
    var d = s ? s.along - progM : 1e9;
    if (!s || !s.lanes || preview && d > 3000 || !preview && d > 1500) { if (ui.lanes.style.display !== 'none') { ui.lanes.style.display = 'none'; ui.lanes._k = ''; } return; }
    var k = s.along + '|' + s.lanes.length;
    if (ui.lanes._k !== k) {
      ui.lanes._k = k;
      ui.lanes.innerHTML = s.lanes.map(function (l) { return '<span class="ewnav-lane' + (l.valid ? ' on' : '') + '">' + laneSvg(l, s) + '</span>'; }).join('');
    }
    ui.lanes.style.display = 'flex';
  }

  /* ---------- OSRM alternatives + complexity scoring ---------- */
  function routeScore(r) {
    var pen = 0, n = 0;
    (r.legs || []).forEach(function (leg) {
      (leg.steps || []).forEach(function (s) {
        var ty = s.maneuver.type, md = s.maneuver.modifier || '';
        if (ty === 'depart' || ty === 'arrive' || ty === 'new name') return;
        if (ty === 'continue' && (md === 'straight' || !md)) return;
        n++;
        if (md === 'uturn') pen += 90;
        else if (md === 'sharp left') pen += 35;
        else if (md === 'left' && (ty === 'turn' || ty === 'end of road')) pen += 18;
        else if (md === 'sharp right') pen += 12;
        else if (md === 'right' && ty === 'turn') pen += 5;
        if (ty === 'roundabout' || ty === 'rotary' || ty === 'roundabout turn') pen += 12;
        if (ty === 'fork' || ty === 'merge' || ty === 'on ramp' || ty === 'off ramp') pen += 6;
      });
    });
    if (n > 12) pen += (n - 12) * 8;
    return r.duration + pen;
  }
  function pickRoute(list) {
    // lowest score (time + complexity penalties); within 20 s of the best, take the shortest
    var sc = list.map(function (r) { return { r: r, s: routeScore(r) }; }).sort(function (x, y) { return x.s - y.s; });
    var best = sc[0];
    for (var i = 1; i < sc.length; i++) if (sc[i].s - sc[0].s <= 20 && sc[i].r.distance < best.r.distance) best = sc[i];
    var ordered = [best.r];
    for (var j = 0; j < sc.length && ordered.length < 3; j++) {
      if (sc[j].r !== best.r) ordered.push(sc[j].r);
    }
    best.r._alts = ordered;
    return best.r;
  }

  /* ---------- Overpass: limits, signs, hazards ---------- */
  var OVS = ['https://overpass.openstreetmap.fr/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://overpass-api.de/api/interpreter'];
  var ROADS = '^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|road|motorway_link|trunk_link|primary_link|secondary_link|tertiary_link)$';
  function ovOne(url, q, ms) {
    var ac = window.AbortController ? new AbortController() : null;
    var tm = setTimeout(function () { try { ac && ac.abort(); } catch (e) {} }, ms);
    return fetch(url, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, signal: ac ? ac.signal : undefined })
      .then(function (r) { if (!r.ok) throw new Error('ov ' + r.status); return r.json(); })
      .then(function (j) { clearTimeout(tm); if (!j || !j.elements) throw new Error('ov'); try { ac && ac.abort(); } catch (e) {} return j; },
            function (e) { clearTimeout(tm); throw e; });
  }
  /* public Overpass mirrors are often busy: race the two main ones, then try the others */
  function ovPost(q) {
    return new Promise(function (res, rej) {
      var left = 2, done = false;
      function ok(j) { if (!done) { done = true; res(j); } }
      function bad() { if (--left === 0 && !done) rej(new Error('race')); }
      ovOne(OVS[0], q, 34000).then(ok, bad);
      ovOne(OVS[1], q, 34000).then(ok, bad);
    }).catch(function () {
      return ovOne(OVS[2], q, 20000).catch(function () { return ovOne(OVS[3], q, 20000); });
    });
  }
  function parseMs(v) {
    if (!v) return 0;
    v = String(v).trim();
    var m = /^(\d+)\s*(mph)?/.exec(v);
    if (m) return m[2] ? Math.round(+m[1] * 1.609) : +m[1];
    var map = { 'UA:urban': 50, 'UA:rural': 90, 'UA:motorway': 130, 'UA:trunk': 110, 'UA:living_street': 20, 'walk': 5, 'none': 130 };
    return map[v] || 0;
  }
  function gkey(lon, lat) { return Math.floor(lon / 0.003) + ':' + Math.floor(lat / 0.002); }
  function addWay(el) {
    if (feats.ways[el.id]) return;
    var tg = el.tags || {}, pts = (el.geometry || []).map(function (g) { return [g.lon, g.lat]; });
    if (pts.length < 2) return;
    var w = { id: el.id, cls: tg.highway, ms: parseMs(tg.maxspeed), msf: parseMs(tg['maxspeed:forward']), msb: parseMs(tg['maxspeed:backward']),
      ow: tg.oneway === 'yes' || tg.oneway === '1' || tg.highway === 'motorway' || tg.junction === 'roundabout', ovt: tg.overtaking === 'no', pts: pts };
    feats.ways[el.id] = w;
    for (var i = 1; i < pts.length; i++) {
      var ks = {}, a = pts[i - 1], b = pts[i];
      var n = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]) / 0.003, Math.abs(b[1] - a[1]) / 0.002)) * 2);
      for (var j = 0; j <= n; j++) ks[gkey(a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n)] = 1;
      for (var kk in ks) (feats.grid[kk] = feats.grid[kk] || []).push([w, i]);
    }
  }
  function nearWays(p, rad, brg) {
    var cx = Math.floor(p.lon / 0.003), cy = Math.floor(p.lat / 0.002), k = kxy(p.lat), out = null, bc = 1e9, urban = false, seen = {};
    for (var gx = cx - 1; gx <= cx + 1; gx++) for (var gy = cy - 1; gy <= cy + 1; gy++) {
      var L2 = feats.grid[gx + ':' + gy]; if (!L2) continue;
      for (var q = 0; q < L2.length; q++) {
        var w = L2[q][0], i = L2[q][1], key = w.id + ':' + i;
        if (seen[key]) continue; seen[key] = 1;
        var a = w.pts[i - 1], b = w.pts[i];
        var ax = (a[0] - p.lon) * k[0], ay = (a[1] - p.lat) * k[1], bx = (b[0] - p.lon) * k[0], by = (b[1] - p.lat) * k[1];
        var dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy, u = l2 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l2)) : 0;
        var d = Math.sqrt(Math.pow(ax + u * dx, 2) + Math.pow(ay + u * dy, 2));
        /* t843u: broader urban detection so city streets never default to 90 km/h */
        if ((w.cls === 'residential' || w.cls === 'living_street' || w.cls === 'service' || w.cls === 'unclassified' || w.cls === 'pedestrian' || w.cls === 'tertiary' || w.cls === 'secondary') && d < 260) urban = true;
        if (d > rad) continue;
        var sb = bearing({ lon: a[0], lat: a[1] }, { lon: b[0], lat: b[1] });
        var fwd = true, cost = d;
        if (brg != null) { var df = angDiff(sb, brg); fwd = df <= 90; var df2 = Math.min(df, 180 - df); if (df2 > 35) cost += 30; }
        if (cost < bc) { bc = cost; out = { w: w, d: d, fwd: fwd }; }
      }
    }
    if (!urban) for (var pl = 0; pl < feats.places.length; pl++) if (hav(p, feats.places[pl]) < feats.places[pl].r) { urban = true; break; }
    return { m: out, urban: urban };
  }
  function wayLimit(w, fwd, urban) {
    var ms = (fwd ? w.msf : w.msb) || w.ms;
    if (ms) return ms;
    switch (w.cls) {
      case 'motorway': return 130;
      case 'motorway_link': return urban ? 50 : 90;
      case 'trunk': case 'trunk_link': return urban ? 50 : 110;
      case 'living_street': return 20;
      case 'residential': case 'secondary': case 'tertiary': case 'unclassified': case 'service': return 50;
      default: return urban ? 50 : 90;
    }
  }
  function osrmLimit(i) {
    var v = nav && nav.spd[Math.max(0, i - 1)] || 40;
    return v >= 88 ? 110 : v >= 78 ? 90 : 50;
  }
  function limitAt(a) {
    var v = prof.lim[Math.round(a / PSTEP)];
    return v || osrmLimit(idxAt(a));
  }

  function classify(el) {
    var tg = el.tags || {}, h = tg.highway, k = null, v = 0;
    if (h === 'speed_camera' || tg.enforcement === 'maxspeed') { k = 'cam'; v = parseMs(tg.maxspeed); }
    else if (tg.railway === 'level_crossing' || tg.railway === 'crossing') k = 'rail';
    else if (h === 'stop') k = 'stop';
    else if (h === 'give_way') k = 'yield';
    else if (h === 'traffic_signals') k = 'lights';
    else if (tg.hazard) k = /curve|turn/.test(tg.hazard) ? 'hazard' : (tg.hazard === 'children' || tg.hazard === 'school_zone') ? 'school' : 'hazard';
    else if (tg.traffic_calming && /bump|hump|table|cushion|rumble_strip|yes|dip/.test(tg.traffic_calming)) k = 'bump';
    else if (h === 'crossing' && /traffic_signals|signals/.test(tg.crossing || '')) k = 'lights';
    else if (h === 'crossing' && tg.crossing !== 'no') k = 'ped';
    if (!k && tg.traffic_sign) {
      var s = String(tg.traffic_sign);
      var m = /3\.29\[?(\d+)/.exec(s) || /maxspeed[^\d]*(\d+)/.exec(s);
      if (m) { k = 'limit'; v = +m[1]; }
      else if (/2\.2\b/.test(s)) k = 'stop';
      else if (/2\.1\b/.test(s)) k = 'yield';
      else if (/3\.2[01]\b/.test(s)) k = 'noover';
      else if (/5\.5\b/.test(s)) k = 'oneway';
      else if (/5\.3[45]/.test(s)) k = 'ped';
      else if (/1\.33/.test(s)) k = 'school';
      else if (/1\.37/.test(s)) k = 'works';
      else if (/1\.1[01]\b/.test(s)) k = 'bump';
      else if (/UA:1\./.test(s)) k = 'hazard';
    }
    return k ? { k: k, v: v } : null;
  }
  var NODE_D = { stop: 7, yield: 7, ped: 8, lights: 14, cam: 55, rail: 16, bump: 10, hazard: 14, school: 14, limit: 18, noover: 18, oneway: 18, works: 30, accident: 60 };

  function windowPts(from, to) {
    var pts = [];
    for (var a = from; a <= to + 1; a += 110) { var p = pointAt(Math.min(a, nav.total)); pts.push(p.lat.toFixed(5) + ',' + p.lon.toFixed(5)); }
    return pts.join(',');
  }
  /* t1039u: bundled Odesa road speeds and hazards; Overpass remains the fallback. */
  var odesa = { ready: false, p: null, data: null, failedAt: 0 };
  function loadOdesa() {
    if (odesa.ready) return Promise.resolve(true);
    if (odesa.p) return odesa.p;
    odesa.p = fetch('a/odesa_roads.json?v=t1039u').then(function (r) {
      if (!r.ok) throw new Error('odesa roads ' + r.status);
      return r.json();
    }).then(function (d) {
      if (!d || d.v !== 1 || !Array.isArray(d.roads) || !d.roads.length || !Array.isArray(d.nodes)) throw new Error('odesa roads invalid');
      var lat0 = d.bbox[0], lon0 = d.bbox[1], sc = d.scale;
      d.roads.forEach(function (r) {
        var x = 0, y = 0, pts = [];
        for (var i = 0; i < r[3].length; i += 2) {
          x += r[3][i]; y += r[3][i + 1];
          pts.push([lon0 + x / sc, lat0 + y / sc]);
        }
        if (pts.length < 2 || feats.ways[r[0]]) return;
        var w = { id: r[0], cls: d.classes[r[1]], ms: r[4] || 0, msf: r[5] || 0, msb: r[6] || 0,
          ow: !!(r[2] & 1), ovt: !!(r[2] & 2), pts: pts };
        feats.ways[w.id] = w;
        for (var j = 1; j < pts.length; j++) {
          var ks = {}, a = pts[j - 1], b = pts[j];
          var n = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]) / 0.003, Math.abs(b[1] - a[1]) / 0.002)) * 2);
          for (var z = 0; z <= n; z++) ks[gkey(a[0] + (b[0] - a[0]) * z / n, a[1] + (b[1] - a[1]) * z / n)] = 1;
          for (var kk in ks) (feats.grid[kk] = feats.grid[kk] || []).push([w, j]);
        }
      });
      d.nodes = d.nodes.map(function (n) {
        var id = (n[5] ? 'w' : 'n') + n[0];
        return { id: id, k: d.kinds[n[1]], lat: lat0 + n[3] / sc, lon: lon0 + n[2] / sc, v: n[4] || 0, local: true };
      });
      d.schools = d.schools.map(function (n) { return { lat: lat0 + n[1] / sc, lon: lon0 + n[0] / sc }; });
      d.places.forEach(function (n) { feats.places.push({ lat: lat0 + n[1] / sc, lon: lon0 + n[0] / sc, r: n[2] }); });
      odesa.data = d; odesa.ready = true; odesa.failedAt = 0;
      return true;
    }).catch(function () { odesa.p = null; odesa.failedAt = Date.now(); return false; });
    return odesa.p;
  }
  function inOdesa(p) {
    return !!p && p.lat >= 46.25 && p.lat <= 46.72 && p.lon >= 30.45 && p.lon <= 30.98;
  }
  function odesaCoverage(from, to) {
    var inside = 0, outside = 0;
    function check(p) { if (inOdesa(p)) inside++; else outside++; }
    for (var a = from; a < to; a += 100) check(pointAt(a));
    check(pointAt(to));
    for (var i = 0; i < nav.coords.length; i++) {
      if (nav.cum[i] >= from && nav.cum[i] <= to) check({ lon: nav.coords[i][0], lat: nav.coords[i][1] });
    }
    return { any: inside > 0, all: inside > 0 && outside === 0 };
  }
  function applyOdesa(from, to) {
    var d = odesa.data;
    if (!d || !nav) return;
    var minLat = 90, maxLat = -90, minLon = 180, maxLon = -180;
    function add(lat, lon) {
      if (lat < minLat) minLat = lat; if (lat > maxLat) maxLat = lat;
      if (lon < minLon) minLon = lon; if (lon > maxLon) maxLon = lon;
    }
    var p0 = pointAt(from), p1 = pointAt(to);
    add(p0.lat, p0.lon); add(p1.lat, p1.lon);
    for (var i = 0; i < nav.coords.length; i++) if (nav.cum[i] >= from && nav.cum[i] <= to) add(nav.coords[i][1], nav.coords[i][0]);
    function near(n, m) { return n.lat >= minLat - m && n.lat <= maxLat + m && n.lon >= minLon - m * 1.5 && n.lon <= maxLon + m * 1.5; }
    d.nodes.forEach(function (n) { if (near(n, 0.001)) feats.nodes[n.id] = n; });
    if (!d.schoolsAdded) {
      d.schoolsAdded = true;
      d.schools.forEach(function (n) { feats.schools.push(n); });
    }
  }
  function loadWindow(from) {
    if (!nav || ovWin.busy) return;
    var to = Math.min(nav.total, from + 12000), gen = ovWin.gen;
    var cov = odesaCoverage(from, to);
    if (!cov.any) { loadWindowRemote(from); return; }
    if (odesa.ready) {
      applyOdesa(from, to);
      buildProfile(from, to);
      buildItems(from, to);
      if (cov.all) {
        ovWin.to = to;
        setTimeout(function () {
          if (gen !== ovWin.gen || !nav) return;
          renderTraffic(); renderSigns();
          if (routeOn) navTick();
        }, 0);
        return;
      }
      loadWindowRemote(from);
      return;
    }
    if (odesa.failedAt && Date.now() - odesa.failedAt < 60000) { loadWindowRemote(from); return; }
    ovWin.busy = true;
    loadOdesa().then(function (ok) {
      if (gen !== ovWin.gen || !nav) return;
      ovWin.busy = false;
      if (ok) loadWindow(from); else loadWindowRemote(from);
    });
  }

  function loadWindowRemote(from) {
    if (!nav || ovWin.busy) return;
    var to = Math.min(nav.total, from + 12000), gen = ovWin.gen, P = windowPts(from, to);
    ovWin.busy = true;
    var q = '[out:json][timeout:25];(' +
      'way(around:18,' + P + ')[highway~"' + ROADS + '"];' +
      'node(around:34,' + P + ')[highway~"^(traffic_signals|stop|give_way|crossing|speed_camera)$"];' +
      'node(around:34,' + P + ')[railway~"^(level_crossing|crossing)$"];' +
      'node(around:34,' + P + ')[traffic_calming];' +
      'node(around:34,' + P + ')[hazard];' +
      'node(around:34,' + P + ')[traffic_sign];' +
      'node(around:55,' + P + ')[highway=speed_camera];node(around:55,' + P + ')[enforcement];relation(around:55,' + P + ')[type=enforcement][enforcement=maxspeed];' +
      'way(around:25,' + P + ')[highway=construction];' +
      ')->.r;.r out tags geom qt;' +
      '(node(around:220,' + P + ')[amenity=school];way(around:220,' + P + ')[amenity=school];node(around:12000,' + P + ')[place=city];node(around:3000,' + P + ')[place~"^(town|village|hamlet)$"];);out center tags qt;';
    ovPost(q).then(function (j) {
      if (gen !== ovWin.gen || !nav) return;
      (j.elements || []).forEach(function (el) {
        var tg = el.tags || {};
        if (tg.place && el.type === 'node') {
          var pop = parseInt(String(tg.population || '').replace(/\D/g, ''), 10) || 0;
          var rad = tg.place === 'city' ? Math.max(3500, Math.min(10000, Math.sqrt(pop || 150000) * 8)) : tg.place === 'town' ? 2000 : tg.place === 'village' ? 900 : 400;
          feats.places.push({ lat: el.lat, lon: el.lon, r: rad });
          return;
        }
        if (tg.amenity === 'school') { var c = el.center || el; if (c.lat != null) feats.schools.push({ lat: c.lat, lon: c.lon }); return; }
        if (el.type === 'way' && tg.highway === 'construction') {
          var g = el.geometry || []; if (g.length) feats.nodes['w' + el.id] = { id: 'w' + el.id, k: 'works', lat: g[g.length >> 1].lat, lon: g[g.length >> 1].lon, v: 0 };
          return;
        }
        if (el.type === 'relation' && tg.enforcement === 'maxspeed') { var rc = el.center || el; if (rc.lat != null) feats.nodes['r' + el.id] = { id: 'r' + el.id, k: 'cam', v: parseMs(tg.maxspeed), lat: rc.lat, lon: rc.lon }; return; }
        if (el.type === 'way') { addWay(el); return; }
        if (el.type === 'node') { var c2 = classify(el); if (c2) feats.nodes['n' + el.id] = { id: 'n' + el.id, k: c2.k, v: c2.v, lat: el.lat, lon: el.lon }; }
      });
      buildProfile(from, to);
      buildItems(from, to);
      ovWin.to = to;
    }).catch(function () {
      if (gen !== ovWin.gen || !nav) return;
      buildItems(from, to); // curves still work without OSM data
      ovWin.retryAt = Date.now() + 8000;
    }).then(function () {
      if (gen !== ovWin.gen) return;
      ovWin.busy = false;
      renderTraffic(); renderSigns();
      if (routeOn) navTick();
    });
  }
  function buildProfile(from, to) {
    var s0 = Math.floor(from / PSTEP), s1 = Math.ceil(to / PSTEP);
    for (var s = s0; s <= s1; s++) {
      var a = Math.min(nav.total, s * PSTEP), p = pointAt(a), nw = nearWays(p, 22, segBrg(p.i));
      if (nw.m) { prof.lim[s] = wayLimit(nw.m.w, nw.m.fwd, nw.urban); prof.way[s] = nw.m.w; }
      else prof.lim[s] = nw.urban ? 50 : osrmLimit(p.i);
    }
  }

  function buildItems(from, to) {
    var add = [], i0 = Math.max(1, idxAt(from) - 3), i1 = Math.min(nav.coords.length - 1, idxAt(to) + 3);
    var localBox = null;
    if (odesa.ready) {
      localBox = [90, -90, 180, -180];
      for (var lb = Math.max(0, i0 - 1); lb <= i1; lb++) {
        var lc = nav.coords[lb];
        if (lc[1] < localBox[0]) localBox[0] = lc[1];
        if (lc[1] > localBox[1]) localBox[1] = lc[1];
        if (lc[0] < localBox[2]) localBox[2] = lc[0];
        if (lc[0] > localBox[3]) localBox[3] = lc[0];
      }
    }
    var have = {}; items.forEach(function (it) { have[it.id] = 1; });
    for (var id in feats.nodes) {
      if (have[id]) continue;
      var n = feats.nodes[id];
      if (n.local && localBox && (n.lat < localBox[0] - 0.001 || n.lat > localBox[1] + 0.001 || n.lon < localBox[2] - 0.0015 || n.lon > localBox[3] + 0.0015)) continue;
      var pr = projRoute(n, i0, i1);
      if (pr.d > (NODE_D[n.k] || 15) || pr.along < from - 30 || pr.along > to + 30) continue;
      var k = n.k;
      if (k === 'ped') {
        for (var q = 0; q < feats.schools.length; q++) if (hav(n, feats.schools[q]) < 200) { k = 'school'; break; }
      }
      add.push({ id: id, kind: k, v: n.v, along: pr.along, lat: n.lat, lon: n.lon });
    }
    // limit-change signs + one-way / no-overtaking entries from the profile
    var s0 = Math.floor(from / PSTEP), s1 = Math.ceil(to / PSTEP), prevL = s0 > 0 ? prof.lim[s0 - 1] : 0, prevW = s0 > 0 ? prof.way[s0 - 1] : null;
    for (var s = s0; s <= s1; s++) {
      var lv = prof.lim[s];
      if (lv && lv !== prevL && prof.lim[s + 1] === lv && prof.lim[s + 2] === lv) {
        var a = s * PSTEP, p = pointAt(a);
        add.push({ id: 'l' + s, kind: 'limit', v: lv, along: a, lat: p.lat, lon: p.lon, drop: prevL && lv < prevL });
        prevL = lv;
      }
      var w = prof.way[s];
      if (w && w !== prevW && (!prevW || prevW.ow !== w.ow || prevW.ovt !== w.ovt)) {
        var p2 = pointAt(s * PSTEP);
        if (w.ow && !(prevW && prevW.ow) && w.cls !== 'motorway' && w.cls.indexOf('_link') < 0) add.push({ id: 'o' + s, kind: 'oneway', along: s * PSTEP, lat: p2.lat, lon: p2.lon });
        if (w.ovt && !(prevW && prevW.ovt)) add.push({ id: 'v' + s, kind: 'noover', along: s * PSTEP, lat: p2.lat, lon: p2.lon });
      }
      if (w) prevW = w;
    }
    // sharp curves from the route geometry (not at announced maneuvers)
    var step = 10, prevB = null, bs = [];
    for (var a2 = from; a2 < Math.min(to, nav.total - step); a2 += step) {
      var p3 = pointAt(a2), p4 = pointAt(a2 + step);
      bs.push({ a: a2, b: bearing(p3, p4) });
    }
    for (var j = 0; j + 6 < bs.length; j++) {
      var turn = 0;
      for (var z = j + 1; z <= j + 6; z++) { var dd = ((bs[z].b - bs[z - 1].b) % 360 + 540) % 360 - 180; turn += dd; }
      if (Math.abs(turn) < 50) continue;
      var mid = bs[j].a + 30, nearMan = false;
      for (var m = 0; m < nav.steps.length; m++) if (Math.abs(nav.steps[m].along - mid) < 45 && nav.steps[m].type !== 'depart') { nearMan = true; break; }
      if (!nearMan) {
        var rad = 60 / (Math.abs(turn) * Math.PI / 180);
        var adv = Math.max(20, Math.min(70, Math.round(Math.sqrt(2.6 * rad) * 3.6 / 5) * 5));
        var pc = pointAt(bs[j].a);
        add.push({ id: 'c' + Math.round(bs[j].a), kind: 'curve', dir: turn > 0 ? 'r' : 'l', v: adv, along: bs[j].a, lat: pc.lat, lon: pc.lon });
      }
      j += 8;
    }
    add = add.filter(function (it) { return !have[it.id]; });
    items = items.concat(add).sort(function (x, y) { return x.along - y.along; });
    // merge duplicates of the same kind within 30 m (e.g. several signal nodes at one junction)
    var out = [];
    items.forEach(function (it) {
      var last = null;
      for (var q2 = out.length - 1; q2 >= 0 && it.along - out[q2].along < 30; q2--) if (out[q2].kind === it.kind && it.kind !== 'limit') { last = out[q2]; break; }
      if (!last) out.push(it);
    });
    items = out;
  }


  /* t915u: instant embedded Ukraine speed cameras (2150+ OSM/KASKAD cameras) projected onto entire route */
  /* t1039u: pick up weekly camera and traffic-light updates while retaining offline data. */
  var uaRefreshed = {};
  function refreshUaData(file, min, current, apply) {
    if (uaRefreshed[file]) return;
    uaRefreshed[file] = true;
    fetch(file, { headers: { 'X-EW-Refresh': '1' }, cache: 'no-cache' }).then(function (r) {
      return r.ok ? r.json() : null;
    }).then(function (d) {
      if (!Array.isArray(d) || d.length < min) return;
      if (JSON.stringify(d) !== JSON.stringify(current())) apply(d);
    }).catch(function () {});
  }
  var uaCams = null, uaCamsBusy = false;
  function loadUaCams(cb) {
    if (uaCams) { if (cb) cb(); return; }
    if (uaCamsBusy) return;
    uaCamsBusy = true;
    fetch('a/cams_ua.json?v=t1027u').then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      uaCamsBusy = false;
      if (Array.isArray(d)) { uaCams = d; if (cb) cb(); else injectUaCams(); refreshUaData('a/cams_ua.json?v=t1027u', 1500, function () { return uaCams; }, function (fresh) { uaCams = fresh; injectUaCams(); }); }
    }).catch(function () { uaCamsBusy = false; });
  }
  function injectUaCams() {
    if (!nav || !nav.coords || !nav.coords.length) return;
    if (!uaCams) { loadUaCams(function () { injectUaCams(); }); return; }
    var minLat = 90, maxLat = -90, minLon = 180, maxLon = -180;
    for (var i = 0; i < nav.coords.length; i++) {
      var lo = nav.coords[i][0], la = nav.coords[i][1];
      if (la < minLat) minLat = la; if (la > maxLat) maxLat = la;
      if (lo < minLon) minLon = lo; if (lo > maxLon) maxLon = lo;
    }
    minLat -= 0.002; maxLat += 0.002; minLon -= 0.003; maxLon += 0.003;
    var added = false;
    for (var j = 0; j < uaCams.length; j++) {
      var c = uaCams[j], la2 = c[0], lo2 = c[1], ms = c[2] || 0;
      if (la2 < minLat || la2 > maxLat || lo2 < minLon || lo2 > maxLon) continue;
      var pr = projRoute({ lat: la2, lon: lo2 });
      if (pr.d > 55) continue;
      var dup = false;
      for (var k = 0; k < items.length; k++) {
        if (items[k].kind === 'cam' && Math.abs(items[k].along - pr.along) < 55) { dup = true; break; }
      }
      if (dup) continue;
      items.push({ id: 'uacam' + j, kind: 'cam', v: ms, along: pr.along, lat: la2, lon: lo2 });
      added = true;
    }
    if (added) {
      items.sort(function (x, y) { return x.along - y.along; });
      renderSigns();
      paintSummary();
      if (routeOn) navTick();
    }
  }

  /* t999u: instant embedded Ukraine traffic lights (15378 OSM intersections) projected onto entire route */
  var uaLights = null, uaLightsBusy = false;
  function loadUaLights(cb) {
    if (uaLights) { if (cb) cb(); return; }
    if (uaLightsBusy) return;
    uaLightsBusy = true;
    fetch('a/lights_ua.json?v=t999u').then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      uaLightsBusy = false;
      if (Array.isArray(d)) { uaLights = d; if (cb) cb(); else injectUaLights(); refreshUaData('a/lights_ua.json?v=t999u', 10000, function () { return uaLights; }, function (fresh) { uaLights = fresh; injectUaLights(); }); }
    }).catch(function () { uaLightsBusy = false; });
  }
  function injectUaLights() {
    if (!nav || !nav.coords || !nav.coords.length) return;
    if (!uaLights) { loadUaLights(function () { injectUaLights(); }); return; }
    var minLat = 90, maxLat = -90, minLon = 180, maxLon = -180;
    for (var i = 0; i < nav.coords.length; i++) {
      var lo = nav.coords[i][0], la = nav.coords[i][1];
      if (la < minLat) minLat = la; if (la > maxLat) maxLat = la;
      if (lo < minLon) minLon = lo; if (lo > maxLon) maxLon = lo;
    }
    minLat -= 0.0012; maxLat += 0.0012; minLon -= 0.0018; maxLon += 0.0018;
    var added = false;
    for (var j = 0; j < uaLights.length; j++) {
      var c = uaLights[j], la2 = c[0], lo2 = c[1];
      if (la2 < minLat || la2 > maxLat || lo2 < minLon || lo2 > maxLon) continue;
      var pr = projRoute({ lat: la2, lon: lo2 });
      if (pr.d > 22) continue;
      var dup = false;
      for (var k = 0; k < items.length; k++) {
        if (items[k].kind === 'lights' && Math.abs(items[k].along - pr.along) < 30) { dup = true; break; }
      }
      if (dup) continue;
      items.push({ id: 'ualt' + j, kind: 'lights', v: 0, along: pr.along, lat: la2, lon: lo2 });
      added = true;
    }
    if (added) {
      items.sort(function (x, y) { return x.along - y.along; });
      renderSigns();
      paintSummary();
    }
  }

  /* t920u: possible phantom patrol car spots — shown & announced ONLY during active navigation */
  var PHANTOM_SPOTS = [
    { id: 'phantom0', lat: 46.52706, lon: 30.728758 }
  ];
  function injectPhantomSpots() {
    if (!nav || !nav.coords || !nav.coords.length) return;
    var added = false;
    for (var j = 0; j < PHANTOM_SPOTS.length; j++) {
      var sp = PHANTOM_SPOTS[j];
      var pr = projRoute({ lat: sp.lat, lon: sp.lon });
      if (pr.d > 85) continue;
      var dup = false;
      for (var k = 0; k < items.length; k++) {
        if (items[k].id === sp.id) { dup = true; break; }
      }
      if (dup) continue;
      items.push({ id: sp.id, kind: 'phantom', v: 0, along: pr.along, lat: sp.lat, lon: sp.lon });
      added = true;
    }
    if (added) {
      items.sort(function (x, y) { return x.along - y.along; });
    }
  }

  /* live accidents: no free keyless feed covers Ukraine. A provider can be plugged in later:
     window.__ewNavIncidents = function (bbox) { return Promise<[{lat, lon, kind:'accident'|'hazard', text}]> } */
  function incidents() {
    if (typeof window.__ewNavIncidents !== 'function' || !nav) return;
    var xs = nav.coords.map(function (c) { return c[0]; }), ys = nav.coords.map(function (c) { return c[1]; });
    var gen = ovWin.gen;
    try {
      Promise.resolve(window.__ewNavIncidents([Math.min.apply(null, xs), Math.min.apply(null, ys), Math.max.apply(null, xs), Math.max.apply(null, ys)])).then(function (list) {
        if (gen !== ovWin.gen || !nav || !list) return;
        list.forEach(function (x, n) {
          var pr = projRoute(x); if (pr.d > 60) return;
          items.push({ id: 'i' + n, kind: x.kind === 'hazard' ? 'hazard' : 'accident', text: x.text || '', along: pr.along, lat: x.lat, lon: x.lon });
        });
        items.sort(function (a, b) { return a.along - b.along; });
        renderSigns();
      }).catch(function () {});
    } catch (e) {}
  }

  /* ---------- road-sign icons (DSTU 4100 / Vienna style) ---------- */
  var WARNK = { rail: 0, works: 1, hazard: 1, accident: 1, school: 1, bump: 1, curve: 1, lights: 1 };
  function triPath(g, cx, cy, R, up) {
    g.beginPath();
    for (var i = 0; i < 3; i++) {
      var a = (up ? -90 : 90) + i * 120, r = a * Math.PI / 180;
      g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(r) * R, cy + Math.sin(r) * R);
    }
    g.closePath();
  }
  function figure(g, x, y, h, step) {
    g.beginPath(); g.arc(x, y - h * 0.82, h * 0.12, 0, Math.PI * 2); g.fill();
    g.lineCap = 'round'; g.lineWidth = h * 0.15;
    g.beginPath(); g.moveTo(x, y - h * 0.66); g.lineTo(x - h * 0.04, y - h * 0.3);
    g.moveTo(x - h * 0.04, y - h * 0.3); g.lineTo(x - h * 0.22 * step, y);
    g.moveTo(x - h * 0.04, y - h * 0.3); g.lineTo(x + h * 0.2 * step, y - h * 0.02);
    g.moveTo(x, y - h * 0.6); g.lineTo(x + h * 0.2 * step, y - h * 0.36);
    g.moveTo(x, y - h * 0.6); g.lineTo(x - h * 0.18 * step, y - h * 0.4);
    g.stroke();
  }
  function plate(g, kind, v, dir, cx, cy, s) {
    var r = s / 2, BLK = '#121212', RED = '#d7262b', BLUE = '#1d5bb5';
    g.save();
    g.shadowColor = 'rgba(0,0,0,.42)'; g.shadowBlur = s * 0.09; g.shadowOffsetY = s * 0.04;
    g.lineJoin = 'round';
    /* t844u: clean vertical pill traffic light icon (dark rounded body, white border, 3 bright lights, no triangle/pole) */
    if (kind === 'lights') {
      var lw = s * 0.50, lh = s * 1.06, lrad = lw * 0.36;
      var lx = cx - lw / 2, ly = cy - lh / 2;
      var rr = function (x, y, w, h, rd) {
        g.beginPath();
        if (g.roundRect) g.roundRect(x, y, w, h, rd);
        else g.rect(x, y, w, h);
      };
      g.shadowColor = 'rgba(0,0,0,.38)'; g.shadowBlur = s * 0.10; g.shadowOffsetY = s * 0.04;
      rr(lx - s * 0.065, ly - s * 0.065, lw + s * 0.13, lh + s * 0.13, lrad + s * 0.055);
      g.fillStyle = '#ffffff'; g.fill();
      g.shadowColor = 'transparent';
      var bg = g.createLinearGradient(0, ly, 0, ly + lh);
      bg.addColorStop(0, '#585e68'); bg.addColorStop(1, '#3f454e');
      rr(lx, ly, lw, lh, lrad);
      g.fillStyle = bg; g.fill();
      var lr = lw * 0.285;
      [['#ff453a', -0.29], ['#ffd60a', 0], ['#19c948', 0.29]].forEach(function (c) {
        var oy = cy + lh * c[1];
        g.fillStyle = c[0];
        g.beginPath(); g.arc(cx, oy, lr, 0, Math.PI * 2); g.fill();
      });
    } else if (WARNK[kind] != null && kind !== 'rail') {
      var R = r * 1.12, ty = cy + r * 0.12;
      triPath(g, cx, ty, R * 1.06, true); g.fillStyle = '#fff'; g.lineWidth = s * 0.06; g.strokeStyle = '#fff'; g.fill(); g.stroke();
      g.shadowColor = 'transparent';
      triPath(g, cx, ty, R, true); g.fillStyle = RED; g.strokeStyle = RED; g.lineWidth = s * 0.07; g.fill(); g.stroke();
      triPath(g, cx, ty, R * 0.66, true); g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineWidth = s * 0.03; g.fill(); g.stroke();
      var px = cx, py = ty + R * 0.12, u = R * 0.5;
      g.fillStyle = BLK; g.strokeStyle = BLK;
      if (kind === 'lights') {
        g.beginPath(); g.roundRect ? g.roundRect(px - u * 0.28, py - u * 0.72, u * 0.56, u * 1.28, u * 0.14) : g.rect(px - u * 0.28, py - u * 0.72, u * 0.56, u * 1.28); g.fill();
        [['#ff3b30', -0.46], ['#ffcc00', -0.08], ['#34c759', 0.3]].forEach(function (c) { g.fillStyle = c[0]; g.beginPath(); g.arc(px, py + u * c[1], u * 0.15, 0, Math.PI * 2); g.fill(); });
      } else if (kind === 'bump') {
        g.beginPath(); g.moveTo(px - u * 0.72, py + u * 0.42); g.lineTo(px - u * 0.36, py + u * 0.42);
        g.quadraticCurveTo(px, py - u * 0.55, px + u * 0.36, py + u * 0.42); g.lineTo(px + u * 0.72, py + u * 0.42);
        g.lineTo(px + u * 0.72, py + u * 0.56); g.lineTo(px - u * 0.72, py + u * 0.56); g.closePath(); g.fill();
      } else if (kind === 'curve') {
        var sx = dir === 'l' ? -1 : 1;
        g.lineWidth = u * 0.22; g.lineCap = 'butt';
        g.beginPath(); g.moveTo(px - sx * u * 0.22, py + u * 0.62); g.lineTo(px - sx * u * 0.22, py);
        g.quadraticCurveTo(px - sx * u * 0.22, py - u * 0.36, px + sx * u * 0.18, py - u * 0.4); g.stroke();
        g.beginPath(); g.moveTo(px + sx * u * 0.52, py - u * 0.4); g.lineTo(px + sx * u * 0.12, py - u * 0.72); g.lineTo(px + sx * u * 0.12, py - u * 0.08); g.closePath(); g.fill();
      } else if (kind === 'school') {
        figure(g, px - u * 0.26, py + u * 0.6, u * 1.25, 1);
        figure(g, px + u * 0.3, py + u * 0.6, u * 0.95, 1);
      } else if (kind === 'works') {
        g.beginPath(); g.arc(px - u * 0.05, py - u * 0.48, u * 0.13, 0, Math.PI * 2); g.fill();
        g.lineWidth = u * 0.17; g.lineCap = 'round';
        g.beginPath(); g.moveTo(px - u * 0.08, py - u * 0.3); g.lineTo(px - u * 0.22, py + u * 0.12);
        g.lineTo(px - u * 0.42, py + u * 0.56); g.moveTo(px - u * 0.22, py + u * 0.12); g.lineTo(px + u * 0.02, py + u * 0.56);
        g.moveTo(px - u * 0.12, py - u * 0.2); g.lineTo(px + u * 0.28, py - u * 0.02); g.stroke();
        g.lineWidth = u * 0.08; g.beginPath(); g.moveTo(px + u * 0.12, py - u * 0.26); g.lineTo(px + u * 0.4, py + u * 0.36); g.stroke();
        g.beginPath(); g.moveTo(px + u * 0.22, py + u * 0.56); g.quadraticCurveTo(px + u * 0.5, py + u * 0.18, px + u * 0.74, py + u * 0.56); g.closePath(); g.fill();
      } else {
        g.beginPath(); g.moveTo(px - u * 0.12, py - u * 0.7); g.lineTo(px + u * 0.12, py - u * 0.7); g.lineTo(px + u * 0.07, py + u * 0.18); g.lineTo(px - u * 0.07, py + u * 0.18); g.closePath(); g.fill();
        g.beginPath(); g.arc(px, py + u * 0.42, u * 0.12, 0, Math.PI * 2); g.fill();
      }
    } else if (kind === 'rail') {
      g.translate(cx, cy);
      [-38, 38].forEach(function (deg) {
        g.save(); g.rotate(deg * Math.PI / 180);
        var bw = s * 0.2, bl = s * 0.94;
        g.fillStyle = '#fff'; g.fillRect(-bl / 2, -bw / 2, bl, bw);
        g.shadowColor = 'transparent';
        g.fillStyle = RED;
        for (var q = 0; q < 4; q++) if (q % 2 === 0) g.fillRect(-bl / 2 + q * bl / 4, -bw / 2, bl / 4, bw);
        g.strokeStyle = RED; g.lineWidth = s * 0.03; g.strokeRect(-bl / 2, -bw / 2, bl, bw);
        g.restore();
      });
    } else if (kind === 'stop') {
      g.beginPath();
      for (var i = 0; i < 8; i++) { var an = (22.5 + i * 45) * Math.PI / 180; g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(an) * r * 1.04, cy + Math.sin(an) * r * 1.04); }
      g.closePath(); g.fillStyle = '#fff'; g.fill(); g.shadowColor = 'transparent';
      g.beginPath();
      for (i = 0; i < 8; i++) { var an2 = (22.5 + i * 45) * Math.PI / 180; g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(an2) * r * 0.92, cy + Math.sin(an2) * r * 0.92); }
      g.closePath(); g.fillStyle = RED; g.fill();
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '800 ' + (s * 0.3) + 'px "Arial Narrow","Roboto Condensed","Liberation Sans Narrow",Arial,sans-serif';
      g.fillText('STOP', cx, cy + s * 0.02);
    } else if (kind === 'yield') {
      var R2 = r * 1.12, ty2 = cy - r * 0.1;
      triPath(g, cx, ty2, R2 * 1.06, false); g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineWidth = s * 0.06; g.fill(); g.stroke();
      g.shadowColor = 'transparent';
      triPath(g, cx, ty2, R2, false); g.fillStyle = RED; g.strokeStyle = RED; g.lineWidth = s * 0.07; g.fill(); g.stroke();
      triPath(g, cx, ty2, R2 * 0.62, false); g.fillStyle = '#fff'; g.fill();
    } else if (kind === 'phantom') {
      /* t920u: high-contrast phantom patrol car warning sign (dark navy plate, red-blue beacon, car silhouette + radar arcs) */
      var ph = s * 0.98, px0 = cx - ph / 2, py0 = cy - ph / 2;
      g.fillStyle = '#fff';
      g.beginPath(); g.roundRect ? g.roundRect(px0, py0, ph, ph, s * 0.16) : g.rect(px0, py0, ph, ph); g.fill();
      g.shadowColor = 'transparent';
      var pbg = g.createLinearGradient(0, py0, 0, py0 + ph);
      pbg.addColorStop(0, '#1a2540'); pbg.addColorStop(1, '#0c1222');
      g.fillStyle = pbg;
      g.beginPath(); g.roundRect ? g.roundRect(px0 + s * 0.055, py0 + s * 0.055, ph - s * 0.11, ph - s * 0.11, s * 0.12) : g.rect(px0 + s * 0.055, py0 + s * 0.055, ph - s * 0.11, ph - s * 0.11); g.fill();
      /* red/blue warning top rim */
      g.lineWidth = s * 0.055; g.lineCap = 'round';
      g.strokeStyle = '#ff334b';
      g.beginPath(); g.moveTo(cx - s * 0.28, py0 + s * 0.13); g.lineTo(cx - s * 0.03, py0 + s * 0.13); g.stroke();
      g.strokeStyle = '#2e90ff';
      g.beginPath(); g.moveTo(cx + s * 0.03, py0 + s * 0.13); g.lineTo(cx + s * 0.28, py0 + s * 0.13); g.stroke();
      /* radar waves above roof */
      g.strokeStyle = 'rgba(255,214,10,.92)'; g.lineWidth = s * 0.045;
      g.beginPath(); g.arc(cx, cy - s * 0.02, s * 0.21, -Math.PI * 0.78, -Math.PI * 0.22); g.stroke();
      g.beginPath(); g.arc(cx, cy - s * 0.02, s * 0.30, -Math.PI * 0.74, -Math.PI * 0.26); g.stroke();
      /* red-blue roof beacon */
      g.fillStyle = '#ff334b'; g.fillRect(cx - s * 0.09, cy - s * 0.10, s * 0.09, s * 0.06);
      g.fillStyle = '#2e90ff'; g.fillRect(cx, cy - s * 0.10, s * 0.09, s * 0.06);
      /* sleek car front silhouette */
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.moveTo(cx - s * 0.22, cy + s * 0.05);
      g.lineTo(cx - s * 0.16, cy - s * 0.05);
      g.lineTo(cx + s * 0.16, cy - s * 0.05);
      g.lineTo(cx + s * 0.22, cy + s * 0.05);
      g.closePath(); g.fill();
      g.beginPath(); g.roundRect ? g.roundRect(cx - s * 0.28, cy + s * 0.04, s * 0.56, s * 0.19, s * 0.06) : g.rect(cx - s * 0.28, cy + s * 0.04, s * 0.56, s * 0.19); g.fill();
      /* dark windshield */
      g.fillStyle = '#18243e';
      g.beginPath();
      g.moveTo(cx - s * 0.16, cy + s * 0.04);
      g.lineTo(cx - s * 0.12, cy - s * 0.03);
      g.lineTo(cx + s * 0.12, cy - s * 0.03);
      g.lineTo(cx + s * 0.16, cy + s * 0.04);
      g.closePath(); g.fill();
      /* headlights */
      g.fillStyle = '#ffd60a';
      g.beginPath(); g.arc(cx - s * 0.19, cy + s * 0.12, s * 0.045, 0, Math.PI * 2); g.arc(cx + s * 0.19, cy + s * 0.12, s * 0.045, 0, Math.PI * 2); g.fill();
      /* wheels */
      g.fillStyle = '#cfd6e4';
      g.fillRect(cx - s * 0.24, cy + s * 0.22, s * 0.10, s * 0.07);
      g.fillRect(cx + s * 0.14, cy + s * 0.22, s * 0.10, s * 0.07);
    } else if (kind === 'ped' || kind === 'cam' || kind === 'oneway') {
      var h = s * 0.96, x0 = cx - h / 2, y0 = cy - h / 2;
      g.fillStyle = '#fff'; g.beginPath(); g.roundRect ? g.roundRect(x0, y0, h, h, s * 0.12) : g.rect(x0, y0, h, h); g.fill();
      g.shadowColor = 'transparent';
      g.fillStyle = BLUE; g.beginPath(); g.roundRect ? g.roundRect(x0 + s * 0.05, y0 + s * 0.05, h - s * 0.1, h - s * 0.1, s * 0.09) : g.rect(x0 + s * 0.05, y0 + s * 0.05, h - s * 0.1, h - s * 0.1); g.fill();
      if (kind === 'ped') {
        triPath(g, cx, cy + s * 0.05, s * 0.4, true); g.fillStyle = '#fff'; g.fill();
        g.fillStyle = BLK; g.strokeStyle = BLK;
        for (var zb = 0; zb < 3; zb++) g.fillRect(cx - s * 0.2 + zb * s * 0.15, cy + s * 0.18, s * 0.08, s * 0.05);
        figure(g, cx, cy + s * 0.15, s * 0.4, 1);
      } else if (kind === 'cam') {
        g.fillStyle = '#fff';
        g.beginPath(); g.roundRect ? g.roundRect(cx - s * 0.28, cy - s * 0.14, s * 0.48, s * 0.3, s * 0.05) : g.rect(cx - s * 0.28, cy - s * 0.14, s * 0.48, s * 0.3); g.fill();
        g.beginPath(); g.moveTo(cx + s * 0.2, cy - s * 0.06); g.lineTo(cx + s * 0.32, cy - s * 0.14); g.lineTo(cx + s * 0.32, cy + s * 0.16); g.lineTo(cx + s * 0.2, cy + s * 0.08); g.closePath(); g.fill();
        g.fillRect(cx - s * 0.18, cy - s * 0.22, s * 0.16, s * 0.08);
        g.fillStyle = BLUE; g.beginPath(); g.arc(cx - s * 0.05, cy + s * 0.01, s * 0.09, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(cx - s * 0.05, cy + s * 0.01, s * 0.045, 0, Math.PI * 2); g.fill();
        if (v) {
          var br = s * 0.25, bx = cx + s * 0.28, by = cy + s * 0.28;
          g.fillStyle = '#fff'; g.beginPath(); g.arc(bx, by, br, 0, Math.PI * 2); g.fill();
          g.strokeStyle = RED; g.lineWidth = s * 0.06; g.beginPath(); g.arc(bx, by, br * 0.86, 0, Math.PI * 2); g.stroke();
          g.fillStyle = BLK; g.textAlign = 'center'; g.textBaseline = 'middle';
          var vtxt = String(v), vfs = vtxt.length > 2 ? s * 0.2 : s * 0.25;
          g.font = '800 ' + vfs + 'px "Arial Narrow","Roboto Condensed","Helvetica Neue",Arial,sans-serif';
          g.fillText(vtxt, bx, by + s * 0.015);
        }
      } else {
        g.fillStyle = '#fff';
        g.beginPath(); g.moveTo(cx, cy - s * 0.34); g.lineTo(cx + s * 0.22, cy - s * 0.08); g.lineTo(cx + s * 0.08, cy - s * 0.08); g.lineTo(cx + s * 0.08, cy + s * 0.34);
        g.lineTo(cx - s * 0.08, cy + s * 0.34); g.lineTo(cx - s * 0.08, cy - s * 0.08); g.lineTo(cx - s * 0.22, cy - s * 0.08); g.closePath(); g.fill();
      }
    } else { // circular prohibitory: limit / noover
      g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill();
      g.shadowColor = 'transparent';
      g.beginPath(); g.arc(cx, cy, r * 0.86, 0, Math.PI * 2); g.lineWidth = r * 0.2; g.strokeStyle = RED; g.stroke();
      if (kind === 'noover') {
        function car(x, col) {
          g.fillStyle = col;
          g.beginPath(); g.roundRect ? g.roundRect(x - s * 0.12, cy - s * 0.02, s * 0.24, s * 0.1, s * 0.03) : g.rect(x - s * 0.12, cy - s * 0.02, s * 0.24, s * 0.1); g.fill();
          g.beginPath(); g.roundRect ? g.roundRect(x - s * 0.07, cy - s * 0.1, s * 0.14, s * 0.1, s * 0.03) : g.rect(x - s * 0.07, cy - s * 0.1, s * 0.14, s * 0.1); g.fill();
          g.beginPath(); g.arc(x - s * 0.07, cy + s * 0.09, s * 0.03, 0, 7); g.arc(x + s * 0.07, cy + s * 0.09, s * 0.03, 0, 7); g.fill();
        }
        car(cx - s * 0.13, RED); car(cx + s * 0.13, BLK);
      } else {
        var txt = String(v || ''), fs = txt.length > 2 ? s * 0.34 : s * 0.42;
        g.fillStyle = BLK; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = '800 ' + fs + 'px "Arial Narrow","Roboto Condensed","Liberation Sans Narrow","Helvetica Neue",Arial,sans-serif';
        g.fillText(txt, cx, cy + s * 0.03);
      }
    }
    g.restore();
  }
  function signCanvas(kind, v, dir, opt) {
    opt = opt || {};
    var pr = 3, s = opt.size || 22, pole = opt.pole !== false && kind !== 'lights';
    var W = Math.ceil(s * 1.36), H = pole ? Math.ceil(s * 1.7) : W;
    var cv = document.createElement('canvas'); cv.width = W * pr; cv.height = H * pr;
    var g = cv.getContext('2d'); g.scale(pr, pr);
    var cx = W / 2, cy = pole ? s * 0.68 : H / 2;
    if (pole) {
      g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(cx, H - 2, s * 0.16, s * 0.06, 0, 0, Math.PI * 2); g.fill();
      var pg = g.createLinearGradient(cx - 1.2, 0, cx + 1.2, 0); pg.addColorStop(0, '#6b7078'); pg.addColorStop(0.5, '#e3e6ea'); pg.addColorStop(1, '#5d626a');
      g.fillStyle = pg; g.fillRect(cx - 1.1, cy, 2.2, H - 2 - cy);
    }
    plate(g, kind, v, dir, cx, cy, s);
    return cv;
  }
  function iconId(it) { return 'ews-' + it.kind + (it.kind === 'limit' ? '-' + it.v : (it.kind === 'cam' && it.v) ? '-' + it.v : it.kind === 'curve' ? '-' + it.dir : ''); }
  function ensureIcon(id, it) {
    if (!map || map.hasImage(id)) return;
    var cv = signCanvas(it.kind, it.v, it.dir, { size: (it.kind === 'cam' || it.kind === 'phantom') ? 27 : 22 });
    var g = cv.getContext('2d');
    try { map.addImage(id, g.getImageData(0, 0, cv.width, cv.height), { pixelRatio: 3 }); } catch (e) {}
  }

  var SRC_SG = 'ew-nav-signs', LYR_SG_HI = 'ew-nav-signs-hi', LYR_SG_LO = 'ew-nav-signs-lo', LYR_SG_LT = 'ew-nav-lights', LYR_SG_CAM = 'ew-nav-cams';
  var SRC_TR = 'ew-nav-traffic';
  /* t843u: show traffic lights on the primary route sign layer from zoom 11.5+ */
  var LOWK = { ped: 1, yield: 1, bump: 1, oneway: 1, noover: 1 };
  var PRI = { phantom: 9, accident: 9, cam: 8, rail: 8, lights: 7, school: 7, works: 7, hazard: 7, curve: 6, stop: 6, limit: 5, bump: 4, yield: 3, noover: 2, oneway: 2, ped: 1 };
  function renderSigns() {
    if (!map) return;
    var fs = [];
    if (nav && routeOn) {
      var seenPh = {};
      items.forEach(function (it) {
        if (it.kind === 'phantom') seenPh[it.id] = 1;
        var id = iconId(it); ensureIcon(id, it);
        fs.push({ type: 'Feature', properties: { icon: id, lo: LOWK[it.kind] ? 1 : 0, lt: it.kind === 'lights' ? 1 : 0, cam: (it.kind === 'cam' || it.kind === 'phantom') ? 1 : 0, pri: 10 - (PRI[it.kind] || 1) }, geometry: { type: 'Point', coordinates: [it.lon, it.lat] } });
      });
      PHANTOM_SPOTS.forEach(function (sp) {
        if (seenPh[sp.id]) return;
        var pit = { id: sp.id, kind: 'phantom', v: 0, lat: sp.lat, lon: sp.lon };
        var pid = iconId(pit); ensureIcon(pid, pit);
        fs.push({ type: 'Feature', properties: { icon: pid, lo: 0, cam: 1, pri: 1 }, geometry: { type: 'Point', coordinates: [sp.lon, sp.lat] } });
      });
    }
    var data = { type: 'FeatureCollection', features: fs };
    try {
      if (map.getSource(SRC_SG)) map.getSource(SRC_SG).setData(data);
      else map.addSource(SRC_SG, { type: 'geojson', data: data });
      var base = {
        type: 'symbol', source: SRC_SG,
        layout: {
          'icon-image': ['get', 'icon'], 'icon-anchor': 'bottom', 'icon-allow-overlap': false, 'icon-padding': 1,
          'symbol-sort-key': ['get', 'pri'],
          'icon-size': ['interpolate', ['linear'], ['zoom'], 12, 0.62, 15, 0.86, 17.5, 1.06]
        }
      };
      if (!map.getLayer(LYR_SG_LO)) map.addLayer(Object.assign({ id: LYR_SG_LO, minzoom: 14.6, filter: ['==', ['get', 'lo'], 1] }, base));
      if (!map.getLayer(LYR_SG_HI)) map.addLayer(Object.assign({ id: LYR_SG_HI, minzoom: 11.5, filter: ['all', ['==', ['get', 'lo'], 0], ['!=', ['get', 'cam'], 1], ['!=', ['get', 'lt'], 1]] }, base));
      if (!map.getLayer(LYR_SG_LT)) map.addLayer({
        id: LYR_SG_LT, type: 'symbol', source: SRC_SG, minzoom: 12.2, filter: ['==', ['get', 'lt'], 1],
        layout: {
          'icon-image': ['get', 'icon'], 'icon-anchor': 'bottom', 'icon-allow-overlap': true, 'icon-ignore-placement': true,
          'icon-size': ['interpolate', ['linear'], ['zoom'], 12, 0.64, 15, 0.9, 17.5, 1.1]
        }
      });
      if (!map.getLayer(LYR_SG_CAM)) map.addLayer({
        id: LYR_SG_CAM, type: 'symbol', source: SRC_SG, minzoom: 8.5, filter: ['==', ['get', 'cam'], 1],
        layout: {
          'icon-image': ['get', 'icon'], 'icon-anchor': 'bottom', 'icon-allow-overlap': true, 'icon-ignore-placement': true,
          'icon-size': ['interpolate', ['linear'], ['zoom'], 9, 0.56, 12, 0.78, 15, 0.96, 17.5, 1.12]
        }
      });
    } catch (e) {}
  }

  function renderTraffic() {
    if (!map) return;
    var fs = [];
    if (nav && routeOn) {
      var c = nav.coords, cur = null, lvl = -1;
      for (var i = 1; i < c.length; i++) {
        var segLen = nav.cum[i] - nav.cum[i - 1], l = lvl;
        if (segLen > 12 || lvl < 0) {
          var lim = limitAt((nav.cum[i] + nav.cum[i - 1]) / 2), ratio = nav.spd[i - 1] / Math.max(10, lim);
          l = ratio >= 0.6 ? 0 : ratio >= 0.38 ? 1 : 2;
        }
        if (l !== lvl || !cur) {
          if (cur) cur.geometry.coordinates.push(c[i - 1]);
          cur = { type: 'Feature', properties: { lvl: l }, geometry: { type: 'LineString', coordinates: [c[i - 1]] } };
          fs.push(cur); lvl = l;
        }
        cur.geometry.coordinates.push(c[i]);
      }
      // merge very short runs into the previous one so the line does not flicker
      for (var q = fs.length - 2; q >= 1; q--) {
        var g = fs[q].geometry.coordinates, len = 0;
        for (var z = 1; z < g.length; z++) len += hav({ lon: g[z - 1][0], lat: g[z - 1][1] }, { lon: g[z][0], lat: g[z][1] });
        if (len < 60) { fs[q].properties.lvl = fs[q - 1].properties.lvl; }
      }
    }
    var data = { type: 'FeatureCollection', features: fs };
    try {
      if (map.getSource(SRC_TR)) map.getSource(SRC_TR).setData(data);
      else map.addSource(SRC_TR, { type: 'geojson', data: data });
      if (!map.getLayer(LYR_RT)) {
        map.addLayer({
          id: LYR_RT, type: 'line', source: SRC_TR,
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': ['match', ['get', 'lvl'], 0, '#1ee88a', 1, '#ffbf1f', 2, '#ff3b5c', '#36d4ff'],
            'line-width': ['interpolate', ['linear'], ['zoom'], 11, 4, 15, 6, 18, 9], 'line-opacity': 1
          }
        });
      }
      ensureRouteFx();
      if (map.getLayer(LYR_SG_LO)) map.moveLayer(LYR_SG_LO);
      if (map.getLayer(LYR_SG_HI)) map.moveLayer(LYR_SG_HI);
      if (map.getLayer(LYR_SG_LT)) map.moveLayer(LYR_SG_LT);
      if (map.getLayer(LYR_SG_CAM)) map.moveLayer(LYR_SG_CAM);
    } catch (e) {}
    paintSummary();
  }
  /* t755u: vivid route — breathing glow under the line + luminous comets flowing A→B (paint-only updates, ~30 fps, paused when hidden / no route) */
  var rtFx = { raf: 0, last: 0, t0: 0 };
  function ensureRouteFx() {
    if (!map) return;
    try {
      if (!map.getLayer(LYR_RT_GLOW) && map.getSource(SRC_TR)) {
        map.addLayer({
          id: LYR_RT_GLOW, type: 'line', source: SRC_TR,
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': ['match', ['get', 'lvl'], 0, '#3dffa6', 1, '#ffd04d', 2, '#ff5d7a', '#62e3ff'],
            'line-width': ['interpolate', ['linear'], ['zoom'], 11, 15, 15, 22, 18, 30],
            'line-blur': ['interpolate', ['linear'], ['zoom'], 11, 7, 15, 10, 18, 14],
            'line-opacity': 0.42
          }
        }, map.getLayer(LYR_RT_CASE) ? LYR_RT_CASE : (map.getLayer(LYR_RT) ? LYR_RT : undefined));
      }
      if (!map.getLayer(LYR_RT_PULSE) && map.getSource(SRC_RT)) {
        map.addLayer({
          id: LYR_RT_PULSE, type: 'line', source: SRC_RT,
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-width': ['interpolate', ['linear'], ['zoom'], 11, 1.8, 15, 2.6, 18, 4],
            'line-blur': 0.5,
            'line-gradient': rtGrad(-1)
          }
        });
      }
    } catch (e) {}
    rtFxKick();
  }
  function rtGrad(ph) {
    var BASE = 0.2, TAIL = 0.17, HEAD = 0.022, PK = 0.95, heads = [];
    if (ph >= 0) { var h = ph * 1.4 - 0.2; heads.push(h, h + 0.7 > 1.2 ? h - 0.7 : h + 0.7); }
    function al(p) {
      var a = BASE;
      for (var i = 0; i < heads.length; i++) {
        var d = heads[i] - p;
        if (d >= 0 && d <= TAIL) { var q = 1 - d / TAIL; a = Math.max(a, BASE + (PK - BASE) * q * q); }
        else if (d < 0 && d >= -HEAD) a = Math.max(a, BASE + (PK - BASE) * (1 + d / HEAD));
      }
      return a;
    }
    var pts = {}, i;
    for (i = 0; i <= 40; i++) pts[(i / 40).toFixed(4)] = 1;
    heads.forEach(function (h) { [h - TAIL, h - TAIL * 0.5, h - TAIL * 0.2, h, h + HEAD].forEach(function (p) { if (p > 0 && p < 1) pts[p.toFixed(4)] = 1; }); });
    var ks = Object.keys(pts).map(Number).sort(function (a, b) { return a - b; });
    var ex = ['interpolate', ['linear'], ['line-progress']], prev = -1;
    ks.forEach(function (p) { if (p <= prev) return; prev = p; ex.push(p, 'rgba(236,255,246,' + al(p).toFixed(3) + ')'); });
    return ex;
  }
  function rtFxOn() { return !!(map && routeOn && !document.hidden && !reduce() && map.getLayer(LYR_RT_PULSE)); }
  function rtFxLoop(ts) {
    rtFx.raf = 0;
    if (!rtFxOn()) {
      try { if (map && map.getLayer(LYR_RT_GLOW)) map.setPaintProperty(LYR_RT_GLOW, 'line-opacity', 0.42); if (map && map.getLayer(LYR_RT_PULSE)) map.setPaintProperty(LYR_RT_PULSE, 'line-gradient', rtGrad(-1)); } catch (e) {}
      return;
    }
    if (ts - rtFx.last >= 33) {
      rtFx.last = ts;
      if (!rtFx.t0) rtFx.t0 = ts;
      var t = ts - rtFx.t0;
      try {
        map.setPaintProperty(LYR_RT_GLOW, 'line-opacity', 0.3 + 0.3 * (0.5 + 0.5 * Math.sin(t / 2400 * 6.2832)));
        map.setPaintProperty(LYR_RT_PULSE, 'line-gradient', rtGrad((t % 3600) / 3600));
      } catch (e) {}
    }
    rtFx.raf = requestAnimationFrame(rtFxLoop);
  }
  function rtFxKick() { if (!rtFx.raf && rtFxOn()) rtFx.raf = requestAnimationFrame(rtFxLoop); }
  try { document.addEventListener('visibilitychange', rtFxKick); } catch (e) {}

  function slowKm() {
    if (!nav) return 0;
    var m = 0;
    try { var src = map.getSource(SRC_TR); } catch (e) {}
    for (var i = 1; i < nav.coords.length; i++) {
      if (nav.cum[i] < progM) continue;
      var lim = limitAt((nav.cum[i] + nav.cum[i - 1]) / 2), ratio = nav.spd[i - 1] / Math.max(10, lim);
      if (ratio < 0.38 && nav.cum[i] - nav.cum[i - 1] > 12) m += nav.cum[i] - nav.cum[i - 1];
    }
    return m;
  }

  /* ---------- maneuver text + icons ---------- */
  function instr(s, withName) {
    var M = MAN[L()], txt;
    if (s.type === 'arrive') return M.arrive;
    if (s.type === 'roundabout' || s.type === 'rotary' || s.type === 'roundabout turn') txt = s.exit ? fmt(M.round, { n: s.exit }) : M.round0;
    else if (s.type === 'depart') txt = M.depart;
    else if ((s.type === 'continue' || s.type === 'new name') && (!s.mod || s.mod === 'straight')) txt = M.cont;
    else txt = M[s.mod] || M.straight;
    var nm = abbrStreet(s.name || s.ref);
    if (withName && nm && s.type !== 'depart') txt += ' ' + M.on + ' ' + nm;
    return txt;
  }
  function arrowSvg(s) {
    var p, flip = /left/.test(s.mod);
    if (s.type === 'arrive') p = '<path d="M12 21s-6-5.6-6-10a6 6 0 1 1 12 0c0 4.4-6 10-6 10z" fill="#fff"/><circle cx="12" cy="11" r="2.3" fill="#1d6fe8"/>';
    else if (s.type === 'roundabout' || s.type === 'rotary' || s.type === 'roundabout turn') p = '<circle cx="12" cy="10" r="4.2" fill="none" stroke="#fff" stroke-width="2.4"/><path d="M12 22v-7.8M16 7l3.6-3.6M15.2 3.4h4.4v4.4" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>';
    else if (s.mod === 'uturn') p = '<path d="M8 21V10a4.5 4.5 0 0 1 9 0v5" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><path d="M13.4 12.6 17 16.4l3.6-3.8" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>';
    else if (/slight/.test(s.mod)) p = '<path d="M8 22v-7.5l8-8" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M10.6 6h6.4v6.4" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>';
    else if (/sharp/.test(s.mod)) p = '<path d="M7 3v12.5a3 3 0 0 0 5 2.2L18 12" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M12.4 11.4H18.4v6" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>';
    else if (/right|left/.test(s.mod)) p = '<path d="M7 22v-8.5a4 4 0 0 1 4-4h8" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M15 5.5l4 4-4 4" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>';
    else p = '<path d="M12 22V4.5M6.5 10 12 4.5 17.5 10" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>';
    return '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"' + (flip ? ' style="transform:scaleX(-1)"' : '') + '>' + p + '</svg>';
  }
  function nextStep() {
    if (!nav) return null;
    for (var k = 0; k < nav.steps.length; k++) { var s = nav.steps[k]; if (s.type !== 'depart' && s.along > progM + 3) return s; }
    return null;
  }

  /* ---------- HUD painting ---------- */
  function abbrStreet(s) {
    var v = String(s || '').trim();
    if (!v) return v;
    var rules = [
      ['вулиця', 'вул.'], ['улица', 'ул.'],
      ['провулок', 'пров.'], ['переулок', 'пер.'],
      ['проспект', 'просп.'], ['бульвар', 'бул.'],
      ['площа', 'пл.'], ['площадь', 'пл.']
    ];
    for (var i = 0; i < rules.length; i++) {
      var full = rules[i][0], abbr = rules[i][1];
      var reStart = new RegExp('^' + full + '\\s+(.+)$', 'i');
      if (reStart.test(v)) return v.replace(reStart, abbr + ' $1');
      var reEnd = new RegExp('^(.+?)\\s+' + full + '(?:\\s+([0-9].*))?$', 'i');
      var m = reEnd.exec(v);
      if (m) return abbr + ' ' + m[1].trim() + (m[2] ? ' ' + m[2].trim() : '');
    }
    return v;
  }
  function shortName(s) {
    s = abbrStreet(String(s || '').split(',')[0].trim().replace(/([а-яёіїєґa-z])([А-ЯЁІЇЄҐA-Z])/g, '$1 $2'));
    return s; /* t768u: full names, wrapped on 2 lines and auto-shrunk by layoutHud */
  }
  function fmtClock(sec) {
    sec = Math.max(0, Math.round(sec));
    var h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
    function p2(x) { return (x < 10 ? '0' : '') + x; }
    return h ? h + ':' + p2(m) + ':' + p2(s) : m + ':' + p2(s);
  }
  function paintPanel() {
    if (!ui.panel) return;
    ui.an.textContent = shortName(aName) || (aAuto && !preview ? t('me') : (aAuto ? t('aCenter') : t('aPoint')));
    var aRowEl = ui.panel.querySelector('.ewnav-arow');
    if (aRowEl) { aRowEl.setAttribute('aria-label', t('changeA')); aRowEl.title = t('changeA'); }
    ui.bn.textContent = shortName(dest && dest.name) || t('pin');
    ui.pCancel.setAttribute('aria-label', t('cancel')); ui.pCancel.title = t('cancel');
    var s = follow.started ? nextStep() : null;
    if (s) {
      ui.mi.innerHTML = arrowSvg(s);
      ui.md.textContent = s.type === 'arrive' && s.along - progM < 30 ? '' : fmtDist(Math.max(0, s.along - progM));
      ui.mt.textContent = instr(s, true);
      ui.man.style.display = 'flex';
    } else ui.man.style.display = 'none';
    paintLanes(s);
    paintStops();
    if (ui.addStop) { ui.addStop.setAttribute('aria-label', stopLabel('add')); ui.addStop.title = stopLabel('add'); }
    if (ui.reverse) { ui.reverse.setAttribute('aria-label', reverseLabel()); ui.reverse.title = reverseLabel(); }
    paintMute();
    layoutHud();
  }
  function paintMute() {
    if (!ui.mute) return;
    ui.mute.innerHTML = voiceOn
      ? '<svg viewBox="2 3.5 20.5 17" width="22" height="22" aria-hidden="true"><path d="M3.2 9.2h3.8L12.2 4.8v14.4L7 14.8H3.2z" fill="#f8fafc"/><path d="M15.6 8.3a5 5 0 0 1 0 7.4M18.5 5.8a8.6 8.6 0 0 1 0 12.4" fill="none" stroke="#f8fafc" stroke-width="2.1" stroke-linecap="round"/></svg>'
      : '<svg viewBox="2 3.5 20.5 17" width="22" height="22" aria-hidden="true"><path d="M3.2 9.2h3.8L12.2 4.8v14.4L7 14.8H3.2z" fill="#94a3b8"/><path d="M15.5 8.8l6 6.4M21.5 8.8l-6 6.4" stroke="#ff6b6b" stroke-width="2.2" stroke-linecap="round"/></svg>';
    ui.mute.setAttribute('aria-label', voiceOn ? t('vMute') : t('vUnmute'));
    ui.mute.title = ui.mute.getAttribute('aria-label');
    ui.mute.classList.toggle('off', !voiceOn);
  }
  /* t831u: high-contrast crisp hourglass with bright golden sand and animated falling stream */
  var HOURGLASS_SVG = '<svg class="ewnav-hg" viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">' +
    '<path class="ewnav-hg-top" d="M6.8 3.8h6.4c0 2.0-1.6 3.7-3.2 4.8-1.6-1.1-3.2-2.8-3.2-4.8z" fill="#facc15"/>' +
    '<path class="ewnav-hg-bot" d="M6.8 16.2h6.4c0-2.0-1.6-3.7-3.2-4.8-1.6 1.1-3.2 2.8-3.2 4.8z" fill="#f59e0b"/>' +
    '<line class="ewnav-hg-stream" x1="10" y1="9.4" x2="10" y2="15.8" stroke="#fef08a" stroke-width="1.9" stroke-dasharray="2.1 1.7" stroke-linecap="round"/>' +
    '<path d="M4.6 2.2h10.8M4.6 17.8h10.8M5.8 2.2v2.4c0 2.3 4.2 4.2 4.2 5.4s-4.2 3.1-4.2 5.4v2.4M14.2 2.2v2.4c0 2.3-4.2 4.2-4.2 5.4s4.2 3.1 4.2 5.4v2.4" fill="none" stroke="#ffffff" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"/>' +
    '</svg>';
  function paintTime() {
    if (!ui.time) return;
    var started = !!follow.started;
    var totalD = nav ? nav.total : routeDist;
    var left = started ? (nav ? Math.max(0, nav.total - progM) : routeDist) : totalD;
    var durSec = started ? remainSec : (nav ? calcEtaSec(nav.totalDur, 0) : routeDur);
    var eta = new Date(Date.now() + durSec * 1000);
    var hh = eta.getHours(), mm = eta.getMinutes();
    var etaStr = (hh < 10 ? '0' : '') + hh + '<span class="ewnav-col">:</span>' + (mm < 10 ? '0' : '') + mm;
    var remStr = fmtDur(durSec);
    var hg = started ? HOURGLASS_SVG : HOURGLASS_SVG.replace('class="ewnav-hg"', 'class="ewnav-hg ewnav-hg-idle"');
    if (ui.cd) ui.cd.style.display = 'none';
    /* t836u: two large crisp rows while «Поїхали» button is visible; single full-width huge row once driving */
    if (!started) {
      ui.tm.innerHTML =
        '<div class="ewnav-tr ewnav-tr1"><span class="ewnav-lb">' + t('arrAt') + '</span>' +
        '<b class="ewnav-v ewnav-eta-v">' + etaStr + '</b></div>' +
        '<div class="ewnav-tr ewnav-tr2"><span class="ewnav-v ewnav-dur-v">' + hg + '<b>' + remStr + '</b></span>' +
        '<span class="ewnav-sep">·</span>' +
        '<span class="ewnav-lb">' + t('distL') + '</span>' +
        '<b class="ewnav-v ewnav-dist-v">' + fmtDist(left) + '</b></div>';
    } else {
      /* t877u: single crisp natural-proportion row in driving mode (no scaleY stretch) */
      ui.tm.innerHTML =
        '<div class="ewnav-tr"><span class="ewnav-lb">' + t('arrAt') + '</span>' +
        '<b class="ewnav-v ewnav-eta-v">' + etaStr + '</b>' +
        '<span class="ewnav-sep">·</span>' +
        '<span class="ewnav-v ewnav-dur-v">' + hg + '<b>' + remStr + '</b></span>' +
        '<span class="ewnav-sep">·</span>' +
        '<span class="ewnav-lb">' + t('remL') + '</span>' +
        '<b class="ewnav-v ewnav-left-v">' + fmtDist(left) + '</b></div>';
    }
    fitTm();
  }
  function fitTm() {
    try {
      var rows = ui.tm.querySelectorAll('.ewnav-tr'), i, over;
      /* t833u: fill available width cleanly with large crisp first-row font */
      var hasGo = !!(ui.goBtn && ui.goBtn.style.display === 'flex');
      var base = 23;
      var fs = base;
      for (i = 0; i < rows.length; i++) rows[i].style.fontSize = fs + 'px';
      while (fs > 12) {
        over = false;
        for (i = 0; i < rows.length; i++) if (rows[i].scrollWidth > rows[i].clientWidth + 1) over = true;
        if (!over) break;
        fs -= 0.5;
        for (i = 0; i < rows.length; i++) rows[i].style.fontSize = fs + 'px';
      }
    } catch (e) {}
  }
  function paintSummary() {
    if (!ui.sum) return;
    if (!nav || !routeOn || follow.started) { ui.sum.style.display = 'none'; return; }
    var sk = slowKm(), cams = 0, ph = 0, hz = 0;
    items.forEach(function (it) { if (it.along < progM) return; if (it.kind === 'cam') cams++; else if (it.kind === 'phantom') ph++; else if (/works|hazard|accident|rail/.test(it.kind)) hz++; });
    var h = '';
    if (isOffline) h += '<span style="color:#ffd666"><i style="background:#ffd666"></i>' + t('offBadge') + '</span>';
    if (sk >= 150) h += '<span><i style="background:#ff7a1a"></i>' + fmtDist(sk) + ' ' + t('slow') + '</span>';
    if (ph) h += '<span><img alt="" src="' + iconURL('phantom') + '">' + ph + '</span>';
    if (cams) h += '<span><img alt="" src="' + iconURL('cam') + '">' + cams + '</span>';
    if (hz) h += '<span><img alt="" src="' + iconURL('hazard') + '">' + hz + '</span>';
    ui.sum.innerHTML = h;
    ui.sum.style.display = h ? 'flex' : 'none';
    fitTm();
    layoutHud();
  }
  var iconCache = {};
  function iconURL(kind, v, dir) {
    var k = kind + '|' + (v || '') + '|' + (dir || '');
    if (!iconCache[k]) iconCache[k] = signCanvas(kind, v, dir, { size: 30, pole: false }).toDataURL('image/png');
    return iconCache[k];
  }
  function paintSpeedo() {
    if (!ui.speedo) return;
    var v = Math.max(0, Math.round(speedKmh));
    ui.sn.textContent = String(v);
    ui.su.textContent = t('kmh');
    ui.lim.textContent = limitNow ? String(limitNow) : '';
    ui.lim.style.fontSize = limitNow >= 100 ? '16px' : '';
    var over = limitNow > 0 && v >= limitNow;
    ui.speedo.classList.toggle('over', over);
    var now = Date.now();
    if (over && v >= limitNow + 5) {
      if (!overSince) overSince = now;
      if (now - overSince > 2000 && now - lastOverSay > 30000) { lastOverSay = now; var ov = eaLim(limitNow); say(eve(evePick('over', EVE[L()].over), { n: limitNow }), false, ov ? (L() === 'ru' ? ['over_formal', 'limN_n' + ov] : ['over_' + eaIdx('over') + '_n' + ov]) : null); }
    } else overSince = 0;
  }
  function layoutHud() {
    if (!ui.panel || ui.panel.style.display === 'none') return;
    /* t749u: header edge to edge (the right toolbar starts lower), dial flush right under it, chip on the left */
    var vw = window.innerWidth, left = 8, right = vw - 8;
    var w = Math.max(200, right - left), cx = left + w / 2;
    ui.panel.style.width = w + 'px';
    ui.panel.style.left = cx + 'px';
    try {
      var abEl = ui.panel.querySelector('.ewnav-ab');
      var nm = ui.panel.querySelectorAll('.ewnav-ab b'), fs = 19, i, over; /* t822u + t888u */
      for (i = 0; i < nm.length; i++) nm[i].style.fontSize = '';
      if (abEl && ui.an && ui.bn) {
        abEl.classList.add('one-row');
        var fitsOne = abEl.scrollWidth <= abEl.clientWidth + 1 &&
          ui.an.scrollWidth <= ui.an.clientWidth + 1 &&
          ui.bn.scrollWidth <= ui.bn.clientWidth + 1;
        if (!fitsOne) abEl.classList.remove('one-row');
      }
      if (!abEl || !abEl.classList.contains('one-row')) {
        do {
          over = false;
          for (i = 0; i < nm.length; i++) if (nm[i].scrollHeight > nm[i].clientHeight + 1) over = true;
          if (over && fs > 15) { fs--; for (i = 0; i < nm.length; i++) nm[i].style.fontSize = fs + 'px'; } else break;
        } while (true);
      }
    } catch (e) {}
    try { /* t768u: turn instruction 18 px, shrinks to 14 only if it would not fit in 2 lines */
      var mt = ui.mt, mf = 18; mt.style.fontSize = ''; mt.style.webkitLineClamp = '2';
      while (mt.scrollHeight > mt.clientHeight + 1 && mf > 16) { mf--; mt.style.fontSize = mf + 'px'; }
      if (mt.scrollHeight > mt.clientHeight + 1) { /* very long: a third line before going smaller */
        mt.style.webkitLineClamp = '3';
        while (mt.scrollHeight > mt.clientHeight + 1 && mf > 14) { mf--; mt.style.fontSize = mf + 'px'; }
      }
    } catch (e) {}
    var pb = ui.panel.getBoundingClientRect().bottom;
    var sw = ui.speedo.offsetWidth || 118;
    ui.speedo.style.left = (right - sw - 2) + 'px';
    ui.speedo.style.top = (pb + 12) + 'px';
    var sr = ui.speedo.getBoundingClientRect();
    var top = Math.round(pb + 6), maxW = w;
    try {
      var rail = document.querySelector('.rail'), rr = rail && rail.getBoundingClientRect();
      var me = ui.me && ui.me.getBoundingClientRect();
      var colL = vw;
      if (sr && sr.width && sr.height && sr.left > vw / 2) colL = Math.min(colL, sr.left);
      if (rr && rr.width && rr.left > vw / 2) colL = Math.min(colL, rr.left);
      if (me && me.width && me.left > vw / 2) colL = Math.min(colL, me.left);
      if (colL < vw) maxW = Math.max(180, Math.floor(colL - 8 - left));
    } catch (e) {}
    if (ui.alert.classList.contains('phantom')) {
      try {
        // The frameless speedometer has unused space around its visible digits.
        var phLeft = vw;
        [ui.speedo, document.querySelector('.rail'), ui.me].forEach(function (el, idx) {
          if (!el) return;
          var rect = el.getBoundingClientRect();
          if (!rect.width || !rect.height || rect.left <= vw / 2) return;
          if (idx === 0) {
            [ui.lim, ui.sn, ui.su].forEach(function (child) {
              if (!child) return;
              var cr = child.getBoundingClientRect();
              if (!cr.width || !cr.height) return;
              if (child !== ui.lim && child.textContent) {
                var range = document.createRange();
                range.selectNodeContents(child);
                var tr = range.getBoundingClientRect();
                if (tr.width) cr = tr;
              }
              phLeft = Math.min(phLeft, cr.left);
            });
          } else phLeft = Math.min(phLeft, rect.left);
        });
        if (phLeft < vw) maxW = Math.max(maxW, Math.floor(phLeft - 12 - left));
      } catch (e) {}
    }
    ui.alert.style.transform = 'none';
    ui.alert.style.left = left + 'px';
    ui.alert.style.top = top + 'px';
    ui.alert.style.maxWidth = maxW + 'px';
  }
  var alertCur = null;
  function showAlert(it, d) {
    if (!ui.alert) return;
    if (!it) { if (alertCur) { ui.alert.style.display = 'none'; alertCur = null; try { if (window.__ewNfsArrow && window.__ewNfsArrow.refresh) window.__ewNfsArrow.refresh(); } catch (e) {} } return; }
    var key = it.id + '|' + Math.round(d / 10);
    var tt = it.kind === 'curve' ? t(it.dir === 'l' ? 'k_curveL' : 'k_curveR') : it.kind === 'limit' ? fmt(t('limAhead'), { n: it.v }) : (it.text || t('k_' + it.kind));
    var sub = '', tgt = target(it);
    if (it.kind === 'cam' && (it.v || limitAt(it.along))) sub = fmt(t('limN'), { n: it.v || limitAt(it.along) });
    if (it.kind === 'phantom') sub = t('phantomSub');
    if (tgt && speedKmh > tgt + 3) sub = fmt(t('slowTo'), { n: tgt });
    ui.alert.className = 'ewnav-alert notr ' + (/phantom|accident|rail|works|hazard|school|curve/.test(it.kind) ? 'danger' : 'warn') + (it.kind === 'phantom' ? ' phantom' : '');
    var src = iconURL(it.kind, it.v, it.dir);
    if (ui.aImg.getAttribute('src') !== src) ui.aImg.setAttribute('src', src);
    ui.aT.textContent = tt;
    ui.aS.textContent = sub; ui.aS.style.display = sub ? 'block' : 'none';
    ui.aD.textContent = fmtDist(Math.max(0, Math.round(d / 10) * 10));
    ui.alert.style.display = 'flex'; try { if (window.__ewNfsArrow && window.__ewNfsArrow.refresh) window.__ewNfsArrow.refresh(); } catch (e) {}
    alertCur = key;
    layoutHud();
  }
  var CAP = { rail: 50, works: 40, school: 40, hazard: 50, accident: 40, bump: 30 };
  function target(it) {
    if (it.kind === 'limit') return it.v;
    if (it.kind === 'curve') return it.v;
    if (it.kind === 'cam') return it.v || limitAt(it.along);
    if (CAP[it.kind]) return Math.min(CAP[it.kind], limitAt(it.along));
    return 0;
  }
  var WARN = { phantom: [650, 550], accident: [650, 520], cam: [500, 400], rail: [450, 350], works: [500, 400], hazard: [500, 400], school: [350, 260], bump: [220, 160], curve: [400, 320], stop: [180, 140], lights: [160, 0], limit: [450, 380] };
  var saidKind = {};
  function sayItem(it, d) {
    var tgt = target(it), slow = tgt && speedKmh > tgt + 3, txt;
    var ekeys = null;
    if (it.kind === 'limit') { if (!slow) return; txt = eve(evePick('lim', EVE[L()].lim), { n: it.v }); var ln = eaLim(it.v); ekeys = ln ? (L() === 'ru' ? ['lim_formal', 'limN_n' + ln] : ['lim_' + eaIdx('lim') + '_n' + ln]) : null; }
    else {
      var hk = it.kind === 'curve' ? (it.dir === 'l' ? 'curveL' : 'curveR') : it.kind;
      var lim = (!slow && it.kind === 'cam') ? (it.v || limitAt(it.along)) : 0;
      txt = eveHazard(hk, d, lim, slow ? tgt : 0);
      if (it.text) txt = sayDist(d) + ' — ' + it.text + '.';
      else {
        var hd = eaDist(d), hl = lim ? eaLim(lim) : 0, hs = slow ? eaLim(tgt) : 0;
        if (hd != null && hl !== null && hs !== null && EVE[L()].h[hk]) {
          ekeys = ['hd_d' + hd, 'h_' + hk + '_' + eaIdx('h' + hk)];
          if (hl) ekeys.push('limN_n' + hl);
          if (hs) { if (L() === 'ru') { ekeys.push('slow_formal'); ekeys.push('limN_n' + hs); } else ekeys.push('slow_' + eaIdx('slow') + '_n' + hs); }
        }
      }
      var lk = saidKind[it.kind];
      if (lk != null && Math.abs(it.along - lk) < 400) return;
      saidKind[it.kind] = it.along;
      if (it.kind === 'curve' && !slow) return;
      if (it.kind === 'bump' && speedKmh < 25) return;
    }
    say(txt, false, ekeys);
  }
  function checkAhead() {
    var best = null, bs = -1e9;
    for (var i = 0; i < items.length; i++) {
      var it = items[i], d = it.along - progM;
      if (d < -8) continue;
      if (d > 700) break;
      var w = WARN[it.kind]; if (!w || d > w[0]) continue;
      if (it.kind === 'limit' && !(it.v < limitNow || speedKmh > it.v + 3)) continue;
      if (it.kind === 'curve' && speedKmh < it.v - 5) continue;
      if (it.kind === 'bump' && speedKmh < 18) continue;
      var sc = (PRI[it.kind] || 1) * 1000 - d;
      if (sc > bs) { bs = sc; best = it; }
      if (w[1] && d <= w[1] && d > 15 && !it.said) { it.said = true; sayItem(it, d); }
    }
    showAlert(best, best ? best.along - progM : 0);
  }
  function voiceManeuver() {
    var s = nextStep(); if (!s) return;
    var d = s.along - progM, fast = speedKmh > 70;
    if (s.type === 'arrive') {
      if (d <= 35 && !arrived) { arrived = true; clearOfflineRoute(); say(eve(evePick('arrive', EVE[L()].arrive)), true, ['arrive_' + eaIdx('arrive')]); }
      return;
    }
    if (fast && d <= 1200 && d > 700 && !s.said.f) { s.said.f = 1; say(eveManeuver(s, d), false, eaManeuverKeys(s, d)); return; }
    if (d <= 330 && d > 130 && !s.said.m) { s.said.m = 1; say(eveManeuver(s, d), false, eaManeuverKeys(s, d)); return; }
    if (d <= (fast ? 140 : 85) && !s.said.n) { s.said.m = 1; s.said.n = 1; say(eveManeuver(s, null), true, eaManeuverKeys(s, null)); }
  }
  function lower(s) { return L() === 'en' ? s.charAt(0).toLowerCase() + s.slice(1) : s.charAt(0).toLowerCase() + s.slice(1); }

  function navTick() {
    if (!nav || !pos || !routeOn || preview) return;
    if (follow.started && viaStops.length && hav(pos, viaStops[0]) < 55) {
      viaStops.shift();
      placeViaPins();
      paintStops();
      toast(stopLabel('passed'));
    }
    var pr = progI ? projRoute(pos, progI - 25, progI + 500) : projRoute(pos);
    if (pr.d > 45 && progI) pr = projRoute(pos);
    if (follow.started) {
      if (pr.d <= 45) { progM = pr.along; progI = pr.i; }
      var passedCd = nav.cd[pr.i - 1] + pr.u * (nav.cd[pr.i] - nav.cd[pr.i - 1]);
      var rem = Math.max(0, nav.totalDur - passedCd);
      if (pr.d <= 45) {
        if (follow.started) {
          var nowP = Date.now();
          if (!pace.lastAt) { pace.lastAt = nowP; pace.lastAlong = pr.along; pace.lastCd = passedCd; }
          else {
            var dAl = pr.along - pace.lastAlong, dReal = (nowP - pace.lastAt) / 1000, dOsrm = passedCd - pace.lastCd;
            if (dAl >= 120 && dReal >= 8 && dOsrm >= 4) {
              var inst = Math.max(0.75, Math.min(2.2, dReal / dOsrm));
              pace.ratio = pace.ratio * 0.78 + inst * 0.22;
              pace.lastAt = nowP; pace.lastAlong = pr.along; pace.lastCd = passedCd;
            }
          }
        }
        remainSec = calcEtaSec(rem, pr.along);
      }
    }
    if (pr.d <= 40) limitNow = limitAt(progM);
    else { var nw = nearWays(pos, 30, pos.heading); limitNow = nw.m ? wayLimit(nw.m.w, nw.m.fwd, nw.urban) : (nw.urban ? 50 : limitNow); }
    checkOffRoute(pr);
    paintSpeedo(); paintPanel(); paintTime(); checkAhead(); voiceManeuver(); chatTick();
    if (!ovWin.busy && ovWin.to < nav.total && (!ovWin.retryAt || Date.now() >= ovWin.retryAt) && (progM > ovWin.to - 4000 || ovWin.to === 0)) { ovWin.retryAt = 0; loadWindow(ovWin.to); }
  }


  /* ================= t753u: camera follow in live navigation =================
     Live mode only (real GPS fix, A = my location). Smooth easeTo, car in the lower third,
     heading-up by course, speed-based zoom with hysteresis, closer zoom near a manoeuvre.
     Manual pan/zoom/rotate pauses follow; resumes on «Моє місце» or after ~10 s idle. */
  var follow = { on: false, paused: false, started: false, zoom: null, brg: null, lastAt: 0, progAt: 0, idleTm: null, animUntil: 0 };

  function followAllowed() {
    return routeOn && !preview && !!pos && ((aAuto && !manualA) || !!(manualA && manualA.reverseLive));
  }
  function followZoomFor(v) {
    // t1003u: responsive speed & turn-distance auto-zoom across walking, city, and highway speeds
    var pts = [[5, 17.85], [20, 17.45], [40, 16.95], [60, 16.45], [90, 15.75], [120, 15.0]], z;
    if (v <= pts[0][0]) z = pts[0][1];
    else if (v >= pts[pts.length - 1][0]) z = pts[pts.length - 1][1];
    else {
      z = pts[pts.length - 1][1];
      for (var i = 1; i < pts.length; i++) {
        if (v <= pts[i][0]) { var a = pts[i - 1], b = pts[i]; z = a[1] + (b[1] - a[1]) * (v - a[0]) / (b[0] - a[0]); break; }
      }
    }
    var s = nextStep();
    if (s && s.type !== 'depart' && s.type !== 'arrive') {
      var dTurn = s.along - progM;
      if (dTurn <= 85 && dTurn > -15) z = Math.max(z, 18.05);
      else if (dTurn <= 220 && dTurn > -20) z = Math.max(z, 17.55);
    }
    return z;
  }
  function followBearing(snapped) {
    var raw = bestHeading();
    var h = navHeading(snapped, raw);
    if ((h == null || !isFinite(h)) && nav) h = segBrg(progI || 1);
    if (h == null || !isFinite(h)) return null;
    if (follow.brg == null) { follow.brg = h; return h; }
    var d = ((h - follow.brg) % 360 + 540) % 360 - 180;
    if (Math.abs(d) < 1.5) return follow.brg;
    follow.brg = follow.brg + d * 0.72;
    return follow.brg;
  }
  function followCamera(force) {
    if (!map) return;
    var sn = (followAllowed() && pos && follow.started) ? snapToRoute(pos) : null;
    var anchor = sn ? { lon: sn.lon, lat: sn.lat } : ((followAllowed() && pos) ? pos : (originPt || (routeCoords && routeCoords[0] ? { lon: routeCoords[0][0], lat: routeCoords[0][1] } : null)));
    if (!anchor) return;
    if (follow.paused && !force) return;
    if (glideActive() && syncGlide()) anchor = { lon: glide.animLon, lat: glide.animLat };
    var now = Date.now();
    if (!force && now - follow.lastAt < 600) return;
    follow.lastAt = now;
    var target = followZoomFor(speedKmh || 0);
    var curZ = null;
    try { curZ = map.getZoom(); } catch (e) {}
    if (follow.zoom == null || force) follow.zoom = target;
    else if (Math.abs(target - follow.zoom) > 0.04) follow.zoom = follow.zoom + (target - follow.zoom) * 0.5;
    else if (curZ != null && Math.abs(curZ - target) > 0.12) follow.zoom = target;
    var hgt = window.innerHeight || 800;
    var opt = {
      center: [anchor.lon, anchor.lat],
      zoom: follow.zoom,
      pitch: 54,                             // t797u: 3D navigator perspective looking ahead along the road
      offset: [0, Math.round(hgt * 0.21)],   // car framed in lower third (~71% screen height) for generous road-ahead view
      duration: force ? 750 : 800,
      easing: function (x) { return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; },
      essential: true
    };
    var b = followBearing(sn);
    if (b != null && (sn || speedKmh > 1.5 || force)) opt.bearing = b;
    follow.progAt = now;
    if (glide.init && glideActive()) {
      glide.camReady = true;
      if (opt.bearing != null) glide.camBearing = opt.bearing;
      if (!force) return; // the animation loop moves the camera every frame
    }
    follow.animUntil = now + opt.duration + 150;
    try { map.easeTo(opt); } catch (e) {}
  }
  function updateGoBtn() {
    paintDetour();
    if (!ui.goBtn) return;
    var show = !!(routeOn && !follow.started);
    ui.goBtn.style.display = show ? 'flex' : 'none';
    if (show) {
      var l = L();
      ui.goBtn.textContent = l === 'uk' ? 'Поїхали' : (l === 'en' ? 'Go' : 'Поехали');
    }
  }
  function beginDrive() {
    if (!routeOn || reversePending) return;
    setTimeout(function () { saveOfflineRoute(); }, 50);
    unlockVoice();
    startSensors();
    if (!pos && navigator.geolocation && !denied) startWatch();
    follow.on = true;
    follow.started = true;
    follow.paused = false;
    clearAlts();
    clearTimeout(follow.idleTm); follow.idleTm = null;
    if (ui.me) ui.me.classList.remove('follow-paused');
    syncCarVsAPin();
    updateGoBtn();
    paintPanel();
    paintTime();
    paintSummary();
    followCamera(true);
    try { if (window.__ewNfsArrow && window.__ewNfsArrow.refresh) window.__ewNfsArrow.refresh(); } catch (e) {}
    if (!preview) navTick();
    setTimeout(railFit, 80);
  }
  function followTick() {
    if (!followAllowed()) { if (follow.on && !follow.started) followStop(); return; }
    follow.on = true;
    if (!follow.started) {
      // Wait for user to tap «В путь» or actually start driving (>8 km/h)
      if ((speedKmh || 0) < 8) return;
      follow.started = true;
      clearAlts();
      syncCarVsAPin();
      updateGoBtn();
      paintPanel();
      paintTime();
      followCamera(true);
      return;
    }
    followCamera(false);
  }
  function followStop() {
    stopGlide();
    if (ui.detour) ui.detour.style.display = 'none';
    follow.on = false; follow.paused = false; follow.started = false; follow.zoom = null; follow.brg = null;
    clearTimeout(follow.idleTm); follow.idleTm = null;
    if (ui.me) ui.me.classList.remove('follow-paused');
    try { if (map && (Math.abs(map.getBearing()) > 0.5 || (map.getPitch && map.getPitch() > 1)) && !routeOn) map.easeTo({ bearing: 0, pitch: 0, duration: 600 }); } catch (e) {}
  }
  function followUserMove() {
    if (!follow.on || !followAllowed()) return;
    follow.paused = true;
    if (ui.me) ui.me.classList.add('follow-paused');
    clearTimeout(follow.idleTm);
    follow.idleTm = setTimeout(function () {
      follow.idleTm = null;
      if (follow.paused && followAllowed()) followResume();
    }, 10000);
  }
  function followResume() {
    if (!followAllowed()) return false;
    follow.paused = false; follow.started = true;
    clearTimeout(follow.idleTm); follow.idleTm = null;
    if (ui.me) ui.me.classList.remove('follow-paused');
    followCamera(true);
    return true;
  }
  function bindFollow() {
    if (!map) return;
    ['dragstart', 'zoomstart', 'rotatestart', 'pitchstart'].forEach(function (ev) {
      map.on(ev, function (e) { if (e && e.originalEvent) followUserMove(); });
    });
    ['drag', 'zoom', 'rotate', 'pitch'].forEach(function (ev) {
      map.on(ev, function (e) { if (e && e.originalEvent && follow.paused) followUserMove(); });
    });
  }

  /* ---------- start / cancel / reroute ---------- */
  /* t765u: keep the right toolbar (.rail) clear of the full-width bottom card — lift it above the card and,
     only if it would then run into the speedometer/header, scale it down a little (anchored bottom-right). */
  var railTimer = null;
  function railFit() {
    var st = document.getElementById('ewnav-railfit');
    if (!st) { st = document.createElement('style'); st.id = 'ewnav-railfit'; document.head.appendChild(st); }
    /* t830u: lift right toolbar clear of either active bottom nav banner OR pin card */
    var bar = (document.body.classList.contains('ewnav-navon') && ui.time && ui.time.style.display !== 'none')
      ? ui.time
      : (ui.pinCard && ui.pinCard.style.display !== 'none' ? ui.pinCard : null);
    var rail = bar && document.querySelector('.rail');
    if (!rail) { if (st.textContent) { st.textContent = ''; setTimeout(placeMe, 480); } return; }
    var vh = window.innerHeight, tr = bar.getBoundingClientRect();
    if (!tr.height) return;
    var cs = parseFloat(getComputedStyle(rail).scale); if (!(cs > 0)) cs = 1;
    var r = rail.getBoundingClientRect(), rt = r.top;
    var isLand = window.innerWidth > window.innerHeight && vh <= 560;
    var barOverlaps = tr.right > r.left - 6;
    var lift = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--ew-heart-lift")) || 0;
    var bottom = (barOverlaps
      ? Math.max(parseFloat(rail.style.bottom) || 0, Math.round(vh - tr.top + 8))
      : (isLand ? 8 : (parseFloat(rail.style.bottom) || 8))) + lift;
    var bs = rail.querySelectorAll('button');
    for (var i = 0; i < bs.length; i++) { var br = bs[i].getBoundingClientRect(); if (br.height && br.top < rt) rt = br.top; }
    var h = (r.bottom - rt) / cs;
    var msz = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ew-rail-size')) || 38;
    if (ui.me && ui.me.style.display !== 'none' && !rail.contains(ui.me)) h += msz + 5; /* only if outside rail */
    if (lift) h += lift;
    var top = 8;
    if (ui.panel && ui.panel.style.display !== 'none') { var pr = ui.panel.getBoundingClientRect(); if (pr.right > r.left - 6) top = Math.max(top, pr.bottom + 8); }
    if (ui.speedo && ui.speedo.style.display !== 'none') { var sp = ui.speedo.getBoundingClientRect(); if (sp.right > r.left - 4) top = Math.max(top, sp.bottom + 8); }
    var sc = h > 0 ? Math.min(1, Math.max(0.68, (vh - bottom - top) / h)) : 1;
    var css = '.rail{bottom:' + bottom + 'px!important;scale:' + sc.toFixed(3) + ';transform-origin:100% 100%}';
    if (st.textContent !== css) { st.textContent = css; setTimeout(placeMe, 480); }
  }
  function showRouteUi() {
    ui.panel.style.display = 'flex';
    ui.time.style.display = 'flex';
    ui.speedo.style.display = preview ? 'none' : 'flex';
    paintPanel(); paintTime(); paintSpeedo(); paintSummary();
    clearInterval(cdTimer);
    cdTimer = setInterval(function () { if (!routeOn || preview) return; if (follow.started && (speedKmh >= 3 || (spoof.active && spoof.drSpd >= 0.8))) remainSec = Math.max(0, remainSec - 1); paintTime(); }, 1000);
    document.body.classList.add('ewnav-navon');
    clearInterval(railTimer); railTimer = setInterval(function () { if (!document.hidden) railFit(); }, 1500); setTimeout(railFit, 60);
    accVis(false);
    syncCarVsAPin();
    placeBPin();
    updateGoBtn();
    rtFxKick();
  }
  function hideRouteUi() {
    if (ui.detour) ui.detour.style.display = 'none';
    if (ui.panel) ui.panel.style.display = 'none';
    if (ui.time) ui.time.style.display = 'none';
    if (ui.speedo) { ui.speedo.style.display = 'none'; ui.speedo.classList.remove('over'); }
    if (ui.alert) ui.alert.style.display = 'none';
    if (ui.goBtn) ui.goBtn.style.display = 'none';
    clearAlts();
    clearStops();
    _pfGen++;
    setSpoof(false);
    alertCur = null;
    clearInterval(cdTimer); cdTimer = null;
    if (bPinMk) bPinMk.style.display = 'none';
    if (ui.dot) ui.dot.classList.remove('car');
    document.body.classList.remove('ewnav-navon');
    clearInterval(railTimer); railTimer = null; railFit();
    accVis(true);
  }
  function accVis(on) {
    try { [LYR_ACC, LYR_ACC_LINE].forEach(function (id) { if (map && map.getLayer(id)) map.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none'); }); } catch (e) {}
  }
  var revGeoGen = 0;
  function revGeo(p) {
    var gen = ++revGeoGen;
    aName = '';
    var url = 'https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=17&lat=' + p.lat.toFixed(6) + '&lon=' + p.lon.toFixed(6) + '&accept-language=' + L();
    fetch(url).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (!j || gen !== revGeoGen) return;
      var a = j.address || {};
      var s = a.road ? a.road + (a.house_number ? ', ' + a.house_number : '') : (j.name || a.suburb || a.city || '');
      aName = s.replace(/,\s*/, ' ');
      if (routeOn) paintPanel();
    }).catch(function () {});
  }
  function isGenericPinName(name) {
    if (!name) return true;
    var s = String(name).trim();
    return !s || s === t('pin') || s === 'Точка на карті' || s === 'Точка на карте' || s === 'Map point';
  }
  function revGeoAddr(lat, lon, cb) {
    var url = 'https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&addressdetails=1&lat=' +
      Number(lat).toFixed(6) + '&lon=' + Number(lon).toFixed(6) + '&accept-language=' + L();
    fetch(url).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (!j) return;
      var a = j.address || {};
      var street = a.road || a.pedestrian || a.footway || a.residential || a.path || a.square || '';
      var house = a.house_number || '';
      var addr = '';
      if (street) addr = house ? (street + ' ' + house) : street;
      else addr = j.name || a.neighbourhood || a.suburb || a.city || '';
      addr = String(addr || '').replace(/,\s*/g, ' ').trim();
      if (addr && cb) cb(addr);
    }).catch(function () {});
  }

  var OSRM_BASES = [
    'https://router.project-osrm.org/route/v1/driving/',
    'https://routing.openstreetmap.de/routed-car/route/v1/driving/'
  ];
  function fetchTimeout(url, ms) {
    if (typeof AbortController === 'undefined') return fetch(url);
    var ac = new AbortController();
    var tm = setTimeout(function () { try { ac.abort(); } catch (e) {} }, ms);
    return fetch(url, { signal: ac.signal }).then(function (r) { clearTimeout(tm); return r; }, function (e) { clearTimeout(tm); throw e; });
  }
  function osrmTry(a, b, alts, bi) {
    var base = OSRM_BASES[bi || 0];
    var pts = [a].concat(viaStops || []).concat([b]);
    var multi = pts.length > 2;
    var coordStr = pts.map(function (p) { return p.lon.toFixed(6) + ',' + p.lat.toFixed(6); }).join(';');
    var url = base + coordStr +
      '?overview=full&geometries=geojson&steps=true&annotations=true' + (alts && !multi ? '&alternatives=3' : '') +
      (!multi && a.heading != null && isFinite(a.heading) ? '&bearings=' + Math.round(a.heading) + ',60;' : '');
    return fetchTimeout(url, bi ? 7000 : 6000).then(function (r) {
      if (!r.ok) throw new Error('osrm');
      return r.json();
    }).then(function (j) {
      if (!j || j.code !== 'Ok' || !j.routes || !j.routes[0]) throw new Error('noroute');
      return pickRoute(j.routes);
    });
  }
  function osrm(a, b, alts) {
    var epoch = reverseEpoch;
    var request = osrmRequest(a, b, alts);
    return request.then(function (r) {
      if (epoch !== reverseEpoch) return new Promise(function () {});
      return r;
    }, function (err) {
      if (epoch !== reverseEpoch) return new Promise(function () {});
      throw err;
    });
  }
  function osrmRequest(a, b, alts) {
    return osrmTry(a, b, alts, 0).catch(function () {
      if (a.heading != null) return osrmTry({ lat: a.lat, lon: a.lon }, b, alts, 0);
      return osrmTry(a, b, alts, 1);
    }).catch(function () {
      return osrmTry({ lat: a.lat, lon: a.lon }, b, alts, 1);
    });
  }

  /* t753u: A without GPS. manualA = {lat, lon, name} chosen by the user; aAuto = A stands for "my location". */
  var manualA = null;
  var preview = false;
  var aAuto = true;
  var aCenter = false;     // A is the map-centre fallback
  var gpsWaitTm = null;
  var originPt = null;     // A actually used for the drawn route
  var viaStops = [];       // t1031u: intermediate stops [{lat, lon, name}]
  var viaPins = [];
  var aSheetMode = 'a';    // 'a' or 'stop'
  function stopLabel(k) {
    var l = L();
    if (k === 'add') return l === 'uk' ? 'Додати зупинку' : (l === 'en' ? 'Add stop' : 'Добавить остановку');
    if (k === 'short') return l === 'uk' ? '+ Зупинка' : (l === 'en' ? '+ Stop' : '+ Остановка');
    if (k === 'passed') return l === 'uk' ? 'Зупинку пройдено' : (l === 'en' ? 'Stop reached' : 'Остановка пройдена');
    if (k === 'max') return l === 'uk' ? 'Максимум 4 зупинки' : (l === 'en' ? 'Up to 4 stops' : 'Максимум 4 остановки');
    return '';
  }
  function clearViaPins() {
    for (var i = 0; i < viaPins.length; i++) {
      try { if (viaPins[i].parentNode) viaPins[i].parentNode.removeChild(viaPins[i]); } catch (e) {}
    }
    viaPins = [];
  }
  function placeViaPins() {
    if (!map) return;
    if (!routeOn || !viaStops.length) { clearViaPins(); return; }
    var host = map.getContainer ? map.getContainer() : document.body;
    while (viaPins.length > viaStops.length) {
      var rm = viaPins.pop();
      try { if (rm.parentNode) rm.parentNode.removeChild(rm); } catch (e) {}
    }
    for (var i = 0; i < viaStops.length; i++) {
      var el = viaPins[i];
      if (!el) {
        el = document.createElement('div');
        el.className = 'ewnav-pin ewnav-viapin notr';
        el.innerHTML = '<i></i>';
        host.appendChild(el);
        viaPins.push(el);
      }
      el.firstChild.textContent = String(i + 1);
      try {
        var p = map.project([viaStops[i].lon, viaStops[i].lat]);
        el.style.display = 'block';
        el.style.transform = 'translate(' + p.x + 'px,' + p.y + 'px)';
      } catch (e) {}
    }
  }
  function paintStops() {
    if (!ui.stops) return;
    if (!routeOn || !viaStops.length) {
      ui.stops.style.display = 'none';
      ui.stops.innerHTML = '';
      return;
    }
    ui.stops.innerHTML = '';
    for (var i = 0; i < viaStops.length; i++) {
      (function (idx) {
        var st = viaStops[idx];
        var row = document.createElement('div');
        row.className = 'ewnav-stoprow';
        row.innerHTML = '<i>' + (idx + 1) + '</i><b></b><button type="button" class="ewnav-stopx" aria-label="×">×</button>';
        row.querySelector('b').textContent = shortName(st.name) || (stopLabel('short').replace('+ ', '') + ' ' + (idx + 1));
        row.querySelector('.ewnav-stopx').addEventListener('click', function (ev) { ev.stopPropagation(); removeStop(idx); });
        ui.stops.appendChild(row);
      })(i);
    }
    ui.stops.style.display = 'flex';
  }
  function rebuildWithStops() {
    if (!routeOn || !dest) return;
    var from = (follow.started && pos) ? { lat: pos.lat, lon: pos.lon, me: true } : (manualA ? manualA : (originPt ? { lat: originPt.lat, lon: originPt.lon, me: aAuto && !preview } : (pos ? { lat: pos.lat, lon: pos.lon, me: true } : mapCenterA())));
    if (!from) return;
    buildFrom(from, dest, preview && !follow.started);
  }
  function addStop(pt) {
    if (!routeOn || !dest || !pt || pt.lat == null || pt.lon == null) return;
    if (viaStops.length >= 4) { toast(stopLabel('max')); return; }
    var st = { lat: +pt.lat, lon: +pt.lon, name: pt.name || '' };
    viaStops.push(st);
    if (!st.name || isGenericPinName(st.name)) {
      revGeoAddr(st.lat, st.lon, function (addr) {
        if (addr) { st.name = addr; paintStops(); layoutHud(); }
      });
    }
    placeViaPins();
    paintStops();
    rebuildWithStops();
  }
  function removeStop(idx) {
    if (idx < 0 || idx >= viaStops.length) return;
    viaStops.splice(idx, 1);
    placeViaPins();
    paintStops();
    rebuildWithStops();
  }
  function clearStops() {
    viaStops = [];
    clearViaPins();
    paintStops();
  }
  function openStopSheet() {
    if (!routeOn || !dest) return;
    if (viaStops.length >= 4) { toast(stopLabel('max')); return; }
    aSheetMode = 'stop';
    if (!ui.aSheet) buildASheet();
    relabelA();
    ui.aSheet.style.display = 'block';
    if (ui.aHint) ui.aHint.style.display = 'none';
    ui.aInp.value = '';
    ui.aRes.innerHTML = '';
    setTimeout(function () { try { ui.aInp.focus({ preventScroll: true }); } catch (e) {} }, 60);
  }

  function mapCenterA() {
    try {
      var c = map.getCenter();
      if (c && isFinite(c.lat) && isFinite(c.lng)) return { lat: c.lat, lon: c.lng, name: '', center: true };
    } catch (e) {}
    return null;
  }
  function originName(o) {
    if (o.name) { aName = o.name; if (routeOn) paintPanel(); }
    else {
      revGeo(o);
      if (o.center) { aName = ''; }
    }
  }
  function buildFrom(from, d, isPreview) {
    if (reversePending) { reverseEpoch++; reversePending = null; }
    reverseReturnLive = false;
    if (detourBusy) detourSuperseded = true;
    routing = true;
    toast(t('routing'));
    preview = !!isPreview;
    originPt = { lat: from.lat, lon: from.lon };
    originName(from);
    var f = { lat: from.lat, lon: from.lon };
    if (!isPreview && from.me && pos && pos.heading != null) f.heading = pos.heading;
    osrm(f, dest, true).then(function (r) {
      routing = false;
      if (!dest) return;
      routeOn = true;
      altRoutes = (!follow.started && r && r._alts && r._alts.length > 1) ? r._alts.slice(0, 3) : [];
      altIdx = 0;
      setRoute(r);
      if (window.__ewQuick) window.__ewQuick.record(dest);
      ensureRouteLayer();
      paintAlts();
      showRouteUi();
      fitRoute();
      closePinCard();
      closeASheet();
      placeAPin();
      if (ui.toast) ui.toast.style.display = 'none';
      if (preview && aAuto && aCenter) toast(t('aHint'));
      eaPrefetch();
      say(eve(evePick('built', EVE[L()].built), { dist: fmtDist(r.distance), dur: fmtDur(r.duration) }), true, ['built_' + eaIdx('built')]);
      if (!preview) navTick();
      else paintPreview();
    }).catch(function () {
      routing = false;
      toast(t('fail'));
    });
  }
  /* t1080u: reverse the current route, including intermediate stops. */
  var reverseEpoch = 0, reversePending = null, reverseReturnLive = false;
  function reverseLabel() {
    var l = L();
    return l === 'uk' ? 'Розвернути маршрут' : (l === 'en' ? 'Reverse route' : 'Развернуть маршрут');
  }
  function reverseRoute() {
    if (!routeOn || !dest) return;
    var a = manualA || originPt || pos || (routeCoords && routeCoords[0] ? { lon: routeCoords[0][0], lat: routeCoords[0][1] } : null);
    if (!a) return;
    var snapshot = reversePending ? reversePending.snapshot : {
      manualA: manualA, dest: dest, originPt: originPt, aName: aName,
      aAuto: aAuto, aCenter: aCenter, preview: preview, viaStops: viaStops.slice(),
      returnLive: reverseReturnLive
    };
    var oldA = { lat: +a.lat, lon: +a.lon, name: (manualA && manualA.name) || aName || '' };
    var oldB = { lat: +dest.lat, lon: +dest.lon, name: dest.name || '' };
    var wantLive = !preview || reverseReturnLive;
    var near = !!(pos && hav(pos, oldB) <= 100);
    var nextPreview = !wantLive || !near;

    if (detourBusy) detourSuperseded = true;
    clearTimeout(gpsWaitTm); gpsWaitTm = null;
    pendingRoute = null; awaitA = null;
    var epoch = ++reverseEpoch;
    reversePending = { snapshot: snapshot };
    routing = true;
    revGeoGen++;
    manualA = { lat: oldB.lat, lon: oldB.lon, name: oldB.name, reverseLive: !nextPreview };
    dest = oldA;
    originPt = { lat: oldB.lat, lon: oldB.lon };
    aName = oldB.name;
    aAuto = false; aCenter = false;
    viaStops = viaStops.slice().reverse();
    reverseReturnLive = wantLive && !near;
    var target = dest, start = manualA;
    placeViaPins(); paintStops(); paintPanel();
    toast(t('routing'));

    osrm({ lat: start.lat, lon: start.lon }, target, true).then(function (r) {
      if (epoch !== reverseEpoch || !reversePending) return;
      if (!routeOn || dest !== target) { reversePending = null; return; }
      reversePending = null;
      routing = false;
      var keepDriving = !!follow.started && !nextPreview;
      stopGlide();
      preview = nextPreview;
      if (keepDriving) {
        follow.on = true; follow.paused = false;
        clearTimeout(follow.idleTm); follow.idleTm = null;
        follow.brg = null; follow.zoom = null;
        if (ui.me) ui.me.classList.remove('follow-paused');
      } else {
        followStop();
      }
      altRoutes = (!follow.started && r && r._alts && r._alts.length > 1) ? r._alts.slice(0, 3) : [];
      altIdx = 0;
      setRoute(r);
      ensureRouteLayer();
      paintAlts();
      showRouteUi();
      closePinCard();
      closeASheet();
      placeAPin(); placeBPin(); placeViaPins();
      if (ui.toast) ui.toast.style.display = 'none';
      if (!aName) revGeo(originPt);
      if (!dest.name) {
        revGeoAddr(target.lat, target.lon, function (addr) {
          if (dest === target && addr) { target.name = addr; if (routeOn) paintPanel(); }
        });
      }
      eaPrefetch();
      if (!preview) {
        startWatch();
        navTick();
        if (keepDriving) followCamera(true); else fitRoute();
      } else {
        fitRoute();
        paintPreview();
      }
      try { if (window.__ewNfsArrow && window.__ewNfsArrow.refresh) window.__ewNfsArrow.refresh(); } catch (e) {}
    }).catch(function () {
      if (epoch !== reverseEpoch || !reversePending) return;
      reversePending = null;
      routing = false;
      if (!routeOn) return;
      manualA = snapshot.manualA; dest = snapshot.dest; originPt = snapshot.originPt;
      aName = snapshot.aName; aAuto = snapshot.aAuto; aCenter = snapshot.aCenter;
      preview = snapshot.preview; viaStops = snapshot.viaStops;
      reverseReturnLive = snapshot.returnLive;
      placeViaPins(); paintStops(); placeAPin(); placeBPin(); paintPanel();
      toast(t('fail'));
    });
  }

  function paintPreview() {
    if (!preview) return;
    if (nav) remainSec = calcEtaSec(nav.totalDur, 0);
    progM = 0; progI = 0;
    if (nav) limitNow = limitAt(0);
    paintPanel(); paintTime(); paintSummary();
    if (ui.speedo) ui.speedo.style.display = 'none';
  }
  var awaitA = null;   // destination waiting for the user to choose A (no GPS, map zoomed out)
  function startPreviewRoute(d) {
    clearStops();
    dest = { lat: +d.lat, lon: +d.lon, name: d.name || '' };
    if (isGenericPinName(dest.name)) {
      var targetDest = dest;
      revGeoAddr(targetDest.lat, targetDest.lon, function (addr) {
        if (dest === targetDest && addr) {
          dest.name = addr;
          if (window.__ewQuick) window.__ewQuick.renameRecent(dest, addr);
          if (routeOn) paintPanel();
        }
      });
    }
    if (manualA) { aAuto = false; aCenter = false; buildFrom(manualA, d, true); return; }
    // t1032u: when geolocation is off or unavailable, always prompt the user to choose starting point A
    awaitA = dest;
    if (ui.toast) ui.toast.style.display = 'none';
    openASheet();
  }
  function goLiveFromFix() {
    if (!pos || !dest || routing) return;
    var dd = dest;
    routing = true;
    aCenter = false;
    osrm({ lat: pos.lat, lon: pos.lon, heading: pos.heading }, dd, true).then(function (r) {
      routing = false;
      if (!routeOn || dest !== dd || !aAuto || manualA) return;
      preview = false;
      originPt = { lat: pos.lat, lon: pos.lon };
      revGeo(originPt);
      altRoutes = (!follow.started && r && r._alts && r._alts.length > 1) ? r._alts.slice(0, 3) : [];
      altIdx = 0;
      setRoute(r);
      ensureRouteLayer();
      paintAlts();
      showRouteUi();
      placeAPin();
      navTick();
    }).catch(function () { routing = false; });
  }

  function startRoute(d) {
    if (!d || d.lat == null || d.lon == null) return;
    unlockVoice();
    dest = { lat: +d.lat, lon: +d.lon, name: d.name || '' };
    clearTimeout(gpsWaitTm); gpsWaitTm = null;
    pendingRoute = null;
    if (manualA) {
      // user chose A by hand: preview, even if GPS works
      aAuto = false; aCenter = false;
      buildFrom(manualA, d, !pos || hav(manualA, pos) > 60);
      return;
    }
    aAuto = true;
    if (pos) {
      startWatch();
      aCenter = false;
      buildFrom({ lat: pos.lat, lon: pos.lon, me: true }, d, false);
      return;
    }
    if (!navigator.geolocation || denied) { startPreviewRoute(dest); return; }
    startWatch();
    if (pos) { aCenter = false; buildFrom({ lat: pos.lat, lon: pos.lon, me: true }, d, false); return; }
    pendingRoute = dest;
    toast(t('wait'));
    var dd = dest;
    gpsWaitTm = setTimeout(function () {
      gpsWaitTm = null;
      if (pendingRoute !== dd || pos) return;
      pendingRoute = null;
      startPreviewRoute(dd);
    }, 4000);
  }

  function cancelRoute() {
    if (reversePending) { reverseEpoch++; reversePending = null; routing = false; }
    reverseReturnLive = false;
    offGen++;
    clearOfflineRoute();
    routeOn = false;
    dest = null;
    routeCoords = null; nav = null;
    routeDist = 0; routeDur = 0;
    pendingRoute = null;
    clearTimeout(gpsWaitTm); gpsWaitTm = null;
    preview = false; aAuto = true; aCenter = false; originPt = null;
    manualA = null; awaitA = null; stopMapPick();
    closeASheet();
    removeAPin();
    followStop();
    items = []; ovWin.gen++;
    try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) {}
    eaStop();
    ensureRouteLayer();
    renderTraffic(); renderSigns();
    hideRouteUi();
  }

  /* t733u: one off-route rule — >45 m from the line for 3 fixes in a row, or heading clearly
     against the route for 3 fixes while moving; at most one reroute per 10 s. */
  var fastOffCount = 0, fastOffFix = null, fastOffNav = null, fastOffImmediate = false;
  function checkOffRoute(pr) {
    if (!routeOn || !pos || !dest || routing || !nav) return;
    if (!pr) pr = projRoute(pos);
    offCount = pr.d > 45 ? offCount + 1 : 0;
    var wrong = pos.heading != null && speedKmh > 12 && pr.d < 45 && angDiff(pos.heading, segBrg(pr.i)) > 150;
    wrongCount = wrong ? wrongCount + 1 : 0;
    var now = Date.now();
    if (fastOffNav !== nav) { fastOffNav = nav; fastOffCount = 0; fastOffFix = null; }
    if (fastOffFix !== pos) {
      fastOffFix = pos;
      var fastPoint = gpsRaw && !pos.dr ? gpsRaw : pos;
      var fp = fastPoint === pos ? pr : projRoute(fastPoint);
      var fast = false;
      if (!pos.dr && !spoof.active && pos.heading != null && speedKmh >= 15 && fp.d > 22) {
        var divergence = angDiff(pos.heading, segBrg(fp.i));
        fast = divergence > 45;
        fastOffCount = fast ? fastOffCount + 1 : 0;
        fastOffImmediate = fp.d > 35 && divergence > 50;
      } else {
        fastOffCount = 0;
        fastOffImmediate = false;
      }
    }
    var fastReroute = (fastOffCount >= 2 || fastOffImmediate) && now - rerouteAt > 6000;
    if (fastReroute || ((offCount >= 3 || wrongCount >= 3) && now - rerouteAt > 10000)) {
      if (isOffline || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
        if (now - offToastAt > 45000) { offToastAt = now; toast(t('offNoNet')); }
        return;
      }
      rerouteAt = now;
      fastOffCount = 0; fastOffImmediate = false;
      routing = true;
      toast(t('off'));
      osrm({ lat: pos.lat, lon: pos.lon, heading: pos.heading }, dest, true).then(function (r) {
        routing = false;
        if (!routeOn) return;
        setRoute(r);
        ensureRouteLayer();
        paintPanel(); paintTime();
        say(eve(evePick('reroute', EVE[L()].reroute)), true, ['reroute_' + eaIdx('reroute')]);
      }).catch(function () { routing = false; });
    }
  }


  /* ---------- t1042u: manual detour during active navigation ---------- */
  var detourBusy = false, detourSuperseded = false;
  function detourText(k) {
    var d = {
      button: { ru: 'Объезд', uk: 'Об’їзд', en: 'Detour' },
      busy: { ru: 'Ищем объезд…', uk: 'Шукаємо об’їзд…', en: 'Finding detour…' },
      ok: { ru: 'Объезд построен', uk: 'Об’їзд побудовано', en: 'Detour built' },
      none: { ru: 'Других объездов рядом нет', uk: 'Інших об’їздів поруч немає', en: 'No other detours nearby' }
    };
    return d[k][L()] || d[k].ru;
  }
  function paintDetour() {
    if (!ui.time) return;
    if (!ui.detour) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'ewnav-detour notr';
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 21v-5c0-3 3-4 6-4h3c3 0 4-2 4-4V4M15 8l4-4 3 4" transform="translate(-1 0)" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg><span></span>';
      b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); requestDetour(); });
      ui.time.appendChild(b);
      ui.detour = b;
    }
    var show = !!(routeOn && follow.started === true && nav);
    var display = show ? 'flex' : 'none';
    var changed = ui.detour.style.display !== display;
    if (changed) ui.detour.style.display = display;
    var label = detourText('button');
    if (ui.detour.lastChild.textContent !== label) ui.detour.lastChild.textContent = label;
    if (ui.detour.getAttribute('aria-label') !== label) ui.detour.setAttribute('aria-label', label);
    ui.detour.disabled = detourBusy;
    if (changed) setTimeout(function () { fitTm(); railFit(); }, 0);
  }

  function detourFetch(points, alternatives) {
    var coord = points.map(function (p) { return (+p.lon).toFixed(6) + ',' + (+p.lat).toFixed(6); }).join(';');
    function attempt(base) {
      return fetchTimeout(base + coord + '?overview=full&geometries=geojson&steps=true&annotations=true&alternatives=' + (alternatives ? 'true' : 'false'), 7000)
        .then(function (r) { if (!r.ok) throw new Error('osrm'); return r.json(); })
        .then(function (j) {
          if (!j || j.code !== 'Ok' || !j.routes || !j.routes.length) throw new Error('noroute');
          return j.routes.filter(function (r) { return r && r.geometry && r.geometry.coordinates && r.geometry.coordinates.length > 1; });
        });
    }
    return attempt(OSRM_BASES[0]).catch(function () { return attempt(OSRM_BASES[1]); });
  }

  function requestDetour() {
    if (!routeOn || !follow.started || !nav || !dest || routing || detourBusy) return Promise.resolve(false);
    var original = nav, targetDest = dest;
    var stops = viaStops.slice();
    var start = pos && !preview ? { lat: pos.lat, lon: pos.lon } : pointAt(progM);
    if (pos && preview && hav(pos, pointAt(progM)) < 100) start = { lat: pos.lat, lon: pos.lon };
    var pr = projRoute(start);
    var along = pr.d < 100 ? pr.along : progM;
    var remaining = original.total - along;
    if (remaining < 120) { toast(detourText('none')); return Promise.resolve(false); }

    var scale = remaining < 650 ? Math.max(0.2, (remaining - 30) / 650) : 1;
    var from = along + 250 * scale, to = along + 650 * scale;
    var blocked = [];
    for (var m = from; m <= to + 0.1; m += Math.max(10, (to - from) / 16)) blocked.push(pointAt(m));
    var mid = along + 450 * scale;
    var center = pointAt(mid);
    var before = pointAt(Math.max(along, mid - 40)), after = pointAt(Math.min(original.total, mid + 40));
    var brg = bearing(before, after) * Math.PI / 180;

    // Keep intermediate stops in their original order.
    var insertAt = 0, searchFrom = 1;
    stops.forEach(function (st, i) {
      var sp = projRoute(st, searchFrom);
      searchFrom = sp.i;
      if (sp.along < mid) insertAt = i + 1;
    });

    function avoids(r) {
      var c = r.geometry.coordinates, hits = 0;
      blocked.forEach(function (p) { if (distToRoute(p, c) < 35) hits++; });
      return hits <= Math.max(1, Math.floor(blocked.length * 0.2));
    }
    function validRoutes(list) {
      return (list || []).filter(avoids).sort(function (a, b) {
        return (a.duration - b.duration) || (a.distance - b.distance);
      });
    }
    function current() {
      return !detourSuperseded && routeOn && follow.started && dest === targetDest && nav === original;
    }
    detourBusy = true; detourSuperseded = false; routing = true;
    paintDetour();
    toast(detourText('busy'));

    return detourFetch([start].concat(stops, [targetDest]), true)
      .catch(function () { return []; })
      .then(function (list) {
        if (!current()) return null;
        var good = validRoutes(list);
        if (good.length) return good[0];
        var k = kxy(center.lat);
        var jobs = [-1, 1].map(function (side) {
          var offset = 400 * side;
          // Perpendicular to the direction of travel.
          var wp = {
            lat: center.lat + (offset * Math.sin(brg)) / k[1],
            lon: center.lon + (-offset * Math.cos(brg)) / k[0]
          };
          var chain = stops.slice();
          chain.splice(insertAt, 0, wp);
          return detourFetch([start].concat(chain, [targetDest]), false).catch(function () { return []; });
        });
        return Promise.all(jobs).then(function (parts) {
          var all = validRoutes(parts[0].concat(parts[1]));
          return all.length ? all[0] : null;
        });
      })
      .then(function (chosen) {
        detourBusy = false;
        if (!current()) {
          if (!detourSuperseded) routing = false;
          paintDetour();
          return false;
        }
        routing = false;
        if (!chosen) { paintDetour(); toast(detourText('none')); return false; }
        // If a stop was passed while calculating, preserve the current remaining stops.
        var unchanged = stops.length === viaStops.length && stops.every(function (st, i) { return st === viaStops[i]; });
        if (!unchanged) { paintDetour(); toast(detourText('none')); return false; }
        altRoutes = []; altIdx = 0;
        originPt = { lat: start.lat, lon: start.lon };
        setRoute(chosen);
        rerouteAt = Date.now();
        ensureRouteLayer();
        paintAlts();
        paintPanel(); paintTime(); paintSummary();
        paintDetour();
        if (!preview) navTick();
        try { if (window.__ewNfsArrow && window.__ewNfsArrow.refresh) window.__ewNfsArrow.refresh(); } catch (e) {}
        toast(detourText('ok'));
        return true;
      })
      .catch(function () {
        detourBusy = false;
        if (!detourSuperseded) routing = false;
        paintDetour();
        if (routeOn) toast(detourText('none'));
        return false;
      });
  }

  /* ================= t753u: choosing point A by hand ================= */
  var mapPick = false, pickMk = null;

  function setManualA(a) {
    if (!a || !isFinite(a.lat) || !isFinite(a.lon)) return;
    manualA = { lat: +a.lat, lon: +a.lon, name: a.name || '' };
    aAuto = false; aCenter = false;
    closeASheet();
    if (awaitA && !routeOn) {
      var dd = awaitA; awaitA = null;
      dest = dd;
      buildFrom(manualA, dd, !pos || hav(manualA, pos) > 60);
      return;
    }
    if (routeOn && dest) {
      buildFrom(manualA, dest, !pos || hav(manualA, pos) > 60);
    } else {
      placeAPin();
      if (!manualA.name) nameManualA(manualA);
    }
  }
  function nameManualA(a) {
    var url = 'https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=17&lat=' + a.lat.toFixed(6) + '&lon=' + a.lon.toFixed(6) + '&accept-language=' + L();
    fetch(url).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (!j || manualA !== a) return;
      var ad = j.address || {};
      var nm = ad.road ? ad.road + (ad.house_number ? ', ' + ad.house_number : '') : (j.name || ad.suburb || ad.city || '');
      a.name = nm.replace(/,\s*/, ' ');
    }).catch(function () {});
  }
  function useMyLocationAsA() {
    if (awaitA && !routeOn) {
      var dd = awaitA;
      if (pos) { awaitA = null; closeASheet(); manualA = null; aAuto = true; dest = dd; buildFrom({ lat: pos.lat, lon: pos.lon, me: true }, dd, false); return; }
      if (!denied && navigator.geolocation) {
        startWatch();
        pendingRoute = dd; awaitA = null; dest = dd;
        closeASheet();
        toast(t('wait'));
        gpsWaitTm = setTimeout(function () {
          gpsWaitTm = null;
          if (pendingRoute !== dd || pos) return;
          pendingRoute = null;
          awaitA = dd; openASheet();
        }, 7000);
        return;
      }
      if (ui.aHint) { ui.aHint.textContent = t('aNoGps'); ui.aHint.style.display = 'block'; }
      return;
    }
    if (!pos && ui.aHint && (denied || !navigator.geolocation)) { ui.aHint.textContent = t('aNoGps'); ui.aHint.style.display = 'block'; return; }
    manualA = null; aAuto = true;
    closeASheet();
    if (!routeOn || !dest) { removeAPin(); return; }
    if (pos) {
      var dd = dest;
      aCenter = false;
      buildFrom({ lat: pos.lat, lon: pos.lon, me: true }, dd, false);
      return;
    }
    // no fix yet: ask once (user gesture), keep preview meanwhile; a later fix switches to live
    aCenter = true;
    if (originPt && !denied && navigator.geolocation) { startWatch(); }
    if (!originPt) startPreviewRoute(dest);
  }

  function ensureAPin() {
    if (pickMk || !map) return;
    pickMk = document.createElement('div');
    pickMk.className = 'ewnav-apin notr';
    pickMk.innerHTML = glassPinHTML('b', 'A');
    map.getContainer().appendChild(pickMk);
  }
  function aPinLL() {
    if (routeOn) {
      if (!follow.started) return originPt || pos || (routeCoords && routeCoords[0] ? { lon: routeCoords[0][0], lat: routeCoords[0][1] } : null);
      return null;
    }
    return manualA;
  }
  function placeAPin() {
    var ll = aPinLL();
    if (!ll || !map) { if (pickMk) pickMk.style.display = 'none'; return; }
    ensureAPin();
    if (!pickMk) return;
    try {
      var p = map.project([ll.lon, ll.lat]);
      pickMk.style.display = 'block';
      pickMk.style.transform = 'translate(' + p.x + 'px,' + p.y + 'px)';
    } catch (e) {}
  }
  function removeAPin() { if (pickMk) pickMk.style.display = 'none'; }

  /* map pick mode */
  function startMapPick() {
    closeASheet();
    closeSearchBox();
    mapPick = true;
    showPickBar();
  }
  function stopMapPick() {
    mapPick = false;
    if (ui.pickBar) ui.pickBar.style.display = 'none';
  }
  function showPickBar() {
    if (!ui.pickBar) {
      var b = document.createElement('div');
      b.className = 'ewnav-pickbar notr';
      b.innerHTML = '<span></span><button type="button"></button>';
      document.body.appendChild(b);
      ui.pickBar = b;
      b.querySelector('button').addEventListener('click', function (e) { e.stopPropagation(); stopMapPick(); if (routeOn || (awaitA && !routeOn)) openASheet(); });
    }
    ui.pickBar.querySelector('span').textContent = t('aTap');
    ui.pickBar.querySelector('button').textContent = t('aCancelPick');
    ui.pickBar.style.display = 'flex';
    var top = 10;
    try {
      if (routeOn && ui.panel && ui.panel.style.display !== 'none') top = Math.round(ui.panel.getBoundingClientRect().bottom) + 10;
      else top = Math.round(10 + (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sat')) || 0));
    } catch (e) {}
    ui.pickBar.style.top = top + 'px';
  }
  function bindMapPick() {
    if (!map) return;
    map.on('click', function (e) {
      if (!mapPick || !e || !e.lngLat) return;
      stopMapPick();
      if (aSheetMode === 'stop') { aSheetMode = 'a'; addStop({ lat: e.lngLat.lat, lon: e.lngLat.lng, name: '' }); }
      else setManualA({ lat: e.lngLat.lat, lon: e.lngLat.lng, name: '' });
    });
  }

  /* A chooser sheet */
  var aSearchTm = null, aSearchGen = 0;
  function openASheet() {
    aSheetMode = 'a';
    if (!ui.aSheet) buildASheet();
    relabelA();
    ui.aSheet.style.display = 'block';
    if (ui.aHint) ui.aHint.style.display = 'none';
    ui.aInp.value = '';
    ui.aRes.innerHTML = '';
    setTimeout(function () { try { ui.aInp.focus({ preventScroll: true }); } catch (e) {} }, 60);
  }
  function closeASheet() {
    if (ui.aSheet) ui.aSheet.style.display = 'none';
    clearTimeout(aSearchTm);
  }
  function relabelA() {
    if (!ui.aSheet) return;
    ui.aTitle.textContent = aSheetMode === 'stop' ? stopLabel('add') : t('setA');
    ui.aInp.placeholder = t('aSearch');
    ui.aMe.textContent = t('aMe');
    ui.aMe.style.display = aSheetMode === 'stop' ? 'none' : '';
    ui.aMap.textContent = t('aMap');
    ui.aCtr.textContent = t('aCenter');
    if (ui.pinFrom) ui.pinFrom.textContent = t('fromHere');
    if (ui.pinStop) ui.pinStop.textContent = stopLabel('short');
    if (mapPick) showPickBar();
  }
  function buildASheet() {
    var el = document.createElement('div');
    el.className = 'ewnav-asheet notr';
    el.innerHTML = '<div class="ewnav-ahead"><b></b><button type="button" class="ewnav-x" aria-label="✕"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" style="display:block"><path d="M5 5l14 14M19 5L5 19" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg></button></div>' +
      '<div class="ewnav-aopts"><button type="button" class="ewnav-btn ewnav-ame"></button><button type="button" class="ewnav-btn ewnav-amap"></button><button type="button" class="ewnav-btn ewnav-actr"></button></div>' +
      '<input type="text" inputmode="text" enterkeyhint="search" class="ewnav-ainp" autocomplete="on" autocorrect="on" autocapitalize="sentences" spellcheck="true">' +
      '<div class="ewnav-ares"></div>';
    document.body.appendChild(el);
    ui.aSheet = el;
    ui.aTitle = el.querySelector('b');
    ui.aInp = el.querySelector('.ewnav-ainp');
    ui.aRes = el.querySelector('.ewnav-ares');
    ui.aMe = el.querySelector('.ewnav-ame');
    ui.aMap = el.querySelector('.ewnav-amap');
    ui.aCtr = el.querySelector('.ewnav-actr');
    ui.aHint = document.createElement('div');
    ui.aHint.className = 'ewnav-ahint';
    ui.aHint.style.display = 'none';
    el.insertBefore(ui.aHint, ui.aInp);
    el.querySelector('.ewnav-x').addEventListener('click', function () { closeASheet(); if (awaitA && !routeOn) { awaitA = null; dest = null; } });
    ui.aMe.addEventListener('click', useMyLocationAsA);
    ui.aMap.addEventListener('click', startMapPick);
    ui.aCtr.addEventListener('click', function () {
      var c = mapCenterA(); if (!c) return;
      closeASheet();
      if (aSheetMode === 'stop') { aSheetMode = 'a'; addStop({ lat: c.lat, lon: c.lon, name: '' }); }
      else setManualA({ lat: c.lat, lon: c.lon, name: '' });
    });
    ui.aInp.addEventListener('input', function () {
      clearTimeout(aSearchTm);
      ++aSearchGen;
      var q = ui.aInp.value.trim();
      if (window.__ewQuick) window.__ewQuick.refresh();
      if (q.length < 2) { ui.aRes.innerHTML = ''; return; }
      var local = localMatches(q);
      if (local.length) renderARes(local); else ui.aRes.innerHTML = '';
      aSearchTm = setTimeout(function () { aSearch(q); }, 450);
    });
    ['pointerdown', 'touchstart', 'click'].forEach(function (ev) { el.addEventListener(ev, function (e) { e.stopPropagation(); }, { passive: true }); });
  }
  function aSearch(q) {
    var gen = ++aSearchGen;
    var local = localMatches(q);
    if (!local.length) ui.aRes.innerHTML = '<div class="ewnav-anone">' + t('aSearching') + '</div>';
    var rq = window.__ewQuick ? window.__ewQuick.remoteQuery(q) : '';
    fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&addressdetails=1&q=' + encodeURIComponent(rq || q) + '&accept-language=' + L())
      .then(function (r) { return r.ok ? r.json() : []; })
      .catch(function () { return []; })
      .then(function (j) {
        if (gen !== aSearchGen || !ui.aSheet || ui.aSheet.style.display === 'none') return;
        var out = local.slice();
        (j || []).forEach(function (x) {
          if (!x || !isFinite(+x.lat)) return;
          var parts = String(x.display_name || x.name || '').split(',').map(function (v) { return v.trim(); });
          var nm = x.name || parts[0] || '';
          var sub = parts.filter(function (v) { return v && v !== nm; }).slice(0, 3).join(', ');
          var ad = x.address || {};
          var hn = ad.house_number || '';
          if (hn && (ad.road || ad.pedestrian)) nm = (ad.road || ad.pedestrian) + ', ' + hn;
          var remote = { lat: +x.lat, lon: +x.lon, name: ad.road || ad.pedestrian || nm };
          var dup = out.some(function (o) {
            if (o.localOdesa) {
              if (hn) return hav(o, remote) < 15;
              return window.__ewQuick.sameStreet(o, remote) || (hav(o, remote) < 150 && !o.localOdesa);
            }
            return hav(o, remote) < 1500;
          });
          if (!dup) out.push({ lat: +x.lat, lon: +x.lon, name: nm, sub: sub });
        });
        renderARes(out.slice(0, 8));
      });
    if (local.length) renderARes(local);
  }
  function localMatches(q) {
    var out = window.__ewQuick ? window.__ewQuick.search(q, 5) : [], list = null;
    try { list = window.__citiesAll ? window.__citiesAll() : null; } catch (e) {}
    if (!list) return out;
    loadTr();
    var nq = norm(q);
    var cityLimit = out.length + 4;
    for (var i = 0; i < list.length && out.length < cityLimit; i++) {
      var ru = list[i].name, names = [ru];
      var tr = trDict && trDict[ru];
      if (Array.isArray(tr)) names = names.concat(tr);
      for (var j = 0; j < names.length; j++) {
        if (norm(names[j]).indexOf(nq) === 0) {
          var shown = ru;
          if (L() !== 'ru' && Array.isArray(tr)) { for (var k = 0; k < tr.length; k++) if (L() === 'uk' ? /[іїєґ]/i.test(tr[k]) : /^[a-z .'-]+$/i.test(tr[k])) { shown = tr[k]; break; } }
          out.push({ lat: +list[i].lat, lon: +list[i].lon, name: shown, sub: '' });
          break;
        }
      }
    }
    return out;
  }
  function renderARes(list) {
    ui.aRes.innerHTML = '';
    if (!list.length) { ui.aRes.innerHTML = '<div class="ewnav-anone">' + t('noRes') + '</div>'; return; }
    list.forEach(function (o) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'ewnav-aitem';
      var n1 = document.createElement('span'); n1.className = 'n'; n1.textContent = o.name;
      b.appendChild(n1);
      if (o.sub) { var n2 = document.createElement('span'); n2.className = 's'; n2.textContent = o.sub; b.appendChild(n2); }
      b.addEventListener('click', function () { closeASheet(); if (aSheetMode === 'stop') { aSheetMode = 'a'; addStop({ lat: o.lat, lon: o.lon, name: o.name }); } else setManualA({ lat: o.lat, lon: o.lon, name: o.name }); });
      ui.aRes.appendChild(b);
    });
  }

  /* ---------- t755u: glossy 3D glass pins with pulse + ripples ---------- */
  /* t839u: glass pins for tap (g), start A (b), and finish B (r) */
  var GP_COL = {
    g: { a: '#e3fff0', b: '#7df5b3', c: '#1fbf6c', d: '#044d2a', rim: 'rgba(214,255,232,.85)', lens: '#c9ffe2', ink: '#05371f' },
    b: { a: '#e6f3ff', b: '#7cc4ff', c: '#2563eb', d: '#0c2360', rim: 'rgba(214,236,255,.88)', lens: '#d6ecff', ink: '#081b4b' },
    r: { a: '#ffe6e6', b: '#ff8f8f', c: '#e23a43', d: '#5e0a12', rim: 'rgba(255,224,224,.85)', lens: '#ffd6d6', ink: '#4a070d' }
  };
  function ioniqGarlandPinHTML(letter) {
    var svg = '<svg viewBox="0 -20 100 248" width="32" height="72" aria-hidden="true">' +
      '<defs>' +
      '<linearGradient id="ewipB" x1="0" x2="1"><stop offset="0" stop-color="#020305"/><stop offset=".2" stop-color="#121720"/><stop offset=".5" stop-color="#28313e"/><stop offset=".8" stop-color="#121720"/><stop offset="1" stop-color="#020305"/></linearGradient>' +
      '<linearGradient id="ewipG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#536880"/><stop offset=".45" stop-color="#16202c"/><stop offset="1" stop-color="#06090d"/></linearGradient>' +
      '<linearGradient id="ewipR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#06090d"/><stop offset="1" stop-color="#34414f"/></linearGradient>' +
      '<radialGradient id="ewipS" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".24"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="ewipL" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#eaf6ff" stop-opacity=".46"/><stop offset="1" stop-color="#eaf6ff" stop-opacity="0"/></linearGradient>' +
      '<filter id="ewipGl" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
      '</defs>' +
      '<path d="M17 14 L3 -20 L40 -20 L33 8 Z" fill="url(#ewipL)"/>' +
      '<path d="M83 14 L97 -20 L60 -20 L67 8 Z" fill="url(#ewipL)"/>' +
      '<ellipse cx="50" cy="118" rx="46" ry="108" fill="rgba(0,0,0,.46)"/>' +
      '<path d="M9 78 C3 76 0 81 2 86 L12 87 Z" fill="#05070a" stroke="#2c3440" stroke-width=".9"/>' +
      '<path d="M91 78 C97 76 100 81 98 86 L88 87 Z" fill="#05070a" stroke="#2c3440" stroke-width=".9"/>' +
      '<path d="M50 4 C66 4 80 8 85 18 C89 26 91 36 91 48 L92 60 C90 80 89 100 89 120 C89 140 90 156 92 172 C93 186 91 200 85 208 C78 215 64 217 50 217 C36 217 22 215 15 208 C9 200 7 186 8 172 C10 156 11 140 11 120 C11 100 10 80 8 60 L9 48 C9 36 11 26 15 18 C20 8 34 4 50 4 Z" fill="url(#ewipB)" stroke="#000" stroke-width="1.1"/>' +
      '<ellipse cx="50" cy="40" rx="27" ry="30" fill="url(#ewipS)"/>' +
      '<path d="M22 76 C34 70 66 70 78 76 L74 108 C62 104 38 104 26 108 Z" fill="url(#ewipG)" stroke="#000" stroke-width=".8"/>' +
      '<path d="M21 82 C19 102 19 130 21 150 L25 149 C23 130 23 102 25 84 Z" fill="#1c2836"/>' +
      '<path d="M79 82 C81 102 81 130 79 150 L75 149 C77 130 77 102 75 84 Z" fill="#1c2836"/>' +
      '<ellipse cx="50" cy="128" rx="20" ry="22" fill="url(#ewipS)"/>' +
      '<path d="M27 152 C38 149 62 149 73 152 L76 186 C62 189 38 189 24 186 Z" fill="url(#ewipR)" stroke="#000" stroke-width=".8"/>' +
      '<path d="M14 21 C19 13 28 9 36 8 L35 11.5 C28 13 21 17 16.5 23 Z" fill="#fbfdff"/>' +
      '<path d="M86 21 C81 13 72 9 64 8 L65 11.5 C72 13 79 17 83.5 23 Z" fill="#fbfdff"/>' +
      '<path d="M15 206 C27 212 40 214 50 214 C60 214 73 212 85 206" stroke="#ff4d4d" stroke-width="2.2" fill="none" stroke-linecap="round"/>' +
      '<g class="ewig" filter="url(#ewipGl)">' +
      '<path d="M20 34 Q50 48 80 34 M19 88 Q50 104 81 88 M21 144 Q50 160 79 144 M24 188 Q50 198 76 188" fill="none" stroke="#15803d" stroke-width="2" stroke-linecap="round"/>' +
      '<circle class="ewig-b b1" cx="27" cy="38" r="4.2" fill="#fde047"/>' +
      '<circle class="ewig-b b2" cx="50" cy="42" r="4.2" fill="#fb7185"/>' +
      '<circle class="ewig-b b3" cx="73" cy="38" r="4.2" fill="#38bdf8"/>' +
      '<circle class="ewig-b b4" cx="27" cy="93" r="4.4" fill="#4ade80"/>' +
      '<circle class="ewig-b b1" cx="50" cy="97" r="4.4" fill="#fde047"/>' +
      '<circle class="ewig-b b2" cx="73" cy="93" r="4.4" fill="#fb7185"/>' +
      '<circle class="ewig-b b3" cx="29" cy="149" r="4.2" fill="#38bdf8"/>' +
      '<circle class="ewig-b b4" cx="50" cy="153" r="4.2" fill="#fb923c"/>' +
      '<circle class="ewig-b b1" cx="71" cy="149" r="4.2" fill="#4ade80"/>' +
      '<circle class="ewig-b b2" cx="38" cy="192" r="3.8" fill="#fde047"/>' +
      '<circle class="ewig-b b3" cx="62" cy="192" r="3.8" fill="#fb7185"/>' +
      '</g></svg>';
    return '<span class="ewnav-gp ewnav-ioniq">' + svg + '</span>';
  }
  function glassPinHTML(kind, letter) {
    var k = GP_COL[kind] ? kind : 'g', c = GP_COL[k], id = 'ewgp' + k;
    var body = 'M22 59C22 59 5.5 39 5.5 22A16.5 16.5 0 1 1 38.5 22C38.5 39 22 59 22 59Z';
    var svg = '<svg viewBox="0 0 44 60" aria-hidden="true"><defs>' +
      '<radialGradient id="' + id + 'b" cx=".36" cy=".26" r=".82"><stop offset="0" stop-color="' + c.a + '" stop-opacity=".98"/><stop offset=".24" stop-color="' + c.b + '" stop-opacity=".88"/><stop offset=".58" stop-color="' + c.c + '" stop-opacity=".82"/><stop offset=".86" stop-color="' + c.d + '" stop-opacity=".9"/><stop offset="1" stop-color="' + c.d + '" stop-opacity=".97"/></radialGradient>' +
      '<linearGradient id="' + id + 'd" x1="0" y1="0" x2="1" y2=".35"><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#001a0c" stop-opacity=".38"/></linearGradient>' +
      '<radialGradient id="' + id + 'l" cx=".42" cy=".36" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".78"/><stop offset=".55" stop-color="' + c.lens + '" stop-opacity=".32"/><stop offset="1" stop-color="' + c.b + '" stop-opacity=".12"/></radialGradient>' +
      '<linearGradient id="' + id + 's" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
      '<radialGradient id="' + id + 'g" cx=".5" cy=".78" r=".5"><stop offset="0" stop-color="' + c.b + '" stop-opacity=".75"/><stop offset="1" stop-color="' + c.b + '" stop-opacity="0"/></radialGradient>' +
      '</defs>' +
      '<path d="' + body + '" fill="url(#' + id + 'b)"/>' +
      '<path d="' + body + '" fill="url(#' + id + 'g)"/>' +
      '<path d="' + body + '" fill="url(#' + id + 'd)"/>' +
      '<path d="' + body + '" fill="none" stroke="' + c.rim + '" stroke-width="1.1"/>' +
      '<circle cx="22" cy="22" r="9" fill="url(#' + id + 'l)" stroke="rgba(255,255,255,.62)" stroke-width="1"/>' +
      '<path d="M10.5 17.5C12 11 17 7.3 23 7" fill="none" stroke="url(#' + id + 's)" stroke-width="3.2" stroke-linecap="round" opacity=".9"/>' +
      '<ellipse cx="16.2" cy="12.6" rx="4.2" ry="2.3" transform="rotate(-38 16.2 12.6)" fill="#fff" opacity=".82"/>' +
      '<circle cx="29.5" cy="11" r="1.3" fill="#fff" opacity=".7"/>' +
      '<path d="M34.6 27C32.6 34 27.5 42 23.5 47.5" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="1.4" stroke-linecap="round"/>' +
      (letter ? '<text x="22" y="26.3" text-anchor="middle" font-family="-apple-system,BlinkMacSystemFont,system-ui,sans-serif" font-size="11.5" font-weight="800" fill="' + c.ink + '">' + letter + '</text>' : '') +
      '</svg>';
    return '<div class="ewgp' + (k === 'r' ? ' red' : '') + '"><i></i><i></i><i></i><div class="ewgp-s"></div><div class="ewgp-h"></div>' + svg + '</div>';
  }
  window.__ewGlassPin = { html: glassPinHTML, css: function () { css(); } };

  var bPinMk = null;
  function placeBPin() {
    if (!map) return;
    if (!routeOn || !dest || pinMk) { if (bPinMk) bPinMk.style.display = 'none'; return; }
    if (!bPinMk) {
      bPinMk = document.createElement('div');
      bPinMk.className = 'ewnav-bpin notr';
      bPinMk.innerHTML = glassPinHTML('r', 'B');
      map.getContainer().appendChild(bPinMk);
    }
    try {
      var p = map.project([dest.lon, dest.lat]);
      bPinMk.style.display = 'block';
      bPinMk.style.transform = 'translate(' + p.x + 'px,' + p.y + 'px)';
    } catch (e) {}
  }

  /* ---------- pin from long press ---------- */
  var pinMk = null;
  function closePinCard() {
    if (ui.pinCard) ui.pinCard.style.display = 'none';
    if (pinMk && pinMk.parentNode) pinMk.parentNode.removeChild(pinMk);
    pinMk = null;
    railFit();
  }
  function showPin(lngLat) {
    closePinCard();
    var host = map.getContainer();
    pinMk = document.createElement('div');
    pinMk.className = 'ewnav-pin notr';
    pinMk.innerHTML = glassPinHTML('g');
    host.appendChild(pinMk);
    pinMk._ll = lngLat;
    placePin();
    var card = ui.pinCard;
    if (ui.pinStop) { ui.pinStop.textContent = stopLabel('short'); ui.pinStop.style.display = (routeOn && viaStops.length < 4) ? 'inline-flex' : 'none'; }
    card.style.display = 'block';
    railFit();
    setTimeout(railFit, 50);
    ui.pinTitle.textContent = t('pin');
    ui.pinSub.textContent = lngLat.lat.toFixed(5) + ', ' + lngLat.lng.toFixed(5);
    ui.pinRoute.textContent = t('route');
    if (ui.pinFrom) ui.pinFrom.textContent = t('fromHere');
    var pinDest = { lat: lngLat.lat, lon: lngLat.lng, name: t('pin'), _addrResolved: false };
    card._dest = pinDest;
    revGeoAddr(lngLat.lat, lngLat.lng, function (addr) {
      if (card._dest !== pinDest) return;
      pinDest.name = addr;
      pinDest._addrResolved = true;
      ui.pinTitle.textContent = abbrStreet(addr);
    });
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
      '.ewnav-me{position:fixed;z-index:6;width:var(--ew-rail-size,38px);height:var(--ew-rail-size,38px);border-radius:12px;padding:0;display:flex;align-items:center;justify-content:center;cursor:pointer;color:#fff;background:rgba(8,12,20,.26)!important;-webkit-backdrop-filter:blur(4px)!important;backdrop-filter:blur(4px)!important;border:1px solid rgba(255,255,255,.16)!important;box-shadow:0 6px 18px rgba(0,0,0,.22),inset 0 1px 0 rgba(255,255,255,.10)!important;touch-action:manipulation}',
      /* t835u: when mounted inside .rail-stack right below .rail-hide, behave as a native rail button */
      '.rail-stack>.ewnav-me{position:static!important;top:auto!important;left:auto!important;right:auto!important;bottom:auto!important;z-index:auto!important}',
      '.ewnav-arow{cursor:pointer;border-radius:10px;touch-action:manipulation}',
      '.ewnav-apin{position:absolute;left:0;top:0;width:0;height:0;z-index:5;pointer-events:none;display:none}',
      '.ewnav-apin i{position:absolute;left:-14px;top:-14px;width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:#22a55b;color:#fff;font:800 14px/1 -apple-system,system-ui,sans-serif;font-style:normal;border:2.5px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.5)}',
      '.ewnav-asheet{position:fixed;left:8px;right:8px;top:calc(8px + env(safe-area-inset-top,0px));z-index:70;display:none;padding:12px;border-radius:20px;background:rgba(9,14,26,.94);-webkit-backdrop-filter:blur(18px) saturate(1.3);backdrop-filter:blur(18px) saturate(1.3);border:1px solid rgba(150,180,230,.24);box-shadow:0 14px 36px rgba(0,0,0,.5);color:#eef3fb;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text",system-ui,sans-serif;box-sizing:border-box}',
      '.ewnav-ahead{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:16px;margin-bottom:10px}',
      '.ewnav-aopts{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px}',
      '.ewnav-aopts .ewnav-btn{flex:1 1 auto;height:38px;padding:0 10px;font-size:14px}',
      '.ewnav-ahint{font:500 13px/1.35 system-ui,sans-serif;color:#c9d4e6;margin:0 2px 8px}',
      '.ewnav-ainp{width:100%;box-sizing:border-box;height:42px;border-radius:12px;border:1px solid rgba(140,175,230,.3);background:rgba(255,255,255,.06);color:#fff;font:500 16px system-ui,sans-serif;padding:0 12px;outline:none}',
      '.ewnav-ares{max-height:46vh;overflow-y:auto;-webkit-overflow-scrolling:touch;margin-top:6px}',
      '.ewnav-aitem{display:flex;flex-direction:column;align-items:flex-start;gap:2px;width:100%;text-align:left;padding:11px 10px;background:transparent;border:none;border-top:1px solid rgba(140,175,230,.16);color:#eef3fb;cursor:pointer}',
      '.ewnav-aitem .n{font:600 15px system-ui,sans-serif}.ewnav-aitem .s{font:400 12px system-ui,sans-serif;color:#a3b3cf}',
      '.ewnav-anone{padding:12px 10px;color:#a3b3cf;font:500 14px system-ui,sans-serif}',
      '.ewnav-pickbar{position:fixed;left:50%;transform:translateX(-50%);top:10px;z-index:70;display:none;align-items:center;gap:12px;width:max-content;max-width:calc(100vw - 20px);box-sizing:border-box;padding:10px 10px 10px 16px;border-radius:18px;background:rgba(9,14,26,.92);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);border:1px solid rgba(150,180,230,.24);color:#eef3fb;font:600 14px/1.3 system-ui,sans-serif;box-shadow:0 10px 28px rgba(0,0,0,.45)}',
      '.ewnav-pickbar span{min-width:0}','.ewnav-pickbar button{flex:none;height:32px;padding:0 12px;border-radius:16px;border:1px solid rgba(140,175,230,.3);background:rgba(255,255,255,.06);color:#e8eef9;font:600 13px system-ui,sans-serif}',
      '.ewnav-me.follow-paused{box-shadow:0 0 0 1.5px #fbbf24,0 0 14px 2px rgba(251,191,36,.4),inset 0 1px 0 rgba(160,200,255,.22)}',
      '.ewnav-pinfrom{color:#bbf7d0}',
      '.ewnav-pininfo{flex:1 1 auto;min-width:0}.ewnav-pinbtns{display:flex;flex-direction:column;gap:6px;flex:none}.ewnav-pinbtns .ewnav-btn{min-width:96px}',
      'body:has(.sp-root) .ewnav-asheet,body:has(.sp-root) .ewnav-pickbar,body:has(.sp-root) .ewnav-apin{display:none!important}',
      'body:has(.sp-root) .ewnav-me,body:has(.sp-root) .ewnav-toast,body:has(.sp-root) .ewnav-panel,body:has(.sp-root) .ewnav-speedo,body:has(.sp-root) .ewnav-pincard,body:has(.sp-root) .ewnav-dot,body:has(.sp-root) .ewnav-pin,body:has(.qs-res) .ewnav-me{display:none!important;visibility:hidden!important}',
      '.ewnav-me.on{box-shadow:0 0 0 1.5px #38bdf8,0 0 14px 2px rgba(56,189,248,.45),inset 0 1px 0 rgba(160,200,255,.22)}',
      '.ewnav-dot{position:absolute;left:0;top:0;width:0;height:0;z-index:4;pointer-events:none}',
      '.ewnav-core{position:absolute;left:-5.5px;top:-5.5px;width:11px;height:11px;border-radius:50%;background:radial-gradient(circle at 36% 32%,#eafff3 0%,#34f57b 42%,#059669 100%);border:1.5px solid rgba(236,255,244,.94);box-shadow:0 0 8px rgba(34,255,112,.82),0 0 18px rgba(16,185,129,.42),0 1px 4px rgba(0,0,0,.45)}',
      '.ewnav-ring{position:absolute;left:-14px;top:-14px;width:28px;height:28px;border-radius:50%;border:1px solid rgba(52,245,123,.36);background:radial-gradient(circle,rgba(16,185,129,.12) 0%,rgba(16,185,129,0) 72%);box-shadow:0 0 8px rgba(16,185,129,.16);pointer-events:none}',
      '.ewnav-pulse{position:absolute;left:-5.5px;top:-5.5px;width:11px;height:11px;border-radius:50%;border:1.3px solid rgba(74,255,140,.85);background:rgba(34,197,94,.12);box-sizing:border-box;animation:ewnavpulse 2.4s ease-out infinite;pointer-events:none}',
      '.ewnav-pulse2{animation-delay:1.2s}',
      '@keyframes ewnavpulse{0%{transform:scale(1);opacity:.9}78%{transform:scale(3.6);opacity:0}100%{transform:scale(3.6);opacity:0}}',
      '@keyframes ewnavsweep{0%{transform:rotate(0deg)}100%{transform:rotate(360deg)}}',
      '@media (prefers-reduced-motion:reduce){.ewnav-pulse{animation:none;opacity:.28;transform:scale(2.1)}.ewnav-cone.sweep{animation:none!important}}',
      '.ewnav-cone{position:absolute;left:-24px;top:-24px;width:48px;height:48px;border-radius:50%;transform-origin:50% 50%;display:none;background:conic-gradient(from 0deg,rgba(52,245,123,0) 0deg,rgba(52,245,123,0) 275deg,rgba(34,197,94,.18) 318deg,rgba(52,245,123,.48) 348deg,rgba(167,255,204,.82) 358deg,rgba(52,245,123,0) 360deg);-webkit-mask-image:radial-gradient(circle,transparent 0%,transparent 16%,#000 22%,#000 68%,transparent 100%);mask-image:radial-gradient(circle,transparent 0%,transparent 16%,#000 22%,#000 68%,transparent 100%);pointer-events:none;will-change:transform}',
      '.ewnav-cone.sweep{animation:ewnavsweep 3.2s linear infinite}',
      '.ewnav-toast{position:fixed;left:50%;bottom:calc(28px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:80;max-width:min(420px,calc(100vw - 32px));padding:12px 14px;border-radius:14px;background:rgba(8,14,32,.94);color:#e8eef9;border:1px solid rgba(140,175,230,.28);box-shadow:0 10px 28px rgba(0,0,0,.45);font:500 14px/1.4 system-ui,sans-serif;display:none}',
      '.ewnav-panel{position:fixed;left:50%;top:calc(8px + env(safe-area-inset-top,0px));transform:translateX(-50%);width:calc(100vw - 24px);z-index:7;display:none;flex-direction:column;border-radius:20px;background:rgba(14,20,34,.36);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);border:1px solid rgba(255,255,255,.16);box-shadow:0 6px 18px rgba(0,0,0,.22),inset 0 1px 0 rgba(255,255,255,.10);text-shadow:0 1px 2px rgba(0,0,0,.6);color:#f3f6fb;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text",system-ui,sans-serif;overflow:hidden;box-sizing:border-box}',
      '.ewnav-ab{display:grid;grid-template-columns:minmax(0,1fr) auto auto auto;grid-template-rows:auto auto;column-gap:6px;row-gap:5px;align-items:center;padding:9px 10px 9px 14px;font-size:16px;font-weight:600;min-width:0}','.ewnav-ab>.ab:first-child{grid-column:1;grid-row:1}.ewnav-ab>.ab:nth-of-type(2){grid-column:1;grid-row:2}.ewnav-ab>.to,.ewnav-ab>.sp{display:none}.ewnav-ab>.ewnav-addstop{grid-column:2;grid-row:1/span 2;color:#86efac!important}.ewnav-ab>.ewnav-mute{grid-column:3;grid-row:1/span 2}.ewnav-ab>.ewnav-cancel{grid-column:4;grid-row:1/span 2}',
      '.ewnav-stops{display:none;flex-direction:column;gap:4px;padding:6px 10px 8px 14px;border-top:1px solid rgba(255,255,255,.12)}',
      '.ewnav-stoprow{display:flex;align-items:center;gap:7px;font-size:14px;font-weight:600;color:#fef3c7;min-width:0}',
      '.ewnav-stoprow i{flex:none;width:19px;height:19px;border-radius:50%;background:#f59e0b;color:#111827;font:800 11.5px/19px system-ui,sans-serif;text-align:center;font-style:normal;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.85)}',
      '.ewnav-stoprow b{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600;color:#f8fafc}',
      '.ewnav-stopx{flex:none;width:24px;height:24px;border-radius:12px;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.08);color:#f8fafc;font:700 16px/1 system-ui,sans-serif;display:flex;align-items:center;justify-content:center;padding:0;cursor:pointer;touch-action:manipulation}',
      '.ewnav-viapin i{display:flex;align-items:center;justify-content:center;width:24px;height:24px;margin:-12px 0 0 -12px;border-radius:50%;background:#f59e0b;color:#111827;font:800 13px/1 system-ui,sans-serif;font-style:normal;border:2px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,.55)}',
      '.ewnav-ab .ab{display:flex;align-items:center;gap:7px;min-width:0;flex:1 1 0}',
      '.ewnav-ab b{overflow:hidden;white-space:normal;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;line-height:1.2;font-weight:600;letter-spacing:-.1px}',
      '.ewnav-ab i{flex:none;width:21px;height:21px;border-radius:50%;font:700 12px/21px -apple-system,system-ui,sans-serif;text-align:center;font-style:normal;color:#fff;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.85)}',
      '.ewnav-ab .ia{background:#2f6fe4}.ewnav-ab .ib{background:#e5484d}',
      '.ewnav-ab .to{flex:none;opacity:.5}',
      '.ewnav-ab .sp{flex:0 0 2px;min-width:2px}',
      '.ewnav-ib{flex:none;width:36px;height:36px;border-radius:18px;border:1px solid rgba(150,180,230,.22);background:rgba(255,255,255,.06);color:#dfe8f6;display:flex;align-items:center;justify-content:center;padding:0;cursor:pointer;touch-action:manipulation;font:600 14px system-ui,sans-serif}',
      '.ewnav-ib.off{border-color:rgba(255,107,107,.45)}',
      '.ewnav-man{display:flex;align-items:center;gap:12px;padding:10px 14px 12px 12px;border-top:1px solid rgba(150,180,230,.13)}',
      '.ewnav-mi{flex:none;width:48px;height:48px;border-radius:13px;background:linear-gradient(180deg,#2f80ff,#1557d6);display:flex;align-items:center;justify-content:center;box-shadow:inset 0 1px 0 rgba(255,255,255,.25),0 2px 6px rgba(0,0,0,.3)}',
      '.ewnav-md{flex:none;font:700 24px/1 -apple-system,BlinkMacSystemFont,system-ui,sans-serif;font-variant-numeric:tabular-nums;letter-spacing:-.3px}',
      '.ewnav-mt{min-width:0;font-size:16px;line-height:1.25;color:#b9c7dc;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}',
      '.ewnav-time,.ewnav-speedo{position:fixed;z-index:7;display:none;border-radius:18px;background:rgba(9,14,26,.82);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);border:1px solid rgba(150,180,230,.22);box-shadow:0 10px 28px rgba(0,0,0,.42),inset 0 1px 0 rgba(255,255,255,.06);color:#f4f7fc;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display",system-ui,sans-serif;box-sizing:border-box}',
      '.ewnav-time{left:12px;bottom:calc(4px + env(safe-area-inset-bottom,0px));flex-direction:column;align-items:center;padding:5px 18px 7px;min-width:118px}',
      '.ewnav-cd,.ewnav-sn{font-size:30px;font-weight:650;line-height:1.08;font-variant-numeric:tabular-nums;letter-spacing:-.6px}',
      '.ewnav-tm,.ewnav-su{font-size:11.5px;font-weight:500;color:#9fb0c9;font-variant-numeric:tabular-nums;letter-spacing:.1px}',
      '.ewnav-sum{display:none;gap:10px;margin-top:5px;padding-top:5px;border-top:1px solid rgba(150,180,230,.13);font-size:11.5px;color:#c9d5e6;font-variant-numeric:tabular-nums}',
      '.ewnav-sum span{display:flex;align-items:center;gap:4px;white-space:nowrap}.ewnav-sum i{width:8px;height:8px;border-radius:50%}.ewnav-sum img{width:15px;height:15px}',
      '.ewnav-speedo{left:auto;transform:none;width:118px;height:118px;box-sizing:border-box;padding:0;gap:0;justify-content:center;align-items:center;border-radius:50%;border:none;background:radial-gradient(circle at 50% 36%,rgba(52,56,64,.88),rgba(22,24,30,.86) 62%,rgba(12,13,17,.9));box-shadow:0 10px 26px rgba(0,0,0,.5),0 2px 6px rgba(0,0,0,.35),inset 0 0 0 2px rgba(255,255,255,.12),inset 0 0 0 6px rgba(0,0,0,.28),inset 0 3px 8px rgba(255,255,255,.07)}',
      '.ewnav-lim:empty{display:none}.ewnav-lim{position:absolute;right:-6px;top:-9px;flex:none;width:48px;height:48px;border-radius:50%;background:#fff;box-shadow:inset 0 0 0 5.5px #d7262b,0 0 0 1.5px rgba(255,255,255,.9),0 3px 8px rgba(0,0,0,.5);color:#111;font:800 21px/48px "Arial Narrow","Roboto Condensed","Helvetica Neue",Arial,sans-serif;text-align:center;letter-spacing:-.6px}',
      '.ewnav-sv{display:flex;flex-direction:column;align-items:center;min-width:0;margin-top:2px}',
      '.ewnav-speedo .ewnav-sn{font-size:46px;font-weight:750;line-height:1;letter-spacing:-1.4px;color:#fff}',
      '.ewnav-speedo .ewnav-su{font-size:12px;margin-top:2px;color:#aeb8c8}',
      '.ewnav-mi svg{width:31px;height:31px}',
      '.ewnav-ib svg{width:20px;height:20px}',
      '.ewnav-speedo.over{animation:ewnavdial .9s ease-in-out infinite}.ewnav-speedo.over .ewnav-sn{animation:ewnavdialn .9s ease-in-out infinite}','@keyframes ewnavdial{0%,100%{box-shadow:0 10px 26px rgba(0,0,0,.5),inset 0 0 0 2px rgba(255,90,90,.55),inset 0 0 0 6px rgba(0,0,0,.28)}50%{box-shadow:0 0 0 2px rgba(255,70,70,.55),0 0 26px 6px rgba(255,35,35,.6),inset 0 0 0 5px rgba(240,40,46,.95),inset 0 0 18px rgba(255,40,40,.35)}}','@keyframes ewnavdialn{0%,100%{color:#fff}50%{color:#ff4d4f}}',
      '.ewnav-speedo.over .ewnav-su{color:#ffe3e3}',
      '@keyframes ewnavover{0%,100%{background:rgba(9,14,26,.82);border-color:rgba(150,180,230,.22);box-shadow:0 10px 28px rgba(0,0,0,.42)}50%{background:rgba(214,30,38,.95);border-color:rgba(255,150,150,.95);box-shadow:0 0 0 2px rgba(255,70,70,.55),0 0 28px 6px rgba(255,35,35,.6)}}',
      '@media (prefers-reduced-motion:reduce){.ewnav-speedo.over,.ewnav-speedo.over .ewnav-sn{animation:none}.ewnav-speedo.over{box-shadow:0 10px 26px rgba(0,0,0,.5),inset 0 0 0 5px rgba(240,40,46,.95)}.ewnav-speedo.over .ewnav-sn{color:#ff4d4f}}',
      '.ewnav-alert{position:fixed;left:50%;transform:translateX(-50%);z-index:7;display:none;align-items:center;gap:10px;padding:6px 12px 6px 8px;border-radius:15px;background:rgba(8,12,20,.24);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);border:1px solid rgba(255,190,70,.42);box-shadow:0 6px 18px rgba(0,0,0,.22),inset 0 1px 0 rgba(255,255,255,.14);color:#f8fbff;text-shadow:0 1px 3px rgba(0,0,0,.92),0 0 8px rgba(0,0,0,.52);font-family:-apple-system,BlinkMacSystemFont,system-ui,sans-serif;box-sizing:border-box;white-space:nowrap}',
      '.ewnav-alert.danger{border-color:rgba(255,95,95,.55);box-shadow:0 6px 18px rgba(0,0,0,.22),0 0 14px rgba(255,50,50,.18),inset 0 1px 0 rgba(255,255,255,.14)}',
      '.ewnav-gpswarn{position:fixed;left:50%;top:calc(14px + env(safe-area-inset-top,0px));bottom:auto;transform:translateX(-50%);z-index:12;display:none;align-items:center;gap:6px;padding:5px 12px;border-radius:12px;background:rgba(120,53,15,.48);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);border:1px solid rgba(251,191,36,.55);color:#fef3c7;font:650 12.5px/1.2 -apple-system,BlinkMacSystemFont,system-ui,sans-serif;text-shadow:0 1px 2px rgba(0,0,0,.85);white-space:nowrap;pointer-events:none}',
      'body.ewnav-navon .ewnav-gpswarn{top:calc(158px + env(safe-area-inset-top,0px));bottom:auto}',
      '.ewnav-alert img{flex:none;width:38px;height:38px}',
      '.ewnav-alert .at{font-size:14px;font-weight:650;overflow:hidden;text-overflow:ellipsis}.ewnav-alert .as{font-size:12px;font-weight:600;color:#ffb4a8;margin-top:1px}',
      '.ewnav-alert.phantom{width:max-content;max-width:calc(100vw - 16px);gap:8px}.ewnav-alert.phantom>div:not(.ad){flex:1 1 auto;min-width:0}.ewnav-alert.phantom .at{white-space:nowrap;overflow:visible;text-overflow:clip;line-height:1.2}.ewnav-alert.phantom .as{white-space:normal;overflow:visible;text-overflow:clip;overflow-wrap:normal;line-height:1.2}.ewnav-alert.phantom .ad{flex:none;margin-left:0}',
      '.ewnav-alert .ad{margin-left:6px;font-size:16px;font-weight:700;font-variant-numeric:tabular-nums}',
      '.ewnav-car{position:absolute;left:-13px;top:-45.2px;width:26px;height:75px;display:none;transform-origin:50% 60.2%;transition:transform .5s linear;will-change:transform}',
      '.ewnav-car svg{display:block}',
      '.ewnav-dot.car .ewnav-core,.ewnav-dot.car .ewnav-pulse,.ewnav-dot.car .ewnav-ring,.ewnav-dot.car .ewnav-cone{display:none!important}',
      '.ewnav-dot.car .ewnav-car{display:block}',
      '.ewnav-mic{flex:none;position:relative;width:34px;height:34px;border-radius:17px;border:1px solid rgba(130,170,230,.28);background:rgba(255,255,255,.06);color:#a7f3d0;display:flex;align-items:center;justify-content:center;padding:0;margin-right:2px;cursor:pointer;touch-action:manipulation}',
      '.ewnav-mic.on{background:#e5484d;border-color:transparent;color:#fff}',
      '.ewnav-mic.on::after{content:"";position:absolute;inset:-4px;border-radius:50%;border:2px solid rgba(229,72,77,.75);animation:ewnavmic 1.1s ease-out infinite}',
      '@keyframes ewnavmic{0%{transform:scale(.9);opacity:1}100%{transform:scale(1.4);opacity:0}}',
      'body:has(.sp-root) .ewnav-time,body:has(.sp-root) .ewnav-alert{display:none!important;visibility:hidden!important}',
      'body.ewnav-navon .ewnav-toast{bottom:calc(126px + env(safe-area-inset-bottom,0px))}',
      '.ewnav-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:36px;padding:0 14px;border-radius:18px;border:1px solid rgba(130,170,230,.32);background:rgba(12,22,44,.8);color:#a7f3d0;font:600 14px system-ui,sans-serif;cursor:pointer;touch-action:manipulation}',
      '.ewnav-q{flex:none;margin-left:6px;height:30px;padding:0 10px;border-radius:15px;border:1px solid rgba(130,170,230,.28);background:rgba(12,22,44,.7);color:#a7f3d0;font:600 12px system-ui,sans-serif;cursor:pointer}',
      '.ewnav-pin{position:absolute;left:0;top:0;width:0;height:0;z-index:5;pointer-events:none}',
      '.ewnav-pin-h{position:absolute;left:-11px;top:-30px;width:22px;height:22px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:linear-gradient(145deg,#fde68a,#f59e0b 55%,#b45309);box-shadow:0 3px 8px rgba(0,0,0,.45);border:1.5px solid rgba(255,255,255,.8)}',
      '.ewnav-pincard{position:fixed;left:12px;right:12px;bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:63;display:none;padding:12px 14px;border-radius:16px;background:rgba(8,14,32,.95);border:1px solid rgba(140,175,230,.28);color:#e8eef9;font-family:system-ui,sans-serif;box-shadow:0 -8px 24px rgba(0,0,0,.4)}',
      '.ewnav-pinrow{display:flex;align-items:center;gap:10px}',
      '.ewnav-pint{font-size:16px;font-weight:700}',
      '.ewnav-pins{font-size:12px;color:#a3b3cf;margin-top:2px}',
      '.ewnav-x{margin-left:auto;width:34px;height:34px;border-radius:17px;border:1px solid rgba(140,175,230,.28);background:transparent;color:#a3b3cf;font-size:16px;cursor:pointer}',
      '.ewnav-time{background:rgba(14,20,34,.36);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);border:1px solid rgba(255,255,255,.16);box-shadow:0 6px 18px rgba(0,0,0,.22),inset 0 1px 0 rgba(255,255,255,.10);align-items:flex-start;padding:6px 14px 8px;min-width:0;text-shadow:0 1px 2px rgba(0,0,0,.6)}',
      '.ewnav-time .ewnav-cd{font-size:30px;color:#fff}',
      '.ewnav-time .ewnav-tm{display:flex;flex-direction:column;gap:1px;margin-top:1px;font-size:12.5px;line-height:1.3;color:#d9e2ee;font-weight:500;letter-spacing:0}',
      '.ewnav-tr{white-space:nowrap}.ewnav-tr b{color:#fff;font-weight:700;font-variant-numeric:tabular-nums}',
      '.ewnav-time .ewnav-sum{border-top-color:rgba(255,255,255,.14);align-self:stretch}',
      /* t765u: lighter glass for both panels; bottom card full width, two columns (countdown | arrival + distance, larger) */
      '.ewnav-panel,.ewnav-time{background:rgba(14,20,34,.26);text-shadow:0 1px 2px rgba(0,0,0,.8),0 0 8px rgba(0,0,0,.35)}',
      '.ewnav-time{left:8px;right:8px;bottom:calc(4px + env(safe-area-inset-bottom,0px));flex-direction:row;align-items:stretch;padding:7px 14px 8px;min-width:0;box-sizing:border-box}',
      '.ewnav-tl{display:flex;flex-direction:column;align-items:flex-start;justify-content:center;flex:none;padding-right:14px;min-width:0}',
      '.ewnav-time .ewnav-tm{flex:1 1 auto;min-width:0;justify-content:center;gap:3px;margin:0;padding-left:14px;border-left:1px solid rgba(255,255,255,.2);font-size:15px;line-height:1.25;color:#e6edf6}',
      '.ewnav-time .ewnav-tr{overflow:hidden;text-overflow:ellipsis}.ewnav-time .ewnav-tr b{font-size:18px;font-weight:750;letter-spacing:-.2px}',
      '.ewnav-time .ewnav-sum{align-self:stretch;margin-top:4px;padding-top:4px}',
      /* t768u: bottom card flush to the bottom edge; bigger summary; arrival/distance stretched; bigger street names; lane strip */
      '.ewnav-time{bottom:max(6px,calc(env(safe-area-inset-bottom,0px) - 24px));padding:7px 14px 8px}',
      '.ewnav-time .ewnav-tm{display:flex;flex-direction:column;justify-content:center;gap:4px}',
      '.ewnav-time .ewnav-tr{display:flex;justify-content:space-between;align-items:baseline;gap:8px;white-space:nowrap;overflow:hidden;min-width:0}',
      '.ewnav-time .ewnav-tr span{font-size:16.5px;font-weight:500;color:#e6edf6}.ewnav-time .ewnav-tr b{font-size:21px;font-weight:750;letter-spacing:-.2px;color:#fff}',
      '.ewnav-time .ewnav-sum{font-size:15px;font-weight:650;gap:12px;color:#f1f5fb;margin-top:5px;padding-top:5px}',
      '.ewnav-time .ewnav-sum i{width:11px;height:11px;box-shadow:0 0 6px rgba(255,122,26,.7)}.ewnav-time .ewnav-sum img{width:20px;height:20px}.ewnav-time .ewnav-sum span{gap:5px}',
      '.ewnav-ab{font-size:18px}.ewnav-ab b{font-weight:650;line-height:1.18;letter-spacing:-.15px}.ewnav-ab i{width:23px;height:23px;font-size:13px;line-height:23px}',
      '.ewnav-man{gap:12px}.ewnav-md{font-size:26px}.ewnav-panel .ewnav-mt{flex:1 1 auto;font-size:18px;font-weight:600;line-height:1.22;color:#f1f5fb}',
      '.ewnav-lanes{display:flex;justify-content:center;align-items:flex-end;gap:0;padding:6px 12px 8px;border-top:1px solid rgba(255,255,255,.13)}',
      '.ewnav-lane{display:flex;align-items:center;justify-content:center;width:40px;height:38px;border-left:1px solid rgba(255,255,255,.22)}.ewnav-lane:first-child{border-left:0}',
      '.ewnav-lane.on{background:linear-gradient(180deg,rgba(94,231,255,.10),rgba(94,231,255,.02));border-radius:6px}',
      '.ewnav-panel .ewnav-mt{color:#e3e9f2}.ewnav-panel .ewnav-man{border-top-color:rgba(255,255,255,.13)}.ewnav-panel .ewnav-ib{background:rgba(255,255,255,.12);border-color:rgba(255,255,255,.2)}',
      '.ewgp{position:absolute;left:0;top:0;width:0;height:0;pointer-events:none}',
      '.ewgp svg{position:absolute;left:-17px;top:-45px;width:34px;height:46px;overflow:visible;transform-origin:50% 100%;animation:ewgpb 2.7s ease-in-out infinite;filter:drop-shadow(0 4px 4px rgba(0,0,0,.35))}',
      '.ewgp .ewgp-h{position:absolute;left:-22px;top:-50px;width:44px;height:44px;border-radius:50%;background:radial-gradient(circle,rgba(110,255,180,.55),rgba(40,220,130,.18) 48%,rgba(40,220,130,0) 70%);animation:ewgph 2.7s ease-in-out infinite}',
      '.ewgp .ewgp-s{position:absolute;left:-9px;top:-3px;width:18px;height:6px;border-radius:50%;background:radial-gradient(ellipse,rgba(160,255,205,.95),rgba(60,230,140,.45) 45%,rgba(40,220,130,0) 72%)}',
      '.ewgp i{position:absolute;left:-26px;top:-9px;width:52px;height:18px;border-radius:50%;box-sizing:border-box;border:1.4px solid rgba(150,255,200,.95);box-shadow:0 0 5px rgba(80,240,160,.6);opacity:0;transform:scale(.2);animation:ewgpr 2.7s cubic-bezier(.2,.6,.35,1) infinite}',
      '.ewgp i:nth-of-type(2){animation-delay:.9s}.ewgp i:nth-of-type(3){animation-delay:1.8s}',
      '.ewgp.red .ewgp-h{background:radial-gradient(circle,rgba(255,140,140,.55),rgba(240,60,70,.18) 48%,rgba(240,60,70,0) 70%)}',
      '.ewgp.red .ewgp-s{background:radial-gradient(ellipse,rgba(255,200,200,.95),rgba(245,80,90,.45) 45%,rgba(240,60,70,0) 72%)}',
      '.ewgp.red i{border-color:rgba(255,170,170,.95);box-shadow:0 0 5px rgba(255,90,100,.6)}',
      '@keyframes ewgpr{0%{opacity:0;transform:scale(.2)}12%{opacity:.95}100%{opacity:0;transform:scale(1.55)}}',
      '@keyframes ewgph{0%,100%{opacity:.45;transform:scale(.9)}50%{opacity:1;transform:scale(1.08)}}',
      '@keyframes ewgpb{0%,100%{transform:translateY(0) scale(1)}50%{transform:translateY(-1.5px) scale(1.035)}}',
      '@media (prefers-reduced-motion:reduce){.ewgp svg,.ewgp .ewgp-h{animation:none}.ewgp i{animation:none;opacity:.55;transform:scale(.8)}.ewgp i:nth-of-type(n+2){display:none}}',
      '.ewnav-bpin{position:absolute;left:0;top:0;width:0;height:0;z-index:5;pointer-events:none;display:none}',
      'body:has(.sp-root) .ewnav-bpin{display:none!important}',
      /* t788u: unified more-translucent dark glass for top panel, bottom panel, speedometer, and toasts */
      '.ewnav-panel{background:rgba(8,12,20,.22)!important;-webkit-backdrop-filter:blur(4px)!important;backdrop-filter:blur(4px)!important;border:1px solid rgba(255,255,255,.15)!important;box-shadow:0 6px 20px rgba(0,0,0,.22),inset 0 1px 0 rgba(255,255,255,.10)!important;text-shadow:0 1px 3px rgba(0,0,0,.78)}',
      '.ewnav-time{background:rgba(8,12,20,.20)!important;-webkit-backdrop-filter:blur(4px)!important;backdrop-filter:blur(4px)!important;border:1px solid rgba(255,255,255,.15)!important;box-shadow:0 6px 20px rgba(0,0,0,.22),inset 0 1px 0 rgba(255,255,255,.10)!important;text-shadow:0 1px 3px rgba(0,0,0,.82),0 0 8px rgba(0,0,0,.35)}',
      '.ewnav-speedo{background:rgba(8,12,20,.24)!important;-webkit-backdrop-filter:blur(4px)!important;backdrop-filter:blur(4px)!important;border:1px solid rgba(255,255,255,.18)!important;box-shadow:0 8px 22px rgba(0,0,0,.34),inset 0 1px 0 rgba(255,255,255,.12)!important;text-shadow:0 1px 3px rgba(0,0,0,.78)}',
      '.ewnav-toast{left:10px!important;right:10px!important;top:calc(46px + env(safe-area-inset-top,0px))!important;bottom:auto!important;transform:none!important;width:auto!important;max-width:none!important;padding:7px 14px!important;border-radius:13px!important;font-size:13px!important;line-height:1.25!important;text-align:center!important;background:rgba(8,12,20,.20)!important;-webkit-backdrop-filter:blur(4px)!important;backdrop-filter:blur(4px)!important;border:1px solid rgba(255,255,255,.15)!important;box-shadow:0 8px 24px rgba(0,0,0,.32),inset 0 1px 0 rgba(255,255,255,.10)!important;text-shadow:0 1px 2px rgba(0,0,0,.75)}',
      'body.ewnav-navon .ewnav-toast{top:calc(172px + env(safe-area-inset-top,0px))!important;bottom:auto!important}',
      '.ewnav-pincard{background:rgba(8,12,20,.42)!important;-webkit-backdrop-filter:blur(4px)!important;backdrop-filter:blur(4px)!important;border:1px solid rgba(255,255,255,.18)!important}',
      '.ewnav-asheet,.ewnav-pickbar{background:rgba(8,12,20,.26)!important;-webkit-backdrop-filter:blur(4px)!important;backdrop-filter:blur(4px)!important;border:1px solid rgba(255,255,255,.16)!important;box-shadow:0 8px 24px rgba(0,0,0,.28),inset 0 1px 0 rgba(255,255,255,.10)!important;text-shadow:0 1px 2px rgba(0,0,0,.78)}',
      '.ewnav-asheet .ewnav-btn{background:rgba(255,255,255,.10)!important;-webkit-backdrop-filter:blur(10px) saturate(1.45)!important;backdrop-filter:blur(10px) saturate(1.45)!important;border:1px solid rgba(255,255,255,.22)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.14)!important;color:#e6fffa!important;text-shadow:0 1px 2px rgba(0,0,0,.72)}',
      '.ewnav-asheet .ewnav-btn:active{background:rgba(255,255,255,.22)!important}',
      '.ewnav-asheet .ewnav-ainp{background:rgba(8,12,20,.28)!important;border:1px solid rgba(255,255,255,.22)!important;color:#fff!important}',
      '.ewnav-asheet .ewnav-x{background:rgba(255,255,255,.10)!important;border:1px solid rgba(255,255,255,.22)!important;color:#f1f5fb!important}',
      '.ewnav-pin svg,.ewnav-apin svg{filter:drop-shadow(0 4px 10px rgba(0,0,0,.55))}',
      /* t791u: slim bottom point card + translucent glass Звідси/Маршрут pills + Ioniq garland twinkle */
      /* t823u: lower pincard clear of right-rail bottom button + larger readable typography */
      /* t852u: maximize left text room on pincard, shift buttons & close right, enlarge close × glyph */
      '.ewnav-pincard{left:5px!important;right:5px!important;bottom:max(4px,calc(env(safe-area-inset-bottom,0px) - 24px))!important;background:rgba(8,12,20,.10)!important;padding:6px 5px 6px 9px!important;border-radius:14px!important;border:1px solid rgba(255,255,255,.18)!important;box-shadow:0 6px 20px rgba(0,0,0,.22),inset 0 1px 0 rgba(255,255,255,.14)!important}',
      '.ewnav-pincard .ewnav-pinrow{gap:5px!important;align-items:center!important}',
      '.ewnav-pincard .ewnav-pint{font-size:15.5px!important;font-weight:650!important;line-height:1.2!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:0 1px 3px rgba(0,0,0,.9)}',
      '.ewnav-pincard .ewnav-pins{font-size:12px!important;margin-top:1px!important;color:rgba(225,236,250,.88)!important}',
      '.ewnav-pincard .ewnav-pinbtns{flex-direction:row!important;gap:4px!important;align-items:center!important;margin-left:auto!important}',
      '.ewnav-pincard .ewnav-btn{min-width:0!important;height:34px!important;padding:0 9px!important;border-radius:17px!important;font-size:13.5px!important;font-weight:650!important;background:rgba(255,255,255,.10)!important;-webkit-backdrop-filter:blur(4px)!important;backdrop-filter:blur(4px)!important;border:1px solid rgba(255,255,255,.24)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.14)!important;color:#e6fffa!important;text-shadow:0 1px 2px rgba(0,0,0,.8)}',
      '.ewnav-pincard .ewnav-btn:active{background:rgba(255,255,255,.22)!important}',
      '.ewnav-pincard .ewnav-pinfrom{color:#dcfce7!important}',
      '.ewnav-pincard .ewnav-x{width:34px!important;height:34px!important;border-radius:17px!important;font-size:29px!important;font-weight:600!important;line-height:1!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;padding:0!important;margin-left:0!important;flex:none!important;background:rgba(255,255,255,.09)!important;border:1px solid rgba(255,255,255,.20)!important;color:#f1f5fb!important}',
      '.ewnav-ioniq{position:absolute;left:-16px;top:-44px;display:block;pointer-events:none}',
      '@keyframes ewigTw{0%,100%{opacity:1}50%{opacity:.34}}',
      '.ewig-b{animation:ewigTw 1.4s ease-in-out infinite}',
      '.ewig-b.b2{animation-delay:.35s}.ewig-b.b3{animation-delay:.7s}.ewig-b.b4{animation-delay:1.05s}',
      /* t797u: tight text-fitted top/bottom nav banners, pulsing time colon, Start ('В путь') button, day/night car headlights & brake lights */
      '.ewnav-panel{top:calc(4px + env(safe-area-inset-top,0px))!important;width:calc(100vw - 14px)!important;border-radius:15px!important}',
      '.ewnav-ab{padding:5px 8px 5px 10px!important;column-gap:6px!important;row-gap:2px!important;font-size:15.5px!important}',
      '.ewnav-ab i{width:26px!important;height:26px!important;font-size:15px!important;line-height:26px!important}',
      '.ewnav-ib{width:34px!important;height:34px!important;border-radius:50%!important}',
      '.ewnav-panel .ewnav-cancel{width:34px!important;height:34px!important;border-radius:50%!important;color:#f8fafc!important}',
      '.ewnav-panel .ewnav-cancel svg{width:21px!important;height:21px!important;display:block!important}',
      '.ewnav-panel .ewnav-mute svg{width:22px!important;height:22px!important;display:block!important}',
      '.ewnav-man{padding:5px 10px 6px 8px!important;gap:8px!important}',
      '.ewnav-mi{width:38px!important;height:38px!important;border-radius:10px!important}',
      '.ewnav-mi svg{width:25px!important;height:25px!important}',
      '.ewnav-md{font-size:21px!important}',
      '.ewnav-panel .ewnav-mt{font-size:15.5px!important;line-height:1.18!important}',
      '.ewnav-time{left:7px!important;right:7px!important;bottom:max(4px,calc(env(safe-area-inset-bottom,0px) - 24px))!important;padding:4px 10px 5px!important;border-radius:14px!important;align-items:center!important}',
      '.ewnav-tl{padding-right:10px!important}',
      '.ewnav-time .ewnav-cd{font-size:26px!important;line-height:1.02!important}',
      '.ewnav-time .ewnav-sum{margin-top:2px!important;padding-top:2px!important;font-size:13px!important;gap:8px!important}',
      '.ewnav-time .ewnav-tm{padding-left:10px!important;gap:1px!important}',
      '.ewnav-time .ewnav-tr{gap:4px!important;white-space:nowrap!important}',
      '.ewnav-time .ewnav-tr span{font-size:16.5px!important;font-weight:600!important;line-height:1.15!important;color:#f1f5fb!important}',
      '.ewnav-time .ewnav-tr b{font-size:17.5px!important;line-height:1.15!important}',
      '.ewnav-time:has(.ewnav-go[style*="flex"]){padding:4px 7px 5px!important}',
      '.ewnav-time:has(.ewnav-go[style*="flex"]) .ewnav-tl{padding-right:7px!important}',
      '.ewnav-time:has(.ewnav-go[style*="flex"]) .ewnav-cd{font-size:21px!important}',
      '.ewnav-time:has(.ewnav-go[style*="flex"]) .ewnav-sum{font-size:11px!important;gap:5px!important}',
      '.ewnav-time:has(.ewnav-go[style*="flex"]) .ewnav-tm{padding-left:7px!important;gap:2px!important;min-width:0!important;flex:1 1 auto!important}',
      '.ewnav-time:has(.ewnav-go[style*="flex"]) .ewnav-tr span{font-size:12.5px!important}',
      '.ewnav-time:has(.ewnav-go[style*="flex"]) .ewnav-tr b{font-size:13.5px!important}',
      '.ewnav-time:has(.ewnav-go[style*="flex"]) .ewnav-go{margin-left:6px!important;height:34px!important;padding:0 11px!important;border-radius:17px!important;font-size:13.5px!important}',
      '@keyframes ewnavcol{0%,100%{opacity:1}50%{opacity:.22}}',
      '.ewnav-col{display:inline-block;animation:ewnavcol 1.1s ease-in-out infinite}',
      '.ewnav-go{flex:none;margin-left:10px;height:38px;padding:0 16px;border-radius:19px;border:1px solid rgba(167,243,208,.55);background:linear-gradient(180deg,rgba(16,185,129,.92),rgba(5,150,105,.92));color:#fff;font:700 15px/1 -apple-system,BlinkMacSystemFont,system-ui,sans-serif;letter-spacing:.1px;cursor:pointer;touch-action:manipulation;box-shadow:0 4px 14px rgba(16,185,129,.45),inset 0 1px 0 rgba(255,255,255,.32);align-items:center;justify-content:center;white-space:nowrap}',
      '.ewnav-go:active{transform:scale(.96);filter:brightness(1.08)}',
      /* t814u: logical ETA + animated hourglass remaining time + total/remaining distance + Start button */
      '.ewnav-time{padding:6px 10px 6px 12px!important;gap:8px!important;align-items:center!important}',
      '.ewnav-tl{flex:1 1 auto!important;min-width:0!important;padding-right:0!important;display:flex!important;flex-direction:column!important;gap:2px!important}',
      '.ewnav-time .ewnav-tm{padding-left:0!important;border-left:none!important;display:flex!important;flex-direction:column!important;gap:3px!important;min-width:0!important}',
      '.ewnav-time .ewnav-tr{display:flex!important;justify-content:flex-start!important;align-items:center!important;gap:5px!important;white-space:nowrap!important;overflow:hidden!important;font-size:14.5px;line-height:1.2!important}',
      '.ewnav-time .ewnav-tr .ewnav-lb{font-size:1em!important;font-weight:500!important;color:#dce6f4!important}',
      '.ewnav-time .ewnav-tr .ewnav-v{font-size:1.08em!important;font-weight:750!important;color:#fff!important;font-variant-numeric:tabular-nums}',
      '.ewnav-time .ewnav-tr .ewnav-rem{color:#fde68a!important}',
      '.ewnav-time .ewnav-tr .ewnav-sep{color:rgba(200,218,240,.55)!important;font-weight:600!important;font-size:1em!important;margin:0 1px}',
      '.ewnav-time .ewnav-sum{margin-top:3px!important;padding-top:3px!important;font-size:12px!important;gap:8px!important;border-top:1px solid rgba(255,255,255,.14)!important}',
      '.ewnav-time .ewnav-go{margin-left:4px!important;height:36px!important;padding:0 14px!important;border-radius:18px!important;font-size:14.5px!important;flex:none!important}',
      /* t847u: faster hourglass flip & sand flow cycle */
      '.ewnav-hg{flex:none;display:inline-block;width:1.12em!important;height:1.12em!important;vertical-align:middle;transform-origin:50% 50%;filter:drop-shadow(0 1px 2.5px rgba(0,0,0,.95)) drop-shadow(0 0 7px rgba(250,204,21,.55));animation:ewhgflip 1.7s ease-in-out infinite}',
      '.ewnav-hg-top{transform-box:fill-box;transform-origin:50% 100%;animation:ewhgtop 1.7s linear infinite}',
      '.ewnav-hg-bot{transform-box:fill-box;transform-origin:50% 100%;animation:ewhgbot 1.7s linear infinite}',
      '.ewnav-hg-stream{animation:ewhgstr 1.7s linear infinite,ewhgflow .30s linear infinite}',
      '.ewnav-hg-idle{animation-duration:2.0s}',
      '.ewnav-hg-idle .ewnav-hg-top,.ewnav-hg-idle .ewnav-hg-bot{animation-duration:2.0s}',
      '.ewnav-hg-idle .ewnav-hg-stream{animation:ewhgstr 2.0s linear infinite,ewhgflow .34s linear infinite}',
      '@keyframes ewhgflow{from{stroke-dashoffset:0}to{stroke-dashoffset:-7.6}}',
      '.ewnav-chip{display:inline-flex!important;align-items:center!important;gap:4px!important;padding:2px 7px!important;border-radius:8px!important;line-height:1.15!important;letter-spacing:.01em!important}',
      '.ewnav-chip-eta{background:rgba(255,255,255,.15)!important;border:1px solid rgba(255,255,255,.26)!important;color:#fff!important}',
      '.ewnav-chip-dur{background:rgba(253,230,138,.16)!important;border:1px solid rgba(253,230,138,.36)!important;color:#fde68a!important}',
      '.ewnav-chip-dur b{font-weight:750!important;color:#fde68a!important}',
      '.ewnav-chip-dist{background:rgba(147,197,253,.16)!important;border:1px solid rgba(147,197,253,.34)!important;color:#e0f2fe!important}',
      '.ewnav-chip-left{background:rgba(52,211,153,.18)!important;border:1px solid rgba(52,211,153,.38)!important;color:#a7f3d0!important}',
      '@keyframes ewhgflip{0%,78%{transform:rotate(0deg)}92%,100%{transform:rotate(180deg)}}',
      '@keyframes ewhgtop{0%{transform:scale(1);opacity:1}76%{transform:scale(.18);opacity:.75}79%,100%{transform:scale(1);opacity:1}}',
      '@keyframes ewhgbot{0%{transform:scale(.18);opacity:.55}76%{transform:scale(1);opacity:1}79%,100%{transform:scale(.18);opacity:.55}}',
      '@keyframes ewhgstr{0%,74%{opacity:.95}77%,100%{opacity:0}}',
      '.ewnav-car{transition:transform .28s linear!important}',
      '.ewnav-car.glide{transition:none!important}',
      '.ewnav-car .ewc-beam{opacity:.68;transition:opacity .4s ease}',
      '.ewnav-car .ewc-hl{opacity:.82;transition:opacity .4s ease}',
      '.ewnav-car .ewc-bhalo{opacity:.38;transition:opacity .25s ease}',
      '.ewnav-car .ewc-bl{opacity:.78;transition:opacity .25s ease}',
      '.ewnav-car.night .ewc-beam{opacity:1;filter:drop-shadow(0 -8px 10px rgba(210,242,255,.88))}',
      '.ewnav-car.night .ewc-hl{opacity:1;filter:drop-shadow(0 0 6px rgba(230,248,255,1))}',
      '.ewnav-car.night .ewc-bhalo{opacity:.78}',
      '.ewnav-car.night .ewc-bl{opacity:1;filter:drop-shadow(0 0 7px rgba(255,40,40,1))}',
      '.ewnav-car.brake .ewc-bhalo{opacity:.95!important}',
      '.ewnav-car.brake .ewc-bl{opacity:1!important;filter:drop-shadow(0 0 9px rgba(255,30,30,1))!important}',
      /* t822u: distinct two-row layout + larger readable typography on both top (A/B) and bottom (ETA/distance) nav panels */
      /* t826u: pin mute + close icons cleanly into the top-right corner of the banner on row 1, full-width B row with crisp flat divider */
      '.ewnav-ab{padding:5px 6px 7px 11px!important;column-gap:6px!important;row-gap:0!important;font-size:18.5px!important;align-items:center!important}',
      '.ewnav-ab>.ab{gap:8px!important;width:100%!important}',
      '.ewnav-ab>.ab:first-child{grid-column:1!important;grid-row:1!important;padding-top:2px!important;padding-bottom:6px!important;border-bottom:none!important;border-radius:0!important}',
      '.ewnav-ab>.ewnav-addstop{grid-column:2!important;grid-row:1!important;align-self:start!important;justify-self:end!important;margin:0!important;width:34px!important;height:34px!important;color:#86efac!important}',
      '.ewnav-ab>.ewnav-mute{grid-column:3!important;grid-row:1!important;align-self:start!important;justify-self:end!important;margin:0!important}',
      '.ewnav-ab>.ewnav-cancel{grid-column:4!important;grid-row:1!important;align-self:start!important;justify-self:end!important;margin:0!important}',
      '.ewnav-ab>.ab:nth-of-type(2){grid-column:1 / -1!important;grid-row:2!important;padding-top:6px!important;border-top:1px solid rgba(255,255,255,.13)!important}',
      '.ewnav-ab b{font-size:18.5px;font-weight:650!important;line-height:1.2!important}',
      '.ewnav-ab i{width:31px!important;height:31px!important;font-size:17px!important;line-height:31px!important}',
      /* t825u: 2-row bottom banner (row 1: ETA + dur + dist without pills; row 2: traffic summary) with larger crisp font */
      '.ewnav-time{left:6px!important;right:6px!important;width:auto!important;padding:9px 10px!important}',
      '.ewnav-time .ewnav-tm{gap:0!important;width:100%!important}',
      '.ewnav-time .ewnav-tr{font-size:21px;gap:4px!important;line-height:1.18!important;padding:0!important;border:none!important}',
      '.ewnav-time .ewnav-tr span.ewnav-lb{font-size:.82em!important;font-weight:500!important;letter-spacing:-.02em!important;color:#dce6f4!important}',
      '.ewnav-time .ewnav-tr .ewnav-v{font-size:1.16em!important;font-weight:800!important;display:inline-flex!important;align-items:center!important;gap:3px!important}',
      '.ewnav-time .ewnav-tr .ewnav-eta-v{color:#ffffff!important;font-size:1.24em!important;font-weight:850!important;letter-spacing:.01em!important;text-shadow:0 2px 5px rgba(0,0,0,.98),0 0 12px rgba(255,255,255,.45)!important}',
      '.ewnav-time .ewnav-tr .ewnav-dur-v,.ewnav-time .ewnav-tr .ewnav-dur-v b{color:#fde68a!important;font-size:1.14em!important;font-weight:800!important}',
      '.ewnav-time .ewnav-tr .ewnav-dist-v{color:#e0f2fe!important}',
      '.ewnav-time .ewnav-tr .ewnav-left-v{color:#a7f3d0!important}',
      '.ewnav-time .ewnav-tr .ewnav-sep{font-size:.88em!important;color:rgba(200,218,240,.55)!important;margin:0!important}',
      '.ewnav-time .ewnav-sum{margin-top:7px!important;padding-top:7px!important;font-size:19.5px!important;font-weight:650!important;gap:10px!important;border-top:1px solid rgba(255,255,255,.16)!important}',
      '.ewnav-time .ewnav-sum img{width:23px!important;height:23px!important}',
      '.ewnav-time .ewnav-sum i{width:13px!important;height:13px!important}',
      /* t873u: driving ETA bar matches preview 2-row card look & font scale, with compact summary row when shown */
      '.ewnav-time:not(:has(.ewnav-go[style*="flex"])){padding:8px 11px 8px 12px!important;border-radius:16px!important}',
      '.ewnav-time:not(:has(.ewnav-go[style*="flex"])) .ewnav-tr{justify-content:space-between!important;gap:4px!important;letter-spacing:-.01em!important;line-height:1.18!important;transform:none!important;margin:0!important}',
      '.ewnav-time:not(:has(.ewnav-go[style*="flex"])) .ewnav-tr span{font-size:.94em!important}',
      '.ewnav-time:not(:has(.ewnav-go[style*="flex"])) .ewnav-tr b{font-size:1.06em!important}',
      '.ewnav-time:not(:has(.ewnav-go[style*="flex"])) .ewnav-tr .ewnav-eta-v{font-size:1.18em!important}',
      '.ewnav-time:not(:has(.ewnav-go[style*="flex"])) .ewnav-tr .ewnav-dur-v,.ewnav-time:not(:has(.ewnav-go[style*="flex"])) .ewnav-tr .ewnav-dur-v b{font-size:1.06em!important}',
      '.ewnav-time:not(:has(.ewnav-go[style*="flex"])) .ewnav-tr .ewnav-sep{font-size:.92em!important;margin:0!important}',
      '.ewnav-time:not(:has(.ewnav-go[style*="flex"])) .ewnav-tr .ewnav-hg{transform:none!important}',
      '.ewnav-time:not(:has(.ewnav-go[style*="flex"])) .ewnav-sum{margin-top:5px!important;padding-top:4px!important;padding-bottom:0!important;line-height:1.08!important}',
      '.ewnav-time .ewnav-sum:empty{display:none!important}',
      /* t833u: unlock legacy 12.5px/13.5px :has(.ewnav-go) cap so fitTm scales row 1 to full width, and tighten 12:58 colon gap */
      '.ewnav-time .ewnav-tr .ewnav-eta-v{gap:0!important}',
      '.ewnav-time:has(.ewnav-go[style*="flex"]){padding:8px 9px 8px 10px!important}',
      '.ewnav-time:has(.ewnav-go[style*="flex"]) .ewnav-tr{gap:4.5px!important}',
      '.ewnav-time:has(.ewnav-go[style*="flex"]) .ewnav-tr span{font-size:.94em!important}',
      '.ewnav-time:has(.ewnav-go[style*="flex"]) .ewnav-tr b{font-size:1.06em!important}',
      '.ewnav-time:has(.ewnav-go[style*="flex"]) .ewnav-tr .ewnav-eta-v{font-size:1.18em!important}',
      '.ewnav-time:has(.ewnav-go[style*="flex"]) .ewnav-tr .ewnav-dur-v,.ewnav-time:has(.ewnav-go[style*="flex"]) .ewnav-tr .ewnav-dur-v b{font-size:1.06em!important}',
      '.ewnav-time:has(.ewnav-go[style*="flex"]) .ewnav-tr .ewnav-sep{font-size:.92em!important;margin:0!important}',
      '.ewnav-time:has(.ewnav-go[style*="flex"]) .ewnav-sum{font-size:17px!important;margin-top:5px!important;padding-top:5px!important}',
      '.ewnav-time:has(.ewnav-go[style*="flex"]) .ewnav-go{height:60px!important;min-width:130px!important;padding:0 20px!important;border-radius:18px!important;font-size:20px!important;font-weight:800!important;letter-spacing:.01em!important;align-self:flex-start!important;margin-left:8px!important}',
      /* t845u: lighter, more transparent glass across all nav banners and cards with crisp text shadow */
      '.ewnav-panel,.ewnav-time,.ewnav-toast,.ewnav-pincard,.ewnav-speedo,.ewnav-asheet,.ewnav-pickbar{background:rgba(8,12,20,.10)!important;-webkit-backdrop-filter:blur(4px)!important;backdrop-filter:blur(4px)!important;border:1px solid rgba(255,255,255,.18)!important;box-shadow:0 4px 18px rgba(0,0,0,.18),inset 0 1px 0 rgba(255,255,255,.14)!important;text-shadow:0 1px 3px rgba(0,0,0,.92),0 0 8px rgba(0,0,0,.48)}',
      /* t853u: no outer wrapper panel when Poikhaly button is visible — separate glass info card + standalone Poikhaly button */
      /* t869u: full-width bottom summary row below ETA card + Поїхали; driving mode stacks cleanly in 1 column */
      '.ewnav-time:not(:has(.ewnav-go[style*="flex"])){flex-direction:column!important;align-items:stretch!important}',
      '.ewnav-time:not(:has(.ewnav-go[style*="flex"])) .ewnav-tl{width:100%!important;order:2!important}',
      '.ewnav-time:not(:has(.ewnav-go[style*="flex"])) .ewnav-sum{order:1!important;margin-top:0!important;padding-top:0!important;margin-bottom:4px!important;padding-bottom:5px!important;border-top:none!important;border-bottom:1px solid rgba(255,255,255,.14)!important}',
      '.ewnav-time:has(.ewnav-go[style*="flex"]){display:grid!important;grid-template-columns:minmax(0,1fr) auto!important;column-gap:8px!important;row-gap:6px!important;align-items:stretch!important;background:transparent!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;border:none!important;box-shadow:none!important;padding:0!important}',
      '.ewnav-alts{display:none;grid-column:1 / -1!important;grid-row:1!important;gap:6px;width:100%;box-sizing:border-box}',
      '.ewnav-alt{flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;padding:6px 8px;border-radius:13px;background:rgba(8,12,20,.26);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);border:1px solid rgba(255,255,255,.18);color:#e2ebf6;font-family:-apple-system,BlinkMacSystemFont,system-ui,sans-serif;text-shadow:0 1px 3px rgba(0,0,0,.92);box-shadow:0 4px 14px rgba(0,0,0,.22),inset 0 1px 0 rgba(255,255,255,.12);cursor:pointer;touch-action:manipulation;line-height:1.15}',
      '.ewnav-alt b{font-size:15.5px;font-weight:750;color:#fff;white-space:nowrap}',
      '.ewnav-alt span{font-size:12px;font-weight:600;color:#cbd5e1;white-space:nowrap}',
      '.ewnav-alt .ewnav-atag{margin-top:1px;font-size:10px;font-weight:700;letter-spacing:.02em;color:#86efac;text-transform:uppercase}',
      '.ewnav-alt.on{background:rgba(16,185,129,.26);border-color:rgba(52,211,153,.78);box-shadow:0 4px 16px rgba(16,185,129,.3),inset 0 1px 0 rgba(255,255,255,.22)}',
      '.ewnav-time:has(.ewnav-go[style*="flex"]) .ewnav-sum{grid-column:1 / -1!important;grid-row:2!important;width:100%!important;box-sizing:border-box!important;margin-top:0!important;padding:7px 12px!important;border-radius:14px!important;font-size:18px!important;background:rgba(8,12,20,.10)!important;-webkit-backdrop-filter:blur(4px)!important;backdrop-filter:blur(4px)!important;border:1px solid rgba(255,255,255,.18)!important;box-shadow:0 4px 18px rgba(0,0,0,.18),inset 0 1px 0 rgba(255,255,255,.14)!important}',
      '.ewnav-time:has(.ewnav-go[style*="flex"]) .ewnav-tl{grid-column:1!important;grid-row:3!important;padding:8px 11px 8px 12px!important;border-radius:16px!important;background:rgba(8,12,20,.10)!important;-webkit-backdrop-filter:blur(4px)!important;backdrop-filter:blur(4px)!important;border:1px solid rgba(255,255,255,.18)!important;box-shadow:0 4px 18px rgba(0,0,0,.18),inset 0 1px 0 rgba(255,255,255,.14)!important}',
      '.ewnav-time:has(.ewnav-go[style*="flex"]) .ewnav-go{grid-column:2!important;grid-row:3!important;margin-left:0!important;height:auto!important;min-height:68px!important;align-self:stretch!important;border-radius:16px!important;font-size:24px!important;padding:0 18px!important}',
      /* t876u: tighten top & bottom safe-area gaps so top nav panel sits closer to status bar and bottom ETA card sits flush at map bottom */
      '.ewnav-panel{top:max(2px,calc(env(safe-area-inset-top,0px) - 12px))!important}',
      '.ewnav-time{bottom:max(10px,calc(env(safe-area-inset-bottom,0px) - 18px))!important}',
      /* t905u: pulsing glow & glass sheen animation on Go button */
      '.ewnav-go{position:relative!important;overflow:hidden!important;animation:ewnavGoPulse 1.05s ease-in-out infinite!important;-webkit-animation:ewnavGoPulse 1.05s ease-in-out infinite!important}',
      '.ewnav-go::after{content:"";position:absolute;inset:-40% -60%;background:linear-gradient(110deg,transparent 35%,rgba(255,255,255,.32) 50%,transparent 65%);transform:translateX(-110%);animation:ewnavGoShine 1.4s ease-in-out infinite;pointer-events:none}',
      '@keyframes ewnavGoPulse{0%,100%{box-shadow:0 4px 16px rgba(16,185,129,.48),0 0 0 0 rgba(52,211,153,.45),inset 0 1px 0 rgba(255,255,255,.38);transform:scale(1)}50%{box-shadow:0 6px 26px rgba(16,185,129,.82),0 0 22px 4px rgba(52,211,153,.58),inset 0 1px 0 rgba(255,255,255,.55);transform:scale(1.03)}}',
      '@keyframes ewnavGoShine{0%,45%{transform:translateX(-110%)}100%{transform:translateX(110%)}}',
      /* t906u: floating high-contrast maneuver hints with no card background */
      '.ewnav-man{background:transparent!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;border:none!important;box-shadow:none!important;padding:7px 4px 2px 4px!important;width:100%!important;box-sizing:border-box!important;justify-content:center!important;pointer-events:none!important;animation:ewnavManIn .24s ease-out both}',
      '.ewnav-lanes{width:100%!important;justify-content:center!important}',
      '.ewnav-man .ewnav-mi{border:1.5px solid rgba(255,255,255,.55)!important;box-shadow:0 3px 12px rgba(0,0,0,.82),0 0 14px rgba(47,128,255,.68)!important}',
      '.ewnav-man .ewnav-md{color:#ffffff!important;font-weight:800!important;text-shadow:-1px -1px 0 rgba(0,0,0,.9),1px -1px 0 rgba(0,0,0,.9),-1px 1px 0 rgba(0,0,0,.9),1px 1px 0 rgba(0,0,0,.9),0 2px 8px rgba(0,0,0,.95),0 0 14px rgba(0,0,0,.85)!important}',
      '.ewnav-panel .ewnav-mt{flex:0 1 auto!important;color:#ffffff!important;font-weight:700!important;text-shadow:-1px -1px 0 rgba(0,0,0,.9),1px -1px 0 rgba(0,0,0,.9),-1px 1px 0 rgba(0,0,0,.9),1px 1px 0 rgba(0,0,0,.9),0 2px 8px rgba(0,0,0,.95),0 0 14px rgba(0,0,0,.85)!important}',
      '@keyframes ewnavManIn{0%{opacity:0;transform:translateY(-4px)}100%{opacity:1;transform:translateY(0)}}',
      /* t908u: in landscape, let right rail use full screen height */
      '@media (orientation:landscape) and (max-height:560px){.rail-stack{max-height:calc(100dvh - 16px)!important}}',
      /* t911u: landscape pin card — large single-row address followed by coordinates */
      '@media (orientation:landscape) and (max-height:560px){.ewnav-pincard{padding:7px 8px 7px 14px!important}.ewnav-pincard .ewnav-pininfo{display:flex!important;flex-direction:row!important;align-items:baseline!important;gap:12px!important;min-width:0!important;flex:1 1 auto!important}.ewnav-pincard .ewnav-pint{font-size:20px!important;font-weight:700!important;line-height:1.15!important;min-width:0!important;flex:0 1 auto!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important}.ewnav-pincard .ewnav-pins{font-size:16px!important;font-weight:500!important;line-height:1.15!important;margin-top:0!important;white-space:nowrap!important;flex:0 0 auto!important;color:rgba(225,236,250,.88)!important}}',
      /* t909u: frameless high-contrast navigator status toast (no pill background) */
      '.ewnav-toast{background:transparent!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;border:none!important;box-shadow:none!important;pointer-events:none!important;color:#ffffff!important;font-weight:700!important;font-size:14px!important;padding:4px 10px!important;text-shadow:-1px -1px 0 rgba(0,0,0,.92),1px -1px 0 rgba(0,0,0,.92),-1px 1px 0 rgba(0,0,0,.92),1px 1px 0 rgba(0,0,0,.92),0 2px 8px rgba(0,0,0,.95),0 0 12px rgba(0,0,0,.85)!important}',
      /* t878u: compact landscape HUD — 2-row top panel (A -> B on row 1, maneuver on row 2) and single-row bottom bar */
      '.ewnav-panel{background:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;border:none!important;box-shadow:none!important;overflow:visible!important}',
      '.ewnav-card{width:100%;box-sizing:border-box;border-radius:15px;background:rgba(8,12,20,.10);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);border:1px solid rgba(255,255,255,.18);box-shadow:0 4px 18px rgba(0,0,0,.18),inset 0 1px 0 rgba(255,255,255,.14);overflow:hidden}',
      '.ewnav-lanes{border-top:none!important;background:transparent!important;padding:5px 12px 2px!important;filter:drop-shadow(0 1px 4px rgba(0,0,0,.88))}',
      '.ewnav-lane.on{background:transparent!important}',
      '.ewnav-ab.one-row{display:flex!important;flex-direction:row!important;align-items:center!important;gap:7px!important;padding:6px 6px 6px 11px!important}',
      '.ewnav-ab.one-row>.ab{width:auto!important;flex:0 1 auto!important;min-width:0!important;padding:0!important;border:none!important;gap:6px!important}',
      '.ewnav-ab.one-row>.ab:first-child,.ewnav-ab.one-row>.ab:nth-of-type(2){grid-column:auto!important;grid-row:auto!important;padding:0!important;border:none!important}',
      '.ewnav-ab.one-row>.to{display:block!important;flex:0 0 auto!important;width:14px!important;height:14px!important;opacity:.7!important}',
      '.ewnav-ab.one-row>.sp{display:block!important;flex:1 1 auto!important}',
      '.ewnav-ab.one-row i{width:27px!important;height:27px!important;font-size:15px!important;line-height:27px!important}',
      '.ewnav-ab.one-row b{font-size:18px!important;line-height:1.2!important;white-space:nowrap!important;overflow:hidden!important;display:block!important;-webkit-line-clamp:1!important}',
      '.ewnav-ab.one-row>.ewnav-addstop,.ewnav-ab.one-row>.ewnav-mute,.ewnav-ab.one-row>.ewnav-cancel{align-self:center!important;flex:0 0 auto!important}',
      '@media (orientation:landscape) and (max-height:560px){.ewnav-panel{top:4px!important;left:50%!important;right:auto!important;transform:translateX(-50%)!important;align-items:center!important;width:fit-content!important;max-width:calc(100vw - 128px - env(safe-area-inset-left,0px) - env(safe-area-inset-right,0px))!important}.ewnav-card{width:fit-content!important;max-width:100%!important;border-radius:14px!important}.ewnav-ab{display:flex!important;flex-direction:row!important;align-items:center!important;gap:8px!important;padding:4px 6px 4px 10px!important}.ewnav-ab>.ab{width:auto!important;flex:0 1 auto!important;min-width:0!important;padding:0!important;border:none!important;gap:6px!important}.ewnav-ab>.ab:first-child,.ewnav-ab>.ab:nth-of-type(2){grid-column:auto!important;grid-row:auto!important;padding:0!important;border:none!important}.ewnav-ab>.to{display:block!important;flex:0 0 auto!important;width:14px!important;height:14px!important;opacity:.65!important}.ewnav-ab>.sp{display:block!important;flex:1 1 auto!important}.ewnav-ab i{width:24px!important;height:24px!important;font-size:13.5px!important;line-height:24px!important}.ewnav-ab b{font-size:15.5px!important;line-height:1.15!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;display:block!important;-webkit-line-clamp:1!important}.ewnav-panel .ewnav-addstop,.ewnav-panel .ewnav-mute,.ewnav-panel .ewnav-cancel{width:28px!important;height:28px!important;flex:0 0 auto!important;margin:0!important}.ewnav-panel .ewnav-mute svg,.ewnav-panel .ewnav-cancel svg{width:17px!important;height:17px!important}.ewnav-man{padding:4px 10px 5px!important;gap:10px!important}.ewnav-mi{width:30px!important;height:30px!important;border-radius:9px!important}.ewnav-md{font-size:20px!important}.ewnav-panel .ewnav-mt{font-size:16px!important;line-height:1.15!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;-webkit-line-clamp:1!important}.ewnav-time{left:50%!important;right:auto!important;transform:translateX(-50%)!important;bottom:4px!important;border-radius:14px!important}.ewnav-time:not(:has(.ewnav-go[style*="flex"])){left:50%!important;right:auto!important;transform:translateX(-50%)!important;width:fit-content!important;max-width:calc(100vw - 128px - env(safe-area-inset-left,0px) - env(safe-area-inset-right,0px))!important;flex-direction:row!important;align-items:center!important;justify-content:flex-start!important;gap:12px!important;padding:6px 12px!important}.ewnav-time:not(:has(.ewnav-go[style*="flex"])) .ewnav-tl{width:auto!important;flex:0 1 auto!important;min-width:0!important}.ewnav-time:not(:has(.ewnav-go[style*="flex"])) .ewnav-tm{justify-content:flex-start!important}.ewnav-time:not(:has(.ewnav-go[style*="flex"])) .ewnav-tr{justify-content:flex-start!important;width:auto!important;gap:8px!important}.ewnav-time:not(:has(.ewnav-go[style*="flex"])) .ewnav-sum{margin-top:0!important;padding:0 0 0 12px!important;border-top:none!important;border-left:1px solid rgba(255,255,255,.18)!important;flex:0 0 auto!important;font-size:16px!important}.ewnav-time:has(.ewnav-go[style*="flex"]){left:50%!important;right:auto!important;transform:translateX(-50%)!important;width:fit-content!important;max-width:calc(100vw - 128px - env(safe-area-inset-left,0px) - env(safe-area-inset-right,0px))!important;display:flex!important;flex-direction:row!important;align-items:stretch!important;gap:8px!important}.ewnav-time:has(.ewnav-go[style*="flex"]) .ewnav-tl{flex:0 1 auto!important;min-width:0!important;height:44px!important;min-height:44px!important;box-sizing:border-box!important;display:flex!important;align-items:center!important;padding:0 12px!important;margin:0!important;border-radius:14px!important}.ewnav-time:has(.ewnav-go[style*="flex"]) .ewnav-tm{flex-direction:row!important;align-items:center!important;justify-content:flex-start!important;gap:12px!important}.ewnav-time:has(.ewnav-go[style*="flex"]) .ewnav-tr{justify-content:flex-start!important;width:auto!important;flex:0 1 auto!important}.ewnav-time:has(.ewnav-go[style*="flex"]) .ewnav-sum{width:auto!important;flex:0 0 auto!important;height:44px!important;min-height:44px!important;box-sizing:border-box!important;display:flex!important;align-items:center!important;padding:0 12px!important;margin:0!important;font-size:15px!important;border-radius:14px!important;order:2!important}.ewnav-time:has(.ewnav-go[style*="flex"]) .ewnav-go{order:3!important;align-self:stretch!important;min-height:44px!important;height:44px!important;box-sizing:border-box!important;padding:0 18px!important;margin:0!important;font-size:19px!important;border-radius:14px!important}}'
,
      /* t884u: center 'Маршрут' button text vertically and tighten left padding in preview & driving ETA cards */
      '.ewnav-q{display:inline-flex!important;align-items:center!important;justify-content:center!important;line-height:1!important;text-align:center!important;padding:0 12px!important;vertical-align:middle!important}',
      '.ewnav-time:has(.ewnav-go[style*="flex"]) .ewnav-tm,.ewnav-time .ewnav-tm{padding-left:0!important}',
      '.ewnav-time:not(:has(.ewnav-go[style*="flex"])){padding:8px 7px!important}',
      '.ewnav-time:has(.ewnav-go[style*="flex"]) .ewnav-tl{padding:8px 8px 8px 7px!important}',
      /* t917u: frameless high-contrast speedometer (no blurred plate) + razor-sharp speed-limit badge */
      '.ewnav-speedo{background:transparent!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;border:none!important;box-shadow:none!important;text-shadow:none!important}',
      /* t1005u: drop stacked per-button GPU backdrop-filter blurs over live WebGL canvas */
      '.rail button,.rail-hide,.ewnav-me,.lang-btn16,.sats23-pwr,.rail-home,.rail-visit,.rail-search,.rail-list,.rail-music,.rail-zoom,.rail-ruler,.rail-info,.ewnav-asheet .ewnav-btn,.ewnav-pincard .ewnav-btn{-webkit-backdrop-filter:none!important;backdrop-filter:none!important;background:rgba(12,18,30,.64)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.16),0 2px 6px rgba(0,0,0,.32)!important}',
      '.ewnav-card,.ewnav-time,.ewnav-pincard,.ewnav-asheet,.ewnav-pickbar{-webkit-backdrop-filter:blur(4px)!important;backdrop-filter:blur(4px)!important}',
      '.ewnav-speedo.over{animation:none!important;box-shadow:none!important;background:transparent!important}',
      '.ewnav-speedo .ewnav-sn{color:#ffffff!important;font-weight:800!important;text-shadow:-1.5px -1.5px 0 rgba(0,0,0,.95),1.5px -1.5px 0 rgba(0,0,0,.95),-1.5px 1.5px 0 rgba(0,0,0,.95),1.5px 1.5px 0 rgba(0,0,0,.95),0 3px 10px rgba(0,0,0,.96),0 0 16px rgba(0,0,0,.85)!important}',
      '.ewnav-speedo.over .ewnav-sn{animation:ewnavdialn .9s ease-in-out infinite!important;text-shadow:-1.5px -1.5px 0 rgba(0,0,0,.95),1.5px -1.5px 0 rgba(0,0,0,.95),-1.5px 1.5px 0 rgba(0,0,0,.95),1.5px 1.5px 0 rgba(0,0,0,.95),0 0 18px rgba(255,40,40,.85),0 3px 10px rgba(0,0,0,.96)!important}',
      '.ewnav-speedo .ewnav-su{color:#ffffff!important;font-size:13.5px!important;font-weight:700!important;letter-spacing:.25px!important;text-shadow:-1px -1px 0 rgba(0,0,0,.95),1px -1px 0 rgba(0,0,0,.95),-1px 1px 0 rgba(0,0,0,.95),1px 1px 0 rgba(0,0,0,.95),0 2px 7px rgba(0,0,0,.96)!important}',
      '.ewnav-speedo .ewnav-lim{width:50px!important;height:50px!important;box-sizing:border-box!important;background:#ffffff!important;border:5.5px solid #e11d24!important;box-shadow:0 0 0 2px #ffffff,0 3px 12px rgba(0,0,0,.82)!important;color:#000000!important;font:900 22px/39px "Arial Narrow","Roboto Condensed","Helvetica Neue",Arial,sans-serif!important;letter-spacing:-.5px!important;text-shadow:none!important;-webkit-font-smoothing:antialiased!important}',
      /* t1080u: compact route reversal */
      '.ewnav-panel .ewnav-ab{grid-template-columns:minmax(0,1fr) repeat(4,auto)!important;column-gap:4px!important}',
      '.ewnav-panel .ewnav-ab>.ewnav-reverse{grid-column:2!important;grid-row:1!important;align-self:start!important;justify-self:end!important;margin:0!important;color:#f8fafc}',
      '.ewnav-panel .ewnav-ab>.ewnav-addstop{grid-column:3!important}',
      '.ewnav-panel .ewnav-ab>.ewnav-mute{grid-column:4!important}',
      '.ewnav-panel .ewnav-ab>.ewnav-cancel{grid-column:5!important}',
      '.ewnav-panel .ewnav-ab>.ewnav-ib{width:31px!important;height:31px!important;flex:0 0 31px!important;box-sizing:border-box}',
      '.ewnav-panel .ewnav-ab.one-row{gap:5px!important}',
      '.ewnav-panel .ewnav-ab.one-row>.ewnav-reverse{align-self:center!important}',
      '@media (orientation:landscape) and (max-height:560px){.ewnav-panel .ewnav-ab{gap:5px!important}.ewnav-panel .ewnav-ab>.ewnav-ib{width:28px!important;height:28px!important;flex:0 0 28px!important}.ewnav-panel .ewnav-ab>.ewnav-reverse{align-self:center!important}}'
    ].join('');
    document.head.appendChild(s);
  }

  function buildUi() {
    css();
    var me = document.createElement('button');
    me.type = 'button';
    me.className = 'ewnav-me notr';
    me.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="12" r="3.2" fill="#ffffff"/><circle cx="12" cy="12" r="7" fill="none" stroke="#e8eef9" stroke-width="1.7"/><path d="M12 2.6v2.6M12 18.8v2.6M2.6 12h2.6M18.8 12h2.6" stroke="#e8eef9" stroke-width="1.7" stroke-linecap="round"/></svg>';
    me.addEventListener('click', function (e) { e.stopPropagation(); if (splashOn()) return; askLocate(); });
    document.body.appendChild(me);
    ui.me = me;

    var panel = document.createElement('div');
    panel.className = 'ewnav-panel notr';
    panel.innerHTML = '<div class="ewnav-card"><div class="ewnav-ab"><span class="ab"><i class="ia">A</i><b class="an"></b></span>' +
      '<svg class="to" viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M4 12h15M14 6.5l5.5 5.5-5.5 5.5" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
      '<span class="ab"><i class="ib">B</i><b class="bn"></b></span><span class="sp"></span>' +
      '<button type="button" class="ewnav-ib ewnav-reverse" aria-label="Развернуть маршрут"><svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><path d="M8 20V4m0 0L4 8m4-4 4 4M16 4v16m0 0-4-4m4 4 4-4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button><button type="button" class="ewnav-ib ewnav-addstop" aria-label="+"><svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button><button type="button" class="ewnav-ib ewnav-mute"></button><button type="button" class="ewnav-ib ewnav-cancel" aria-label="✕"><svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg></button></div>' +
      '<div class="ewnav-stops"></div></div><div class="ewnav-man"><div class="ewnav-mi"></div><div class="ewnav-md"></div><div class="ewnav-mt"></div></div><div class="ewnav-lanes" style="display:none"></div>';
    document.body.appendChild(panel);
    ui.panel = panel;
    ui.an = panel.querySelector('.an'); ui.bn = panel.querySelector('.bn');
    ui.man = panel.querySelector('.ewnav-man'); ui.mi = panel.querySelector('.ewnav-mi'); ui.md = panel.querySelector('.ewnav-md'); ui.mt = panel.querySelector('.ewnav-mt'); ui.lanes = panel.querySelector('.ewnav-lanes');
    ui.pCancel = panel.querySelector('.ewnav-cancel');
    ui.pCancel.addEventListener('click', function (e) { e.stopPropagation(); cancelRoute(); });
    // t753u: tap A in the header to change the starting point
    var aRow = panel.querySelector('.ewnav-ab>.ab');
    if (aRow) {
      aRow.classList.add('ewnav-arow');
      aRow.setAttribute('role', 'button');
      aRow.tabIndex = 0;
      aRow.addEventListener('click', function (e) { e.stopPropagation(); if (routeOn) openASheet(); });
    }
    ui.reverse = panel.querySelector('.ewnav-reverse');
    ui.reverse.addEventListener('click', function (e) { e.stopPropagation(); reverseRoute(); });
    ui.addStop = panel.querySelector('.ewnav-addstop');
    ui.addStop.addEventListener('click', function (e) { e.stopPropagation(); openStopSheet(); });
    ui.stops = panel.querySelector('.ewnav-stops');
    ui.mute = panel.querySelector('.ewnav-mute');
    ui.mute.addEventListener('click', toggleVoice);

    var tp = document.createElement('div');
    tp.className = 'ewnav-time notr';
    tp.innerHTML = '<div class="ewnav-alts"></div><div class="ewnav-tl"><div class="ewnav-cd" style="display:none"></div><div class="ewnav-tm"></div></div><button type="button" class="ewnav-go" style="display:none"></button><div class="ewnav-sum"></div>';
    document.body.appendChild(tp);
    ui.time = tp; ui.alts = tp.querySelector('.ewnav-alts'); ui.cd = tp.querySelector('.ewnav-cd'); ui.tm = tp.querySelector('.ewnav-tm'); ui.sum = tp.querySelector('.ewnav-sum'); ui.goBtn = tp.querySelector('.ewnav-go');
    ui.goBtn.addEventListener('click', function (e) { e.stopPropagation(); beginDrive(); });

    var al = document.createElement('div');
    al.className = 'ewnav-alert notr';
    al.innerHTML = '<img alt=""><div style="min-width:0"><div class="at"></div><div class="as"></div></div><div class="ad"></div>';
    document.body.appendChild(al);
    ui.alert = al; ui.aImg = al.querySelector('img'); ui.aT = al.querySelector('.at'); ui.aS = al.querySelector('.as'); ui.aD = al.querySelector('.ad');
    var gw = document.createElement('div'); gw.className = 'ewnav-gpswarn notr'; document.body.appendChild(gw); ui.gpsWarn = gw;

    var sp = document.createElement('div');
    sp.className = 'ewnav-speedo notr';
    sp.innerHTML = '<div class="ewnav-lim"></div><div class="ewnav-sv"><div class="ewnav-sn">0</div><div class="ewnav-su"></div></div>';
    document.body.appendChild(sp);
    ui.speedo = sp; ui.lim = sp.querySelector('.ewnav-lim'); ui.sn = sp.querySelector('.ewnav-sn'); ui.su = sp.querySelector('.ewnav-su');

    var pc = document.createElement('div');
    pc.className = 'ewnav-pincard notr';
    pc.innerHTML = '<div class="ewnav-pinrow"><div class="ewnav-pininfo"><div class="ewnav-pint"></div><div class="ewnav-pins"></div></div><div class="ewnav-pinbtns"><button type="button" class="ewnav-btn ewnav-pinstop" style="display:none"></button><button type="button" class="ewnav-btn ewnav-pinfrom"></button><button type="button" class="ewnav-btn ewnav-pinroute"></button></div><button type="button" class="ewnav-x" aria-label="✕"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" style="display:block"><path d="M5 5l14 14M19 5L5 19" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg></button></div>';
    document.body.appendChild(pc);
    ui.pinCard = pc;
    ui.pinTitle = pc.querySelector('.ewnav-pint');
    ui.pinSub = pc.querySelector('.ewnav-pins');
    ui.pinRoute = pc.querySelector('.ewnav-pinroute');
    ui.pinStop = pc.querySelector('.ewnav-pinstop');
    ui.pinStop.addEventListener('click', function () {
      var dd = pc._dest; if (!dd) return;
      closePinCard();
      addStop({ lat: dd.lat, lon: dd.lon, name: dd.name || '' });
    });
    ui.pinFrom = pc.querySelector('.ewnav-pinfrom');
    ui.pinFrom.addEventListener('click', function () {
      var dd = pc._dest; if (!dd) return;
      stopMapPick();
      closePinCard();
      setManualA({ lat: dd.lat, lon: dd.lon, name: '' });
    });
    ui.pinRoute.addEventListener('click', function () { if (pc._dest) startRoute(pc._dest); });
    pc.querySelector('.ewnav-x').addEventListener('click', closePinCard);
    placeMe();
    relabel();
  }

  /* t835u: «›» (.rail-hide) stays topmost in .rail-stack, with «Моє місце» (.ewnav-me) directly below it */
  var _railObs = null, _railTm = null, _placingMe = false;
  function schedulePlaceMe() {
    if (_railTm || _placingMe) return;
    _railTm = setTimeout(function () { _railTm = null; placeMe(); }, 80);
  }
  function placeMe() {
    if (!ui.me || _placingMe) return;
    _placingMe = true;
    try {
    var rail = document.querySelector('.rail');
    if (rail && !_railObs && typeof MutationObserver !== 'undefined') {
      try {
        _railObs = new MutationObserver(schedulePlaceMe);
        _railObs.observe(rail, { childList: true });
      } catch (e) {}
    }
    var hide = document.querySelector('.rail-hide');
    if (hide && hide.parentNode) {
      if (ui.me.previousElementSibling !== hide) {
        hide.insertAdjacentElement('afterend', ui.me);
      }
      ui.me.style.width = '';
      ui.me.style.height = '';
      ui.me.style.top = '';
      ui.me.style.left = '';
      ui.me.style.right = '';
      ui.me.style.bottom = '';
      ui.me.style.display = 'flex';
    } else {
      ui.me.style.display = 'none';
    }
    ui.me.classList.toggle('on', !!pos);
    ui.me.setAttribute('aria-label', t('me'));
    ui.me.title = t('me');
    } finally { _placingMe = false; }
  }

  function relabel() {
    if (ui.me) { ui.me.setAttribute('aria-label', t('me')); ui.me.title = t('me'); }
    if (routeOn) paintPanel();
    if (ui.pinCard && ui.pinCard.style.display === 'block') {
      ui.pinTitle.textContent = t('pin');
      ui.pinRoute.textContent = t('route');
      if (ui.pinFrom) ui.pinFrom.textContent = t('fromHere');
      if (ui.pinCard._dest && !ui.pinCard._dest._addrResolved) ui.pinCard._dest.name = t('pin');
    }
    document.querySelectorAll('.ewnav-route').forEach(function (b) { b.textContent = t('route'); });
    if (routeOn) { paintPanel(); paintSpeedo(); paintTime(); paintSummary(); }
    document.querySelectorAll('.ewnav-mic').forEach(function (b) { b.setAttribute('aria-label', t('mic')); b.title = t('mic'); });
    relabelA();
    if (ui.pinFrom) ui.pinFrom.textContent = t('fromHere');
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

  function tripsSheet(sheet) {
    return !!(sheet && sheet.querySelector('.ew-trips, .menu-totals, .world-vis, .uav-panel'));
  }

  function injectSheet() {
    var sheet = document.querySelector('.sheet23') || sheetEl();
    if (!sheet) return;
    if (tripsSheet(sheet)) {
      var stray = sheet.querySelector('.ewnav-route');
      if (stray) stray.remove();
      return;
    }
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
        if (row.getAttribute('data-local') === '1') {
          var la = +row.getAttribute('data-lat'), lo = +row.getAttribute('data-lon');
          if (isFinite(la) && isFinite(lo)) {
            closeSearchBox();
            startRoute({ lat: la, lon: lo, name: title.slice(0, 80) });
            return;
          }
        }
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

  /* ---------- t728u: voice input in the search box ---------- */
  var rec = null;
  function setInput(inp, v) {
    try {
      var d = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
      d.set.call(inp, v);
      inp.dispatchEvent(new Event('input', { bubbles: true }));
    } catch (e) { inp.value = v; }
  }
  function startMic(btn, inp) {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { btn.hidden = true; toast(t('micNo')); return; }
    if (rec) {
      var same = rec._input === inp;
      try { if (same) rec.stop(); else rec.abort(); } catch (e) {}
      if (same) return;
      if (rec && rec._button) { rec._button.classList.remove('on'); rec._button.setAttribute('aria-pressed', 'false'); }
      rec = null;
    }
    var got = false, current;
    try {
      current = new SR();
      rec = current;
      current._input = inp; current._button = btn;
      current.lang = LC(); current.interimResults = true; current.maxAlternatives = 1; current.continuous = false;
    } catch (e) { rec = null; toast(t('micNo')); return; }
    btn.classList.add('on'); btn.setAttribute('aria-pressed', 'true');
    function reset() {
      btn.classList.remove('on'); btn.setAttribute('aria-pressed', 'false');
      if (rec === current) rec = null;
    }
    current.onresult = function (e) {
      if (rec !== current) return;
      var s = '';
      for (var i = 0; i < e.results.length; i++) s += e.results[i][0].transcript;
      s = s.trim().replace(/[.!?]+$/, '');
      if (s) { got = true; setInput(inp, s); }
    };
    current.onerror = function (e) {
      if (rec !== current) return;
      var er = e && e.error;
      if (er === 'not-allowed' || er === 'service-not-allowed') toast(t('micDenied'));
      else if (er === 'no-speech') toast(t('micNone'));
      else if (er !== 'aborted') toast(t('micFail'));
      reset();
    };
    current.onend = function () {
      var active = rec === current;
      reset();
      if (active && got && document.contains(inp)) {
        inp.dispatchEvent(new Event('input', { bubbles: true }));
      }
    };
    try { current.start(); } catch (e) { reset(); toast(t('micFail')); }
  }
  function makeMic(inp) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'ewnav-mic notr';
    b.setAttribute('aria-label', t('mic')); b.title = t('mic');
    b.setAttribute('aria-pressed', 'false');
    b.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); startMic(b, inp); });
    b.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    return b;
  }
  function addInlineMic(wrap, inp) {
    if (!(window.SpeechRecognition || window.webkitSpeechRecognition)) return;
    if (wrap.querySelector('.ewnav-mic')) return;
    var b = makeMic(inp);
    b.classList.add('ewq-amic');
    wrap.appendChild(b);
  }
  function injectMic() {
    var supported = !!(window.SpeechRecognition || window.webkitSpeechRecognition);
    document.querySelectorAll('.ewnav-mic').forEach(function (b) { if (b.hidden !== !supported) b.hidden = !supported; });
    if (ui.aInp && supported) {
      var wrap = ui.aInp.parentNode;
      if (!wrap.classList.contains('ewq-awrap')) {
        var w = document.createElement('div');
        w.className = 'ewq-awrap';
        wrap.insertBefore(w, ui.aInp);
        w.appendChild(ui.aInp);
        wrap = w;
      }
      addInlineMic(wrap, ui.aInp);
    }
    var box = document.querySelector('.qs-box');
    if (!box || !supported) return;
    var inp = box.querySelector('input.srch-in') || box.querySelector('input');
    if (!inp || box.querySelector('.ewnav-mic')) return;
    var row = box.firstElementChild;
    if (!row) return;
    var b = makeMic(inp);
    var last = row.lastElementChild;
    if (last && last.tagName === 'BUTTON') row.insertBefore(b, last); else row.appendChild(b);
  }

  function attachQuick() {
    if (!window.__ewQuick) return;
    window.__ewQuick.attach({
      toast: toast,
      center: mapCenterA,
      position: function () { return pos && !denied ? pos : null; },
      sheet: function () { return ui.aSheet ? { el: ui.aSheet, input: ui.aInp, res: ui.aRes, mode: aSheetMode } : null; },
      pin: function () { return ui.pinCard || null; },
      closePin: closePinCard,
      addMic: addInlineMic,
      stopMic: function (inp) {
        if (rec && rec._input === inp) {
          var r = rec; rec = null;
          try { r.abort(); } catch (e) {}
          if (r._button) { r._button.classList.remove('on'); r._button.setAttribute('aria-pressed', 'false'); }
        }
      },
      choose: function (p, mode) {
        if (mode === 'main') {
          closeSearchBox();
          startRoute(p);
        } else {
          closeASheet();
          ++aSearchGen;
          if (mode === 'stop') { aSheetMode = 'a'; addStop(p); }
          else setManualA(p);
        }
      }
    });
    window.addEventListener('ew-streets-ready', function () {
      if (!ui.aSheet || ui.aSheet.style.display === 'none') return;
      var q = ui.aInp.value.trim();
      if (q.length >= 2) {
        var local = localMatches(q);
        if (local.length) renderARes(local);
      }
    });
  }

  function scan() {
    injectMic();
    if (window.__ewQuick) window.__ewQuick.refresh();
    paintDetour();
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
        if (mapPick) { stopMapPick(); setManualA({ lat: ll.lat, lon: ll.lng, name: '' }); return; }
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
    placeAPin();
    placeBPin();
   placeViaPins(); }

  function boot() {
    var m = window.__map;
    if (!m || !m.getContainer) return false;
    map = m;
    buildUi();
    attachQuick();
    ensureDot();
    bindLongPress();
    bindMapPick();
    bindFollow();
    m.on('move', onMapMove);
    m.on('resize', function () { onMapMove(); placeMe(); });
    m.on('styledata', function () {
      if (pos) { ensureAcc(); if (routeOn) accVis(false); }
      if (routeOn) { ensureRouteLayer(); renderSigns(); }
    });
    window.addEventListener('resize', function () { layoutHud(); if (routeOn && follow.started && !follow.paused) { follow.zoom = null; followCamera(true); } });
    var _scanTm = null;
    function scheduleScan() {
      if (_scanTm || document.hidden) return;
      _scanTm = setTimeout(function () { _scanTm = null; scan(); }, 180);
    }
    var mo = new MutationObserver(scheduleScan);
    mo.observe(document.body, { childList: true, subtree: true });
    window.addEventListener('ew-lang', relabel);
    window.addEventListener('resize', schedulePlaceMe);
    setInterval(function () { if (!document.hidden) { placeMe(); scan(); } }, 2000);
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
    setTimeout(restoreOfflineRoute, 900);
    setTimeout(function () {
      if (!pos || inOdesa(pos)) loadOdesa();
    }, 1500);
    return true;
  }

  window.__ewNav = {
    glideState: function () { return { active: !!glide.raf, init: glide.init, frames: glide.frames, animAlong: glide.animAlong, targetAlong: glide.targetAlong, lat: glide.animLat, lon: glide.animLon, snapped: glide.snapped, speedMs: glide.speedMs, heading: glide.hdg }; },
    gpsState: function () { return { pos: pos ? Object.assign({}, pos) : null, raw: gpsRaw ? Object.assign({}, gpsRaw) : null, velocity: gpsKalman ? { east: gpsKalman.ax[0].v, north: gpsKalman.ax[1].v } : null, rerouteAt: rerouteAt, routing: routing, offCount: offCount, fastOffCount: fastOffCount }; },
    roadState: function (lat, lon) { var p = lat != null ? { lat: lat, lon: lon } : pos; var n = p ? nearWays(p, 30, p.heading) : null; return { ready: odesa.ready, roads: odesa.data ? odesa.data.roads.length : 0, bumps: odesa.data ? odesa.data.nodes.filter(function (x) { return x.k === 'bump'; }).length : 0, limit: n && n.m ? wayLimit(n.m.w, n.m.fwd, n.urban) : null, distance: n && n.m ? n.m.d : null }; },
    spoofState: function () { return { active: spoof.active, hits: spoof.hits }; }, addStop: addStop, removeStop: removeStop, stops: function () { return viaStops.slice(); }, follow: function () { var c = null; try { c = map.project([pos.lon, pos.lat]); } catch (e) {} return { on: follow.on, paused: follow.paused, started: follow.started, zoom: map ? map.getZoom() : null, bearing: map ? map.getBearing() : null, carY: c ? c.y : null, h: window.innerHeight }; },
    routeCoords: function () { return routeCoords; },
    arrowData: function () { var ns = nextStep(); var sn = (routeOn && follow.started && pos) ? snapToRoute(pos) : null; var ch = (ui.car && ui.car._hdg != null && isFinite(ui.car._hdg)) ? ui.car._hdg : navHeading(sn, (pos && pos.heading != null && isFinite(pos.heading)) ? pos.heading : (nav ? segBrg(progI || 1) : null)); var ap = sn ? { lat: sn.lat, lon: sn.lon, heading: ch, speed: pos ? pos.speed : null } : (pos ? { lat: pos.lat, lon: pos.lon, heading: pos.heading, speed: pos.speed } : null); return { routeOn: routeOn, preview: preview, navStarted: !!follow.started, carHeading: ch, pos: ap, origin: originPt ? { lat: originPt.lat, lon: originPt.lon } : null, progM: progM, total: nav ? nav.total : 0, pointAt: nav ? pointAt : null, nextStep: ns ? { along: ns.along, type: ns.type, mod: ns.mod, loc: nav ? pointAt(ns.along) : null } : null }; },
    preview: function () { return { preview: preview, aAuto: aAuto, aCenter: aCenter, manualA: manualA, origin: originPt, dest: dest, aName: aName, mapPick: mapPick, denied: denied, hasPos: !!pos }; },
    setA: setManualA,
    reverseRoute: reverseRoute,
    pauseForGesture: followUserMove,
    state: function () { return { routeOn: routeOn, progM: progM, limit: limitNow, speed: speedKmh, items: items.length, list: items.map(function (i) { return [i.kind, Math.round(i.along), i.v || 0]; }), remain: remainSec, total: nav ? nav.total : 0, voice: voiceOn }; },
    signURL: iconURL,
    lanes: function () { return nav ? nav.steps.filter(function (x) { return x.lanes; }).map(function (x) { return [Math.round(x.along), x.type, x.mod, x.lanes]; }) : []; },
    chatState: function () { return { lastAt: chat.lastAt, navAt: chat.navAt, last: chat.last, curChat: !!EA.curChat, playing: EA.playing, bag: (eveBags['ru:chat'] && eveBags['ru:chat'].b) ? eveBags['ru:chat'].b.length : null, quiet: chatQuiet() }; },
    chatNow: function () { chat.lastAt = 1; chat.navAt = 0; chat.nextGap = 1; chatTick(); }, /* t768u: test hook */
    routeTo: startRoute,
    cancel: cancelRoute,
    locate: askLocate
  };

  var tries = 0;
  var tm = setInterval(function () { if (boot() || ++tries > 240) clearInterval(tm); }, 400);
})();
