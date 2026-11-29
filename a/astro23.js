/*! Eklektik World T-53 astronaut mode — visor, exit bar, helmet sounds. Lazy-loaded on enter. */
(function () {
  if (window.__astro23) return;
  var VER = "t53b";
  var on = false, visorOn = true, root = null, backEl = null, visorEl = null, btn = null;
  var ctx = null, bufIn = null, bufEx = null, audioQueued = false, decIn = null, decEx = null;

  function lang() {
    return window.__langUI || window.__lang || "ru";
  }
  function T(ru) {
    var L = lang(), row = window.__TR && window.__TR[ru];
    if (L === "ru" || !row) return ru;
    return L === "en" ? row[0] : row[1];
  }
  function space() {
    return window.__spaceEnter && { enter: window.__spaceEnter, exit: window.__spaceExit || null, dolly: window.__spaceDolly, mode: window.__spaceMode, cam: window.__spaceCam };
  }

  function ensureCss() {
    if (document.getElementById("astro23-css")) return;
    var s = document.createElement("style");
    s.id = "astro23-css";
    s.textContent =
      ".rail-astro[aria-pressed=\"true\"]{box-shadow:0 0 0 1.5px rgba(180,220,255,.55),0 0 14px rgba(140,200,255,.35)}" +
      ".astro-root{position:fixed;inset:0;z-index:40;pointer-events:none;overflow:hidden}" +
      ".astro-visor{position:absolute;inset:0;transform-origin:50% -8%;transition:transform .72s cubic-bezier(.22,.82,.26,1),opacity .62s ease}" +
      ".astro-visor.off{transform:translateY(-112%) scale(.96);opacity:0}" +
      ".astro-glass{position:absolute;inset:0;background:" +
        "radial-gradient(118% 92% at 50% 44%,transparent 44%,rgba(2,6,18,.38) 70%,rgba(0,0,0,.7) 100%)," +
        "linear-gradient(180deg,rgba(190,215,255,.1) 0%,transparent 26%,transparent 68%,rgba(10,18,40,.22) 100%)}" +
      ".astro-rim{position:absolute;inset:0;border-radius:22% / 16%;box-shadow:" +
        "inset 0 0 0 14px rgba(6,10,18,.82),inset 0 0 0 16px rgba(200,220,245,.22),inset 0 0 70px 18px rgba(0,0,0,.45);pointer-events:none}" +
      ".astro-reflect{position:absolute;left:10%;right:22%;top:5%;height:26%;border-radius:50% 50% 46% 46%/80% 80% 40% 40%;" +
        "background:linear-gradient(180deg,rgba(255,255,255,.16),rgba(255,255,255,0));transform:rotate(-9deg);filter:blur(1.2px);opacity:.75}" +
      ".astro-glint{position:absolute;right:16%;top:14%;width:18%;height:10%;border-radius:50%;" +
        "background:radial-gradient(ellipse,rgba(255,255,255,.18),transparent 70%);transform:rotate(18deg);filter:blur(1px)}" +
      ".astro-hud{position:absolute;left:0;right:0;bottom:11%;height:28px;display:flex;justify-content:center;align-items:flex-end;gap:22px;opacity:.38}" +
      ".astro-hud i{display:block;width:1px;height:8px;background:rgba(210,230,255,.85);border-radius:1px}" +
      ".astro-hud i.c{height:13px;width:1.5px}" +
      ".astro-horizon{position:absolute;left:22%;right:22%;bottom:18%;height:10px;border:1px solid rgba(200,220,255,.16);border-top:none;border-radius:0 0 50% 50%;opacity:.35}" +
      ".astro-backwrap{position:fixed;top:0;left:0;z-index:46;pointer-events:none;" +
        "padding:calc(10px + env(safe-area-inset-top,0px)) 14px 10px calc(14px + env(safe-area-inset-left,0px))}" +
      ".astro-back{pointer-events:auto;display:flex;align-items:center;gap:6px;height:40px;padding:0 14px 0 10px;" +
        "border-radius:12px;color:#e8eef9;font:600 15px/1 system-ui,-apple-system,Segoe UI,sans-serif;" +
        "background:rgba(12,22,44,0.74);border:1px solid rgba(130,170,230,0.2);" +
        "backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);cursor:pointer;" +
        "touch-action:manipulation;-webkit-appearance:none;appearance:none}" +
      ".astro-back span{font-size:18px;line-height:1}";
    document.head.appendChild(s);
  }

  function ensureDom() {
    if (root) return;
    ensureCss();
    root = document.createElement("div");
    root.className = "astro-root";
    root.setAttribute("aria-hidden", "true");
    root.innerHTML =
      '<div class="astro-visor" data-visor>' +
        '<div class="astro-glass"></div>' +
        '<div class="astro-rim"></div>' +
        '<div class="astro-reflect"></div>' +
        '<div class="astro-glint"></div>' +
        '<div class="astro-horizon"></div>' +
        '<div class="astro-hud"><i></i><i class="c"></i><i></i></div>' +
      "</div>";
    visorEl = root.querySelector("[data-visor]");
    document.body.appendChild(root);
    var wrap = document.createElement("div");
    wrap.className = "astro-backwrap";
    var b = document.createElement("button");
    b.type = "button";
    b.className = "astro-back";
    b.setAttribute("aria-label", "Назад");
    b.innerHTML = "<span>←</span>Назад";
    b.addEventListener("click", function () { api.exit(); });
    wrap.appendChild(b);
    document.body.appendChild(wrap);
    backEl = wrap;
    btn = document.querySelector(".rail-astro");
  }

  function relabel() {
    if (backEl) {
      var lab = T("Назад");
      var b = backEl.querySelector("button");
      if (b) {
        b.setAttribute("aria-label", lab);
        b.innerHTML = "<span>←</span>" + lab;
      }
    }
    var el = btn || document.querySelector(".rail-astro");
    if (!el) return;
    var title, pressed = on;
    if (!on) title = T("Режим астронавта");
    else if (visorOn) title = T("Снять шлем");
    else title = T("Надеть шлем");
    el.title = title;
    el.setAttribute("aria-label", title);
    el.setAttribute("aria-pressed", pressed ? "true" : "false");
  }

  function showUi(v) {
    if (root) root.style.display = v ? "" : "none";
    if (backEl) backEl.style.display = v ? "" : "none";
    if (visorEl) visorEl.classList.toggle("off", !(v && visorOn));
  }

  function unlockAudio() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC && !ctx) ctx = new AC();
      if (ctx && ctx.state === "suspended") ctx.resume();
    } catch (e) {}
  }

  function loadSound(kind) {
    var dest = kind === "in" ? "bufIn" : "bufEx";
    if (window[dest]) return Promise.resolve();
    if (!ctx) return Promise.resolve();
    var p = kind === "in" ? decIn : decEx;
    if (p) return p;
    var urls = ["a/astro_" + kind + ".m4a?v=" + VER, "a/astro_" + kind + ".mp3?v=" + VER];
    p = (function next(i) {
      if (i >= urls.length) return Promise.resolve();
      return fetch(urls[i]).then(function (r) {
        if (!r.ok) throw new Error("bad");
        return r.arrayBuffer();
      }).then(function (ab) {
        return ctx.decodeAudioData(ab.slice ? ab.slice(0) : ab);
      }).then(function (buf) {
        if (kind === "in") bufIn = buf; else bufEx = buf;
      }).catch(function () { return next(i + 1); });
    })(0);
    if (kind === "in") decIn = p; else decEx = p;
    return p;
  }

  function preloadAudio() {
    if (audioQueued) return;
    audioQueued = true;
    unlockAudio();
    loadSound("in");
    loadSound("ex");
  }

  function playBuf(buf) {
    if (!ctx || !buf) return;
    try {
      if (ctx.state === "suspended") ctx.resume();
      var src = ctx.createBufferSource();
      var g = ctx.createGain();
      g.gain.value = 0.9;
      src.buffer = buf;
      src.connect(g);
      g.connect(ctx.destination);
      src.start();
    } catch (e) {}
  }

  function playToggle(takingOff) {
    unlockAudio();
    var kind = takingOff ? "in" : "ex";
    loadSound(kind).then(function () {
      playBuf(takingOff ? bufIn : bufEx);
    });
  }

  function enter() {
    if (on) return;
    ensureDom();
    window.__astroOn = 1;
    window.__astroFlyV = 0;
    window.__astroPanV = null;
    window.__astroPinch = null;
    on = true;
    visorOn = true;
    var mode = window.__spaceMode;
    if (typeof mode === "function") mode = mode();
    mode = mode || "map";
    if (mode === "map" && window.__spaceEnter) window.__spaceEnter();
    else if (mode === "space" && window.__spaceDolly) {
      try { window.__spaceDolly(0.55); } catch (e) {}
    }
    showUi(true);
    if (visorEl) visorEl.classList.remove("off");
    relabel();
    preloadAudio();
  }

  function teardown() {
    on = false;
    visorOn = true;
    window.__astroOn = 0;
    window.__astroFlyV = 0;
    window.__astroPanV = null;
    window.__astroPinch = null;
    showUi(false);
    relabel();
  }

  function exit() {
    if (!on) return;
    teardown();
    try {
      var d = window.__spaceEng;
      if (d && d.exitToMap) d.exitToMap();
      else if (window.__spaceExit) window.__spaceExit();
    } catch (e) {}
  }

  function setVisor(next, withSound) {
    visorOn = !!next;
    if (visorEl) visorEl.classList.toggle("off", !visorOn);
    relabel();
    if (withSound) playToggle(!visorOn);
  }

  var api = {
    onHelmet: function () {
      unlockAudio();
      if (!on) { enter(); return; }
      setVisor(!visorOn, true);
    },
    enter: enter,
    exit: exit,
    teardown: teardown,
    isOn: function () { return on; },
    visorOn: function () { return visorOn; }
  };

  window.__astro23 = api;
  window.addEventListener("ew-lang", relabel);
  window.addEventListener("asset:tr", relabel);
})();
