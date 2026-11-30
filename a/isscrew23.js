/* t650u — ISS current crew on the satellite info sheet. */
(function () {
  "use strict";
  var SNAP = "a/data/iss_crew.json?v=t650u";
  var API = "https://corquaid.github.io/international-space-station-APIs/JSON/people-in-space.json";
  var LS = "ew_iss_crew_v1";
  var INK = "#e8eef9";
  var SUB = "#a3b3cf";
  var MUTED = "#7a8bab";
  var LINE = "rgba(140,175,230,0.16)";
  var FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif";
  var cssDone = false;
  var inflight = null;

  var I18N = {
    title: ["Экипаж", "Crew", "Екіпаж"],
    exp: ["Экспедиция", "Expedition", "Експедиція"],
    launch: ["Старт", "Launch", "Старт"]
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
  function daysAboard(launched) {
    var ts = Number(launched);
    if (!ts) return -1;
    if (ts > 1e12) ts = ts / 1000;
    var n = Math.floor((Date.now() / 1000 - ts) / 86400);
    return n < 0 ? 0 : n;
  }
  function daysText(n) {
    if (n < 0) return "";
    var L = lang();
    var n10 = n % 10, n100 = n % 100;
    if (L === "en") return n === 1 ? "1 day aboard" : n + " days aboard";
    if (L === "uk") {
      var w = (n10 === 1 && n100 !== 11) ? "доба" : (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) ? "доби" : "діб";
      return n + " " + w + " на борту";
    }
    var wr = (n10 === 1 && n100 !== 11) ? "сутки" : "суток";
    return n + " " + wr + " на борту";
  }
  function dateText(launched) {
    var ts = Number(launched);
    if (!ts) return "";
    if (ts > 1e12) ts = ts / 1000;
    var d = new Date(ts * 1000);
    if (isNaN(d.getTime())) return "";
    var dd = d.getUTCDate(), mm = d.getUTCMonth(), yy = d.getUTCFullYear();
    if (lang() === "en") {
      var mon = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      return dd + " " + mon[mm] + " " + yy;
    }
    return (dd < 10 ? "0" : "") + dd + "." + (mm + 1 < 10 ? "0" : "") + (mm + 1) + "." + yy;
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
      ".sats23-isscm-ph{flex:0 0 auto;width:72px;height:90px;border-radius:8px;overflow:hidden;background:#0d1a33}" +
      ".sats23-isscm-ph img{display:block;width:72px;height:90px;object-fit:cover;object-position:center 18%;background:#0d1a33}" +
      ".sats23-isscm-bd{min-width:0;flex:1}" +
      ".sats23-isscm-n{color:" + INK + ";font-size:15px;font-weight:700;line-height:1.25}" +
      ".sats23-isscm-m{color:" + SUB + ";font-size:12px;line-height:1.4;margin-top:3px}" +
      ".sats23-isscm-d{color:" + MUTED + ";font-size:12px;line-height:1.4;margin-top:2px}";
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
        launched: a.launched || loc.launched || 0,
        spacecraft: a.spacecraft || loc.spacecraft || "",
        photo: loc.photo || "",
        photo_remote: a.image || loc.photo_remote || ""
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
    var t = setTimeout(function () { try { ctrl && ctrl.abort(); } catch (e) {} }, timeoutMs || 7000);
    var opt = { credentials: "omit" };
    if (cacheMode) opt.cache = cacheMode;
    if (ctrl) opt.signal = ctrl.signal;
    return fetch(url, opt).then(function (r) {
      clearTimeout(t);
      if (!r.ok) throw new Error("http " + r.status);
      return r.json();
    }).catch(function (err) {
      clearTimeout(t);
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
        var ph = document.createElement("div");
        ph.className = "sats23-isscm-ph";
        var img = document.createElement("img");
        img.alt = name || "";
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
      "Экипаж МКС: состав текущей экспедиции — NASA и Роскосмос; оперативные данные — People in Space API (C. Quaid), сверка с таблицей текущего экипажа МКС в Википедии; фото — официальные портреты агентств (Wikimedia Commons). Список обновляется при открытии карточки МКС; если сети нет — снимок на 30 ноября 2026 г.",
      "Екіпаж МКС: склад поточної експедиції — NASA і Роскосмос; оперативні дані — People in Space API (C. Quaid), звірка з таблицею поточного екіпажу МКС у Вікіпедії; фото — офіційні портрети агентств (Wikimedia Commons). Список оновлюється при відкритті картки МКС; якщо мережі немає — знімок на 30 листопада 2026 р.",
      "ISS crew: current expedition roster from NASA and Roscosmos; live data from the People in Space API (C. Quaid), checked against Wikipedia’s current ISS crew table; photos are official agency portraits (Wikimedia Commons). The list refreshes when the ISS card is opened; if the network is unavailable, a 30 November 2026 snapshot is shown."
    ][i];
  }
  window.__ewIssCrew = { mount: mount, sources: sources };
})();
