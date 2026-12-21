/*! Eklektik World t597u — first-person EVA free-flight around the ISS in astronaut mode. */
(function () {
  if (window.__iss23 && window.__iss23._v === "t928u") return;
  var ISS = 25544;
  var FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif";
  var opening = false, inspectOn = false, hint = null, chip = null, scanT = 0, srcObs = null;
  var stick = null, knob = null, vert = null, stickPid = -1;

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
    go: { uk: "Політати біля МКС", ru: "Полетать у МКС", en: "Fly around the ISS" },
    leave: { uk: "Вийти від МКС до польоту в скафандрі", ru: "Выйти от МКС в полёт в скафандре", en: "Leave the ISS and return to spaceflight" },
    wait: { uk: "Наближаємось до МКС…", ru: "Приближаемся к МКС…", en: "Approaching the ISS…" },
    src: {
      uk: "3D-модель МКС: NASA Visualization Technology Applications and Development (ISS_stationary), NASA 3D Resources. Орбітальне положення — CelesTrak / TLE NORAD 25544. Знімки Землі — NASA Blue Marble Next Generation (NASA Earth Observatory, сервіс NASA GIBS; суспільне надбання).",
      ru: "3D-модель МКС: NASA Visualization Technology Applications and Development (ISS_stationary), NASA 3D Resources. Орбитальное положение — CelesTrak / TLE NORAD 25544. Снимки Земли — NASA Blue Marble Next Generation (NASA Earth Observatory, сервис NASA GIBS; общественное достояние).",
      en: "ISS 3D model: NASA Visualization Technology Applications and Development (ISS_stationary), NASA 3D Resources. Orbit position from CelesTrak / TLE NORAD 25544. Earth imagery: NASA Blue Marble Next Generation (NASA Earth Observatory, served by NASA GIBS; public domain)."
    }
  };

  function setInput(x, y, u) {
    var cur = window.__issEvaIn || { x: 0, y: 0, u: 0 };
    if (x != null) cur.x = x;
    if (y != null) cur.y = y;
    if (u != null) cur.u = u;
    window.__issEvaIn = cur;
  }

  function ensureCss() {
    if (document.getElementById("iss23-css")) return;
    var s = document.createElement("style");
    s.id = "iss23-css";
    s.textContent =
      ".ew-iss-inspect .astro-thrust{visibility:hidden!important;pointer-events:none!important}" +
      /* t666u: no satellite-count pill while in astronaut mode (it popped up after tapping МКС) */
      "body.astro-on .sats23-cnt{display:none!important}" +
      "@keyframes ewIssFloat{0%,100%{transform:translate3d(-1px,-1.5px,0) rotate(-3.5deg);filter:drop-shadow(0 0 4px rgba(255,215,110,.55))}50%{transform:translate3d(2px,1.5px,0) rotate(3.5deg);filter:drop-shadow(0 0 8px rgba(255,230,150,.88))}}" +
      "@keyframes ewIssTap{0%{transform:scale(1)}28%{transform:scale(.90)}66%{transform:scale(1.06)}100%{transform:scale(1)}}" +
      "@keyframes ewIssBoost{0%{transform:translate3d(0,0,0) scale(1)}40%{transform:translate3d(4px,-2px,0) scale(1.16) rotate(8deg)}100%{transform:translate3d(0,0,0) scale(1)}}" +
      "@keyframes ewIssSheen{0%{transform:translateX(-140%) skewX(-22deg);opacity:0}25%{opacity:.85}100%{transform:translateX(240%) skewX(-22deg);opacity:0}}" +
      ".ew-iss-chip{position:fixed;top:calc(28px + env(safe-area-inset-top,0px));right:calc(24px + env(safe-area-inset-right,0px));z-index:46;" +
        "pointer-events:auto;display:none;align-items:center;gap:9px;height:50px;min-height:50px;padding:0 16px 0 11px;border-radius:14px;overflow:hidden;" +
        "color:#fff2c6;font:800 17px/1 " + FONT + ";letter-spacing:.08em;text-shadow:0 1px 5px rgba(0,0,0,0.78);" +
        "background:rgba(12,22,44,0.28);border:1px solid rgba(255,205,70,0.40);" +
        "backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);cursor:pointer;" +
        "transition:border-color .22s ease,box-shadow .22s ease,background .22s ease;" +
        "touch-action:manipulation;-webkit-appearance:none;appearance:none}" +
      ".ew-iss-chip:after{content:'';position:absolute;top:-20%;left:0;width:44%;height:140%;pointer-events:none;opacity:0;" +
        "background:linear-gradient(90deg,transparent,rgba(255,240,185,0.55),transparent)}" +
      ".ew-iss-chip.ew-iss-tap{animation:ewIssTap .38s cubic-bezier(.22,1.28,.36,1);border-color:rgba(255,232,145,.88);background:rgba(36,48,74,0.46);box-shadow:0 0 18px rgba(255,210,95,.55)}" +
      ".ew-iss-chip.ew-iss-tap:after{animation:ewIssSheen .46s ease-out}" +
      ".ew-iss-chip i{display:flex;align-items:center;justify-content:center;width:36px;height:22px;flex:none}" +
      ".ew-iss-chip i svg{display:block;width:36px;height:22px;animation:ewIssFloat 4s ease-in-out infinite;will-change:transform,filter}" +
      ".ew-iss-chip.ew-iss-tap i svg{animation:ewIssBoost .42s cubic-bezier(.22,1.2,.36,1),ewIssFloat 4s ease-in-out .42s infinite}" +
      ".ew-iss-hint{position:fixed;left:50%;bottom:calc(22px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:46;" +
        "pointer-events:none;display:none;max-width:88vw;padding:4px 8px;border-radius:0;" +
        "color:#ffffff;font:700 15px/1.3 " + FONT + ";letter-spacing:.02em;text-align:center;" +
        "text-shadow:0 1px 3px rgba(0,0,0,0.96),0 2px 12px rgba(0,0,0,0.88),0 0 20px rgba(0,0,0,0.65);" +
        "background:none;border:none;backdrop-filter:none;-webkit-backdrop-filter:none}" +
      ".ew-iss-stick{position:fixed;left:auto;right:calc(24px + env(safe-area-inset-right,0px));bottom:calc(28px + env(safe-area-inset-bottom,0px));" +
        "z-index:45;display:none;width:146px;height:146px;box-sizing:border-box;padding:0;" +
        "grid-template-columns:repeat(3,46px);grid-template-rows:repeat(3,46px);gap:4px;" +
        "background:none;border:none;pointer-events:none;-webkit-user-select:none;user-select:none}" +
      ".ew-iss-stick b{width:46px;height:46px;display:flex;align-items:center;justify-content:center;border-radius:14px;cursor:pointer;" +
        "pointer-events:auto;touch-action:none;box-sizing:border-box;" +
        "background:rgba(12,22,44,0.34);border:1px solid rgba(160,195,245,0.26);" +
        "backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);box-shadow:0 4px 14px rgba(0,0,0,0.28)}" +
      ".ew-iss-stick b.on{background:rgba(180,220,255,0.28);border-color:rgba(210,235,255,0.52);box-shadow:inset 0 0 0 1px rgba(210,235,255,.35),0 0 12px rgba(140,200,255,.28)}" +
      ".ew-iss-stick b svg{display:block;opacity:.88}" +
      ".ew-iss-stick b[data-d=f]{grid-column:2;grid-row:1}" +
      ".ew-iss-stick b[data-d=l]{grid-column:1;grid-row:2}" +
      ".ew-iss-stick b[data-d=r]{grid-column:3;grid-row:2}" +
      ".ew-iss-stick b[data-d=b]{grid-column:2;grid-row:3}" +
      ".ew-iss-vert{position:fixed;left:calc(24px + env(safe-area-inset-left,0px));right:auto;bottom:calc(28px + env(safe-area-inset-bottom,0px));" +
        "z-index:45;display:none;width:48px;height:auto;padding:0;box-sizing:border-box;" +
        "flex-direction:column;gap:10px;background:none;border:none;" +
        "-webkit-user-select:none;user-select:none;pointer-events:none}" +
      ".ew-iss-vert b{flex:0 0 48px;width:48px;height:48px;display:flex;align-items:center;justify-content:center;border-radius:15px;cursor:pointer;" +
        "pointer-events:auto;touch-action:none;box-sizing:border-box;" +
        "background:rgba(12,22,44,0.34);border:1px solid rgba(160,195,245,0.26);" +
        "backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);box-shadow:0 4px 14px rgba(0,0,0,0.28)}" +
      ".ew-iss-vert b.on{background:rgba(180,220,255,0.28);border-color:rgba(210,235,255,0.52);box-shadow:inset 0 0 0 1px rgba(210,235,255,.35),0 0 12px rgba(140,200,255,.28)}" +
      ".ew-iss-vert b svg{display:block;opacity:.88}" +
      "@media (orientation:landscape){" +
        ".ew-iss-chip{top:calc(20px + env(safe-area-inset-top,0px));right:calc(66px + env(safe-area-inset-right,0px))}" +
        ".ew-iss-vert{left:calc(24px + env(safe-area-inset-left,0px));right:auto;bottom:calc(22px + env(safe-area-inset-bottom,0px))}" +
        ".ew-iss-stick{left:auto;right:calc(24px + env(safe-area-inset-right,0px));bottom:calc(22px + env(safe-area-inset-bottom,0px))}" +
      "}";
    document.head.appendChild(s);
  }

  function chevron(up) {
    return '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="' +
      (up ? "M4 10l4-4 4 4" : "M4 6l4 4 4-4") +
      '" stroke="rgba(220,235,255,.9)" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }

  function ensureChip() {
    if (chip) return chip;
    ensureCss();
    var b = document.createElement("button");
    b.type = "button";
    b.className = "ew-iss-chip notr";
    b.innerHTML = "<i>" + "<svg viewBox=\"0 0 38 22\" fill=\"none\" aria-hidden=\"true\"><defs><linearGradient id=\"ewIssP\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0%\" stop-color=\"#fff1bd\"/><stop offset=\"50%\" stop-color=\"#e3b146\"/><stop offset=\"100%\" stop-color=\"#b47e20\"/></linearGradient></defs><rect x=\"2\" y=\"2\" width=\"4.2\" height=\"7.2\" rx=\".7\" fill=\"url(#ewIssP)\"/><rect x=\"7.4\" y=\"2\" width=\"4.2\" height=\"7.2\" rx=\".7\" fill=\"url(#ewIssP)\"/><rect x=\"2\" y=\"12.8\" width=\"4.2\" height=\"7.2\" rx=\".7\" fill=\"url(#ewIssP)\"/><rect x=\"7.4\" y=\"12.8\" width=\"4.2\" height=\"7.2\" rx=\".7\" fill=\"url(#ewIssP)\"/><rect x=\"26.4\" y=\"2\" width=\"4.2\" height=\"7.2\" rx=\".7\" fill=\"url(#ewIssP)\"/><rect x=\"31.8\" y=\"2\" width=\"4.2\" height=\"7.2\" rx=\".7\" fill=\"url(#ewIssP)\"/><rect x=\"26.4\" y=\"12.8\" width=\"4.2\" height=\"7.2\" rx=\".7\" fill=\"url(#ewIssP)\"/><rect x=\"31.8\" y=\"12.8\" width=\"4.2\" height=\"7.2\" rx=\".7\" fill=\"url(#ewIssP)\"/><rect x=\"1.5\" y=\"10.2\" width=\"35\" height=\"1.6\" rx=\".8\" fill=\"#dce8ff\"/><rect x=\"17.2\" y=\"5.6\" width=\"3.6\" height=\"10.8\" rx=\"1.3\" fill=\"#f4f8ff\"/><rect x=\"14.2\" y=\"8.8\" width=\"9.6\" height=\"4.4\" rx=\"1.2\" fill=\"#e6f0ff\"/><rect x=\"14.4\" y=\"4.2\" width=\"1.5\" height=\"3.2\" rx=\".4\" fill=\"#9fb8db\"/><rect x=\"22.1\" y=\"14.6\" width=\"1.5\" height=\"3.2\" rx=\".4\" fill=\"#9fb8db\"/></svg>" + "</i><span></span>";
    function pulseChip() {
      b.classList.remove("ew-iss-tap");
      void b.offsetWidth;
      b.classList.add("ew-iss-tap");
      clearTimeout(b._tapT);
      b._tapT = setTimeout(function () { b.classList.remove("ew-iss-tap"); }, 480);
    }
    b.addEventListener("pointerdown", function () { pulseChip(); });
    b.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      pulseChip();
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

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  function setKnob(nx, ny) {
    if (!knob) return;
    knob.style.transform = "translate(" + (nx * 34).toFixed(1) + "px," + (-ny * 34).toFixed(1) + "px)";
  }

  function bindStick(el) {
    var active = { f: false, b: false, l: false, r: false };
    function sync() {
      var nx = (active.r ? 1 : 0) - (active.l ? 1 : 0);
      var ny = (active.f ? 1 : 0) - (active.b ? 1 : 0);
      if (nx && ny) { nx *= 0.707; ny *= 0.707; }
      setInput(nx, ny, null);
    }
    var bs = el.querySelectorAll("b[data-d]");
    for (var i = 0; i < bs.length; i++) (function (btn) {
      var d = btn.getAttribute("data-d");
      var pid = -1;
      function down(e) {
        try { e.preventDefault(); e.stopPropagation(); } catch (err) {}
        pid = e.pointerId != null ? e.pointerId : 1;
        try { btn.setPointerCapture(pid); } catch (err) {}
        active[d] = true;
        btn.classList.add("on");
        sync();
      }
      function up(e) {
        if (e && pid >= 0 && e.pointerId != null && e.pointerId !== pid) return;
        pid = -1;
        active[d] = false;
        btn.classList.remove("on");
        sync();
      }
      btn.addEventListener("pointerdown", down);
      btn.addEventListener("pointerup", up);
      btn.addEventListener("pointercancel", up);
      btn.addEventListener("lostpointercapture", up);
      window.addEventListener("blur", function () { if (pid >= 0) up(); });
    })(bs[i]);
  }

  function bindVert(el) {
    var bs = el.querySelectorAll("b");
    function bindBtn(btn, dir) {
      if (!btn) return;
      var pid = -1;
      function down(e) {
        try { e.preventDefault(); e.stopPropagation(); } catch (err) {}
        pid = e.pointerId != null ? e.pointerId : 1;
        try { btn.setPointerCapture(pid); } catch (err) {}
        if (bs[0]) bs[0].classList.toggle("on", dir > 0);
        if (bs[1]) bs[1].classList.toggle("on", dir < 0);
        setInput(null, null, dir);
      }
      function up(e) {
        if (e && pid >= 0 && e.pointerId != null && e.pointerId !== pid) return;
        pid = -1;
        btn.classList.remove("on");
        setInput(null, null, 0);
      }
      btn.addEventListener("pointerdown", down);
      btn.addEventListener("pointerup", up);
      btn.addEventListener("pointercancel", up);
      btn.addEventListener("lostpointercapture", up);
      window.addEventListener("blur", function () { if (pid >= 0) up(); });
    }
    bindBtn(bs[0], 1);
    bindBtn(bs[1], -1);
  }

  function ensureControls() {
    ensureCss();
    if (!stick) {
      stick = document.createElement("div");
      stick.className = "ew-iss-stick notr";
      stick.setAttribute("role", "group");
      stick.setAttribute("aria-label", "EVA translate");
      var arr = function (d) {
        return '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="' + d +
          '" stroke="rgba(220,235,255,0.92)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      };
      stick.innerHTML =
        '<b data-d="f" aria-label="Forward">' + arr("M4 10l4-4 4 4") + '</b>' +
        '<b data-d="l" aria-label="Left">' + arr("M10 4L6 8l4 4") + '</b>' +
        '<b data-d="r" aria-label="Right">' + arr("M6 4l4 4-4 4") + '</b>' +
        '<b data-d="b" aria-label="Back">' + arr("M4 6l4 4 4-4") + '</b>';
      knob = null;
      bindStick(stick);
      document.body.appendChild(stick);
    }
    if (!vert) {
      vert = document.createElement("div");
      vert.className = "ew-iss-vert notr";
      vert.innerHTML = "<b>" + chevron(true) + "</b><b>" + chevron(false) + "</b>";
      bindVert(vert);
      document.body.appendChild(vert);
    }
  }

  function showControls(on) {
    ensureControls();
    stick.style.display = on ? "grid" : "none";
    vert.style.display = on ? "flex" : "none";
    if (!on) {
      setInput(0, 0, 0);
      setKnob(0, 0);
      if (vert) {
        var bs = vert.querySelectorAll("b");
        if (bs[0]) bs[0].classList.remove("on");
        if (bs[1]) bs[1].classList.remove("on");
      }
    }
  }

  function relabel() {
    if (chip) {
      var lab = tr(TXT.chip);
      chip.setAttribute("aria-label", inspectOn ? tr(TXT.leave) : tr(TXT.go));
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

  /* t628u: prefetch once per astronaut session. sync() runs every 400 ms and
     used to fire two unread 4.9 MB iss.glb fetches each time — on iOS those
     bodies piled up until WebKit killed the page. */
  var prefDone = false;
  function prefetch() {
    if (prefDone) return;
    prefDone = true;
    loadSatview(function () {
      try { window.__ewSat3d && window.__ewSat3d.prefetchIss && window.__ewSat3d.prefetchIss(); } catch (e) { /* */ }
    });
  }

  function go() {
    if (inspectOn) { closeInspect(); return; }
    if (!astroOn() || opening) return;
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
      showChip(true);
      showControls(true);
      relabel();
    } catch (e) {
      opening = false;
      showHint(false);
    }
  }

  function closeInspect() {
    inspectOn = false;
    opening = false;
    showHint(false);
    showControls(false);
    setInput(0, 0, 0);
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
    var on = astroOn() && inSpace();
    showChip(on);
    if (on && !inspectOn) prefetch();
    showControls(inspectOn && on);
    if (!astroOn() && inspectOn) closeInspect();
    if (!astroOn()) prefDone = false;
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
      showControls(false);
      setInput(0, 0, 0);
      sync();
    });
    window.addEventListener("ew-lang", relabel);
    watchSources();
    if (!scanT) scanT = setInterval(sync, 400);
    sync();
  }

  window.__ewIssApproach = afterFly;
  window.__iss23 = { _v: "t666u", go: go, close: closeInspect };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
