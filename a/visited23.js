/* World statistics: visited countries, cities, seas, and oceans. Catalog and polygons load on demand. */
(function () {
  var KEY = "ew_visit_v1";
  var VER = "t1231u";
  var catalog = null;
  var catalogP = null;
  var geoP = null;
  var countriesGJ = null;
  var marineGJ = null;
  var saveOk = true;
  var viewOpen = false;
  var tab = "summary";
  var query = "";
  var waterPick = null;
  var mapHooked = null;

  var T = {
    ru: {
      chip: "Статистика мира", open: "Статистика мира", close: "Закрыть",
      summary: "Сводка", countries: "Страны", cities: "Города", seas: "Моря", oceans: "Океаны",
      of: "из", visited: "Посещено", mark: "Отметить посещённым", unmark: "Убрать отметку",
      marked: "Посещено", search: "Поиск", addCity: "Добавить другой город",
      add: "Добавить", extra: "Другие города, не входят в процент",
      export: "Экспорт", import: "Импорт", copy: "Скопировать", copied: "Скопировано",
      paste: "Вставьте текст экспорта", apply: "Загрузить", download: "Скачать файл",
      saveFail: "Не удалось сохранить список в этом браузере.",
      empty: "Пока ничего не отмечено.",
      overall: "Всего", note: "Процент считается только по спискам приложения."
    },
    uk: {
      chip: "Статистика світу", open: "Статистика світу", close: "Закрити",
      summary: "Зведення", countries: "Країни", cities: "Міста", seas: "Моря", oceans: "Океани",
      of: "з", visited: "Відвідано", mark: "Позначити відвіданим", unmark: "Прибрати позначку",
      marked: "Відвідано", search: "Пошук", addCity: "Додати інше місто",
      add: "Додати", extra: "Інші міста, не входять у відсоток",
      export: "Експорт", import: "Імпорт", copy: "Скопіювати", copied: "Скопійовано",
      paste: "Вставте текст експорту", apply: "Завантажити", download: "Завантажити файл",
      saveFail: "Не вдалося зберегти список у цьому браузері.",
      empty: "Поки нічого не позначено.",
      overall: "Разом", note: "Відсоток рахується лише за списками застосунку."
    },
    en: {
      chip: "World statistics", open: "World statistics", close: "Close",
      summary: "Summary", countries: "Countries", cities: "Cities", seas: "Seas", oceans: "Oceans",
      of: "of", visited: "Visited", mark: "Mark as visited", unmark: "Remove visit",
      marked: "Visited", search: "Search", addCity: "Add another city",
      add: "Add", extra: "Other cities, not counted in the percent",
      export: "Export", import: "Import", copy: "Copy", copied: "Copied",
      paste: "Paste the export text", apply: "Load", download: "Download file",
      saveFail: "Could not save the list in this browser.",
      empty: "Nothing marked yet.",
      overall: "Overall", note: "The percent uses only the app lists."
    }
  };

  function lang() {
    var l = "ru";
    try { l = (window.__ewLang && window.__ewLang()) || document.documentElement.getAttribute("data-lg") || localStorage.getItem("ew_lang") || "ru"; } catch (e) {}
    return l === "uk" || l === "en" ? l : "ru";
  }
  function t(k) { return T[lang()][k]; }
  function nm(item) { return item ? (item[lang()] || item.ru || item.en || item.id) : ""; }

  function blank() {
    return { v: 1, countries: [], cities: [], seas: [], oceans: [], extraCities: [] };
  }
  function uniq(list) {
    var out = [], seen = {};
    (list || []).forEach(function (id) {
      id = String(id || "");
      if (!id || seen[id]) return;
      seen[id] = 1;
      out.push(id);
    });
    return out;
  }
  function clean(raw) {
    var s = blank();
    if (!raw || typeof raw !== "object") return s;
    s.countries = uniq(raw.countries);
    s.cities = uniq(raw.cities);
    s.seas = uniq(raw.seas);
    s.oceans = uniq(raw.oceans);
    s.extraCities = [];
    (raw.extraCities || []).forEach(function (c) {
      if (!c) return;
      var name = String(c.name || c).trim();
      if (!name) return;
      s.extraCities.push({ id: String(c.id || ("x" + name.toLowerCase())), name: name.slice(0, 80) });
    });
    return s;
  }
  function load() {
    try { return clean(JSON.parse(localStorage.getItem(KEY) || "null")); } catch (e) { return blank(); }
  }
  var state = load();
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      saveOk = true;
    } catch (e) { saveOk = false; }
  }

  function has(kind, id) { return state[kind].indexOf(id) >= 0; }
  function toggle(kind, id) {
    if (!id) return;
    var i = state[kind].indexOf(id);
    if (i >= 0) state[kind].splice(i, 1);
    else state[kind].push(id);
    save();
    paint();
    ensureGeo().then(draw).catch(function () {});
  }

  function loadCatalog() {
    if (catalog) return Promise.resolve(catalog);
    if (catalogP) return catalogP;
    catalogP = fetch("a/visited/catalog.json?v=" + VER).then(function (r) {
      if (!r.ok) throw new Error("catalog");
      return r.json();
    }).then(function (d) { catalog = d; return d; }).catch(function (e) { catalogP = null; throw e; });
    return catalogP;
  }
  function ensureGeo() {
    if (countriesGJ && marineGJ) return Promise.resolve();
    if (geoP) return geoP;
    geoP = Promise.all([
      fetch("a/visited/countries.geojson?v=" + VER).then(function (r) { if (!r.ok) throw new Error("countries"); return r.json(); }),
      fetch("a/visited/marine.geojson?v=" + VER).then(function (r) { if (!r.ok) throw new Error("marine"); return r.json(); })
    ]).then(function (pair) {
      countriesGJ = pair[0];
      marineGJ = pair[1];
    }).catch(function (e) { geoP = null; throw e; });
    return geoP;
  }

  function pct(n, total) { return total ? Math.round(100 * n / total) : 0; }
  function pctLabel(n, total) {
    var p = pct(n, total);
    if (n > 0 && p === 0) return "<1%";
    return p + "%";
  }
  function line(n, total) { return n + " " + t("of") + " " + total + " — " + pctLabel(n, total); }
  function counts() {
    var tot = catalog ? catalog.totals : { countries: 0, cities: 0, seas: 0, oceans: 0 };
    var c = {
      countries: state.countries.filter(function (id) { return !catalog || catalog.countries.some(function (x) { return x.id === id; }); }).length,
      cities: state.cities.filter(function (id) { return !catalog || catalog.cities.some(function (x) { return x.id === id; }); }).length,
      seas: state.seas.filter(function (id) { return !catalog || catalog.seas.some(function (x) { return x.id === id; }); }).length,
      oceans: state.oceans.filter(function (id) { return !catalog || catalog.oceans.some(function (x) { return x.id === id; }); }).length
    };
    c.visited = c.countries + c.cities + c.seas + c.oceans;
    c.total = tot.countries + tot.cities + tot.seas + tot.oceans;
    c.totals = tot;
    return c;
  }

  function findByName(list, text) {
    var q = String(text || "").replace(/\s+/g, " ").trim().toLowerCase();
    if (!q) return null;
    for (var i = 0; i < list.length; i++) {
      var it = list[i];
      if ([it.ru, it.uk, it.en, it.id].some(function (n) { return String(n || "").toLowerCase() === q; })) return it;
    }
    return null;
  }

  function cardRoot(el) {
    var n = el;
    for (var i = 0; i < 8 && n; i++) {
      if (n.classList && (n.classList.contains("sheet23") || n.classList.contains("ew-sea-card"))) return n;
      n = n.parentElement;
    }
    return el && el.parentElement;
  }

  function ensureBtn(anchor, kind, id) {
    if (!anchor || !id) return;
    var host = anchor.parentElement;
    if (!host) return;
    var btn = host.querySelector(':scope > .ew-visit-mark[data-kind="' + kind + '"]');
    if (!btn) {
      btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ew-visit-mark notr";
      btn.setAttribute("data-kind", kind);
      anchor.insertAdjacentElement("afterend", btn);
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        toggle(btn.getAttribute("data-kind"), btn.getAttribute("data-id"));
      });
    }
    btn.setAttribute("data-id", id);
    var on = has(kind, id);
    var label = on ? t("unmark") : t("mark");
    if (btn.textContent !== label) btn.textContent = label;
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    btn.classList.toggle("is-on", on);
  }

  function scanCards() {
    if (!catalog) return;
    var seaTitle = document.querySelector(".ew-sea-title");
    if (seaTitle) {
      var sea = findByName(catalog.seas, seaTitle.textContent);
      if (sea) ensureBtn(seaTitle, "seas", sea.id);
    }
    var heads = document.querySelectorAll(".cn-head");
    for (var i = 0; i < heads.length; i++) {
      var head = heads[i];
      var root = cardRoot(head);
      var blob = ((root && root.innerText) || "").slice(0, 40).toLowerCase();
      if (!/стран|країн|country/.test(blob) && !/стран|країн|country/.test(((head.previousElementSibling && head.previousElementSibling.textContent) || "").toLowerCase())) continue;
      var country = findByName(catalog.countries, head.textContent);
      if (country) ensureBtn(head, "countries", country.id);
    }
    var titleNodes = document.querySelectorAll("div");
    var cityHit = null;
    var cityTitle = null;
    for (var n = 0; n < titleNodes.length && !cityHit; n++) {
      var node = titleNodes[n];
      if (node.children.length) continue;
      var tx = (node.textContent || "").trim();
      if (!tx || tx.length > 48) continue;
      var near = "";
      var walk = node.parentElement;
      for (var up = 0; up < 4 && walk; up++) {
        near += "\n" + (walk.innerText || "").slice(0, 160);
        walk = walk.parentElement;
      }
      if (!/(^|\n)\s*(столица|город|capital|city|місто|столиця)(\s|·|$)/i.test(near)) continue;
      if (node.closest(".cn-head") || node.closest(".ew-sea-card")) continue;
      for (var c = 0; c < catalog.cities.length; c++) {
        var item = catalog.cities[c];
        if (tx === item.ru || tx === item.uk || tx === item.en) { cityHit = item; cityTitle = node; break; }
      }
      if (!cityHit && tx.length < 40 && parseFloat(node.style.fontSize || "0") >= 22) {
        cityTitle = node;
        ensureExtraBtn(node, tx);
      }
    }
    if (cityHit && cityTitle) ensureBtn(cityTitle, "cities", cityHit.id);
  }

  function extraId(name) { return "x:" + name.toLowerCase(); }
  function extraOn(name) {
    var id = extraId(name);
    return state.extraCities.some(function (c) { return c.id === id; });
  }
  function toggleExtra(name) {
    var id = extraId(name);
    var i = state.extraCities.findIndex(function (c) { return c.id === id; });
    if (i >= 0) state.extraCities.splice(i, 1);
    else state.extraCities.push({ id: id, name: name });
    save();
    paint();
  }
  function ensureExtraBtn(anchor, name) {
    var host = anchor.parentElement;
    if (!host) return;
    var btn = host.querySelector(":scope > .ew-visit-mark[data-kind='extra']");
    if (!btn) {
      btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ew-visit-mark notr";
      btn.setAttribute("data-kind", "extra");
      anchor.insertAdjacentElement("afterend", btn);
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        toggleExtra(btn.getAttribute("data-name"));
      });
    }
    btn.setAttribute("data-name", name);
    var on = extraOn(name);
    var label = on ? t("unmark") : t("mark");
    if (btn.textContent !== label) btn.textContent = label;
    btn.classList.toggle("is-on", on);
  }

  function pointInRing(lng, lat, ring) {
    var inside = false;
    for (var i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      var xi = ring[i][0], yi = ring[i][1], xj = ring[j][0], yj = ring[j][1];
      var hit = ((yi > lat) !== (yj > lat)) && (lng < (xj - xi) * (lat - yi) / ((yj - yi) || 1e-12) + xi);
      if (hit) inside = !inside;
    }
    return inside;
  }
  function pointInGeom(lng, lat, geom) {
    if (!geom) return false;
    var polys = geom.type === "Polygon" ? [geom.coordinates] : geom.type === "MultiPolygon" ? geom.coordinates : [];
    for (var p = 0; p < polys.length; p++) {
      var rings = polys[p];
      if (!rings || !rings.length || !pointInRing(lng, lat, rings[0])) continue;
      var hole = false;
      for (var h = 1; h < rings.length; h++) if (pointInRing(lng, lat, rings[h])) hole = true;
      if (!hole) return true;
    }
    return false;
  }
  function hitMarine(lng, lat) {
    if (!marineGJ) return null;
    var sea = null, ocean = null;
    marineGJ.features.forEach(function (f) {
      if (!pointInGeom(lng, lat, f.geometry)) return;
      if (f.properties.kind === "sea" && !sea) sea = f.properties.id;
      if (f.properties.kind === "ocean" && !ocean) ocean = f.properties.id;
    });
    if (sea) return { kind: "seas", id: sea };
    if (ocean) return { kind: "oceans", id: ocean };
    return null;
  }
  function hitCountry(lng, lat) {
    if (!countriesGJ) return false;
    for (var i = 0; i < countriesGJ.features.length; i++) {
      if (pointInGeom(lng, lat, countriesGJ.features[i].geometry)) return true;
    }
    return false;
  }

  function beforeId(map) {
    try {
      var layers = map.getStyle().layers || [];
      for (var i = 0; i < layers.length; i++) if (layers[i].type === "symbol") return layers[i].id;
    } catch (e) {}
    return undefined;
  }
  function draw() {
    var map = window.__map;
    if (!map || !countriesGJ || !marineGJ) return;
    try {
      if (!map.isStyleLoaded || !map.isStyleLoaded()) return;
      var before = beforeId(map);
      if (!map.getSource("ew-visit-countries")) map.addSource("ew-visit-countries", { type: "geojson", data: countriesGJ });
      if (!map.getSource("ew-visit-marine")) map.addSource("ew-visit-marine", { type: "geojson", data: marineGJ });
      if (!map.getSource("ew-visit-cities")) map.addSource("ew-visit-cities", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      if (!map.getLayer("ew-visit-ocean-fill")) map.addLayer({ id: "ew-visit-ocean-fill", type: "fill", source: "ew-visit-marine", paint: { "fill-color": "#38bdf8", "fill-opacity": 0.16 } }, before);
      if (!map.getLayer("ew-visit-sea-fill")) map.addLayer({ id: "ew-visit-sea-fill", type: "fill", source: "ew-visit-marine", paint: { "fill-color": "#2dd4bf", "fill-opacity": 0.22 } }, before);
      if (!map.getLayer("ew-visit-country-fill")) map.addLayer({ id: "ew-visit-country-fill", type: "fill", source: "ew-visit-countries", paint: { "fill-color": "#5eead4", "fill-opacity": 0.28 } }, before);
      if (!map.getLayer("ew-visit-country-line")) map.addLayer({ id: "ew-visit-country-line", type: "line", source: "ew-visit-countries", paint: { "line-color": "#99f6e4", "line-width": 1.2, "line-opacity": 0.9 } }, before);
      if (!map.getLayer("ew-visit-city")) map.addLayer({ id: "ew-visit-city", type: "circle", source: "ew-visit-cities", paint: { "circle-radius": 5, "circle-color": "#f0fdfa", "circle-stroke-color": "#0f766e", "circle-stroke-width": 2 } }, before);
      var none = ["==", ["get", "id"], ""];
      map.setFilter("ew-visit-country-fill", state.countries.length ? ["in", ["get", "id"], ["literal", state.countries]] : none);
      map.setFilter("ew-visit-country-line", state.countries.length ? ["in", ["get", "id"], ["literal", state.countries]] : none);
      map.setFilter("ew-visit-sea-fill", ["all", ["==", ["get", "kind"], "sea"], state.seas.length ? ["in", ["get", "id"], ["literal", state.seas]] : none]);
      map.setFilter("ew-visit-ocean-fill", ["all", ["==", ["get", "kind"], "ocean"], state.oceans.length ? ["in", ["get", "id"], ["literal", state.oceans]] : none]);
      var feats = [];
      if (catalog) catalog.cities.forEach(function (c) {
        if (has("cities", c.id)) feats.push({ type: "Feature", properties: { id: c.id }, geometry: { type: "Point", coordinates: [c.lon, c.lat] } });
      });
      map.getSource("ew-visit-cities").setData({ type: "FeatureCollection", features: feats });
    } catch (e) {}
  }

  function hookMap() {
    var map = window.__map;
    if (!map || mapHooked === map) return;
    mapHooked = map;
    map.on("styledata", function () { if (countriesGJ) draw(); });
    map.on("click", function (ev) {
      var lng = ev.lngLat.lng, lat = ev.lngLat.lat;
      setTimeout(function () {
        if (document.querySelector(".sheet23") || document.querySelector(".ew-sea-card") || document.querySelector(".cn-head")) {
          waterPick = null;
          paintWater();
          return;
        }
        loadCatalog().then(ensureGeo).then(function () {
          if (hitCountry(lng, lat)) { waterPick = null; paintWater(); return; }
          waterPick = hitMarine(lng, lat);
          paintWater();
        }).catch(function () {});
      }, 420);
    });
  }

  function paintWater() {
    var bar = document.getElementById("ew-visit-water");
    if (!waterPick || !catalog || viewOpen) {
      if (bar) bar.remove();
      return;
    }
    var list = waterPick.kind === "seas" ? catalog.seas : catalog.oceans;
    var item = list.filter(function (x) { return x.id === waterPick.id; })[0];
    if (!item) return;
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "ew-visit-water";
      bar.className = "ew-visit-water notr";
      document.body.appendChild(bar);
    }
    var on = has(waterPick.kind, waterPick.id);
    bar.innerHTML = "";
    var name = document.createElement("div");
    name.className = "ew-visit-water-name";
    name.textContent = nm(item);
    var btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = on ? t("unmark") : t("mark");
    btn.onclick = function () { toggle(waterPick.kind, waterPick.id); paintWater(); };
    bar.appendChild(name);
    bar.appendChild(btn);
  }

  function ensureChip() {
    if (document.querySelector(".sp-root")) {
      var old = document.getElementById("ew-visit-chip");
      if (old) old.remove();
      return;
    }
    var chip = document.getElementById("ew-visit-chip");
    if (!chip) {
      chip = document.createElement("button");
      chip.id = "ew-visit-chip";
      chip.type = "button";
      chip.className = "ew-visit-chip notr";
      chip.addEventListener("click", function () { openView(); });
      document.body.appendChild(chip);
    }
    var c = counts();
    var label = catalog ? pctLabel(c.visited, c.total) : "·";
    if (chip.textContent !== label) chip.textContent = label;
    chip.setAttribute("aria-label", t("chip"));
    chip.setAttribute("title", t("chip"));
  }

  function openView() {
    viewOpen = true;
    waterPick = null;
    paintWater();
    loadCatalog().then(function () {
      paintView();
      return ensureGeo();
    }).then(draw).catch(function () { paintView(); });
    paintView();
  }
  function closeView() {
    viewOpen = false;
    var el = document.getElementById("ew-visit-view");
    if (el) el.remove();
  }

  function exportText() { return JSON.stringify(state); }
  function applyImport(text) {
    var parsed = JSON.parse(text);
    var next = clean(parsed);
    ["countries", "cities", "seas", "oceans"].forEach(function (k) {
      next[k].forEach(function (id) { if (state[k].indexOf(id) < 0) state[k].push(id); });
    });
    next.extraCities.forEach(function (c) {
      if (!state.extraCities.some(function (x) { return x.id === c.id; })) state.extraCities.push(c);
    });
    save();
    paint();
    ensureGeo().then(draw).catch(function () {});
  }

  function paintView() {
    if (!viewOpen) return;
    var root = document.getElementById("ew-visit-view");
    if (!root) {
      root = document.createElement("div");
      root.id = "ew-visit-view";
      root.className = "ew-visit-view notr";
      document.body.appendChild(root);
    }
    var c = counts();
    root.innerHTML = "";
    var head = document.createElement("div");
    head.className = "ew-visit-head";
    var title = document.createElement("div");
    title.className = "ew-visit-title";
    title.textContent = t("open");
    var close = document.createElement("button");
    close.type = "button";
    close.className = "ew-visit-close";
    close.textContent = t("close");
    close.onclick = closeView;
    head.appendChild(title);
    head.appendChild(close);
    root.appendChild(head);

    var tabs = document.createElement("div");
    tabs.className = "ew-visit-tabs";
    ["summary", "countries", "cities", "seas", "oceans"].forEach(function (id) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = t(id);
      b.className = tab === id ? "is-on" : "";
      b.onclick = function () { tab = id; query = ""; paintView(); };
      tabs.appendChild(b);
    });
    root.appendChild(tabs);

    var body = document.createElement("div");
    body.className = "ew-visit-body";
    if (!catalog) {
      body.textContent = "…";
      root.appendChild(body);
      return;
    }
    if (tab === "summary") {
      [["countries", c.countries, c.totals.countries], ["cities", c.cities, c.totals.cities], ["seas", c.seas, c.totals.seas], ["oceans", c.oceans, c.totals.oceans], ["overall", c.visited, c.total]].forEach(function (row) {
        var card = document.createElement("button");
        card.type = "button";
        card.className = "ew-visit-sum";
        card.onclick = function () { if (row[0] !== "overall") { tab = row[0]; paintView(); } };
        var k = document.createElement("div");
        k.className = "ew-visit-sum-k";
        k.textContent = t(row[0] === "overall" ? "overall" : row[0]);
        var v = document.createElement("div");
        v.className = "ew-visit-sum-v";
        v.textContent = line(row[1], row[2]);
        card.appendChild(k);
        card.appendChild(v);
        body.appendChild(card);
      });
      var note = document.createElement("p");
      note.className = "ew-visit-note";
      note.textContent = t("note");
      body.appendChild(note);
      if (!saveOk) {
        var warn = document.createElement("p");
        warn.className = "ew-visit-note";
        warn.textContent = t("saveFail");
        body.appendChild(warn);
      }
      var tools = document.createElement("div");
      tools.className = "ew-visit-tools";
      var area = document.createElement("textarea");
      area.className = "ew-visit-io";
      area.placeholder = t("paste");
      var copy = document.createElement("button");
      copy.type = "button";
      copy.textContent = t("copy");
      copy.onclick = function () {
        area.value = exportText();
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(area.value).catch(function () {});
        copy.textContent = t("copied");
      };
      var dl = document.createElement("button");
      dl.type = "button";
      dl.textContent = t("download");
      dl.onclick = function () {
        var blob = new Blob([exportText()], { type: "application/json" });
        var a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "eklektik-visits.json";
        a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
      };
      var apply = document.createElement("button");
      apply.type = "button";
      apply.textContent = t("apply");
      apply.onclick = function () {
        try { applyImport(area.value); paintView(); } catch (e) { area.value = ""; }
      };
      var file = document.createElement("input");
      file.type = "file";
      file.accept = "application/json,text/plain";
      file.onchange = function () {
        var f = file.files && file.files[0];
        if (!f) return;
        f.text().then(function (txt) { area.value = txt; }).catch(function () {});
      };
      tools.appendChild(copy);
      tools.appendChild(dl);
      tools.appendChild(apply);
      tools.appendChild(file);
      body.appendChild(area);
      body.appendChild(tools);
    } else {
      var search = document.createElement("input");
      search.className = "ew-visit-search";
      search.placeholder = t("search");
      search.value = query;
      search.oninput = function () { query = search.value; paintView(); search = null; };
      body.appendChild(search);
      var list = catalog[tab] || [];
      var q = query.trim().toLowerCase();
      var shown = 0;
      list.forEach(function (item) {
        var label = nm(item);
        if (q && label.toLowerCase().indexOf(q) < 0 && String(item.en).toLowerCase().indexOf(q) < 0 && String(item.ru).toLowerCase().indexOf(q) < 0) return;
        shown++;
        var row = document.createElement("button");
        row.type = "button";
        row.className = "ew-visit-row" + (has(tab, item.id) ? " is-on" : "");
        row.textContent = label;
        row.onclick = function () { toggle(tab, item.id); paintView(); };
        body.appendChild(row);
      });
      if (!shown) {
        var empty = document.createElement("p");
        empty.className = "ew-visit-note";
        empty.textContent = t("empty");
        body.appendChild(empty);
      }
      if (tab === "cities") {
        var extraBox = document.createElement("div");
        extraBox.className = "ew-visit-extra";
        var lab = document.createElement("div");
        lab.textContent = t("addCity");
        var inp = document.createElement("input");
        inp.className = "ew-visit-search";
        var add = document.createElement("button");
        add.type = "button";
        add.textContent = t("add");
        add.onclick = function () {
          var name = inp.value.trim();
          if (!name) return;
          var known = findByName(catalog.cities, name);
          if (known) { if (!has("cities", known.id)) toggle("cities", known.id); }
          else if (!extraOn(name)) toggleExtra(name);
          paintView();
        };
        extraBox.appendChild(lab);
        extraBox.appendChild(inp);
        extraBox.appendChild(add);
        var cap = document.createElement("p");
        cap.className = "ew-visit-note";
        cap.textContent = t("extra");
        extraBox.appendChild(cap);
        state.extraCities.forEach(function (city) {
          var row = document.createElement("button");
          row.type = "button";
          row.className = "ew-visit-row is-on";
          row.textContent = city.name;
          row.onclick = function () { toggleExtra(city.name); paintView(); };
          extraBox.appendChild(row);
        });
        body.appendChild(extraBox);
      }
      setTimeout(function () {
        var s = root.querySelector(".ew-visit-search");
        if (s && document.activeElement !== s && query) { s.focus(); s.setSelectionRange(s.value.length, s.value.length); }
      }, 0);
    }
    root.appendChild(body);
  }

  function paint() {
    ensureChip();
    scanCards();
    if (viewOpen) paintView();
    paintWater();
    document.querySelectorAll(".ew-visit-mark").forEach(function (btn) {
      var kind = btn.getAttribute("data-kind");
      if (kind === "extra") {
        var on = extraOn(btn.getAttribute("data-name") || "");
        btn.textContent = on ? t("unmark") : t("mark");
        btn.classList.toggle("is-on", on);
      } else if (kind) {
        var on2 = has(kind, btn.getAttribute("data-id"));
        btn.textContent = on2 ? t("unmark") : t("mark");
        btn.classList.toggle("is-on", on2);
      }
    });
  }

  var css = document.createElement("style");
  css.id = "ew-visit-css";
  css.textContent =
    ".ew-visit-chip{position:fixed;z-index:40;left:calc(56px + env(safe-area-inset-left,0px));bottom:calc(46px + env(safe-area-inset-bottom,0px));min-width:52px;height:38px;padding:0 10px;border-radius:12px;border:1px solid rgba(255,255,255,.16);color:#ecfeff;background:rgba(12,18,30,.72);box-shadow:inset 0 1px 0 rgba(255,255,255,.16),0 2px 6px rgba(0,0,0,.32);font:700 13px/38px -apple-system,BlinkMacSystemFont,sans-serif;letter-spacing:.02em}" +
    ".ew-visit-mark{display:inline-flex;align-items:center;margin:8px 0 4px;min-height:36px;padding:0 12px;border-radius:10px;border:1px solid rgba(94,234,212,.35);background:rgba(45,212,191,.12);color:#ccfbf1;font:650 13px/1.2 inherit}" +
    ".ew-visit-mark.is-on{background:#0f766e;color:#fff;border-color:#5eead4}" +
    ".ew-visit-water{position:fixed;z-index:41;left:calc(10px + env(safe-area-inset-left,0px));right:calc(58px + env(safe-area-inset-right,0px));bottom:calc(94px + env(safe-area-inset-bottom,0px));display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-radius:12px;background:rgba(8,14,32,.92);color:#e8f0ff;box-shadow:0 8px 20px rgba(0,0,0,.35)}" +
    ".ew-visit-water button{min-height:36px;padding:0 10px;border-radius:10px;border:0;background:#0f766e;color:#fff;font:650 13px inherit}" +
    ".ew-visit-view{position:fixed;inset:0;z-index:80;background:#050a18;color:#e8f0ff;display:flex;flex-direction:column;font-family:-apple-system,BlinkMacSystemFont,sans-serif}" +
    ".ew-visit-head{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:calc(12px + env(safe-area-inset-top,0px)) calc(14px + env(safe-area-inset-right,0px)) 10px calc(14px + env(safe-area-inset-left,0px))}" +
    ".ew-visit-title{font-size:20px;font-weight:750}" +
    ".ew-visit-close,.ew-visit-tabs button,.ew-visit-tools button,.ew-visit-extra button{min-height:36px;padding:0 10px;border-radius:10px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06);color:#e8f0ff;font:650 13px inherit}" +
    ".ew-visit-tabs{display:flex;gap:6px;overflow:auto;padding:0 12px 8px}" +
    ".ew-visit-tabs button.is-on{background:#0f766e;border-color:#5eead4}" +
    ".ew-visit-body{flex:1;overflow:auto;padding:0 12px calc(16px + env(safe-area-inset-bottom,0px))}" +
    ".ew-visit-sum{display:block;width:100%;text-align:left;margin:0 0 8px;padding:12px;border-radius:12px;border:1px solid rgba(94,234,212,.22);background:rgba(45,212,191,.08);color:inherit}" +
    ".ew-visit-sum-k{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#99f6e4}" +
    ".ew-visit-sum-v{margin-top:4px;font-size:20px;font-weight:750}" +
    ".ew-visit-note{color:#a3b3cf;font-size:13px;line-height:1.4}" +
    ".ew-visit-search,.ew-visit-io{width:100%;box-sizing:border-box;margin:0 0 8px;min-height:40px;border-radius:10px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.05);color:#fff;padding:8px 10px;font:15px inherit}" +
    ".ew-visit-io{min-height:88px}" +
    ".ew-visit-row{display:block;width:100%;text-align:left;margin:0;padding:11px 8px;border:0;border-bottom:1px solid rgba(255,255,255,.08);background:transparent;color:#e8f0ff;font:600 15px inherit}" +
    ".ew-visit-row.is-on{color:#99f6e4}" +
    ".ew-visit-tools,.ew-visit-extra{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}" +
    ".ew-visit-extra{display:block}";
  document.head.appendChild(css);

  window.__ewVisit = {
    state: function () { return JSON.parse(JSON.stringify(state)); },
    counts: counts,
    toggle: toggle,
    open: openView
  };

  var boot = setInterval(function () {
    hookMap();
    if (window.__map) {
      loadCatalog().then(function () {
        paint();
        if (state.countries.length || state.seas.length || state.oceans.length || state.cities.length) ensureGeo().then(draw).catch(function () {});
      }).catch(function () {});
    } else paint();
  }, 700);
  window.addEventListener("ew-lang", paint);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && viewOpen) closeView(); });
  var mo = new MutationObserver(function () { if (catalog) scanCards(); ensureChip(); });
  mo.observe(document.documentElement, { childList: true, subtree: true });
  paint();
})();
