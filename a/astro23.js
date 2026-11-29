/*! Eklektik World T-510u astronaut mode — 6DoF flight, visor, exit bar, thrusters. Lazy-loaded on enter. */
(function () {
  if (window.__astro23 && window.__astro23._v === "t510ub") return;
  var VER = "t510ub";
  var on = false, visorOn = true, root = null, backEl = null, visorEl = null, btn = null;
  var thrustEl = null, dust = null, dctx = null, dustRaf = 0, parts = [];
  var ctx = null, bufIn = null, bufEx = null, audioQueued = false, decIn = null, decEx = null;

  function lang() {
    return window.__langUI || window.__lang || "ru";
  }
  function T(ru) {
    var L = lang(), row = window.__TR && window.__TR[ru];
    if (L === "ru" || !row) return ru;
    return L === "en" ? row[0] : row[1];
  }

  function ensureCss() {
    if (document.getElementById("astro23-css")) return;
    var s = document.createElement("style");
    s.id = "astro23-css";
    s.textContent =
      ".rail-astro[aria-pressed=\"true\"]{box-shadow:0 0 0 1.5px rgba(180,220,255,.55),0 0 14px rgba(140,200,255,.35)}" +
      ".astro-root{position:fixed;inset:0;z-index:40;pointer-events:none;overflow:hidden}" +
      ".astro-dust{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}" +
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
      ".astro-back span{font-size:18px;line-height:1}" +
      ".astro-thrust{position:fixed;left:calc(10px + env(safe-area-inset-left,0px));top:50%;transform:translateY(-40%);" +
        "z-index:45;pointer-events:auto;width:46px;height:132px;border-radius:23px;padding:4px;box-sizing:border-box;" +
        "display:flex;flex-direction:column;gap:4px;" +
        "background:rgba(12,22,44,0.48);border:1px solid rgba(130,170,230,0.22);" +
        "backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);touch-action:none;-webkit-user-select:none;user-select:none}" +
      ".astro-thrust b{flex:1;display:flex;align-items:center;justify-content:center;border-radius:19px;cursor:pointer}" +
      ".astro-thrust b.on{background:rgba(180,220,255,0.22);box-shadow:inset 0 0 0 1px rgba(200,230,255,.28)}" +
      ".astro-thrust b svg{display:block;opacity:.78}";
    document.head.appendChild(s);
  }

  function chevron(up) {
    return up
      ? '<svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true"><path d="M4.5 11.2L9 6.8l4.5 4.4" stroke="#e8eef9" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>'
      : '<svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true"><path d="M4.5 6.8L9 11.2l4.5-4.4" stroke="#e8eef9" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }

  function setThr(v) {
    window.__astroThr = v || 0;
    if (thrustEl) {
      var bs = thrustEl.querySelectorAll("b");
      if (bs[0]) bs[0].classList.toggle("on", v > 0);
      if (bs[1]) bs[1].classList.toggle("on", v < 0);
    }
  }

  function bindThrust(el) {
    var hold = 0, pid = -1;
    function valFrom(e) {
      var r = el.getBoundingClientRect();
      var y = (e.clientY - r.top) / Math.max(1, r.height);
      return y < 0.5 ? 1 : -1;
    }
    function down(e) {
      try { e.preventDefault(); e.stopPropagation(); } catch (err) {}
      pid = e.pointerId != null ? e.pointerId : 1;
      try { el.setPointerCapture(pid); } catch (err) {}
      hold = valFrom(e);
      setThr(hold);
    }
    function move(e) {
      if (!hold) return;
      hold = valFrom(e);
      setThr(hold);
    }
    function up(e) {
      if (e && pid >= 0 && e.pointerId != null && e.pointerId !== pid) return;
      hold = 0;
      pid = -1;
      setThr(0);
    }
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("lostpointercapture", up);
  }

  function seedDust() {
    parts = [];
    for (var i = 0; i < 52; i++) {
      parts.push({
        x: (Math.random() * 2 - 1) * 1.4,
        y: (Math.random() * 2 - 1) * 1.4,
        z: 0.35 + Math.random() * 3.2,
        a: 0.25 + Math.random() * 0.55
      });
    }
  }

  function resizeDust() {
    if (!dust) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var w = dust.clientWidth || window.innerWidth;
    var h = dust.clientHeight || window.innerHeight;
    var W = Math.max(1, Math.round(w * dpr)), H = Math.max(1, Math.round(h * dpr));
    if (dust.width !== W || dust.height !== H) {
      dust.width = W;
      dust.height = H;
    }
  }

  function tickDust() {
    dustRaf = 0;
    if (!on || !dctx || !dust) return;
    dustRaf = requestAnimationFrame(tickDust);
    var b = window.__astroBasis, vel = window.__astroVel;
    var sp = b && b.speed != null ? b.speed : (vel ? Math.hypot(vel[0], vel[1], vel[2]) : 0);
    resizeDust();
    var W = dust.width, H = dust.height;
    dctx.clearRect(0, 0, W, H);
    if (sp < 0.01) return;
    var vx = 0, vy = 0, vz = 0;
    if (b && b.vel && b.fwd && b.right && b.up) {
      vx = b.vel[0] * b.right[0] + b.vel[1] * b.right[1] + b.vel[2] * b.right[2];
      vy = b.vel[0] * b.up[0] + b.vel[1] * b.up[1] + b.vel[2] * b.up[2];
      vz = b.vel[0] * b.fwd[0] + b.vel[1] * b.fwd[1] + b.vel[2] * b.fwd[2];
    }
    var dt = 0.032, fl = Math.max(H * 0.52, 1);
    dctx.strokeStyle = "rgba(210,230,255,0.0)";
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      p.x -= vx * dt * 0.55;
      p.y -= vy * dt * 0.55;
      p.z -= vz * dt * 0.55;
      if (p.z < 0.16 || p.z > 3.8 || Math.abs(p.x) > 2.2 || Math.abs(p.y) > 2.2) {
        p.z = vz >= 0 ? (2.4 + Math.random() * 1.2) : (0.3 + Math.random() * 0.5);
        p.x = (Math.random() * 2 - 1) * 1.4;
        p.y = (Math.random() * 2 - 1) * 1.4;
      }
      var sx = W * 0.5 + (p.x / p.z) * fl;
      var sy = H * 0.5 - (p.y / p.z) * fl;
      var sx2 = W * 0.5 + ((p.x + vx * 0.07) / Math.max(0.12, p.z + vz * 0.07)) * fl;
      var sy2 = H * 0.5 - ((p.y + vy * 0.07) / Math.max(0.12, p.z + vz * 0.07)) * fl;
      var al = p.a * Math.min(1, sp * 2.2) * Math.min(1, 1.2 / p.z);
      if (al < 0.03) continue;
      dctx.strokeStyle = "rgba(214,232,255," + al.toFixed(3) + ")";
      dctx.lineWidth = Math.max(1, 1.6 * (W / 780) / p.z);
      dctx.beginPath();
      dctx.moveTo(sx2, sy2);
      dctx.lineTo(sx, sy);
      dctx.stroke();
    }
  }

  function ensureDom() {
    if (root) return;
    ensureCss();
    root = document.createElement("div");
    root.className = "astro-root";
    root.setAttribute("aria-hidden", "true");
    root.innerHTML =
      '<canvas class="astro-dust"></canvas>' +
      '<div class="astro-visor" data-visor>' +
        '<div class="astro-glass"></div>' +
        '<div class="astro-rim"></div>' +
        '<div class="astro-reflect"></div>' +
        '<div class="astro-glint"></div>' +
        '<div class="astro-horizon"></div>' +
        '<div class="astro-hud"><i></i><i class="c"></i><i></i></div>' +
      "</div>";
    visorEl = root.querySelector("[data-visor]");
    dust = root.querySelector(".astro-dust");
    dctx = dust.getContext("2d");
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
    var th = document.createElement("div");
    th.className = "astro-thrust";
    th.setAttribute("aria-hidden", "true");
    th.innerHTML = "<b data-dir='1'>" + chevron(true) + "</b><b data-dir='-1'>" + chevron(false) + "</b>";
    bindThrust(th);
    document.body.appendChild(th);
    thrustEl = th;
    btn = document.querySelector(".rail-astro");
    seedDust();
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
    if (thrustEl) thrustEl.style.display = v ? "" : "none";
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

  function clearFly() {
    window.__astroThr = 0;
    window.__astroImp = 0;
    window.__astroStr = null;
    window.__astroVel = [0, 0, 0];
    window.__astroEye = null;
    window.__astroRoll = 0;
    window.__astroFlyV = 0;
    window.__astroPanV = null;
    window.__astroPinch = null;
    window.__astroBasis = null;
  }

  function enter() {
    if (on) return;
    ensureDom();
    clearFly();
    window.__astroOn = 1;
    on = true;
    visorOn = true;
    var mode = window.__spaceMode;
    if (typeof mode === "function") mode = mode();
    mode = mode || "map";
    if (mode === "map" && window.__spaceEnter) window.__spaceEnter();
    showUi(true);
    if (visorEl) visorEl.classList.remove("off");
    relabel();
    preloadAudio();
    resizeDust();
    if (!dustRaf) dustRaf = requestAnimationFrame(tickDust);
  }

  function teardown() {
    on = false;
    visorOn = true;
    window.__astroOn = 0;
    setThr(0);
    clearFly();
    showUi(false);
    relabel();
    if (dustRaf) { cancelAnimationFrame(dustRaf); dustRaf = 0; }
    if (dctx && dust) dctx.clearRect(0, 0, dust.width, dust.height);
  }

  function exit() {
    if (!on) return;
    teardown();
    try {
      if (window.__spaceExit) window.__spaceExit();
    } catch (e) {}
  }

  function setVisor(next, withSound) {
    visorOn = !!next;
    if (visorEl) visorEl.classList.toggle("off", !visorOn);
    relabel();
    if (withSound) playToggle(!visorOn);
  }

  var api = {
    _v: VER,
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
