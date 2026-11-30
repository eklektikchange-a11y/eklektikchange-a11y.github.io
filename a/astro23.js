/*! Eklektik World T-528u/T-529u astronaut mode — atmosphere entry, hands, sun visor, HUD thrusters, helmet sounds. Lazy-loaded on enter. */
(function () {
  if (window.__astro23 && window.__astro23._v === "t528u") return;
  var VER = "t528u";
  var on = false, visorOn = true, sunOn = false, root = null, backEl = null, visorEl = null, btn = null, sunBtn = null, sunEl = null;
  var thrustEl = null, dust = null, dctx = null, hands = null, hctx = null, dustRaf = 0, parts = [], cloudParts = [];
  var ctx = null, bufOpen = null, bufClose = null, audioQueued = false, decOpen = null, decClose = null;
  var handsImg = null, handsReady = 0, cloudImg = null, cloudReady = 0, poseSmoothed = 0, cloudT = 0;
  var phone = Math.min(screen.width, screen.height) <= 500 || /iPhone|iPod|Android.+Mobile/i.test(navigator.userAgent || "");

  function lang() {
    return window.__langUI || window.__lang || "ru";
  }
  function T(ru) {
    var L = lang(), row = window.__TR && window.__TR[ru];
    if (L === "ru" || !row) return ru;
    return L === "en" ? row[0] : row[1];
  }

  function chevronSvg(up) {
    var id = up ? "af" : "ab";
    var rot = up ? "" : ' transform="rotate(180 32 32)"';
    return '<svg width="52" height="52" viewBox="0 0 64 64" fill="none" aria-hidden="true">' +
      "<defs>" +
      '<linearGradient id="' + id + 'g" x1="32" y1="8" x2="32" y2="52" gradientUnits="userSpaceOnUse">' +
      '<stop offset="0" stop-color="#e8ffff"/><stop offset=".35" stop-color="#7cf6ff"/><stop offset="1" stop-color="#1ad0e8"/>' +
      "</linearGradient>" +
      '<filter id="' + id + 'b" x="-40%" y="-40%" width="180%" height="180%">' +
      '<feGaussianBlur stdDeviation="1.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>' +
      "</filter>" +
      "</defs>" +
      '<g filter="url(#' + id + 'b)"' + rot + ">" +
      // outer wide angular chevron
      '<path d="M10 42 L32 16 L54 42 L48.2 42 L32 24.2 L15.8 42 Z" fill="url(#' + id + 'g)" fill-opacity=".22" stroke="url(#' + id + 'g)" stroke-width="1.35" stroke-linejoin="miter"/>' +
      // mid chevron
      '<path d="M16 44.5 L32 25.8 L48 44.5 L43.4 44.5 L32 31.2 L20.6 44.5 Z" fill="url(#' + id + 'g)" fill-opacity=".38" stroke="#b9ffff" stroke-width="1.15" stroke-linejoin="miter"/>' +
      // inner core chevron
      '<path d="M22.5 46.2 L32 35 L41.5 46.2 L37.6 46.2 L32 39.6 L26.4 46.2 Z" fill="#e7ffff" fill-opacity=".92" stroke="#ffffff" stroke-width=".7" stroke-linejoin="miter"/>' +
      // tech ticks — left
      '<path d="M8 40.5 H14 M9.5 37.2 H13.2" stroke="#7cf6ff" stroke-width="1" stroke-linecap="square" opacity=".85"/>' +
      // tech ticks — right
      '<path d="M50 40.5 H56 M50.8 37.2 H54.5" stroke="#7cf6ff" stroke-width="1" stroke-linecap="square" opacity=".85"/>' +
      // hairline rails
      '<path d="M18 48.8 H46" stroke="#5eefff" stroke-width=".7" opacity=".55"/>' +
      '<path d="M24 51 H40" stroke="#5eefff" stroke-width=".55" opacity=".4"/>' +
      "</g></svg>";
  }

  function ensureCss() {
    if (document.getElementById("astro23-css")) return;
    var s = document.createElement("style");
    s.id = "astro23-css";
    s.textContent =
      ".rail-astro[aria-pressed=\"true\"]{box-shadow:0 0 0 1.5px rgba(180,220,255,.55),0 0 14px rgba(140,200,255,.35)}" +
      ".astro-root{position:fixed;inset:0;z-index:40;pointer-events:none;overflow:hidden}" +
      ".astro-dust,.astro-hands{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}" +
      ".astro-hands{top:auto;height:48%;}" +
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
      ".astro-sun{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .48s ease;" +
        "background:linear-gradient(165deg,rgba(255,210,90,.30) 0%,rgba(212,140,28,.20) 42%,rgba(140,78,12,.28) 100%);" +
        "box-shadow:inset 0 0 90px rgba(255,186,50,.16)}" +
      ".astro-sun.on{opacity:1}" +
      ".astro-sunrefl{position:absolute;left:8%;right:18%;top:4%;height:34%;border-radius:50% 50% 40% 40%/90% 90% 30% 30%;" +
        "background:linear-gradient(180deg,rgba(255,236,170,.34),rgba(255,200,80,.05) 55%,transparent);" +
        "transform:rotate(-8deg);filter:blur(1.4px);opacity:.8;mix-blend-mode:screen}" +
      ".astro-backwrap{position:fixed;top:0;left:0;z-index:46;pointer-events:none;display:flex;align-items:center;gap:8px;" +
        "padding:calc(10px + env(safe-area-inset-top,0px)) 14px 10px calc(14px + env(safe-area-inset-left,0px))}" +
      ".astro-sunbtn{pointer-events:auto;flex:0 0 40px;width:40px;height:40px;padding:0;border-radius:12px;display:flex;align-items:center;justify-content:center;background:rgba(12,22,44,0.74);border:1px solid rgba(130,170,230,0.2);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);cursor:pointer;touch-action:manipulation;-webkit-appearance:none;appearance:none}" +
      ".astro-sunbtn[aria-pressed=\"true\"]{box-shadow:0 0 0 1.5px rgba(255,200,80,.7),0 0 14px rgba(255,170,40,.45)}" +
      ".astro-back{pointer-events:auto;display:flex;align-items:center;gap:6px;height:40px;padding:0 14px 0 10px;" +
        "border-radius:12px;color:#e8eef9;font:600 15px/1 system-ui,-apple-system,Segoe UI,sans-serif;" +
        "background:rgba(12,22,44,0.74);border:1px solid rgba(130,170,230,0.2);" +
        "backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);cursor:pointer;" +
        "touch-action:manipulation;-webkit-appearance:none;appearance:none}" +
      ".astro-back span{font-size:18px;line-height:1}" +
      ".astro-thrust{position:fixed;left:calc(8px + env(safe-area-inset-left,0px));top:58%;transform:translateY(-50%);" +
        "z-index:45;pointer-events:auto;width:58px;height:158px;border-radius:6px;padding:6px 2px;box-sizing:border-box;" +
        "display:flex;flex-direction:column;gap:2px;" +
        "background:rgba(2,12,24,0.42);border:1px solid rgba(80,220,255,0.28);" +
        "box-shadow:0 0 0 1px rgba(0,20,40,.45),inset 0 0 12px rgba(40,200,255,.08);" +
        "backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);touch-action:none;-webkit-user-select:none;user-select:none}" +
      ".astro-thrust:before,.astro-thrust:after{content:\"\";position:absolute;width:8px;height:8px;border-color:#5eefff;border-style:solid;opacity:.7;pointer-events:none}" +
      ".astro-thrust:before{top:-1px;left:-1px;border-width:1.5px 0 0 1.5px}" +
      ".astro-thrust:after{bottom:-1px;right:-1px;border-width:0 1.5px 1.5px 0}" +
      ".astro-thrust b{flex:1;display:flex;align-items:center;justify-content:center;cursor:pointer;position:relative}" +
      ".astro-thrust b svg{display:block;opacity:.82;transition:opacity .15s ease,filter .15s ease}" +
      ".astro-thrust b.on svg{opacity:1;filter:drop-shadow(0 0 5px #3ee7ff) drop-shadow(0 0 12px #1ad0e8);animation:astroThrustPulse .85s ease-in-out infinite}" +
      "@keyframes astroThrustPulse{0%,100%{filter:drop-shadow(0 0 4px #3ee7ff) drop-shadow(0 0 9px #19b8d0)}50%{filter:drop-shadow(0 0 8px #bfffff) drop-shadow(0 0 16px #3ee7ff)}}";
    document.head.appendChild(s);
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
    for (var i = 0; i < (phone ? 36 : 52); i++) {
      parts.push({
        x: (Math.random() * 2 - 1) * 1.4,
        y: (Math.random() * 2 - 1) * 1.4,
        z: 0.35 + Math.random() * 3.2,
        a: 0.25 + Math.random() * 0.55
      });
    }
  }

  function seedClouds() {
    cloudParts = [];
    var n = phone ? 8 : 14;
    for (var i = 0; i < n; i++) {
      cloudParts.push({
        x: (Math.random() * 2 - 1) * 1.6,
        y: (Math.random() * 2 - 1) * 1.1,
        z: 0.35 + Math.random() * 2.2,
        s: 0.55 + Math.random() * 0.9,
        u: Math.random(),
        v: Math.random() * 0.7,
        a: 0.35 + Math.random() * 0.45
      });
    }
  }

  function resizeCanvas(el) {
    if (!el) return;
    var dpr = Math.min(phone ? 1.5 : 2, window.devicePixelRatio || 1);
    var w = el.clientWidth || window.innerWidth;
    var h = el.clientHeight || window.innerHeight;
    var W = Math.max(1, Math.round(w * dpr)), H = Math.max(1, Math.round(h * dpr));
    if (el.width !== W || el.height !== H) {
      el.width = W;
      el.height = H;
    }
  }

  function loadHeavy() {
    if (!handsImg) {
      handsImg = new Image();
      handsImg.onload = function () { handsReady = 1; };
      handsImg.src = "a/astro_hands.webp?v=" + VER;
    }
    if (!cloudImg) {
      cloudImg = new Image();
      cloudImg.onload = function () { cloudReady = 1; };
      // LOD: 2048 map on phones; 4096 after a tick on larger screens
      var lod = phone ? "cl2" : "cl2";
      cloudImg.src = "a/tx/pl/earth/" + lod + ".webp?v=" + VER;
      if (!phone) {
        setTimeout(function () {
          if (!on) return;
          var hi = new Image();
          hi.onload = function () { cloudImg = hi; };
          hi.src = "a/tx/pl/earth/cl.webp?v=" + VER;
        }, 1800);
      }
    }
  }

  function drawAtmo(W, H) {
    var a = window.__astroAtmo;
    if (!a || a.body !== "earth" || !dctx) return;
    var h = a.h;
    if (h > 0.5) return;
    var t = 1 - Math.max(0, Math.min(1, (h - 0.055) / 0.445));
    if (t < 0.04) return;
    // blue Rayleigh haze, stronger toward the limb / lower altitude
    var haze = Math.pow(t, 1.12) * 0.62;
    var g = dctx.createRadialGradient(W * 0.5, H * 0.58, H * 0.08, W * 0.5, H * 0.52, H * 0.95);
    g.addColorStop(0, "rgba(120,180,255," + (haze * 0.08).toFixed(3) + ")");
    g.addColorStop(0.45, "rgba(70,140,230," + (haze * 0.22).toFixed(3) + ")");
    g.addColorStop(0.78, "rgba(40,90,200," + (haze * 0.38).toFixed(3) + ")");
    g.addColorStop(1, "rgba(18,50,140," + (haze * 0.52).toFixed(3) + ")");
    dctx.fillStyle = g;
    dctx.fillRect(0, 0, W, H);

    // volumetric-looking cloud layers / sprites that stream past
    if (cloudReady && cloudImg && t > 0.12) {
      var vx = a.vx || 0, vy = a.vy || 0, vz = a.vz || 0;
      var dt = 0.032, fl = Math.max(H * 0.55, 1);
      var dens = Math.pow(Math.max(0, Math.min(1, (0.34 - h) / 0.26)), 0.85);
      var cw = cloudImg.naturalWidth || 2048, ch = cloudImg.naturalHeight || 1024;
      // two wide parallax sheets keyed to lon/lat, thinning as you drop through
      var layers = h < 0.14 ? 3 : (h < 0.24 ? 2 : 1);
      if (phone && layers > 2) layers = 2;
      dctx.save();
      dctx.globalCompositeOperation = "screen";
      for (var L = 0; L < layers; L++) {
        var sc = 1.15 + L * 0.55;
        var ou = (a.lon / (Math.PI * 2) + 0.5 + cloudT * (0.01 + L * 0.006) * Math.sign(vz || 1) * Math.min(1, Math.abs(vz) * 8)) % 1;
        if (ou < 0) ou += 1;
        var ov = (0.5 - a.lat / Math.PI) * 0.7 + 0.08 * L;
        var tw = Math.max(8, Math.floor(cw * 0.28 / sc));
        var th = Math.max(8, Math.floor(ch * 0.28 / sc));
        var sx = Math.floor(ou * (cw - tw));
        var sy = Math.max(0, Math.min(ch - th, Math.floor(ov * (ch - th))));
        var al = dens * (0.22 - L * 0.04) * (0.55 + 0.45 * t);
        if (al < 0.03) continue;
        dctx.globalAlpha = al;
        try { dctx.drawImage(cloudImg, sx, sy, tw, th, -W * 0.15, H * (0.15 + L * 0.08), W * 1.3, H * 0.7); } catch (e) {}
      }
      dctx.globalCompositeOperation = "source-over";
      // discrete puffs streaming past the visor
      for (var i = 0; i < cloudParts.length; i++) {
        var p = cloudParts[i];
        p.x -= vx * dt * 0.7;
        p.y -= vy * dt * 0.7;
        p.z -= vz * dt * 0.85;
        if (p.z < 0.18 || p.z > 2.8 || Math.abs(p.x) > 2.4 || Math.abs(p.y) > 2.0) {
          p.z = vz >= 0 ? (1.4 + Math.random() * 1.2) : (0.28 + Math.random() * 0.5);
          p.x = (Math.random() * 2 - 1) * 1.5;
          p.y = (Math.random() * 2 - 1) * 1.0;
          p.u = Math.random();
          p.v = Math.random() * 0.7;
        }
        var sx2 = W * 0.5 + (p.x / p.z) * fl;
        var sy2 = H * 0.5 - (p.y / p.z) * fl;
        var sz = (p.s / p.z) * H * 0.55;
        var al2 = p.a * dens * Math.min(1, 1.1 / p.z) * (0.4 + 0.6 * t);
        if (al2 < 0.03 || sz < 8) continue;
        var srcW = Math.max(16, Math.floor(cw * 0.16));
        var srcH = Math.max(12, Math.floor(ch * 0.14));
        var su = Math.floor(p.u * (cw - srcW));
        var sv = Math.floor(p.v * (ch - srcH));
        dctx.globalAlpha = al2;
        try { dctx.drawImage(cloudImg, su, sv, srcW, srcH, sx2 - sz * 0.5, sy2 - sz * 0.35, sz, sz * 0.62); } catch (e) {}
      }
      dctx.restore();
      dctx.globalAlpha = 1;
    }

    // slight whiteout as you punch through the deck
    var wout = Math.max(0, Math.min(1, (0.125 - h) / 0.07));
    if (wout > 0) {
      dctx.fillStyle = "rgba(236,242,255," + (wout * 0.52).toFixed(3) + ")";
      dctx.fillRect(0, 0, W, H);
    }
  }

  function drawHands() {
    if (!hctx || !hands || !handsReady || !handsImg) return;
    resizeCanvas(hands);
    var W = hands.width, H = hands.height;
    hctx.clearRect(0, 0, W, H);
    var target = window.__astroThr || 0;
    poseSmoothed += (target - poseSmoothed) * 0.14;
    var t = (typeof performance !== "undefined" ? performance.now() : Date.now()) * 0.001;
    // gentle zero-g sway, slightly stronger when idle
    var idle = 1 - Math.min(1, Math.abs(poseSmoothed) * 1.4);
    var ox = Math.sin(t * 0.7) * 0.012 * W * (0.45 + 0.55 * idle);
    var oy = Math.sin(t * 0.95 + 1.1) * 0.016 * H * (0.45 + 0.55 * idle);
    var rot = Math.sin(t * 0.55) * 0.018 * idle;
    var rowH = handsImg.naturalHeight / 3;
    var rowW = handsImg.naturalWidth;
    hctx.save();
    hctx.translate(W * 0.5 + ox, H * 0.5 + oy);
    hctx.rotate(rot);
    hctx.translate(-W * 0.5, -H * 0.5);
    // reach lifts slightly, brace settles / comes closer (scale up)
    var lift = Math.max(0, poseSmoothed) * -0.04 * H;
    var sc = 1 + Math.max(0, -poseSmoothed) * 0.08;
    hctx.translate(W * 0.5, H * 0.55 + lift);
    hctx.scale(sc, sc);
    hctx.translate(-W * 0.5, -H * 0.55);
    function blit(row, alpha) {
      if (alpha < 0.02) return;
      hctx.globalAlpha = alpha;
      hctx.drawImage(handsImg, 0, row * rowH, rowW, rowH, 0, 0, W, H);
    }
    if (poseSmoothed >= 0) {
      blit(0, 1 - poseSmoothed);
      blit(1, poseSmoothed);
    } else {
      blit(0, 1 + poseSmoothed);
      blit(2, -poseSmoothed);
    }
    hctx.restore();
    hctx.globalAlpha = 1;
  }

  function tickFx() {
    dustRaf = 0;
    if (!on) return;
    dustRaf = requestAnimationFrame(tickFx);
    cloudT += 0.016;
    var b = window.__astroBasis, vel = window.__astroVel;
    var sp = b && b.speed != null ? b.speed : (vel ? Math.hypot(vel[0], vel[1], vel[2]) : 0);
    if (dctx && dust) {
      resizeCanvas(dust);
      var W = dust.width, H = dust.height;
      dctx.clearRect(0, 0, W, H);
      drawAtmo(W, H);
      if (sp >= 0.01) {
        var vx = 0, vy = 0, vz = 0;
        if (b && b.vel && b.fwd && b.right && b.up) {
          vx = b.vel[0] * b.right[0] + b.vel[1] * b.right[1] + b.vel[2] * b.right[2];
          vy = b.vel[0] * b.up[0] + b.vel[1] * b.up[1] + b.vel[2] * b.up[2];
          vz = b.vel[0] * b.fwd[0] + b.vel[1] * b.fwd[1] + b.vel[2] * b.fwd[2];
        }
        var dt = 0.032, fl = Math.max(H * 0.52, 1);
        var atmo = window.__astroAtmo;
        var dustMul = (atmo && atmo.body === "earth" && atmo.h < 0.2) ? 0.35 : 1;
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
          var al = p.a * Math.min(1, sp * 2.2) * Math.min(1, 1.2 / p.z) * dustMul;
          if (al < 0.03) continue;
          dctx.strokeStyle = "rgba(214,232,255," + al.toFixed(3) + ")";
          dctx.lineWidth = Math.max(1, 1.6 * (W / 780) / p.z);
          dctx.beginPath();
          dctx.moveTo(sx2, sy2);
          dctx.lineTo(sx, sy);
          dctx.stroke();
        }
      }
    }
    drawHands();
  }

  function ensureDom() {
    if (root) return;
    ensureCss();
    root = document.createElement("div");
    root.className = "astro-root";
    root.setAttribute("aria-hidden", "true");
    root.innerHTML =
      '<canvas class="astro-dust"></canvas>' +
      '<canvas class="astro-hands"></canvas>' +
      '<div class="astro-visor" data-visor>' +
        '<div class="astro-glass"></div>' +
        '<div class="astro-sun" data-sun><div class="astro-sunrefl"></div></div>' +
        '<div class="astro-rim"></div>' +
        '<div class="astro-reflect"></div>' +
        '<div class="astro-glint"></div>' +
        '<div class="astro-horizon"></div>' +
        '<div class="astro-hud"><i></i><i class="c"></i><i></i></div>' +
      "</div>";
    visorEl = root.querySelector("[data-visor]");
    sunEl = root.querySelector("[data-sun]");
    dust = root.querySelector(".astro-dust");
    dctx = dust.getContext("2d", { alpha: true });
    hands = root.querySelector(".astro-hands");
    hctx = hands.getContext("2d", { alpha: true });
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
    var sb = document.createElement("button");
    sb.type = "button";
    sb.className = "astro-sunbtn";
    sb.setAttribute("aria-pressed", "false");
    sb.innerHTML = '<svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true"><path d="M4.4 12.4C4.4 7.4 7.2 4 11 4s6.6 3.4 6.6 8.4" stroke="#fff" stroke-width="1.7" stroke-linecap="round"/><path d="M5.6 12.2h10.8c0 1.15-1.15 2.05-2.7 2.55-.85.28-1.85.45-2.7.45s-1.85-.17-2.7-.45c-1.55-.5-2.7-1.4-2.7-2.55z" fill="#e8b84a" stroke="#f0d080" stroke-width="1.2" stroke-linejoin="round"/></svg>';
    sb.addEventListener("click", function () { api.onSunVisor(); });
    wrap.appendChild(sb);
    document.body.appendChild(wrap);
    backEl = wrap;
    sunBtn = sb;
    var th = document.createElement("div");
    th.className = "astro-thrust";
    th.setAttribute("role", "group");
    th.innerHTML = "<b data-dir='1'>" + chevronSvg(true) + "</b><b data-dir='-1'>" + chevronSvg(false) + "</b>";
    bindThrust(th);
    document.body.appendChild(th);
    thrustEl = th;
    btn = document.querySelector(".rail-astro");
    seedDust();
    seedClouds();
  }

  function relabel() {
    if (backEl) {
      var lab = T("Назад");
      var b = backEl.querySelector(".astro-back");
      if (b) {
        b.setAttribute("aria-label", lab);
        b.innerHTML = "<span>←</span>" + lab;
      }
    }
    var el = btn || document.querySelector(".rail-astro");
    if (el) {
      var title, pressed = on;
      if (!on) title = T("Режим астронавта");
      else if (visorOn) title = T("Снять шлем");
      else title = T("Надеть шлем");
      el.title = title;
      el.setAttribute("aria-label", title);
      el.setAttribute("aria-pressed", pressed ? "true" : "false");
    }
    var sb = sunBtn || (backEl && backEl.querySelector(".astro-sunbtn"));
    sunBtn = sb;
    if (sb) {
      var st = sunOn ? T("Поднять солнечное забрало") : T("Опустить солнечное забрало");
      sb.title = st;
      sb.setAttribute("aria-label", st);
      sb.setAttribute("aria-pressed", sunOn && on ? "true" : "false");
    }
    if (thrustEl) {
      var bs = thrustEl.querySelectorAll("b");
      // no visible text; keep generic labels off the artwork
      if (bs[0]) bs[0].setAttribute("aria-label", T("Вперёд"));
      if (bs[1]) bs[1].setAttribute("aria-label", T("Назад"));
    }
  }

  function applySun() {
    if (sunEl) sunEl.classList.toggle("on", !!(sunOn && visorOn));
  }

  function showUi(v) {
    document.body.classList.toggle("astro-on", !!v);
    if (root) root.style.display = v ? "" : "none";
    if (backEl) backEl.style.display = v ? "" : "none";
    if (thrustEl) thrustEl.style.display = v ? "" : "none";
    if (visorEl) visorEl.classList.toggle("off", !(v && visorOn));
    applySun();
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
    var p = kind === "open" ? decOpen : decClose;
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
        if (kind === "open") bufOpen = buf; else bufClose = buf;
      }).catch(function () { return next(i + 1); });
    })(0);
    if (kind === "open") decOpen = p; else decClose = p;
    return p;
  }

  function preloadAudio() {
    if (audioQueued) return;
    audioQueued = true;
    unlockAudio();
    loadSound("open");
    loadSound("close");
  }

  function playBuf(buf) {
    if (!ctx || !buf) return;
    try {
      if (ctx.state === "suspended") ctx.resume();
      var src = ctx.createBufferSource();
      var g = ctx.createGain();
      g.gain.value = 0.95;
      src.buffer = buf;
      src.connect(g);
      g.connect(ctx.destination);
      src.start();
    } catch (e) {}
  }

  function playToggle(takingOff) {
    unlockAudio();
    var kind = takingOff ? "open" : "close";
    loadSound(kind).then(function () {
      playBuf(takingOff ? bufOpen : bufClose);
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
    window.__astroAtmo = null;
    poseSmoothed = 0;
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
    applySun();
    relabel();
    preloadAudio();
    loadHeavy();
    if (!dustRaf) dustRaf = requestAnimationFrame(tickFx);
  }

  function teardown() {
    on = false;
    visorOn = true;
    sunOn = false;
    window.__astroOn = 0;
    setThr(0);
    clearFly();
    showUi(false);
    relabel();
    if (dustRaf) { cancelAnimationFrame(dustRaf); dustRaf = 0; }
    if (dctx && dust) dctx.clearRect(0, 0, dust.width, dust.height);
    if (hctx && hands) hctx.clearRect(0, 0, hands.width, hands.height);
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
    applySun();
    relabel();
    if (withSound) playToggle(!visorOn);
  }

  function setSun(next) {
    sunOn = !!next;
    applySun();
    relabel();
  }

  var api = {
    _v: VER,
    onHelmet: function () {
      unlockAudio();
      if (!on) { enter(); return; }
      setVisor(!visorOn, true);
    },
    onSunVisor: function () {
      if (!on) return;
      setSun(!sunOn);
    },
    enter: enter,
    exit: exit,
    teardown: teardown,
    isOn: function () { return on; },
    visorOn: function () { return visorOn; },
    sunOn: function () { return sunOn; }
  };

  window.__astro23 = api;
  window.__ewSunVisorTap = function () {
    if (window.__astro23) window.__astro23.onSunVisor();
  };
  window.addEventListener("ew-lang", relabel);
  window.addEventListener("asset:tr", relabel);
})();
