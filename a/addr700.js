/* t700u: Ukraine street + house-number search inside the existing quick-search box. */
(function () {
  if (window.__ewAddr700) return;
  window.__ewAddr700 = true;

  var DEBOUNCE = 1000;
  var state = { q: "", items: [], busy: false, err: "", offline: false, seq: 0 };
  var timer = 0;
  var abort = null;
  var marker = null;
  var panel = null;

  function lang() {
    var l = "";
    try { l = localStorage.getItem("ew_lang") || ""; } catch (e) {}
    if (l !== "uk" && l !== "en" && l !== "ru") {
      l = (document.documentElement.lang || "ru").slice(0, 2);
    }
    if (l === "ua") l = "uk";
    return l === "uk" || l === "en" ? l : "ru";
  }

  var T = {
    group: { uk: "Адреси", ru: "Адреса", en: "Addresses" },
    busy: { uk: "Шукаємо адреси…", ru: "Ищем адреса…", en: "Searching addresses…" },
    coord: { uk: "Точка за координатами", ru: "Точка по координатам", en: "Coordinates" },
    none: { uk: "Не знайдено", ru: "Не найдено", en: "Not found" },
    off: { uk: "Немає з’єднання. Перевірте інтернет.", ru: "Нет соединения. Проверьте интернет.", en: "No connection. Check the internet." }
  };

  function map() { return window.__map || null; }

  function center() {
    try {
      var m = map();
      if (m && m.getCenter) {
        var c = m.getCenter();
        if (c && isFinite(c.lat) && isFinite(c.lng)) return { lat: c.lat, lon: c.lng };
      }
    } catch (e) {}
    return { lat: 48.4, lon: 31.2 };
  }

  function looksRu(q) {
    return /[ыэёъ]/i.test(q) || /(одесс|киев|харьков|львов|крещатик|улиц|переул|площад)/i.test(q);
  }

  function ruToUk(q) {
    var s = String(q || "");
    var pairs = [
      [/одесса/gi, "Одеса"], [/одессе/gi, "Одесі"], [/одессы/gi, "Одеси"],
      [/киев/gi, "Київ"], [/киеве/gi, "Києві"],
      [/харьков/gi, "Харків"], [/львов/gi, "Львів"],
      [/крещатик/gi, "Хрещатик"],
      [/улица/gi, "вулиця"], [/переулок/gi, "провулок"], [/площадь/gi, "площа"]
    ];
    for (var i = 0; i < pairs.length; i++) s = s.replace(pairs[i][0], pairs[i][1]);
    s = s.replace(/овская/gi, "івська").replace(/евская/gi, "івська")
      .replace(/овский/gi, "івський").replace(/евский/gi, "івський");
    s = s.replace(/ы/gi, "и").replace(/э/gi, "е").replace(/ё/gi, "е").replace(/ъ/gi, "");
    return s;
  }

  function houseNo(q) {
    var m = String(q || "").match(/(?:^|[\s,])(\d+[A-Za-zА-Яа-яІіЇїЄєҐґ]?(?:\/\d+[A-Za-zА-Яа-я]?)?)(?=$|[\s,])/);
    return m ? m[1].toLowerCase() : "";
  }

  function cityKey(s) {
    var n = norm(s);
    var alias = { "одесса": "одеса", "киев": "київ", "харьков": "харків", "львов": "львів", "днепр": "дніпро", "николаев": "миколаїв" };
    return alias[n] || n;
  }

  function norm(s) {
    return String(s || "").toLowerCase().replace(/ё/g, "е").replace(/[’'`]/g, "").replace(/\s+/g, " ").trim();
  }

  function isUa(cc, country) {
    var c = String(cc || "").toUpperCase();
    if (c) return c === "UA";
    return /укра|ukrain/i.test(String(country || ""));
  }

  function distKm(a, b, lat, lon) {
    var dlat = (a - lat) * 111;
    var dlon = (b - lon) * 111 * Math.cos(lat * Math.PI / 180);
    return Math.sqrt(dlat * dlat + dlon * dlon);
  }

  function labelOf(street, hn, city) {
    var main = street || "";
    if (hn) main = main ? main + ", " + hn : hn;
    return { title: main || city || "", sub: city || "" };
  }

  function fromPhoton(f) {
    var p = f.properties || {};
    if (!isUa(p.countrycode, p.country)) return null;
    var key = p.osm_key || "";
    var val = p.osm_value || "";
    var type = p.type || "";
    if (val === "bus_stop" || key === "railway" || key === "waterway") return null;
    var hn = p.housenumber ? String(p.housenumber) : "";
    var street = p.street || "";
    var isStreet = key === "highway" && !hn;
    var isAddr = !!hn || type === "house" || key === "building";
    if (!isStreet && !isAddr) return null;
    if (isStreet) street = p.name || street;
    if (!street && p.name && !hn) street = p.name;
    if (!street && !hn) return null;
    var c = (f.geometry && f.geometry.coordinates) || [];
    if (c.length < 2) return null;
    var city = p.city || p.town || p.village || p.county || "";
    var lab = labelOf(street, hn, city);
    return {
      id: "ph-" + (p.osm_type || "") + (p.osm_id || (c[0] + "," + c[1])),
      title: lab.title,
      sub: [city, p.state || ""].filter(Boolean).join(" · "),
      street: street,
      hn: hn,
      city: city,
      lat: +c[1],
      lon: +c[0],
      house: !!hn,
      osmType: p.osm_type || "",
      osmId: p.osm_id || "",
      geom: null
    };
  }

  function fromNomi(i) {
    var a = i.address || {};
    var cc = a.country_code || "";
    if (!isUa(cc, a.country)) return null;
    var cat = i.category || i.class || "";
    var typ = i.type || "";
    if (typ === "bus_stop" || cat === "railway" || cat === "waterway") return null;
    var hn = a.house_number ? String(a.house_number) : "";
    var street = a.road || "";
    var isStreet = cat === "highway" && !hn;
    if (isStreet) street = i.name || street;
    if (!street && i.name && hn) street = a.road || "";
    if (!isStreet && !hn) return null;
    if (!street && !hn) return null;
    var city = a.city || a.town || a.village || a.municipality || "";
    var lab = labelOf(street || (i.name || ""), hn, city);
    return {
      id: "nm-" + (i.osm_type || "") + (i.osm_id || i.place_id),
      title: lab.title,
      sub: [city, a.state || ""].filter(Boolean).join(" · "),
      street: street || i.name || "",
      hn: hn,
      city: city,
      lat: +i.lat,
      lon: +i.lon,
      house: !!hn,
      osmType: (i.osm_type || "").charAt(0).toUpperCase(),
      osmId: i.osm_id || "",
      geom: i.geojson || null
    };
  }

  function merge(lists) {
    var out = [];
    lists.forEach(function (arr) {
      (arr || []).forEach(function (it) {
        if (!it) return;
        var prev = null;
        for (var i = 0; i < out.length; i++) {
          var o = out[i];
          if (norm(o.hn) !== norm(it.hn)) continue;
          if (o.osmId && it.osmId && String(o.osmId) === String(it.osmId) && String(o.osmType) === String(it.osmType)) { prev = o; break; }
          var d = distKm(o.lat, o.lon, it.lat, it.lon);
          if (d < 0.18) { prev = o; break; }
          if (!o.hn && !it.hn && norm(o.street) === norm(it.street) && cityKey(o.city) === cityKey(it.city) && d < 1.5) { prev = o; break; }
          if (o.hn && it.hn && norm(o.hn) === norm(it.hn) && cityKey(o.city) === cityKey(it.city) && d < 0.25) { prev = o; break; }
        }
        if (prev) {
          if (!prev.geom && it.geom) prev.geom = it.geom;
          if ((!prev.osmId || prev.house && it.geom) && it.osmId) { prev.osmId = it.osmId; prev.osmType = it.osmType; }
          return;
        }
        out.push(it);
      });
    });
    return out;
  }

  function rank(items, q) {
    var hn = houseNo(q);
    var c = center();
    var qq = norm(q).replace(/\d+[a-zа-яіїєґ]?/gi, " ");
    items = items.filter(function (it) {
      if (hn) return norm(it.hn) === hn || norm(it.hn).indexOf(hn) === 0;
      return !it.hn;
    });
    items.forEach(function (it) {
      var name = norm(it.street);
      var score = 0;
      if (name && qq.indexOf(name) >= 0) score += 4;
      var toks = qq.split(/[\s,]+/).filter(function (t) { return t.length >= 4 && !/вулиц|улиц|street|вул/.test(t); });
      toks.forEach(function (t) { if (name.indexOf(t) >= 0 || t.indexOf(name) >= 0) score += 2; });
      if (it.city && norm(q).indexOf(norm(it.city)) >= 0) score += 3;
      it._score = score;
      it._dist = distKm(it.lat, it.lon, c.lat, c.lon);
    });
    items.sort(function (a, b) { return b._score - a._score || a._dist - b._dist; });
    return items.slice(0, 8);
  }

  function fetchJson(url, signal, timeoutMs) {
    var ms = timeoutMs || 7000;
    var timedOut = false;
    var ac = typeof AbortController !== "undefined" ? new AbortController() : null;
    if (ac && signal && signal.addEventListener) {
      if (signal.aborted) { try { ac.abort(); } catch (e) {} }
      else signal.addEventListener("abort", function () { try { ac.abort(); } catch (e) {} }, { once: true });
    }
    return new Promise(function (resolve, reject) {
      var done = false;
      var tm = setTimeout(function () {
        if (done) return;
        done = true;
        timedOut = true;
        if (ac) try { ac.abort(); } catch (e) {}
        reject(new Error("timeout"));
      }, ms);
      fetch(url, { signal: ac ? ac.signal : signal, headers: { Accept: "application/json" } })
        .then(function (r) {
          if (!r.ok) throw new Error("http " + r.status);
          return r.json();
        })
        .then(function (j) {
          if (done) return;
          done = true;
          clearTimeout(tm);
          resolve(j);
        }, function (e) {
          if (done) return;
          done = true;
          clearTimeout(tm);
          if (timedOut) reject(new Error("timeout"));
          else reject(e);
        });
    });
  }

  /* t919u: instant coordinate parser ("46.52706 30.728758", "46.52706, 30.728758", "46,52706; 30,728758", DMS) */
  function parseCoords(raw) {
    if (!raw) return null;
    var s0 = String(raw).trim();
    if (s0.length < 5 || s0.length > 80) return null;
    // DMS format: e.g. 46°31'37.4"N 30°43'43.5"E
    var dms = /^([+-]?\d{1,2})\s*[°º]\s*(\d{1,2})\s*['’′]\s*(\d{1,2}(?:[.,]\d+)?)\s*["”″]?\s*([NSEWСЮВЗ])?[\s,;]+([+-]?\d{1,3})\s*[°º]\s*(\d{1,2})\s*['’′]\s*(\d{1,2}(?:[.,]\d+)?)\s*["”″]?\s*([NSEWСЮВЗ])?$/i.exec(s0);
    if (dms) {
      var la = (+dms[1] < 0 ? -1 : 1) * (Math.abs(+dms[1]) + (+dms[2]) / 60 + parseFloat(dms[3].replace(",", ".")) / 3600);
      var lo = (+dms[5] < 0 ? -1 : 1) * (Math.abs(+dms[5]) + (+dms[6]) / 60 + parseFloat(dms[7].replace(",", ".")) / 3600);
      if (dms[4] && /[SЮ]/i.test(dms[4])) la = -Math.abs(la);
      if (dms[8] && /[WЗ]/i.test(dms[8])) lo = -Math.abs(lo);
      if (isFinite(la) && isFinite(lo) && Math.abs(la) <= 90 && Math.abs(lo) <= 180) return { lat: la, lon: lo };
    }
    // Decimal degrees: "46.52706 30.728758", "46.52706, 30.728758", "46.52706°N 30.728758°E", "46,52706; 30,728758"
    var dec = /^([+-]?\d{1,2}[.,]\d+)\s*[°º]?\s*([NSСЮ])?\s*(?:[,;\s]+)\s*([+-]?\d{1,3}[.,]\d+)\s*[°º]?\s*([EWВЗ])?$/i.exec(s0);
    if (!dec) return null;
    // Reject ambiguous "46,52706,30,728758" with only commas and no spaces/semicolons
    var la2 = parseFloat(dec[1].replace(",", "."));
    var lo2 = parseFloat(dec[3].replace(",", "."));
    if (dec[2] && /[SЮ]/i.test(dec[2])) la2 = -Math.abs(la2);
    if (dec[4] && /[WЗ]/i.test(dec[4])) lo2 = -Math.abs(lo2);
    if (!isFinite(la2) || !isFinite(lo2) || Math.abs(la2) > 90 || Math.abs(lo2) > 180) return null;
    return { lat: la2, lon: lo2 };
  }

  function reverseCoord(c, signal) {
    var lg = lang();
    var al = lg === "en" ? "en,uk,ru" : lg === "uk" ? "uk,ru,en" : "ru,uk,en";
    var url = "https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&zoom=18&accept-language=" +
      encodeURIComponent(al) + "&lat=" + c.lat.toFixed(6) + "&lon=" + c.lon.toFixed(6);
    return fetchJson(url, signal, 4500).then(function (d) {
      if (!d || d.error) return "";
      var a = d.address || {};
      var road = a.road || a.pedestrian || a.footway || a.path || a.neighbourhood || a.suburb || "";
      var house = a.house_number || "";
      var city = a.city || a.town || a.village || a.municipality || a.county || "";
      var parts = [];
      if (road) parts.push(house ? road + ", " + house : road);
      if (city) parts.push(city);
      if (!parts.length && d.display_name) parts.push(String(d.display_name).split(",").slice(0, 2).join(", "));
      return parts.join(" · ");
    }).catch(function () { return ""; });
  }

  function photon(q, signal) {
    var c = center();
    var url = "https://photon.komoot.io/api/?q=" + encodeURIComponent(q) +
      "&limit=16&lang=default&lat=" + c.lat.toFixed(4) + "&lon=" + c.lon.toFixed(4);
    return fetchJson(url, signal).then(function (data) {
      return (data.features || []).map(fromPhoton).filter(Boolean);
    });
  }

  function nominatim(q, signal) {
    var c = center();
    var d = 1.6;
    var lg = lang();
    var al = lg === "en" ? "en,uk,ru" : lg === "uk" ? "uk,ru,en" : "ru,uk,en";
    var url = "https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&polygon_geojson=1&limit=10&countrycodes=ua" +
      "&accept-language=" + encodeURIComponent(al) +
      "&viewbox=" + [c.lon - d, c.lat + d, c.lon + d, c.lat - d].join(",") +
      "&bounded=0&q=" + encodeURIComponent(q);
    return fetchJson(url, signal).then(function (data) {
      return (data || []).map(fromNomi).filter(Boolean);
    });
  }

  function localStreets(q) {
    return window.__ewQuick && !parseCoords(q) ? window.__ewQuick.search(q, 5) : [];
  }
  function combined(local, remote) {
    var out = local.slice();
    (remote || []).forEach(function (it) {
      var duplicate = local.some(function (l) {
        if (it.hn) return false;
        return window.__ewQuick.sameStreet(l, it);
      });
      if (!duplicate) out.push(it);
    });
    return out.slice(0, 10);
  }

  function search(q) {
    var seq = ++state.seq;
    if (abort) try { abort.abort(); } catch (e) {}
    abort = typeof AbortController !== "undefined" ? new AbortController() : null;
    var signal = abort ? abort.signal : undefined;
    state.q = q;
    var cc = parseCoords(q);
    if (cc) {
      var lg0 = lang();
      var coordLabel = cc.lat.toFixed(5) + ", " + cc.lon.toFixed(5);
      var coordItem = {
        key: "coord:" + coordLabel,
        title: coordLabel,
        sub: T.coord[lg0],
        street: "",
        house: "1",
        city: "",
        lat: cc.lat,
        lon: cc.lon,
        isCoord: true
      };
      state.items = [coordItem];
      state.busy = false;
      state.err = "";
      state.offline = false;
      render();
      reverseCoord(cc, signal).then(function (addr) {
        if (seq !== state.seq || !addr) return;
        coordItem.sub = addr;
        render();
      });
      return;
    }
    state.busy = true;
    state.err = "";
    state.offline = false;
    state.remote = [];
    state.items = localStreets(q);
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      state.busy = false;
      state.offline = true;
      render();
      return;
    }
    if (q.length < 3) {
      state.busy = false;
      render();
      return;
    }
    render();
    var variants = [q];
    var canonicalQuery = window.__ewQuick ? window.__ewQuick.remoteQuery(q) : "";
    if (canonicalQuery && norm(canonicalQuery) !== norm(q)) variants.push(canonicalQuery);
    if (looksRu(q)) {
      var uk = ruToUk(q);
      if (norm(uk) !== norm(q)) variants.push(uk);
    }
    var jobs = [];
    variants.forEach(function (v) {
      jobs.push(photon(v, signal).catch(function (e) { if (signal && signal.aborted) throw e; return []; }));
      jobs.push(nominatim(v, signal).catch(function (e) { if (signal && signal.aborted) throw e; return []; }));
    });
    Promise.all(jobs).then(function (parts) {
      if (seq !== state.seq) return;
      var items = rank(merge(parts), q);
      state.remote = items;
      state.items = combined(localStreets(q), items);
      state.busy = false;
      state.offline = false;
      state.err = "";
      render();
    }).catch(function (e) {
      if (seq !== state.seq) return;
      if (signal && signal.aborted) return;
      state.busy = false;
      state.items = localStreets(q);
      state.offline = typeof navigator !== "undefined" && navigator.onLine === false;
      state.err = state.offline ? "" : "err";
      render();
    });
  }

  function looksAddress(q) {
    if (houseNo(q)) return true;
    return /(вул|улиц|street|просп|провул|переул|бульв|площ|набереж|шосе|шоссе|узвіз|проїзд)/i.test(q);
  }

  function ensureCss() {
    if (document.getElementById("ew-addr700-css")) return;
    var s = document.createElement("style");
    s.id = "ew-addr700-css";
    s.textContent =
      ".ew-addr700{margin-top:6px;border-radius:12px;background:rgba(8,14,32,.96);box-shadow:0 8px 24px rgba(0,0,0,.45);overflow:hidden;color:#fff}" +
      ".ew-addr700-h{padding:8px 12px 4px;font-size:12px;letter-spacing:.02em;color:#9fb3d9}" +
      ".ew-addr700 button{width:100%;display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 12px;background:transparent;border:none;border-top:1px solid rgba(150,180,220,.18);color:#fff;cursor:pointer;font:inherit;font-size:15px;text-align:left}" +
      ".ew-addr700 .ew-addr700-t{display:flex;flex-direction:column;min-width:0}" +
      ".ew-addr700 .ew-addr700-t span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}" +
      ".ew-addr700 .ew-addr700-sub{color:#9fb3d9;font-size:12px}" +
      ".ew-addr700-msg{padding:10px 12px;color:#9fb3d9;font-size:12.5px}" +
      ".ew-addr-pin{display:flex;flex-direction:column;align-items:center;pointer-events:none}" +
      ".ew-addr-label{max-width:220px;margin-bottom:4px;padding:4px 9px;border-radius:999px;background:rgba(8,14,32,.34);border:1px solid rgba(255,255,255,.16);backdrop-filter:blur(7px);-webkit-backdrop-filter:blur(7px);color:#fff;font:600 12px/1.25 system-ui,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.4);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
      ".ew-addr-pin svg{display:block;filter:drop-shadow(0 6px 6px rgba(0,0,0,.45))}" + ".qs-box[data-coord=\"1\"] .qs-res,.qs-box[data-addr-top=\"1\"] .qs-res{display:none!important}";
    document.head.appendChild(s);
  }

  function box() { return document.querySelector(".qs-box"); }
  function input() { return document.querySelector(".qs-box input.srch-in, .qs-box input"); }

  var inRender = false;
  function setAttr(el, k, v) {
    if (!el) return;
    if (el.getAttribute(k) !== v) el.setAttribute(k, v);
  }
  function render() {
    if (inRender) return;
    inRender = true;
    try {
      ensureCss();
      var b = box();
      if (!b) return;
      var inp = input();
      var q = inp ? String(inp.value || "").trim() : "";
      var open = b.style.display !== "none";
      var isCoordQ = open && !!parseCoords(q);
      setAttr(b, "data-coord", isCoordQ ? "1" : "0");
      if (!open || q.length < 2) {
        setAttr(b, "data-addr-top", "0");
        if (panel && panel.parentNode) panel.parentNode.removeChild(panel);
        panel = null;
        return;
      }
      var isAddrQ = looksAddress(q);
      var hasAddrItems = state.q === q && state.items.length > 0;
      setAttr(b, "data-addr-top", (isAddrQ && hasAddrItems) ? "1" : "0");
      var lg = lang();
      var html = "";
      if (state.q === q && state.items.length) {
        html = '<div class="ew-addr700-h">' + T.group[lg] + "</div>";
        state.items.forEach(function (it, idx) {
          var localAttrs = it.localOdesa ? ' data-local="1" data-lat="' + it.lat + '" data-lon="' + it.lon + '"' : "";
          html += '<button type="button" data-i="' + idx + '"' + localAttrs + '><span class="ew-addr700-t"><span>' + esc(it.title) +
            '</span><span class="ew-addr700-sub">' + esc(it.sub || "") + "</span></span></button>";
        });
      } else if (state.busy && state.q === q) {
        html = '<div class="ew-addr700-msg">' + T.busy[lg] + "</div>";
      } else if (state.offline && state.q === q) {
        html = '<div class="ew-addr700-h">' + T.group[lg] + '</div><div class="ew-addr700-msg">' + T.off[lg] + "</div>";
      } else if (state.q === q && !state.busy && looksAddress(q) && !b.querySelector(".qs-res .qs-item") && !b.querySelector(".qs-res .qs-none")) {
        html = '<div class="ew-addr700-h">' + T.group[lg] + '</div><div class="ew-addr700-msg">' +
          (state.err ? T.off[lg] : T.none[lg]) + "</div>";
      }
      if (!html) {
        if (panel && panel.parentNode) panel.parentNode.removeChild(panel);
        return;
      }
      if (!panel) {
        panel = document.createElement("div");
        panel.className = "ew-addr700 notr";
      }
      setAttr(panel, "data-busy", state.busy && state.q === q ? "1" : "0");
      var qr = b.querySelector(".qs-res");
      if (isAddrQ || hasAddrItems) {
        if (qr && panel.nextSibling !== qr) b.insertBefore(panel, qr);
        else if (!qr && panel.parentNode !== b) b.appendChild(panel);
      } else if (panel.parentNode !== b) {
        b.appendChild(panel);
      }
      if (panel.getAttribute("data-html") !== html) {
        panel.setAttribute("data-html", html);
        panel.innerHTML = html;
        Array.prototype.forEach.call(panel.querySelectorAll("button[data-i]"), function (btn) {
          btn.addEventListener("click", function (ev) {
            ev.preventDefault();
            ev.stopPropagation();
            var it = state.items[+btn.getAttribute("data-i")];
            if (it) select(it);
          });
        });
      }
    } finally {
      inRender = false;
    }
  }

  function esc(s) {
    return String(s || "").replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }

  function emptyFc() { return { type: "FeatureCollection", features: [] }; }

  function ensureLayers(m) {
    if (!m.getSource("ew-addr-hl")) {
      m.addSource("ew-addr-hl", { type: "geojson", data: emptyFc() });
      m.addLayer({
        id: "ew-addr-hl-fill", type: "fill", source: "ew-addr-hl",
        filter: ["any", ["==", ["geometry-type"], "Polygon"], ["==", ["geometry-type"], "MultiPolygon"]],
        paint: { "fill-color": "#38bdf8", "fill-opacity": 0.16 }
      });
      m.addLayer({
        id: "ew-addr-hl-line", type: "line", source: "ew-addr-hl",
        paint: { "line-color": "#38bdf8", "line-width": 5, "line-opacity": 0.9, "line-blur": 0.4 }
      });
    }
  }

  var geomWanted = null;
  var geomSeq = 0;
  function setGeom(geom) {
    var m = map();
    if (!m) return;
    geomWanted = geom || null;
    var seq = ++geomSeq;
    var apply = function () {
      if (seq !== geomSeq) return;
      try {
        ensureLayers(m);
        var src = m.getSource("ew-addr-hl");
        if (!src) return;
        if (!geomWanted) src.setData(emptyFc());
        else if (geomWanted.type === "MultiLineString" && Array.isArray(geomWanted.coordinates)) {
          src.setData({
            type: "FeatureCollection",
            features: geomWanted.coordinates.map(function (coords) {
              return { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: coords } };
            })
          });
        } else {
          src.setData({ type: "FeatureCollection", features: [{ type: "Feature", properties: {}, geometry: geomWanted }] });
        }
        try { if (m.getLayer("ew-addr-hl-line")) m.moveLayer("ew-addr-hl-line"); } catch (e) {}
      } catch (e) {}
    };
    apply();
    if (!m.getSource("ew-addr-hl")) {
      m.once("idle", apply);
      m.once("styledata", apply);
    }
  }
  function watchStyle() {
    var m = map();
    if (!m || m.__ewAddrStyle) return;
    m.__ewAddrStyle = true;
    m.on("styledata", function () {
      if (!geomWanted) return;
      try { if (!m.getSource("ew-addr-hl")) setGeom(geomWanted); } catch (e) {}
    });
  }

  function pinEl(label) {
    var el = document.createElement("div");
    el.className = "ew-addr-pin";
    el.innerHTML =
      '<div class="ew-addr-label"></div>' +
      '<svg width="36" height="48" viewBox="0 0 36 48" aria-hidden="true">' +
      '<defs><linearGradient id="ewAddrPinG" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="#7dd3fc"/><stop offset=".45" stop-color="#0ea5e9"/><stop offset="1" stop-color="#0369a1"/>' +
      "</linearGradient></defs>" +
      '<ellipse cx="18" cy="45" rx="8" ry="2.4" fill="rgba(0,0,0,.35)"/>' +
      '<path d="M18 44 C18 44 5 28 5 18 A13 13 0 1 1 31 18 C31 28 18 44 18 44Z" fill="url(#ewAddrPinG)" stroke="#e0f2fe" stroke-width="1.4"/>' +
      '<ellipse cx="14" cy="14" rx="5" ry="3.2" fill="rgba(255,255,255,.45)"/>' +
      '<circle cx="18" cy="18" r="5.2" fill="#082f49" opacity=".85"/>' +
      "</svg>";
    el.querySelector(".ew-addr-label").textContent = label || "";
    /* t755u: glossy 3D glass pin with pulse + ripples (shared with nav23) */
    try {
      var gp = window.__ewGlassPin;
      if (gp && gp.html) {
        gp.css();
        var box = document.createElement("div");
        box.style.cssText = "position:relative;width:34px;height:46px";
        var tip = document.createElement("div");
        tip.style.cssText = "position:absolute;left:17px;top:45px;width:0;height:0";
        tip.innerHTML = gp.html("g");
        box.appendChild(tip);
        el.replaceChild(box, el.querySelector("svg"));
      }
    } catch (e) {}
    return el;
  }

  function dropPin(it) {
    var m = map();
    if (!m || !window.maplibregl || !window.maplibregl.Marker) return;
    if (marker) { try { marker.remove(); } catch (e) {} marker = null; }
    marker = new window.maplibregl.Marker({ element: pinEl(it.title), anchor: "bottom" })
      .setLngLat([it.lon, it.lat]).addTo(m);
  }

  function closeSearch() {
    var b = box();
    if (!b) return;
    var btns = b.querySelectorAll("button");
    for (var i = 0; i < btns.length; i++) {
      var al = btns[i].getAttribute("aria-label") || "";
      if (al === "Отмена" || al === "Скасувати" || al === "Cancel") { btns[i].click(); return; }
    }
  }

  var streetFetchSeq = 0;

  function geomOfStreet(it, onPart) {
    var mySeq = ++streetFetchSeq;
    var base = (it.geom && (it.geom.type === "LineString" || it.geom.type === "MultiLineString")) ? it.geom : null;
    if (base && onPart) onPart(base);
    var coordsOf = function (g) {
      if (!g) return [];
      if (g.type === "LineString" && g.coordinates && g.coordinates.length >= 2) return [g.coordinates];
      if (g.type === "MultiLineString" && g.coordinates) return g.coordinates.filter(function (c) { return c && c.length >= 2; });
      return [];
    };
    var rawName = String(it.street || it.title || "").trim();
    if (!rawName) return Promise.resolve(base);
    var streetQ = [rawName, it.city].filter(Boolean).join(", ");
    var lg = lang();
    var al = lg === "en" ? "en,uk" : lg === "uk" ? "uk,ru" : "ru,uk";
    var vb = (isFinite(it.lat) && isFinite(it.lon))
      ? "&viewbox=" + [(it.lon - 0.22).toFixed(4), (it.lat + 0.16).toFixed(4), (it.lon + 0.22).toFixed(4), (it.lat - 0.16).toFixed(4)].join(",") + "&bounded=1"
      : "";

    var segs = coordsOf(base).slice();
    var segKeys = {};
    segs.forEach(function (c) {
      segKeys[c[0][0].toFixed(5) + "," + c[0][1].toFixed(5) + ":" + c[c.length - 1][0].toFixed(5) + "," + c[c.length - 1][1].toFixed(5)] = 1;
    });
    function addSegs(list) {
      var added = 0;
      (list || []).forEach(function (c) {
        if (!c || c.length < 2) return;
        var k = c[0][0].toFixed(5) + "," + c[0][1].toFixed(5) + ":" + c[c.length - 1][0].toFixed(5) + "," + c[c.length - 1][1].toFixed(5);
        if (segKeys[k]) return;
        segKeys[k] = 1;
        segs.push(c);
        added++;
      });
      return added;
    }
    function emit() {
      var cur = segs.length ? { type: "MultiLineString", coordinates: segs.slice() } : base;
      if (onPart && cur && mySeq === streetFetchSeq) onPart(cur);
      return cur;
    }
    function waitMs(ms) { return new Promise(function (res) { setTimeout(res, ms); }); }
    function fetchRetry(url, tries) {
      return fetchJson(url, undefined, 9000).catch(function () {
        if (mySeq !== streetFetchSeq || tries <= 1) return null;
        return waitMs(1150).then(function () {
          if (mySeq !== streetFetchSeq) return null;
          return fetchRetry(url, tries - 1);
        });
      });
    }

    // Non-blocking Overpass backup (Unicode-safe street core extraction)
    if (isFinite(it.lat) && isFinite(it.lon)) {
      var core = rawName
        .replace(/(?:^|[\s.,])(?:вулиця|улица|вул\.?|ул\.?|провулок|переулок|пров\.?|пер\.?|проспект|просп\.?|пр-т|бульвар|бульв\.?|площа|площадь|пл\.?|дорога|шосе|шоссе|набережна|набережная|спуск|узвіз|street|st\.?|avenue|ave\.?|road|rd\.?|blvd\.?)(?=$|[\s.,])/gi, " ")
        .replace(/[.*+?^${}()|[\]\\"']/g, "")
        .replace(/\s+/g, " ").trim();
      if (core.length >= 3) {
        var bbox = [(it.lat - 0.10).toFixed(4), (it.lon - 0.14).toFixed(4), (it.lat + 0.10).toFixed(4), (it.lon + 0.14).toFixed(4)].join(",");
        var ovQ = '[out:json][timeout:10];way["highway"]["name"~"' + core + '",i](' + bbox + ');out geom;';
        fetch("https://overpass-api.de/api/interpreter", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
          body: "data=" + encodeURIComponent(ovQ)
        }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
          if (mySeq !== streetFetchSeq || !j || !Array.isArray(j.elements)) return;
          var ovSegs = [];
          j.elements.forEach(function (el) {
            if (el.type === "way" && Array.isArray(el.geometry) && el.geometry.length >= 2) {
              ovSegs.push(el.geometry.map(function (pt) { return [pt.lon, pt.lat]; }));
            }
          });
          if (addSegs(ovSegs)) emit();
        }).catch(function () {});
      }
    }

    function runNom(qStr) {
      var baseUrl = "https://nominatim.openstreetmap.org/search?format=jsonv2&polygon_geojson=1&dedupe=0&limit=50&accept-language=" +
        encodeURIComponent(al) + vb + "&q=" + encodeURIComponent(qStr);
      var seenIds = {};
      var excl = [];
      var MAX_PAGES = 6;
      var totalGot = 0;

      function step(page) {
        if (mySeq !== streetFetchSeq) return Promise.resolve(totalGot);
        var url = baseUrl + (excl.length ? "&exclude_place_ids=" + excl.join(",") : "");
        return fetchRetry(url, 3).then(function (arr) {
          if (mySeq !== streetFetchSeq || !Array.isArray(arr) || !arr.length) return totalGot;
          var batch = [];
          arr.forEach(function (r) {
            var pid = r && r.place_id != null ? String(r.place_id) : "";
            if (pid && !seenIds[pid]) { seenIds[pid] = 1; excl.push(pid); }
            if ((r.category || r.class) !== "highway") return;
            if (isFinite(it.lat) && isFinite(it.lon) && distKm(+r.lat, +r.lon, it.lat, it.lon) > 25) return;
            coordsOf(r.geojson).forEach(function (c) { batch.push(c); });
          });
          var added = addSegs(batch);
          totalGot += batch.length;
          if (added) emit();
          if (arr.length < 40 || page + 1 >= MAX_PAGES) return totalGot;
          return waitMs(1100).then(function () { return step(page + 1); });
        });
      }
      return step(0);
    }

    // Small initial pause so Nominatim does not 429 right after the autocomplete query
    return waitMs(400).then(function () {
      if (mySeq !== streetFetchSeq) return null;
      return runNom(streetQ);
    }).then(function (cnt) {
      if (mySeq !== streetFetchSeq) return null;
      if (cnt <= 1 && vb && streetQ !== rawName) {
        return waitMs(1100).then(function () { return runNom(rawName); });
      }
      return cnt;
    }).then(function () {
      if (mySeq !== streetFetchSeq) return null;
      return emit();
    }).catch(function () {
      return emit();
    });
  }

  function select(it) {
    watchStyle();
    var m = map();
    dropPin(it);
    if (m && m.flyTo) {
      m.flyTo({
        center: [it.lon, it.lat],
        zoom: it.house ? 17.5 : 16,
        bearing: 0,
        speed: 1.15,
        curve: 1.45,
        maxDuration: 4200,
        essential: true
      });
    }
    setGeom(null);
    geomOfStreet(it, function (g0) { if (g0) setGeom(g0); }).then(function (g) { if (g) setGeom(g); });
    closeSearch();
  }

  function schedule() {
    var inp = input();
    var q = inp ? String(inp.value || "").trim() : "";
    clearTimeout(timer);
    if (q.length < 3) {
      state.seq++;
      if (abort) try { abort.abort(); } catch (e) {}
      state.remote = [];
      state.items = q.length === 2 ? localStreets(q) : [];
      state.busy = false;
      state.err = "";
      state.offline = false;
      state.q = q;
      render();
      return;
    }
    if (parseCoords(q)) {
      search(q);
      return;
    }
    state.seq++;
    if (abort) try { abort.abort(); } catch (e) {}
    state.busy = true;
    state.err = "";
    state.offline = false;
    state.q = q;
    state.remote = [];
    state.items = localStreets(q);
    render();
    timer = setTimeout(function () { search(q); }, DEBOUNCE);
  }

  function bindInput(inp) {
    if (!inp || inp.__ewAddr700) return;
    inp.__ewAddr700 = true;
    inp.addEventListener("input", schedule);
    inp.addEventListener("search", schedule);
    inp.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter" && state.items.length && (state.items[0].isCoord || parseCoords(inp.value))) {
        ev.preventDefault();
        ev.stopPropagation();
        select(state.items[0]);
      }
    });
  }

  function scan() {
    var inp = input();
    if (inp) bindInput(inp);
    if (box()) render();
  }

  window.addEventListener("ew-streets-ready", function () {
    var inp = input(), q = inp ? String(inp.value || "").trim() : "";
    if (q.length >= 2 && state.q === q && !parseCoords(q)) {
      state.items = combined(localStreets(q), state.remote || []);
      render();
    }
  });

  var scanTimer = 0;
  function scheduleScan() {
    if (scanTimer || inRender) return;
    scanTimer = setTimeout(function () {
      scanTimer = 0;
      scan();
    }, 80);
  }
  var mo = new MutationObserver(function (recs) {
    if (inRender) return;
    for (var i = 0; i < recs.length; i++) {
      var t = recs[i].target;
      if (panel && (t === panel || (panel.contains && panel.contains(t)))) continue;
      scheduleScan();
      return;
    }
  });
  function start() {
    ensureCss();
    watchStyle();
    mo.observe(document.documentElement, { childList: true, subtree: true });
    scan();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
