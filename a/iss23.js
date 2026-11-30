/*! Eklektik World t576u — fly up to the ISS in astronaut free-flight and inspect the NASA 3D model. */
(function () {
  if (window.__iss23 && window.__iss23._v === "t576u") return;
  var ISS = 25544;
  var FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif";
  var opening = false, inspectOn = false, hint = null, chip = null, scanT = 0, srcObs = null;

  function lang() {
    try {
      var d = document.documentElement.getAttribute("data-lg") || document.documentElement.lang || window.__langUI || window.__lang || "";
      if (/^uk|^ua/i.test(d)) return "uk";
      if (/^en/i.test(d)) return "en";
      if (/^ru/i.test(d)) return "ru";
    } catch (e) { /* */ }
    return "ru";
  }
  function tr(map) {
    var L = lang();
    return (L === "en" ? map.en : L === "uk" ? map.uk : map.ru) || map.ru;
  }

  var TXT = {
    chip: { uk: "МКС", ru: "МКС", en: "ISS" },
    go: { uk: "Розглянути МКС зблизька", ru: "Рассмотреть МКС вплотную", en: "Inspect the ISS up close" },
    wait: { uk: "Наближаємось до МКС…", ru: "Приближаемся к МКС…", en: "Approaching the ISS…" },
    src: {
      uk: "3D-модель МКС: NASA Visualization Technology Applications and Development (ISS_stationary), NASA 3D Resources. Орбітальне положення — CelesTrak / TLE NORAD 25544.",
      ru: "3D-модель МКС: NASA Visualization Technology Applications and Development (ISS_stationary), NASA 3D Resources. Орбитальное положение — CelesTrak / TLE NORAD 25544.",
      en: "ISS 3D model: NASA Visualization Technology Applications and Development (ISS_stationary), NASA 3D Resources. Orbit position from CelesTrak / TLE NORAD 25544."
    }
  };

  function ensureCss() {
    if (document.getElementById("iss23-css")) return;
    var s = document.createElement("style");
    s.id = "iss23-css";
    s.textContent =
      ".ew-iss-inspect .astro-thrust{visibility:hidden!important;pointer-events:none!important}" +
      ".ew-iss-chip{position:fixed;top:calc(10px + env(safe-area-inset-top,0px));right:calc(14px + env(safe-area-inset-right,0px));z-index:46;" +
        "pointer-events:auto;display:none;align-items:center;gap:8px;height:40px;padding:0 14px 0 10px;border-radius:12px;" +
        "color:#ffe9a8;font:800 14px/1 " + FONT + ";letter-spacing:.06em;" +
        "background:rgba(12,22,44,0.74);border:1px solid rgba(255,200,60,0.55);" +
        "backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);cursor:pointer;" +
        "touch-action:manipulation;-webkit-appearance:none;appearance:none}" +
      ".ew-iss-chip i{display:block;width:22px;height:10px;border-radius:1px;background:linear-gradient(90deg,#c9a24a,#ffe9a8 40%,#c9a24a);box-shadow:0 0 8px rgba(255,220,120,.65);flex:none}" +
      ".ew-iss-hint{position:fixed;left:50%;bottom:calc(22px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:46;" +
        "pointer-events:none;display:none;max-width:86vw;padding:8px 14px;border-radius:14px;" +
        "color:#e8eef9;font:600 14px/1.3 " + FONT + ";text-align:center;" +
        "background:rgba(8,14,32,0.62);border:1px solid rgba(130,170,230,0.22);" +
        "backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}";
    document.head.appendChild(s);
  }

  function ensureChip() {
    if (chip) return chip;
    ensureCss();
    var b = document.createElement("button");
    b.type = "button";
    b.className = "ew-iss-chip notr";
    b.innerHTML = "<i></i><span></span>";
    b.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      go();
    });
    document.body.appendChild(b);
    chip = b;
    relabel();
    return b;
  }

  function ensureHint() {
    if (hint) return hint;
    ensureCss();
    var d = document.createElement("div");
    d.className = "ew-iss-hint notr";
    document.body.appendChild(d);
    hint = d;
    return d;
  }

  function relabel() {
    if (chip) {
      var lab = tr(TXT.chip);
      chip.setAttribute("aria-label", tr(TXT.go));
      var sp = chip.querySelector("span");
      if (sp) sp.textContent = lab;
    }
    if (hint && hint.style.display === "block") hint.textContent = tr(TXT.wait);
  }

  function astroOn() { return !!window.__astroOn; }
  function inSpace() {
    try {
      var m = window.__spaceMode;
      if (typeof m === "function") m = m();
      return m === "space";
    } catch (e) { return false; }
  }

  function showChip(on) {
    ensureChip();
    chip.style.display = on ? "flex" : "none";
  }
  function showHint(on) {
    ensureHint();
    hint.textContent = tr(TXT.wait);
    hint.style.display = on ? "block" : "none";
  }

  function loadSatview(cb) {
    var w = window;
    if (w.__ewSat3d) { cb(); return; }
    if (typeof w.__satsEnsure === "function") {
      w.__satsEnsure(function () { waitSat3d(cb, 0); });
      return;
    }
    if (w.__loadSats) w.__loadSats();
    waitSat3d(cb, 0);
  }

  function waitSat3d(cb, n) {
    if (window.__ewSat3d) { cb(); return; }
    if (n > 80) { cb(); return; }
    setTimeout(function () { waitSat3d(cb, n + 1); }, 50);
  }

  function prefetch() {
    loadSatview(function () {
      try { window.__ewSat3d && window.__ewSat3d.prefetchIss && window.__ewSat3d.prefetchIss(); } catch (e) { /* */ }
    });
    try { fetch("a/satv/iss.glb", { credentials: "same-origin" }); } catch (e) { /* */ }
  }

  function go() {
    if (!astroOn() || inspectOn || opening) return;
    prefetch();
    showHint(true);
    var S = window.__sats23;
    if (S && typeof S.select === "function") {
      S.select(ISS);
      return;
    }
    loadSatview(function () {
      var s2 = window.__sats23;
      if (s2 && typeof s2.select === "function") s2.select(ISS);
      else afterFly();
    });
  }

  function afterFly() {
    if (inspectOn || opening) return;
    opening = true;
    showHint(true);
    prefetch();
    var start = performance.now();
    var tryOpen = function () {
      var api = window.__ewSat3d;
      var wait = Math.max(0, 960 - (performance.now() - start));
      setTimeout(function () {
        if (!astroOn()) { opening = false; showHint(false); return; }
        if (!api || typeof api.openImmersive !== "function") {
          if (performance.now() - start < 8000) {
            loadSatview(function () { api = window.__ewSat3d; if (api && api.openImmersive) openNow(api); else { opening = false; showHint(false); } });
          } else { opening = false; showHint(false); }
          return;
        }
        openNow(api);
      }, wait);
    };
    tryOpen();
  }

  function openNow(api) {
    try {
      api.openImmersive({
        key: "iss",
        title: tr(TXT.chip),
        name: "ISS (Zarya)",
        lang: lang()
      });
      inspectOn = true;
      opening = false;
      showHint(false);
      showChip(false);
    } catch (e) {
      opening = false;
      showHint(false);
    }
  }

  function closeInspect() {
    inspectOn = false;
    opening = false;
    showHint(false);
    try { window.__ewSat3d && window.__ewSat3d.close && window.__ewSat3d.close(); } catch (e) { /* */ }
    sync();
  }

  function onBackCapture(e) {
    if (!inspectOn) return;
    var t = e.target;
    if (!t || !t.closest) return;
    if (!t.closest(".astro-back")) return;
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
    closeInspect();
  }

  function addSource(view) {
    if (!view || view.querySelector(".ew-iss-src")) return;
    var sc = view.querySelector("[style*='overflow']") || view;
    var p = document.createElement("p");
    p.className = "ew-iss-src notr";
    p.style.cssText = "color:#8b9bb3;font-size:12.5px;line-height:1.45;margin:12px 0 0";
    p.textContent = tr(TXT.src);
    sc.appendChild(p);
  }

  function watchSources() {
    if (srcObs) return;
    var hook = function () {
      var v = document.querySelector(".src-view");
      if (v) addSource(v);
    };
    hook();
    try {
      srcObs = new MutationObserver(hook);
      srcObs.observe(document.body, { childList: true, subtree: true });
    } catch (e) { /* */ }
  }

  function sync() {
    var on = astroOn() && inSpace() && !inspectOn;
    showChip(on);
    if (on) prefetch();
    if (!astroOn() && inspectOn) closeInspect();
    relabel();
  }

  function boot() {
    ensureCss();
    document.addEventListener("click", onBackCapture, true);
    document.addEventListener("pointerup", onBackCapture, true);
    window.addEventListener("ew-iss-close", function () {
      inspectOn = false;
      opening = false;
      showHint(false);
      sync();
    });
    window.addEventListener("ew-lang", relabel);
    watchSources();
    if (!scanT) scanT = setInterval(sync, 400);
    sync();
  }

  window.__ewIssApproach = afterFly;
  window.__iss23 = { _v: "t576u", go: go, close: closeInspect };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
