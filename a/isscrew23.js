/* t673u — ISS current crew on the satellite info sheet, with a fullscreen bio viewer. */
(function () {
  "use strict";
  var SNAP = "a/data/iss_crew.json?v=t673u";
  var API = "https://corquaid.github.io/international-space-station-APIs/JSON/people-in-space.json";
  var LS = "ew_iss_crew_v1";
  var INK = "#e8eef9";
  var SUB = "#a3b3cf";
  var MUTED = "#7a8bab";
  var LINE = "rgba(140,175,230,0.16)";
  var FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif";
  var cssDone = false;
  var inflight = null;
  var viewerEl = null;
  var dayTimer = 0;

  var I18N = {
    title: ["Экипаж", "Crew", "Екіпаж"],
    exp: ["Экспедиция", "Expedition", "Експедиція"],
    launch: ["Старт", "Launch", "Старт"],
    back: ["Назад", "Back", "Назад"],
    arrived: ["Прибытие на МКС", "Arrived at the ISS", "Прибуття на МКС"],
    orbitDays: ["На орбите", "Days in orbit", "На орбіті"],
    career: ["Всего в космосе", "Career time in space", "Усього в космосі"],
    role: ["Должность", "Role", "Посада"],
    agency: ["Агентство", "Agency", "Агентство"],
    craft: ["Корабль", "Spacecraft", "Корабель"]
  };
  var ROLE = {
    commander: ["Командир", "Commander", "Командир"],
    "flight engineer": ["Бортинженер", "Flight Engineer", "Бортінженер"]
  };
  var AGENCY = {
    nasa: "NASA",
    roscosmos: ["Роскосмос", "Roscosmos", "Роскосмос"],
    csa: ["ККА", "CSA", "ККА"],
    esa: "ESA",
    jaxa: "JAXA"
  };

  function lang() {
    var L = "";
    try { L = localStorage.getItem("ew_lang") || ""; } catch (e) {}
    if (!L) L = (document.documentElement && document.documentElement.lang) || "";
    L = String(L).toLowerCase();
    if (L.indexOf("uk") === 0 || L.indexOf("ua") === 0) return "uk";
    if (L.indexOf("en") === 0) return "en";
    return "ru";
  }
  function idx() {
    var L = lang();
    return L === "en" ? 1 : L === "uk" ? 2 : 0;
  }
  function t(key) {
    var a = I18N[key];
    return a ? a[idx()] : key;
  }
  function flag(code) {
    if (!code || String(code).length !== 2) return "";
    var a = String(code).toUpperCase();
    return String.fromCodePoint(127397 + a.charCodeAt(0), 127397 + a.charCodeAt(1));
  }
  function roleOf(raw) {
    if (!raw) return "";
    var k = String(raw).trim().toLowerCase();
    if (ROLE[k]) return ROLE[k][idx()];
    return String(raw).trim();
  }
  function agencyOf(raw) {
    if (!raw) return "";
    var k = String(raw).trim().toLowerCase();
    var a = AGENCY[k];
    if (!a) return String(raw).trim();
    return typeof a === "string" ? a : a[idx()];
  }
  function nameOf(p) {
    var L = lang();
    var n = (L === "uk" && p.name_uk) || (L === "ru" && p.name_ru) || p.name || "";
    return String(n).trim();
  }
  function launchTs(launched) {
    var ts = Number(launched);
    if (!ts) return 0;
    if (ts > 1e12) ts = ts / 1000;
    return ts;
  }
  function daysAboard(launched) {
    var ts = launchTs(launched);
    if (!ts) return -1;
    var n = Math.floor((Date.now() / 1000 - ts) / 86400);
    return n < 0 ? 0 : n;
  }
  function daysWord(n) {
    if (n < 0) return "";
    var L = lang();
    var n10 = n % 10, n100 = n % 100;
    if (L === "en") return n === 1 ? "day" : "days";
    if (L === "uk") return (n10 === 1 && n100 !== 11) ? "доба" : (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) ? "доби" : "діб";
    return (n10 === 1 && n100 !== 11) ? "сутки" : "суток";
  }
  function daysText(n) {
    if (n < 0) return "";
    var L = lang();
    if (L === "en") return n === 1 ? "1 day aboard" : n + " days aboard";
    if (L === "uk") return n + " " + daysWord(n) + " на борту";
    return n + " " + daysWord(n) + " на борту";
  }
  function dateText(launched) {
    var ts = launchTs(launched);
    if (!ts) return "";
    return formatDay(new Date(ts * 1000));
  }
  function formatDay(d) {
    if (!d || isNaN(d.getTime())) return "";
    var dd = d.getUTCDate(), mm = d.getUTCMonth(), yy = d.getUTCFullYear();
    if (lang() === "en") {
      var mon = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      return dd + " " + mon[mm] + " " + yy;
    }
    return (dd < 10 ? "0" : "") + dd + "." + (mm + 1 < 10 ? "0" : "") + (mm + 1) + "." + yy;
  }
  function arrivedText(p) {
    if (p && p.arrived) {
      var m = String(p.arrived).match(/^(\d{4})-(\d{2})-(\d{2})/);
      if (m) return formatDay(new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])));
    }
    return "";
  }
  function photoHi(p) {
    var u = (p && (p.photo_remote || p.photo)) || "";
    if (/upload\.wikimedia\.org\/wikipedia\/commons\/thumb\//.test(u)) {
      return u.replace(/\/\d+px-/, "/1280px-");
    }
    if (/upload\.wikimedia\.org\/wikipedia\/commons\/[^/]+\/[^/]+\/[^/]+\.(jpe?g|png|webp)/i.test(u) && u.indexOf("/thumb/") < 0) {
      try {
        var file = decodeURIComponent(u.split("/").pop());
        return "https://commons.wikimedia.org/wiki/Special:FilePath/" + encodeURIComponent(file) + "?width=1280";
      } catch (e) { /* */ }
    }
    return u;
  }
  function inEva() {
    try {
      if (!window.__astroOn) return false;
      return !!(document.getElementById("ew-sat3d") || document.querySelector(".ew-iss-immersive"));
    } catch (e) { return false; }
  }

  function ensureCss() {
    if (cssDone || document.getElementById("sats23-isscrew-css")) return;
    cssDone = true;
    var s = document.createElement("style");
    s.id = "sats23-isscrew-css";
    s.textContent =
      ".sats23-isscrew{margin:4px 0 2px;font-family:" + FONT + "}" +
      ".sats23-isscrew-h{font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:#8fdcff;font-weight:600;margin:14px 0 8px}" +
      ".sats23-isscm{display:flex;gap:12px;align-items:flex-start;padding:10px 0;border-top:1px solid " + LINE + "}" +
      ".sats23-isscm-ph{flex:0 0 auto;width:72px;height:90px;padding:0;border:none;border-radius:8px;overflow:hidden;background:#0d1a33;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}" +
      ".sats23-isscm-ph img{display:block;width:72px;height:90px;object-fit:cover;object-position:center 18%;background:#0d1a33;pointer-events:none}" +
      ".sats23-isscm-bd{min-width:0;flex:1}" +
      ".sats23-isscm-n{color:" + INK + ";font-size:15px;font-weight:700;line-height:1.25}" +
      ".sats23-isscm-m{color:" + SUB + ";font-size:12px;line-height:1.4;margin-top:3px}" +
      ".sats23-isscm-d{color:" + MUTED + ";font-size:12px;line-height:1.4;margin-top:2px}" +
      ".sats23-isspv{position:fixed;left:0;right:0;top:0;bottom:0;height:100%;z-index:100;background:#050a18;color:" + INK + ";font-family:" + FONT + ";display:flex;flex-direction:column;box-sizing:border-box;-webkit-text-size-adjust:100%}" +
      ".sats23-isspv-head{flex:0 0 auto;position:sticky;top:0;z-index:2;background:#050a18;padding:calc(10px + env(safe-area-inset-top,0px)) calc(14px + env(safe-area-inset-right,0px)) 10px calc(14px + env(safe-area-inset-left,0px));border-bottom:1px solid " + LINE + ";box-shadow:0 8px 18px rgba(0,0,0,0.55)}" +
      ".sats23-isspv-headin{max-width:720px;margin:0 auto}" +
      ".sats23-isspv-back{flex:0 0 auto;display:flex;align-items:center;gap:6px;height:40px;padding:0 14px 0 10px;border-radius:20px;cursor:pointer;color:" + INK + ";font:600 15px " + FONT + ";background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.16);touch-action:manipulation}" +
      ".sats23-isspv-back span{font-size:18px;line-height:1}" +
      ".sats23-isspv-sc{flex:1 1 auto;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:16px calc(16px + env(safe-area-inset-right,0px)) calc(24px + env(safe-area-inset-bottom,0px)) calc(16px + env(safe-area-inset-left,0px))}" +
      ".sats23-isspv-body{max-width:720px;margin:0 auto;display:flex;flex-direction:column;align-items:stretch;gap:4px;width:100%;box-sizing:border-box}" +
      ".sats23-isspv-img{display:block;width:100%;height:auto;max-width:100%;max-height:70svh;object-fit:contain;object-position:center;border-radius:12px;background:#0d1a33;margin-bottom:10px}" +
      ".sats23-isspv-k{color:#6ee7b7;font-size:14px;font-weight:600;text-align:left;line-height:1.4;margin:2px 0 0}" +
      ".sats23-isspv-t{color:" + INK + ";font-size:22px;font-weight:700;text-align:left;line-height:1.3;margin:4px 0 8px}" +
      ".sats23-isspv-row{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;padding:11px 0;border-top:1px solid " + LINE + "}" +
      ".sats23-isspv-lab{color:" + SUB + ";font-size:13px;padding-top:2px;flex:0 1 auto}" +
      ".sats23-isspv-val{color:" + INK + ";font-size:15px;font-weight:600;text-align:right;max-width:62%;line-height:1.35}" +
      ".sats23-isspv-val .iss-flag{font-style:normal;font-weight:400}";
    document.head.appendChild(s);
  }

  function normName(s) {
    return String(s || "").toLowerCase().replace(/ё/g, "е").replace(/[^a-zа-яіїєґ0-9]+/gi, " ").trim();
  }
  function findLocal(snap, name) {
    var people = (snap && snap.people) || [];
    var want = normName(name);
    if (!want) return null;
    for (var i = 0; i < people.length; i++) {
      var p = people[i];
      var keys = [p.name, p.name_ru, p.name_uk, p.id];
      for (var k = 0; k < keys.length; k++) {
        if (keys[k] && (normName(keys[k]) === want || want.indexOf(normName(keys[k])) >= 0 || normName(keys[k]).indexOf(want) >= 0)) return p;
      }
    }
    return null;
  }
  function fromApi(api, snap) {
    if (!api || !api.people) return null;
    var list = [];
    for (var i = 0; i < api.people.length; i++) {
      var a = api.people[i];
      if (!a || a.iss !== true) continue;
      var loc = findLocal(snap, a.name) || {};
      var rec = {
        id: loc.id || String(a.name || "").toLowerCase().replace(/[^a-z0-9]+/g, "_"),
        name: a.name || loc.name || "",
        name_ru: loc.name_ru || "",
        name_uk: loc.name_uk || "",
        role: a.position || loc.role || "",
        agency: a.agency || loc.agency || "",
        flag: a.flag_code || loc.flag || "",
        country: a.country || loc.country || "",
        launched: a.launched || loc.launched || 0,
        arrived: loc.arrived || "",
        spacecraft: a.spacecraft || loc.spacecraft || "",
        photo: loc.photo || "",
        photo_remote: a.image || loc.photo_remote || "",
        career_prior: (typeof a.days_in_space === "number" ? a.days_in_space : (loc.career_prior || 0))
      };
      if (rec.name || rec.photo) list.push(rec);
    }
    if (!list.length) return null;
    var exp = api.iss_expedition || (snap && snap.expedition) || 0;
    return {
      snapshot: (snap && snap.snapshot) || "",
      fetched: new Date().toISOString().slice(0, 10),
      expedition: exp,
      people: list
    };
  }
  function parseSnap(raw) {
    if (!raw || !raw.people || !raw.people.length) return null;
    return raw;
  }
  function readLs() {
    try {
      var o = JSON.parse(localStorage.getItem(LS) || "null");
      if (o && o.people && o.people.length) return o;
    } catch (e) {}
    return null;
  }
  function writeLs(data) {
    try { localStorage.setItem(LS, JSON.stringify(data)); } catch (e) {}
  }
  function pickInitial(snap) {
    var ls = readLs();
    if (!ls) return snap;
    if (!snap) return ls;
    if (ls.fetched && snap.snapshot && ls.fetched >= snap.snapshot) return ls;
    return snap;
  }
  function fetchJson(url, timeoutMs, cacheMode) {
    var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    var tmr = setTimeout(function () { try { ctrl && ctrl.abort(); } catch (e) {} }, timeoutMs || 7000);
    var opt = { credentials: "omit" };
    if (cacheMode) opt.cache = cacheMode;
    if (ctrl) opt.signal = ctrl.signal;
    return fetch(url, opt).then(function (r) {
      clearTimeout(tmr);
      if (!r.ok) throw new Error("http " + r.status);
      return r.json();
    }).catch(function (err) {
      clearTimeout(tmr);
      throw err;
    });
  }
  function loadAll() {
    if (inflight) return inflight;
    inflight = fetchJson(SNAP, 5000, "default").then(parseSnap).catch(function () { return readLs(); }).then(function (snap) {
      var first = pickInitial(snap);
      return fetchJson(API, 7000, "no-store").then(function (api) {
        var merged = fromApi(api, snap || first);
        if (merged) {
          writeLs(merged);
          return merged;
        }
        return first;
      }).catch(function () { return first; });
    }).then(function (data) {
      inflight = null;
      return data;
    }).catch(function () {
      inflight = null;
      return readLs();
    });
    return inflight;
  }
  function addText(parent, cls, text) {
    if (!text) return;
    var d = document.createElement("div");
    d.className = cls;
    d.textContent = text;
    parent.appendChild(d);
  }

  function addRow(parent, lab, val, html) {
    if (!val && !html) return;
    var row = document.createElement("div");
    row.className = "sats23-isspv-row";
    var l = document.createElement("div");
    l.className = "sats23-isspv-lab";
    l.textContent = lab;
    var v = document.createElement("div");
    v.className = "sats23-isspv-val notr";
    if (html) v.innerHTML = html;
    else v.textContent = val;
    row.appendChild(l);
    row.appendChild(v);
    parent.appendChild(row);
  }

  function paintDays(el, n) {
    if (!el || n < 0) return;
    var api = window.__sats23;
    if (api && api.paintOdo) {
      try { api.paintOdo(el, n); return; } catch (e) { /* */ }
    }
    el.textContent = String(n);
    if (window.__satsEnsure) window.__satsEnsure(function () {
      try { window.__sats23 && window.__sats23.paintOdo && window.__sats23.paintOdo(el, n); } catch (x) {}
    });
  }

  function fillDays(row, n, career) {
    if (!row) return;
    var odo = row.querySelector(".sats23-isspv-odo");
    var unit = row.querySelector(".sats23-isspv-unit");
    if (odo) paintDays(odo, n);
    if (unit) unit.textContent = daysWord(n);
    var car = row.querySelector(".sats23-isspv-career");
    if (car) {
      if (career > 0 && n >= 0) {
        var tot = career + n;
        car.textContent = t("career") + " · " + tot + " " + daysWord(tot);
        car.style.display = "";
      } else car.style.display = "none";
    }
  }

  function hideViewer() {
    if (dayTimer) { clearInterval(dayTimer); dayTimer = 0; }
    if (!viewerEl) return;
    if (viewerEl._onKey) document.removeEventListener("keydown", viewerEl._onKey);
    if (viewerEl.parentNode) viewerEl.parentNode.removeChild(viewerEl);
    viewerEl = null;
  }

  function openViewer(p) {
    if (!p || inEva()) return;
    hideViewer();
    ensureCss();
    var name = nameOf(p);
    var role = roleOf(p.role);
    var ag = agencyOf(p.agency);
    var fl = flag(p.flag);
    var craft = (p.spacecraft || "").trim();
    var arrived = arrivedText(p);
    var launched = dateText(p.launched);
    var photo = photoHi(p) || p.photo || p.photo_remote || "";
    var exp = p._expedition || 0;
    var prior = typeof p.career_prior === "number" ? p.career_prior : 0;

    var el = document.createElement("div");
    el.className = "sats23-isspv notr";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-label", name || t("title"));

    var head = document.createElement("div");
    head.className = "sats23-isspv-head";
    var headin = document.createElement("div");
    headin.className = "sats23-isspv-headin";
    var back = document.createElement("button");
    back.type = "button";
    back.className = "sats23-isspv-back";
    back.setAttribute("aria-label", t("back"));
    back.innerHTML = "<span>←</span>" + t("back");
    back.addEventListener("click", hideViewer);
    headin.appendChild(back);
    head.appendChild(headin);
    el.appendChild(head);

    var sc = document.createElement("div");
    sc.className = "sats23-isspv-sc";
    var body = document.createElement("div");
    body.className = "sats23-isspv-body";

    if (photo) {
      var img = document.createElement("img");
      img.className = "sats23-isspv-img";
      img.alt = "";
      img.referrerPolicy = "no-referrer";
      img.decoding = "async";
      img.src = photo;
      img.addEventListener("error", function () {
        if (p.photo && img.src !== p.photo) img.src = p.photo;
        else if (p.photo_remote && img.src !== p.photo_remote) img.src = p.photo_remote;
      });
      body.appendChild(img);
    }

    if (exp) {
      var k = document.createElement("div");
      k.className = "sats23-isspv-k notr";
      k.textContent = t("exp") + " " + exp;
      body.appendChild(k);
    }
    if (name) {
      var tit = document.createElement("div");
      tit.className = "sats23-isspv-t notr";
      tit.textContent = name;
      body.appendChild(tit);
    }

    if (fl || ag) {
      var agHtml = (fl ? "<span class=\"iss-flag\">" + fl + "</span>  " : "") + (ag ? ag.replace(/&/g, "&amp;").replace(/</g, "&lt;") : "");
      addRow(body, t("agency"), "", agHtml);
    }
    if (role) addRow(body, t("role"), role);
    if (craft) addRow(body, t("craft"), craft);
    if (arrived) addRow(body, t("arrived"), arrived);
    else if (launched) addRow(body, t("launch"), launched);

    var days = daysAboard(p.launched);
    var daysRow = null;
    if (days >= 0) {
      daysRow = document.createElement("div");
      daysRow.className = "sats23-isspv-row";
      var lab = document.createElement("div");
      lab.className = "sats23-isspv-lab";
      lab.textContent = t("orbitDays");
      var right = document.createElement("div");
      right.style.cssText = "text-align:right;max-width:62%";
      var odo = document.createElement("div");
      odo.className = "sats23-odo oh-mini sats23-isspv-odo";
      odo.setAttribute("aria-hidden", "true");
      right.appendChild(odo);
      var unit = document.createElement("div");
      unit.className = "sats23-isspv-unit";
      unit.style.cssText = "color:" + MUTED + ";font-size:11px;margin-top:3px;font-weight:600";
      right.appendChild(unit);
      var car = document.createElement("div");
      car.className = "sats23-isspv-career";
      car.style.cssText = "color:" + MUTED + ";font-size:12px;margin-top:4px;font-weight:500;display:none";
      right.appendChild(car);
      daysRow.appendChild(lab);
      daysRow.appendChild(right);
      body.appendChild(daysRow);
      fillDays(daysRow, days, prior);
    }

    sc.appendChild(body);
    el.appendChild(sc);

    var onKey = function (e) { if (e.key === "Escape") hideViewer(); };
    el._onKey = onKey;
    document.addEventListener("keydown", onKey);
    document.body.appendChild(el);
    viewerEl = el;
    if (daysRow) {
      dayTimer = setInterval(function () {
        if (!viewerEl) return;
        fillDays(daysRow, daysAboard(p.launched), prior);
      }, 60000);
    }
  }

  function render(el, data) {
    if (!el) return;
    el.innerHTML = "";
    if (!data || !data.people || !data.people.length) return;
    ensureCss();
    var h = document.createElement("div");
    h.className = "sats23-isscrew-h";
    var title = t("title");
    if (data.expedition) title += "  ·  " + t("exp") + " " + data.expedition;
    h.textContent = title;
    el.appendChild(h);
    for (var i = 0; i < data.people.length; i++) {
      var p = data.people[i];
      p._expedition = data.expedition || 0;
      var name = nameOf(p);
      var role = roleOf(p.role);
      var ag = agencyOf(p.agency);
      var fl = flag(p.flag);
      var launched = dateText(p.launched);
      var days = daysText(daysAboard(p.launched));
      var craft = (p.spacecraft || "").trim();
      var photo = p.photo || p.photo_remote || "";
      if (!name && !photo && !role) continue;
      var row = document.createElement("div");
      row.className = "sats23-isscm";
      if (photo) {
        var ph = document.createElement("button");
        ph.type = "button";
        ph.className = "sats23-isscm-ph";
        ph.setAttribute("aria-label", name || t("title"));
        var img = document.createElement("img");
        img.alt = "";
        img.width = 72;
        img.height = 90;
        img.loading = "lazy";
        img.decoding = "async";
        img.src = photo;
        img.addEventListener("error", (function (box, remote, used) {
          return function () {
            if (remote && used !== remote) {
              this.src = remote;
              return;
            }
            box.style.display = "none";
          };
        })(ph, p.photo_remote || "", photo));
        ph.appendChild(img);
        ph.addEventListener("click", (function (person) {
          return function (e) {
            e.preventDefault();
            e.stopPropagation();
            openViewer(person);
          };
        })(p));
        row.appendChild(ph);
      }
      var bd = document.createElement("div");
      bd.className = "sats23-isscm-bd";
      if (name) {
        var nm = document.createElement("div");
        nm.className = "sats23-isscm-n notr";
        nm.textContent = name;
        bd.appendChild(nm);
      }
      var mid = [];
      if (fl || ag) mid.push((fl ? fl + "  " : "") + ag);
      if (role) mid.push(role);
      addText(bd, "sats23-isscm-m", mid.join("  ·  "));
      var low = [];
      if (craft) low.push(craft);
      if (launched) low.push((t("launch") + " " + launched).trim());
      if (days) low.push(days);
      addText(bd, "sats23-isscm-d", low.join("  ·  "));
      row.appendChild(bd);
      el.appendChild(row);
    }
  }
  function mount(el) {
    if (!el) return;
    ensureCss();
    if (!el.getAttribute("data-isscrew")) {
      el.setAttribute("data-isscrew", "1");
    }
    var snapP = fetchJson(SNAP, 5000, "default").then(parseSnap).catch(function () { return null; });
    snapP.then(function (snap) {
      var first = pickInitial(snap);
      if (first) render(el, first);
    });
    loadAll().then(function (data) {
      if (data && el.isConnected) render(el, data);
    });
  }
  function sources(L) {
    var i = L === "uk" ? 1 : L === "en" ? 2 : 0;
    return [
      "Экипаж МКС: состав текущей экспедиции — NASA и Роскосмос; оперативные данные — People in Space API (C. Quaid), сверка с таблицей текущего экипажа МКС в Википедии; фото — официальные портреты агентств (Wikimedia Commons). Дни на орбите считаются с момента старта текущей миссии (поле launched того же API); прибытие на МКС — день стыковки по сообщениям NASA (для текущих экипажей совпадает с календарным днём старта). Предыдущий лётный стаж — days_in_space того же API. Список обновляется при открытии карточки МКС; если сети нет — снимок на 30 ноября 2026 г.",
      "Екіпаж МКС: склад поточної експедиції — NASA і Роскосмос; оперативні дані — People in Space API (C. Quaid), звірка з таблицею поточного екіпажу МКС у Вікіпедії; фото — офіційні портрети агентств (Wikimedia Commons). Дні на орбіті рахуються від старту поточної місії (поле launched того самого API); прибуття на МКС — день стикування за повідомленнями NASA (для поточних екіпажів збігається з календарним днем старту). Попередній льотний стаж — days_in_space того самого API. Список оновлюється при відкритті картки МКС; якщо мережі немає — знімок на 30 листопада 2026 р.",
      "ISS crew: current expedition roster from NASA and Roscosmos; live data from the People in Space API (C. Quaid), checked against Wikipedia’s current ISS crew table; photos are official agency portraits (Wikimedia Commons). Days in orbit are counted from the current mission’s launch (the API launched field); arrival at the ISS is the docking calendar day from NASA (for the current crews, the same calendar day as launch). Prior flight time is the API days_in_space figure. The list refreshes when the ISS card is opened; if the network is unavailable, a 30 November 2026 snapshot is shown."
    ][i];
  }
  window.__ewIssCrew = { mount: mount, sources: sources, close: hideViewer };
})();
