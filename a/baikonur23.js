/* t558u–t560u: Baikonur Cosmodrome card — people who launched from here.
   Names, photos, citizenship, age and time in space from Wikidata only. */
(function (root) {
  "use strict";
  var ID = "gisland-baikonur";
  var LAT = 45.9648, LON = 63.3051;
  var DATA_URL = "a/data/baikonur_crew.json?v=t558u";
  var INK = "#e8eef9", SUB = "#b9c8e6", MUTED = "#8b9bb8", LINE = "rgba(255,255,255,0.12)";
  var FONT = 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
  var USSR = "Q15180";
  var data = null, dataErr = false, loading = null, expanded = false, viewerEl = null, tickT = 0;

  var T = {
    kick: { uk: "Учасники запусків", ru: "Участники запусков", en: "People who launched from here" },
    more: { uk: "Показати всіх", ru: "Показать всех", en: "Show all" },
    less: { uk: "Згорнути", ru: "Свернуть", en: "Show less" },
    nOf: { uk: "учасників", ru: "участников", en: "people" },
    onOrbit: { uk: "зараз на орбіті", ru: "сейчас на орбите", en: "now in orbit" },
    ussr: { uk: "СРСР", ru: "СССР", en: "USSR" },
    kicker: { uk: "Космодром Байконур", ru: "Космодром Байконур", en: "Baikonur Cosmodrome" },
    back: { uk: "Назад", ru: "Назад", en: "Back" },
    placeUk: "Космодром Байконур",
    placeRu: "Космодром Байконур",
    placeEn: "Baikonur Cosmodrome",
    regUk: "Кизилординська область, Казахстан",
    regRu: "Кызылординская область, Казахстан",
    regEn: "Kyzylorda Region, Kazakhstan"
  };

  function lang() {
    var L = root.__lang;
    if (L === "uk" || L === "en" || L === "ru") return L;
    try { L = localStorage.getItem("ew_lang"); } catch (e) {}
    if (L === "uk" || L === "en" || L === "ru") return L;
    try { L = document.documentElement.lang; } catch (e2) {}
    return L === "uk" || L === "en" ? L : "ru";
  }
  function tr(k) { var v = T[k]; return v ? (v[lang()] || v.ru || v) : k; }
  function nameOf(p) { var L = lang(); return (p.n && (p.n[L] || p.n.uk || p.n.ru || p.n.en)) || ""; }
  function countryName(c) {
    if (!c) return "";
    if (c.ussr || c.qid === USSR) return tr("ussr");
    var L = lang();
    return (c.n && (c.n[L] || c.n.uk || c.n.ru || c.n.en)) || "";
  }
  function pluralSlav(n, one, few, many) {
    var k10 = n % 10, k100 = n % 100;
    if (k100 >= 11 && k100 <= 14) return many;
    if (k10 === 1) return one;
    if (k10 >= 2 && k10 <= 4) return few;
    return many;
  }
  function parseDate(d) {
    if (!d || !d.date) return null;
    var s = d.date, y, m = 1, day = 1;
    if (/^\d{4}$/.test(s)) { y = +s; return { y: y, m: 0, d: 0, prec: "year", uncertain: !!d.uncertain }; }
    if (/^\d{4}-\d{2}$/.test(s)) { y = +s.slice(0, 4); m = +s.slice(5, 7); return { y: y, m: m, d: 0, prec: "month", uncertain: !!d.uncertain }; }
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) { return { y: +s.slice(0, 4), m: +s.slice(5, 7), d: +s.slice(8, 10), prec: "day", uncertain: !!d.uncertain }; }
    return null;
  }
  function yearsBetween(a, b) {
    if (!a || !b || a.prec !== "day" || b.prec !== "day" || a.uncertain || b.uncertain) return null;
    var n = b.y - a.y;
    if (b.m < a.m || (b.m === a.m && b.d < a.d)) n--;
    return n >= 0 && n < 130 ? n : null;
  }
  function nowParts() {
    var d = new Date();
    return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate(), prec: "day", uncertain: false };
  }
  function fmtAgeWord(n, L) {
    if (n == null) return "";
    if (L === "en") return n + (n === 1 ? " year" : " years");
    if (L === "uk") return n + " " + pluralSlav(n, "рік", "роки", "років");
    return n + " " + pluralSlav(n, "год", "года", "лет");
  }
  function lifeLine(p) {
    var L = lang();
    var b = parseDate(p.birth), d = parseDate(p.death);
    if (d) {
      var y1 = b ? String(b.y) : "";
      var y2 = String(d.y);
      var span = y1 && y2 ? y1 + "–" + y2 : (y2 ? "–" + y2 : "");
      var age = yearsBetween(b, d);
      var aw = fmtAgeWord(age, L);
      if (span && aw) return span + " · " + aw;
      return span || aw;
    }
    if (b && b.prec === "day" && !b.uncertain) return fmtAgeWord(yearsBetween(b, nowParts()), L);
    return "";
  }
  function fmtDur(min, L, shortH) {
    if (min == null || !isFinite(min) || min < 0) return "";
    var total = Math.round(min);
    var days = Math.floor(total / 1440);
    var hours = Math.floor((total % 1440) / 60);
    var minutes = total % 60;
    var parts = [];
    if (L === "uk") {
      if (days) parts.push(days + " " + pluralSlav(days, "доба", "доби", "діб"));
      if (hours) parts.push(hours + (shortH || days ? " год" : " " + pluralSlav(hours, "година", "години", "годин")));
      if (!days && minutes) parts.push(minutes + " " + pluralSlav(minutes, "хвилина", "хвилини", "хвилин"));
      if (!parts.length) parts.push("0 хв");
    } else if (L === "en") {
      if (days) parts.push(days + (days === 1 ? " day" : " days"));
      if (hours) parts.push(hours + " h");
      if (!days && minutes) parts.push(minutes + " min");
      if (!parts.length) parts.push("0 min");
    } else {
      if (days) parts.push(days + " сут");
      if (hours) parts.push(hours + (shortH || days ? " ч" : " " + pluralSlav(hours, "час", "часа", "часов")));
      if (!days && minutes) parts.push(minutes + " " + pluralSlav(minutes, "минута", "минуты", "минут"));
      if (!parts.length) parts.push("0 мин");
    }
    return parts.join(" ");
  }
  function currentFlight(p, now) {
    var flights = p.flights || [];
    var i, f, L, D;
    for (i = 0; i < flights.length; i++) {
      f = flights[i];
      if (!f.l) continue;
      L = Date.parse(f.l + "T00:00:00Z");
      if (!isFinite(L) || L > now) continue;
      if (f.d) {
        D = Date.parse(f.d + "T23:59:59Z");
        if (isFinite(D) && now < D) return f;
      } else if (now - L <= 400 * 864e5) {
        return f;
      }
    }
    return null;
  }
  function countryLine(p) {
    var cits = p.cit || [];
    var ussr = null, modern = [], i, c, born, first, sovietEra, bits = [], seen = {};
    for (i = 0; i < cits.length; i++) {
      c = cits[i];
      if (c.ussr || c.qid === USSR) ussr = c;
      else modern.push(c);
    }
    born = p.born;
    first = p.first || "";
    sovietEra = !!(ussr && first && first < "1992-01-01");
    function add(rec) {
      var n, flag, key;
      if (!rec) return;
      n = countryName(rec);
      if (!n) return;
      key = rec.qid || n;
      if (seen[key]) return;
      seen[key] = 1;
      flag = rec.ussr || rec.qid === USSR
        ? '<img class="ew-baik-ussr" alt="" width="16" height="11" src="https://commons.wikimedia.org/wiki/Special:FilePath/Flag_of_the_Soviet_Union.svg?width=32" referrerpolicy="no-referrer">'
        : (rec.flag ? '<span class="ew-baik-flag">' + rec.flag + "</span>" : "");
      bits.push('<span class="ew-baik-cty">' + flag + "<span>" + escapeHtml(n) + "</span></span>");
    }
    if (sovietEra) {
      add(ussr);
      if (born && born.qid !== USSR) add(born);
      for (i = 0; i < modern.length; i++) {
        if (born && modern[i].qid === born.qid) continue;
        add(modern[i]);
      }
    } else {
      for (i = 0; i < modern.length; i++) add(modern[i]);
      if (!modern.length && ussr) {
        add(ussr);
        if (born && born.qid !== USSR) add(born);
      } else if (!modern.length && born) add(born);
    }
    return bits.join('<span class="ew-baik-dot"> · </span>');
  }
  function escapeHtml(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function photoUrl(file, w) {
    if (!file) return "";
    return "https://commons.wikimedia.org/wiki/Special:FilePath/" + encodeURIComponent(file.replace(/ /g, "_")) + "?width=" + (w || 1920);
  }

  function loadData() {
    if (data) return Promise.resolve(data);
    if (dataErr) return Promise.reject(new Error("data"));
    if (loading) return loading;
    loading = fetch(DATA_URL, { cache: "default" }).then(function (r) {
      if (!r.ok) throw new Error("http " + r.status);
      return r.json();
    }).then(function (j) {
      data = j;
      loading = null;
      return j;
    }).catch(function (e) {
      loading = null;
      dataErr = true;
      throw e;
    });
    return loading;
  }

  function orderedPeople() {
    if (!data || !data.people) return { head: [], rest: [], all: [] };
    var byId = {};
    data.people.forEach(function (p) { byId[p.qid] = p; });
    var head = [], used = {};
    (data.notable || []).forEach(function (q) {
      if (byId[q] && !used[q]) { head.push(byId[q]); used[q] = 1; }
    });
    var rest = data.people.filter(function (p) { return !used[p.qid]; });
    return { head: head, rest: rest, all: data.people };
  }

  function rowMeta(p, now) {
    var L = lang();
    var bits = [];
    var c = countryLine(p);
    var life = lifeLine(p);
    var flight = currentFlight(p, now);
    var dur = p.min != null ? fmtDur(p.min, L, true) : "";
    var orbit = "";
    if (flight && flight.l) {
      var since = (now - Date.parse(flight.l + "T00:00:00Z")) / 60000;
      if (since > 0) orbit = tr("onOrbit") + " · " + fmtDur(since, L, true);
    }
    if (life) bits.push(life);
    if (dur) bits.push(dur);
    if (orbit) bits.push(orbit);
    return { country: c, rest: bits.join(" · "), orbit: orbit, canOpen: !!p.photo };
  }

  function renderList(mount) {
    if (!data) return;
    var L = lang();
    var now = Date.now();
    var ord = orderedPeople();
    var shown = expanded ? ord.head.concat(ord.rest) : ord.head;
    if (!shown.length) return;
    var h = "";
    h += '<div class="ew-baik-sec notr">';
    h += '<div class="ew-baik-k">' + escapeHtml(tr("kick")) + "</div>";
    h += '<div class="ew-baik-list">';
    shown.forEach(function (p) {
      var nm = nameOf(p);
      if (!nm) return;
      var meta = rowMeta(p, now);
      var tag = meta.canOpen ? "button" : "div";
      var attrs = meta.canOpen
        ? ' type="button" class="ew-baik-row ew-baik-tap" data-qid="' + p.qid + '"'
        : ' class="ew-baik-row" data-qid="' + p.qid + '"';
      h += "<" + tag + attrs + ">";
      h += '<div class="ew-baik-nm">' + escapeHtml(nm) + "</div>";
      if (meta.country) h += '<div class="ew-baik-sub">' + meta.country + "</div>";
      if (meta.rest) h += '<div class="ew-baik-sub2">' + escapeHtml(meta.rest) + "</div>";
      h += "</" + tag + ">";
    });
    h += "</div>";
    if (ord.rest.length) {
      var left = data.n || (ord.head.length + ord.rest.length);
      h += '<button type="button" class="ew-baik-more">' + escapeHtml(expanded ? tr("less") : (tr("more") + " · " + left)) + "</button>";
    }
    h += "</div>";
    mount.innerHTML = h;
    var more = mount.querySelector(".ew-baik-more");
    if (more) more.addEventListener("click", function (e) {
      e.stopPropagation();
      expanded = !expanded;
      renderList(mount);
    });
    mount.querySelectorAll(".ew-baik-tap").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        openPhoto(btn.getAttribute("data-qid"));
      });
    });
  }

  function openPhoto(qid) {
    if (!data) return;
    var p = data.people.filter(function (x) { return x.qid === qid; })[0];
    if (!p || !p.photo) return;
    var meta = rowMeta(p, Date.now());
    var subBits = [];
    if (meta.country) {
      var tmp = document.createElement("div");
      tmp.innerHTML = meta.country;
      subBits.push(tmp.textContent.replace(/\s+/g, " ").trim());
    }
    if (meta.rest) subBits.push(meta.rest);
    showViewer({
      title: nameOf(p),
      kicker: tr("kicker"),
      sub: subBits.join(" · "),
      src: photoUrl(p.photo, 1920),
      src2: photoUrl(p.photo, 1280)
    });
  }

  function showViewer(it) {
    hideViewer();
    var el = document.createElement("div");
    el.className = "ew-baik-pv";
    el.setAttribute("role", "dialog");
    el.innerHTML =
      '<div class="ew-baik-pv-head">' +
        '<div class="ew-baik-pv-headin">' +
          '<button type="button" class="ew-baik-pv-back" aria-label="' + escapeHtml(tr("back")) + '"><span>←</span>' + escapeHtml(tr("back")) + "</button>" +
        "</div>" +
      "</div>" +
      '<div class="ew-baik-pv-sc">' +
        '<div class="ew-baik-pv-body">' +
          (it.src ? '<img class="ew-baik-pv-img" alt="" referrerpolicy="no-referrer" decoding="async" src="' + escapeHtml(it.src) + '" srcset="' + escapeHtml(it.src2) + " 1x, " + escapeHtml(it.src) + ' 2x">' : "") +
          (it.kicker ? '<div class="ew-baik-pv-k notr">' + escapeHtml(it.kicker) + "</div>" : "") +
          (it.title ? '<div class="ew-baik-pv-t notr">' + escapeHtml(it.title) + "</div>" : "") +
          (it.sub ? '<div class="ew-baik-pv-s notr">' + escapeHtml(it.sub) + "</div>" : "") +
        "</div>" +
      "</div>";
    function back() { hideViewer(); }
    el.querySelector(".ew-baik-pv-back").addEventListener("click", back);
    var onKey = function (e) { if (e.key === "Escape") back(); };
    el._onKey = onKey;
    document.addEventListener("keydown", onKey);
    document.body.appendChild(el);
    viewerEl = el;
    var img = el.querySelector(".ew-baik-pv-img");
    if (img) img.addEventListener("error", function () {
      if (it.src2 && img.src !== it.src2) img.src = it.src2;
    });
  }
  function hideViewer() {
    if (!viewerEl) return;
    if (viewerEl._onKey) document.removeEventListener("keydown", viewerEl._onKey);
    if (viewerEl.parentNode) viewerEl.parentNode.removeChild(viewerEl);
    viewerEl = null;
  }

  function ensureStyle() {
    if (document.getElementById("ew-baik-css")) return;
    var s = document.createElement("style");
    s.id = "ew-baik-css";
    s.textContent =
      ".ew-baik-sec{margin-top:18px}" +
      ".ew-baik-k{font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:#8fdcff;font-weight:600;margin:0 0 8px}" +
      ".ew-baik-list{display:flex;flex-direction:column;gap:2px}" +
      ".ew-baik-row{display:block;width:100%;text-align:left;padding:10px 0;margin:0;border:none;border-top:none;background:transparent;color:" + INK + ";font-family:inherit;box-sizing:border-box}" +
      "button.ew-baik-tap{cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}" +
      ".ew-baik-nm{font-size:15px;font-weight:600;line-height:1.3}" +
      "button.ew-baik-tap .ew-baik-nm{color:#a7f3d0;text-decoration:underline;text-decoration-color:rgba(167,243,208,0.4);text-underline-offset:3px}" +
      ".ew-baik-sub,.ew-baik-sub2{color:" + SUB + ";font-size:12.5px;line-height:1.4;margin-top:2px}" +
      ".ew-baik-sub2{color:" + MUTED + ";font-size:12px}" +
      ".ew-baik-cty{display:inline-flex;align-items:center;gap:5px}" +
      ".ew-baik-flag{font-size:13px;line-height:1}" +
      ".ew-baik-ussr{display:inline-block;width:16px;height:11px;object-fit:cover;border-radius:1px;vertical-align:middle}" +
      ".ew-baik-dot{color:" + MUTED + "}" +
      ".ew-baik-more{margin-top:8px;padding:8px 0;border:none;background:transparent;color:#a7f3d0;font:600 14px inherit;cursor:pointer;text-decoration:underline;text-decoration-color:rgba(167,243,208,0.4);text-underline-offset:3px}" +
      ".ew-baik-pv{position:fixed;left:0;right:0;top:0;bottom:0;height:100%;z-index:80;background:#050a18;color:" + INK + ";font-family:" + FONT + ";display:flex;flex-direction:column;box-sizing:border-box;-webkit-text-size-adjust:100%}" +
      ".ew-baik-pv-head{flex:0 0 auto;position:sticky;top:0;z-index:2;background:#050a18;padding:calc(10px + env(safe-area-inset-top,0px)) calc(14px + env(safe-area-inset-right,0px)) 10px calc(14px + env(safe-area-inset-left,0px));border-bottom:1px solid " + LINE + ";box-shadow:0 8px 18px rgba(0,0,0,0.55)}" +
      ".ew-baik-pv-headin{max-width:720px;margin:0 auto}" +
      ".ew-baik-pv-back{flex:0 0 auto;display:flex;align-items:center;gap:6px;height:40px;padding:0 14px 0 10px;border-radius:20px;cursor:pointer;color:" + INK + ";font:600 15px inherit;background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.16);touch-action:manipulation}" +
      ".ew-baik-pv-back span{font-size:18px;line-height:1}" +
      ".ew-baik-pv-sc{flex:1 1 auto;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:16px calc(16px + env(safe-area-inset-right,0px)) calc(24px + env(safe-area-inset-bottom,0px)) calc(16px + env(safe-area-inset-left,0px))}" +
      ".ew-baik-pv-body{max-width:720px;margin:0 auto;display:flex;flex-direction:column;align-items:stretch;gap:12px;width:100%;box-sizing:border-box}" +
      ".ew-baik-pv-img{display:block;width:100%;height:auto;max-width:100%;max-height:70svh;object-fit:contain;object-position:center;border-radius:12px;background:#0d1a33}" +
      ".ew-baik-pv-k{color:#6ee7b7;font-size:14px;font-weight:600;text-align:left;line-height:1.4;margin-top:2px}" +
      ".ew-baik-pv-t{color:" + INK + ";font-size:17px;font-weight:700;text-align:left;line-height:1.35;margin-top:2px}" +
      ".ew-baik-pv-s{color:" + SUB + ";font-size:14px;text-align:left;line-height:1.55;margin-top:2px}";
    document.head.appendChild(s);
  }

  function isBaik(g, el) {
    if (g && (g.id === ID || g.id === "baikonur")) return true;
    var n = "";
    if (g) n = (g.n || "") + " " + ((g.al || []).join ? g.al.join(" ") : "");
    if (el) {
      var title = el.querySelector(".geo23-n");
      if (title) n += " " + (title.textContent || "");
    }
    if (/байконур|baikonur|байқоңыр|тюратам|tyuratam/i.test(n)) return true;
    if (g && g.lat != null && g.lon != null) {
      var dlat = (g.lat - LAT) * Math.PI / 180, dlon = (g.lon - LON) * Math.PI / 180;
      var a = Math.sin(dlat / 2) ** 2 + Math.cos(g.lat * Math.PI / 180) * Math.cos(LAT * Math.PI / 180) * Math.sin(dlon / 2) ** 2;
      var km = 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(a)));
      if (km < 30) return true;
    }
    return false;
  }

  function mountInto(el, g) {
    if (!el || !isBaik(g, el)) return;
    ensureStyle();
    var slot = el.querySelector(".ew-baik-slot");
    if (!slot) {
      slot = document.createElement("div");
      slot.className = "ew-baik-slot";
      var src = el.lastElementChild;
      if (src && src.style && /11px/.test(src.getAttribute("style") || "") && el.children.length > 2) {
        el.insertBefore(slot, src);
      } else {
        el.appendChild(slot);
      }
    }
    if (slot.getAttribute("data-ready") === "1" && slot.querySelector(".ew-baik-sec")) {
      if (data) renderList(slot);
      return;
    }
    slot.setAttribute("data-ready", "1");
    loadData().then(function () { renderList(slot); startTick(); }).catch(function () {
      slot.removeAttribute("data-ready");
    });
  }

  function scan() {
    document.querySelectorAll(".geo23").forEach(function (el) {
      var id = el.getAttribute("data-id") || "";
      var g = (root.__GEO && root.__GEO[id]) || { id: id };
      var title = el.querySelector(".geo23-n");
      if (title && !g.n) g.n = title.textContent || "";
      mountInto(el, g);
    });
    var src = document.querySelector(".src-view");
    if (src) addSource(src);
  }

  function addSource(view) {
    if (view.querySelector(".ew-baik-src")) return;
    loadData().then(function (j) {
      if (view.querySelector(".ew-baik-src")) return;
      var txt = (j.src && (j.src[lang()] || j.src.uk || j.src.ru)) || "";
      if (!txt) return;
      var sc = view.querySelector("[style*='overflow']") || view;
      var p = document.createElement("p");
      p.className = "ew-baik-src notr";
      p.style.cssText = "color:" + MUTED + ";font-size:12.5px;line-height:1.45;margin:12px 0 0";
      p.textContent = txt;
      sc.appendChild(p);
    }).catch(function () {});
  }

  function startTick() {
    if (tickT) return;
    tickT = root.setInterval(function () {
      if (!document.querySelector(".ew-baik-sec")) return;
      document.querySelectorAll(".ew-baik-slot").forEach(function (slot) {
        if (data) renderList(slot);
      });
    }, 60000);
  }

  function place() {
    var L = lang();
    return {
      id: ID,
      n: L === "en" ? T.placeEn : T.placeUk,
      reg: L === "en" ? T.regEn : (L === "uk" ? T.regUk : T.regRu),
      cc: "KZ",
      lat: LAT,
      lon: LON,
      k: "cosmodrome",
      z: 8.4,
      al: ["баиконур", "байконур", "baikonur", "байқоңыр", "байконыр", "tyuratam", "тюратам", "космодром байконур", "baikonur cosmodrome", "gik-5"],
      imp: 1
    };
  }
  function ensureGeo() {
    try { if (root.__GEO) root.__GEO[ID] = place(); } catch (e) {}
  }
  function openBaikonur() {
    try {
      if (root.__sats23 && typeof root.__sats23.close === "function") root.__sats23.close();
    } catch (e) {}
    ensureGeo();
    if (typeof root.__choose === "function") root.__choose({ kind: "geo", id: ID });
  }

  function boot() {
    ensureStyle();
    ensureGeo();
    scan();
    var _bkTm = null; var obs = new MutationObserver(function () { if (_bkTm || document.hidden) return; _bkTm = setTimeout(function () { _bkTm = null; scan(); ensureGeo(); }, 220); });
    if (document.body) obs.observe(document.body, { childList: true, subtree: true });
    root.addEventListener("ew-lang", function () {
      expanded = false;
      ensureGeo();
      document.querySelectorAll(".ew-baik-slot").forEach(function (slot) {
        slot.removeAttribute("data-ready");
        if (data) renderList(slot);
      });
      var srcP = document.querySelector(".ew-baik-src");
      if (srcP && srcP.parentNode) srcP.parentNode.removeChild(srcP);
      scan();
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  root.__ewOpenBaikonur = openBaikonur;
  root.__ewBaikonur = { open: openBaikonur, ensure: ensureGeo, id: ID };
})(window);
