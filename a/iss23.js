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
      ".ew-iss-chip{position:fixed;top:calc(10px + env(safe-area-inset-top,0px));right:calc(14px + env(safe-area-inset-right,0px));z-index:46;" +
        "pointer-events:auto;display:none;align-items:center;gap:8px;height:48px;min-height:48px;padding:0 16px 0 12px;border-radius:12px;" +
        "color:#ffe9a8;font:800 14px/1 " + FONT + ";letter-spacing:.06em;text-shadow:0 1px 4px rgba(0,0,0,0.72);" +
        "background:rgba(12,22,44,0.26);border:1px solid rgba(255,200,60,0.34);" +
        "backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);cursor:pointer;" +
        "touch-action:manipulation;-webkit-appearance:none;appearance:none}" +
      ".ew-iss-chip i{display:block;width:22px;height:10px;border-radius:1px;background:linear-gradient(90deg,#c9a24a,#ffe9a8 40%,#c9a24a);box-shadow:0 0 8px rgba(255,220,120,.65);flex:none}" +
      ".ew-iss-hint{position:fixed;left:50%;bottom:calc(22px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:46;" +
        "pointer-events:none;display:none;max-width:88vw;padding:4px 8px;border-radius:0;" +
        "color:#ffffff;font:700 15px/1.3 " + FONT + ";letter-spacing:.02em;text-align:center;" +
        "text-shadow:0 1px 3px rgba(0,0,0,0.96),0 2px 12px rgba(0,0,0,0.88),0 0 20px rgba(0,0,0,0.65);" +
        "background:none;border:none;backdrop-filter:none;-webkit-backdrop-filter:none}" +
      ".ew-iss-stick{position:fixed;left:calc(6px + env(safe-area-inset-left,0px));bottom:calc(26% + env(safe-area-inset-bottom,0px));" +
        "z-index:45;display:none;width:118px;height:118px;border-radius:50%;box-sizing:border-box;padding:0;" +
        "background:rgba(12,22,44,0.42);border:1px solid rgba(130,170,230,0.22);" +
        "backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);touch-action:none;" +
        "-webkit-user-select:none;user-select:none;pointer-events:auto}" +
      ".ew-iss-stick i{position:absolute;left:50%;top:50%;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;" +
        "background:rgba(180,220,255,0.28);box-shadow:inset 0 0 0 1px rgba(200,230,255,.3),0 2px 10px rgba(0,0,0,.25);pointer-events:none}" +
      ".ew-iss-vert{position:fixed;left:calc(146px + env(safe-area-inset-left,0px));bottom:calc(22% + env(safe-area-inset-bottom,0px));" +
        "z-index:45;display:none;width:46px;height:156px;border-radius:23px;padding:4px;box-sizing:border-box;" +
        "flex-direction:column;gap:4px;" +
        "background:rgba(12,22,44,0.48);border:1px solid rgba(130,170,230,0.22);" +
        "backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);touch-action:none;" +
        "-webkit-user-select:none;user-select:none;pointer-events:auto}" +
      ".ew-iss-vert b{flex:1;display:flex;align-items:center;justify-content:center;border-radius:19px;cursor:pointer}" +
      ".ew-iss-vert b.on{background:rgba(180,220,255,0.22);box-shadow:inset 0 0 0 1px rgba(200,230,255,.28)}" +
      ".ew-iss-vert b svg{display:block;opacity:.78}" +
      "@media (orientation:landscape){" +
        ".ew-iss-vert{left:calc(10px + env(safe-area-inset-left,0px));right:auto;bottom:calc(10px + env(safe-area-inset-bottom,0px))}" +
        ".ew-iss-stick{left:auto;right:calc(10px + env(safe-area-inset-right,0px));bottom:calc(10px + env(safe-area-inset-bottom,0px))}" +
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

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  function setKnob(nx, ny) {
    if (!knob) return;
    knob.style.transform = "translate(" + (nx * 32).toFixed(1) + "px," + (-ny * 32).toFixed(1) + "px)";
  }

  function bindStick(el) {
    function fromEv(e) {
      var r = el.getBoundingClientRect();
      var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      var dx = (e.clientX - cx) / (r.width * 0.42);
      var dy = (cy - e.clientY) / (r.height * 0.42);
      var len = Math.hypot(dx, dy);
      if (len > 1) { dx /= len; dy /= len; }
      setInput(clamp(dx, -1, 1), clamp(dy, -1, 1), null);
      setKnob(clamp(dx, -1, 1), clamp(dy, -1, 1));
    }
    function down(e) {
      try { e.preventDefault(); e.stopPropagation(); } catch (err) {}
      stickPid = e.pointerId != null ? e.pointerId : 1;
      try { el.setPointerCapture(stickPid); } catch (err) {}
      fromEv(e);
    }
    function move(e) {
      if (stickPid < 0) return;
      if (e.pointerId != null && e.pointerId !== stickPid) return;
      fromEv(e);
    }
    function up(e) {
      if (e && stickPid >= 0 && e.pointerId != null && e.pointerId !== stickPid) return;
      stickPid = -1;
      setInput(0, 0, null);
      setKnob(0, 0);
    }
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
  }

  function bindVert(el) {
    var hold = 0, pid = -1;
    function valFrom(e) {
      var r = el.getBoundingClientRect();
      var y = (e.clientY - r.top) / Math.max(1, r.height);
      return y < 0.5 ? 1 : -1;
    }
    function paint(v) {
      var bs = el.querySelectorAll("b");
      if (bs[0]) bs[0].classList.toggle("on", v > 0);
      if (bs[1]) bs[1].classList.toggle("on", v < 0);
    }
    function down(e) {
      try { e.preventDefault(); e.stopPropagation(); } catch (err) {}
      pid = e.pointerId != null ? e.pointerId : 1;
      try { el.setPointerCapture(pid); } catch (err) {}
      hold = valFrom(e);
      setInput(null, null, hold);
      paint(hold);
    }
    function move(e) {
      if (!hold) return;
      if (e.pointerId != null && e.pointerId !== pid) return;
      hold = valFrom(e);
      setInput(null, null, hold);
      paint(hold);
    }
    function up(e) {
      if (e && pid >= 0 && e.pointerId != null && e.pointerId !== pid) return;
      hold = 0; pid = -1;
      setInput(null, null, 0);
      paint(0);
    }
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
  }

  function ensureControls() {
    ensureCss();
    if (!stick) {
      stick = document.createElement("div");
      stick.className = "ew-iss-stick notr";
      stick.setAttribute("role", "slider");
      stick.setAttribute("aria-label", "EVA translate");
      knob = document.createElement("i");
      stick.appendChild(knob);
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
    stick.style.display = on ? "block" : "none";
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
