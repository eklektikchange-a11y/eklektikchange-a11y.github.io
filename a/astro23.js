/*! Eklektik World T-625u astronaut mode — Apollo-era cream bellows gloves, gold visor, breath loop, helmet latch. Lazy-loaded on enter. */
(function () {
  if (window.__astro23 && window.__astro23._v === "t628u") return;
  var VER = "t628u";
  var on = false, visorOn = true, sunOn = false, sunBusy = false, root = null, backEl = null, visorEl = null, btn = null, sunBtn = null, sunEl = null;
  var thrustEl = null, dust = null, dctx = null, hands = null, hctx = null, dustRaf = 0, parts = [], cloudParts = [];
  var ctx = null, audioQueued = false;
  var bufs = { open: null, close: null, in: null, ex: null };
  var decs = { open: null, close: null, in: null, ex: null };
  var bufOpen = null, bufClose = null; /* aliases kept in playToggle */
  var breath = { on: false, src: null, timer: 0, next: "in" };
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

  /* Original t510u rocker (commit da5011f). Position stays t528u (top:58%). Height +18%. */
  function chevron(up) {
    return up
      ? '<svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true"><path d="M4.5 11.2L9 6.8l4.5 4.4" stroke="#e8eef9" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>'
      : '<svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true"><path d="M4.5 6.8L9 11.2l4.5-4.4" stroke="#e8eef9" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }

  function ensureCss() {
    if (document.getElementById("astro23-css")) return;
    var s = document.createElement("style");
    s.id = "astro23-css";
    s.textContent =
      ".rail-astro[aria-pressed=\"true\"]{box-shadow:0 0 0 1.5px rgba(180,220,255,.55),0 0 14px rgba(140,200,255,.35)}" +
      ".astro-root{position:fixed;inset:0;z-index:40;pointer-events:none;overflow:hidden}" +
      ".astro-dust,.astro-hands{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}" +
      ".astro-hands{inset:0;width:100%;height:100%;}" +
      ".astro-visor{position:absolute;inset:0;transform-origin:50% -8%;transition:transform .72s cubic-bezier(.22,.82,.26,1),opacity .62s ease;overflow:hidden}" +
      ".astro-visor.off{transform:translateY(-112%) scale(.96);opacity:0}" +
      ".astro-glass{position:absolute;inset:0;background:" +
        "radial-gradient(118% 92% at 50% 44%,transparent 44%,rgba(2,6,18,.38) 70%,rgba(0,0,0,.7) 100%)," +
        "linear-gradient(180deg,rgba(190,215,255,.1) 0%,transparent 26%,transparent 68%,rgba(10,18,40,.22) 100%)}" +
      ".astro-shell{position:absolute;left:-4%;right:-4%;top:-3%;height:17%;z-index:6;pointer-events:none;background:linear-gradient(180deg,rgba(22,24,28,.96) 0%,rgba(36,38,44,.92) 38%,rgba(214,208,196,.94) 62%,rgba(168,160,146,0) 100%);border-radius:0 0 50% 50%/0 0 100% 100%;box-shadow:inset 0 -10px 16px rgba(0,0,0,.28),0 10px 18px rgba(0,0,0,.25)}" +
      ".astro-shell:after{content:'';position:absolute;left:8%;right:8%;bottom:18%;height:7px;border-radius:6px;background:linear-gradient(180deg,rgba(190,170,120,.55),rgba(80,70,50,.15));opacity:.7}" +
      ".astro-rim{position:absolute;inset:0;border-radius:22% / 16%;z-index:5;box-shadow:" +
        "inset 0 0 0 14px rgba(6,10,18,.82),inset 0 0 0 16px rgba(200,220,245,.22),inset 0 0 70px 18px rgba(0,0,0,.45);pointer-events:none}" +
      ".astro-reflect{position:absolute;left:10%;right:22%;top:5%;height:26%;border-radius:50% 50% 46% 46%/80% 80% 40% 40%;" +
        "background:linear-gradient(180deg,rgba(255,255,255,.16),rgba(255,255,255,0));transform:rotate(-9deg);filter:blur(1.2px);opacity:.75}" +
      ".astro-glint{position:absolute;right:16%;top:14%;width:18%;height:10%;border-radius:50%;" +
        "background:radial-gradient(ellipse,rgba(255,255,255,.18),transparent 70%);transform:rotate(18deg);filter:blur(1px)}" +
      ".astro-hud{position:absolute;left:0;right:0;bottom:11%;height:28px;display:flex;justify-content:center;align-items:flex-end;gap:22px;opacity:.38}" +
      ".astro-hud i{display:block;width:1px;height:8px;background:rgba(210,230,255,.85);border-radius:1px}" +
      ".astro-hud i.c{height:13px;width:1.5px}" +
      ".astro-horizon{position:absolute;left:22%;right:22%;bottom:18%;height:10px;border:1px solid rgba(200,220,255,.16);border-top:none;border-radius:0 0 50% 50%;opacity:.35}" +
      ".astro-sun{position:absolute;left:-6%;right:-6%;top:-4%;bottom:-18%;pointer-events:none;opacity:1;transform:translateY(-108%);z-index:4;" +
        "transition:transform .78s cubic-bezier(.25,.82,.26,1);" +
        "border-radius:0 0 50% 50%/0 0 18% 18%;" +
        "background:radial-gradient(120% 86% at 48% 28%,rgba(255,230,160,.30) 0%,rgba(196,132,28,.28) 34%,rgba(90,52,12,.46) 72%,rgba(28,14,4,.58) 100%);" +
        "box-shadow:inset 0 0 90px rgba(255,186,50,.20),inset 0 -28px 48px rgba(40,20,0,.30)}" +
      ".astro-sun.on{opacity:1;transform:translateY(0)}" +
      ".astro-sun.snap{transition:none}" +
      ".astro-sun-edge{position:absolute;left:4%;right:4%;bottom:0;height:9px;border-radius:0 0 40% 40%/0 0 100% 100%;background:linear-gradient(180deg,rgba(255,220,140,.7),rgba(120,70,16,.85));box-shadow:0 4px 10px rgba(0,0,0,.35)}" +
      ".astro-sun-lip{position:absolute;left:60%;width:28%;top:10%;height:11px;border-radius:6px;" +
        "background:linear-gradient(180deg,rgba(255,226,130,.88),rgba(186,112,22,.78) 55%,rgba(120,70,10,.72));" +
        "box-shadow:0 1px 0 rgba(255,230,160,.45),0 3px 8px rgba(40,20,0,.35),inset 0 1px 0 rgba(255,240,180,.5)}" +
      ".astro-sun-lip:after{content:\'\';position:absolute;left:70%;top:-5px;width:20px;height:14px;margin-left:-10px;border-radius:4px;" +
        "background:linear-gradient(180deg,rgba(255,230,150,.95),rgba(190,120,30,.9));" +
        "box-shadow:0 1px 2px rgba(0,0,0,.3),inset 0 1px 0 rgba(255,245,200,.6)}" +
      ".astro-sunrefl{position:absolute;left:8%;right:18%;top:4%;height:34%;border-radius:50% 50% 40% 40%/90% 90% 30% 30%;" +
        "background:linear-gradient(180deg,rgba(255,236,170,.50),rgba(255,200,80,.10) 55%,transparent);" +
        "transform:rotate(-8deg);filter:blur(1.4px);opacity:.8;mix-blend-mode:screen}" +
      "body.astro-on .sp23-back{display:none!important;visibility:hidden!important;opacity:0!important;pointer-events:none!important}" +
      ".astro-backwrap{position:fixed;top:0;left:0;z-index:46;pointer-events:none;display:flex;align-items:center;gap:8px;" +
        "padding:calc(10px + env(safe-area-inset-top,0px)) 14px 10px calc(14px + env(safe-area-inset-left,0px))}" +
      ".astro-sunbtn{pointer-events:auto;flex:0 0 52px;width:52px;height:52px;padding:0;border-radius:14px;display:flex;align-items:center;justify-content:center;background:rgba(12,22,44,0.74);border:1px solid rgba(130,170,230,0.2);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);cursor:pointer;touch-action:manipulation;-webkit-appearance:none;appearance:none}" +
      ".astro-sunbtn[aria-pressed=\"true\"]{box-shadow:0 0 0 1.5px rgba(255,200,80,.7),0 0 14px rgba(255,170,40,.45)}" +
      ".astro-back{pointer-events:auto;display:flex;align-items:center;gap:6px;height:48px;min-height:48px;padding:0 14px 0 10px;" +
        "border-radius:12px;color:#e8eef9;font:600 15px/1 system-ui,-apple-system,Segoe UI,sans-serif;" +
        "background:rgba(12,22,44,0.74);border:1px solid rgba(130,170,230,0.2);" +
        "backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);cursor:pointer;" +
        "touch-action:manipulation;-webkit-appearance:none;appearance:none}" +
      ".astro-back span{font-size:18px;line-height:1}" +
      ".astro-thrust{position:fixed;left:calc(8px + env(safe-area-inset-left,0px));top:58%;transform:translateY(-50%);" +
        "z-index:45;pointer-events:auto;width:56px;height:180px;border-radius:28px;padding:5px;box-sizing:border-box;" +
        "display:flex;flex-direction:column;gap:4px;" +
        "background:rgba(12,22,44,0.48);border:1px solid rgba(130,170,230,0.22);" +
        "backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);touch-action:none;-webkit-user-select:none;user-select:none}" +
      ".astro-thrust b{flex:1;display:flex;align-items:center;justify-content:center;border-radius:19px;cursor:pointer}" +
      ".astro-thrust b.on{background:rgba(180,220,255,0.22);box-shadow:inset 0 0 0 1px rgba(200,230,255,.28)}" +
      ".astro-thrust b svg{display:block;opacity:.78}";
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
    var ph = Math.min(screen.width, screen.height) <= 500 || /iPhone|iPod/i.test(navigator.userAgent || "");
    var dpr = Math.min(ph ? 1.5 : 3, window.devicePixelRatio || 1);
    var w = el.clientWidth || window.innerWidth;
    var h = el.clientHeight || window.innerHeight;
    var W = Math.max(1, Math.round(w * dpr)), H = Math.max(1, Math.round(h * dpr));
    if (el.width !== W || el.height !== H) {
      el.width = W;
      el.height = H;
    }
  }

  function loadArms() {
    if (window.__astroArms && window.__astroArms.init) {
      if (!window.__astroArms.ready()) window.__astroArms.init(hands);
      return;
    }
    if (window.__astroArmsLoading) return;
    window.__astroArmsLoading = 1;
    var s = document.createElement("script");
    s.src = "a/astro_arms.js?v=" + VER;
    s.async = true;
    s.onload = function () {
      if (hands && window.__astroArms && window.__astroArms.init) window.__astroArms.init(hands);
    };
    s.onerror = function () { window.__astroArmsLoading = 0; };
    document.head.appendChild(s);
  }

  function loadHeavy() {
    loadArms();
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
    if (!hands) return;
    if (window.__astroArms && window.__astroArms.ready()) {
      window.__astroArms.frame(window.__astroThr || 0);
      return;
    }
    loadArms();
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
        '<div class="astro-sun" data-sun><div class="astro-sunrefl"></div><div class="astro-sun-edge"></div><div class="astro-sun-lip"></div></div>' +
        '<div class="astro-shell"></div>' +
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
    hctx = null;
    document.body.appendChild(root);
    var wrap = document.createElement("div");
    wrap.className = "astro-backwrap";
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
    th.innerHTML = "<b data-dir='1'>" + chevron(true) + "</b><b data-dir='-1'>" + chevron(false) + "</b>";
    bindThrust(th);
    document.body.appendChild(th);
    thrustEl = th;
    btn = document.querySelector(".rail-astro");
    seedDust();
    seedClouds();
  }

  function relabel() {
    var el = btn || document.querySelector(".rail-astro");
    if (el) {
      var title, pressed = on;
      if (!on) title = T("Режим астронавта");
      else title = T("Снять шлем");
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

  function applySun(snap) {
    if (!sunEl) return;
    if (snap) sunEl.classList.add("snap");
    sunEl.classList.toggle("on", !!(sunOn && visorOn));
    if (snap) {
      void sunEl.offsetWidth;
      sunEl.classList.remove("snap");
    }
  }

  function showUi(v) {
    document.body.classList.toggle("astro-on", !!v);
    if (root) root.style.display = v ? "" : "none";
    if (backEl) backEl.style.display = v ? "" : "none";
    if (thrustEl) thrustEl.style.display = v ? "" : "none";
    if (visorEl) visorEl.classList.toggle("off", !(v && visorOn));
    applySun(true);
  }

  function isMuted() {
    try { return !!(window.J && J.muted); } catch (e) { return false; }
  }
  function unlockAudio() {
    try { if (window.J && J.unlock) J.unlock(true); } catch (e) {}
    try {
      if (window.J && J.ctx) ctx = J.ctx;
      else if (window.__ewAC) ctx = window.__ewAC;
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC && !ctx) {
        ctx = new AC();
        if (!window.__ewAC) window.__ewAC = ctx;
      }
      if (ctx && ctx.state === "suspended") ctx.resume();
    } catch (e) {}
  }

  function loadSound(kind) {
    if (!ctx) return Promise.resolve();
    if (decs[kind]) return decs[kind];
    var urls = ["a/astro_" + kind + ".m4a?v=" + VER, "a/astro_" + kind + ".mp3?v=" + VER];
    var p = (function next(i) {
      if (i >= urls.length) return Promise.resolve();
      return fetch(urls[i]).then(function (r) {
        if (!r.ok) throw new Error("bad");
        return r.arrayBuffer();
      }).then(function (ab) {
        return ctx.decodeAudioData(ab.slice ? ab.slice(0) : ab);
      }).then(function (buf) {
        bufs[kind] = buf;
        if (kind === "open") bufOpen = buf;
        if (kind === "close") bufClose = buf;
      }).catch(function () { return next(i + 1); });
    })(0);
    decs[kind] = p;
    return p;
  }

  function preloadAudio() {
    if (audioQueued) return;
    audioQueued = true;
    unlockAudio();
    loadSound("open");
    loadSound("close");
    loadSound("in");
    loadSound("ex");
  }

  function playBuf(buf, gain) {
    if (!ctx || !buf || isMuted()) return null;
    try {
      if (ctx.state === "suspended") ctx.resume();
      var src = ctx.createBufferSource();
      var g = ctx.createGain();
      g.gain.value = gain == null ? 0.95 : gain;
      src.buffer = buf;
      src.connect(g);
      g.connect(ctx.destination);
      src.start();
      return src;
    } catch (e) { return null; }
  }

  function playToggle(takingOff) {
    unlockAudio();
    if (isMuted()) return;
    var kind = takingOff ? "open" : "close";
    loadSound(kind).then(function () {
      playBuf(takingOff ? bufs.open : bufs.close);
    });
  }

  /* Suit breathing: original astro_in (inhale ~1.55s) then astro_ex
     (exhale ~2.15s), gain 0.9 as in the first astronaut-mode player.
     Starts after the helmet latch on enter; stops on exit. */
  function stopBreath() {
    breath.on = false;
    if (breath.timer) {
      clearTimeout(breath.timer);
      breath.timer = 0;
    }
    try { if (breath.src) breath.src.stop(); } catch (e) {}
    breath.src = null;
  }
  function playBreathOne(kind) {
    if (!breath.on || !ctx || isMuted()) return;
    var buf = bufs[kind];
    if (!buf) return;
    var src = playBuf(buf, 0.9);
    if (!src) return;
    breath.src = src;
    breath.next = kind === "in" ? "ex" : "in";
    src.onended = function () {
      if (breath.src === src) breath.src = null;
      if (!breath.on) return;
      /* Short rest after inhale, slightly longer after exhale. */
      var gap = kind === "in" ? 120 : 450;
      breath.timer = setTimeout(function () {
        breath.timer = 0;
        playBreathOne(breath.next);
      }, gap);
    };
  }
  function startBreath(delayMs) {
    unlockAudio();
    stopBreath();
    if (isMuted()) return;
    breath.on = true;
    breath.next = "in";
    var go = function () {
      if (!breath.on) return;
      Promise.all([loadSound("in"), loadSound("ex")]).then(function () {
        if (!breath.on) return;
        playBreathOne("in");
      });
    };
    if (delayMs && delayMs > 0) breath.timer = setTimeout(go, delayMs);
    else go();
  }

  /* Helmet lock-on: short mechanical latch + pressurization hiss, ~0.8s,
     synthesized so it can start inside the same iOS tap that unlocked the ctx.
     Take-off is a softer reverse (hiss leak, then quieter unlatch). */
  function noiseBuf(dur) {
    var sr = ctx.sampleRate, n = Math.max(1, Math.floor(sr * dur));
    var b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0), i;
    for (i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }
  function clickAt(t, amp) {
    var src = ctx.createBufferSource();
    src.buffer = noiseBuf(0.08);
    var bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 2400;
    bp.Q.value = 4.5;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.001, amp * 0.9), t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    src.connect(bp); bp.connect(g); g.connect(ctx.destination);
    src.start(t); src.stop(t + 0.08);
    var osc = ctx.createOscillator();
    osc.type = "square";
    osc.frequency.setValueAtTime(1900, t);
    osc.frequency.exponentialRampToValueAtTime(420, t + 0.045);
    var og = ctx.createGain();
    og.gain.setValueAtTime(0.0001, t);
    og.gain.exponentialRampToValueAtTime(Math.max(0.001, amp * 0.28), t + 0.003);
    og.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    osc.connect(og); og.connect(ctx.destination);
    osc.start(t); osc.stop(t + 0.06);
  }
  function thudAt(t, amp) {
    var osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.exponentialRampToValueAtTime(55, t + 0.12);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.001, amp), t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    osc.connect(g); g.connect(ctx.destination);
    osc.start(t); osc.stop(t + 0.18);
  }
  function hissAt(t, dur, reverse) {
    var src = ctx.createBufferSource();
    src.buffer = noiseBuf(dur + 0.05);
    var hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = reverse ? 900 : 700;
    var lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    var g = ctx.createGain();
    if (reverse) {
      lp.frequency.setValueAtTime(2800, t);
      lp.frequency.exponentialRampToValueAtTime(900, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.16, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    } else {
      lp.frequency.setValueAtTime(1200, t);
      lp.frequency.exponentialRampToValueAtTime(3400, t + dur * 0.55);
      lp.frequency.exponentialRampToValueAtTime(1600, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.22, t + 0.06);
      g.gain.setValueAtTime(0.18, t + dur * 0.45);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    }
    src.connect(hp); hp.connect(lp); lp.connect(g); g.connect(ctx.destination);
    src.start(t); src.stop(t + dur + 0.02);
  }
  function playHelmetLock(puttingOn) {
    unlockAudio();
    if (!ctx || isMuted()) return;
    try {
      if (ctx.state === "suspended") ctx.resume();
      var t0 = ctx.currentTime;
      if (puttingOn) {
        clickAt(t0 + 0.02, 1.0);
        thudAt(t0 + 0.04, 0.32);
        clickAt(t0 + 0.12, 0.7);
        hissAt(t0 + 0.08, 0.78, false);
      } else {
        hissAt(t0 + 0.00, 0.52, true);
        clickAt(t0 + 0.26, 0.42);
        clickAt(t0 + 0.36, 0.26);
      }
    } catch (e) {}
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
    applySun(true);
    relabel();
    preloadAudio();
    loadHeavy();
    if (!dustRaf) dustRaf = requestAnimationFrame(tickFx);
    startBreath(850);
  }

  function teardown() {
    stopBreath();
    on = false;
    visorOn = true;
    sunOn = false;
    sunBusy = false;
    window.__astroOn = 0;
    setThr(0);
    clearFly();
    showUi(false);
    relabel();
    if (dustRaf) { cancelAnimationFrame(dustRaf); dustRaf = 0; }
    if (dctx && dust) dctx.clearRect(0, 0, dust.width, dust.height);
    if (dust) { dust.width = 1; dust.height = 1; }
    if (window.__astroArms && window.__astroArms.destroy) window.__astroArms.destroy();
    /* t628u: the glove context is lost on destroy; give the next entry a fresh canvas. */
    try {
      if (hands && hands.parentNode) {
        var nh = hands.cloneNode(false);
        hands.parentNode.replaceChild(nh, hands);
        hands = nh;
      }
    } catch (e) {}
    /* t628u: drop decoded sounds and the cloud bitmap; reloaded on the next entry. */
    bufs = { open: null, close: null, in: null, ex: null };
    decs = { open: null, close: null, in: null, ex: null };
    bufOpen = bufClose = null;
    audioQueued = false;
    cloudImg = null; cloudReady = 0;
    try { if (window.__ewSat3d && window.__ewSat3d.purge) window.__ewSat3d.purge(); } catch (e) {}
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
    if (!visorOn && window.__astroArms && window.__astroArms.cancelVisor) {
      window.__astroArms.cancelVisor();
    }
    if (!visorOn) sunBusy = false;
    applySun(true);
    relabel();
    if (withSound) playToggle(!visorOn);
  }

  function setSun(next, snap) {
    sunOn = !!next;
    applySun(!!snap);
    relabel();
  }

  var api = {
    _v: VER,
    onHelmet: function () {
      unlockAudio();
      if (!on) {
        enter();
        playHelmetLock(true);
        return;
      }
      playHelmetLock(false);
      exit();
    },
    onSunVisor: function () {
      if (!on || !visorOn || sunBusy) return;
      if (window.__astroArms && window.__astroArms.isVisorBusy && window.__astroArms.isVisorBusy()) return;
      var closing = !sunOn;
      var arms = window.__astroArms;
      if (arms && arms.playVisor) {
        sunBusy = true;
        arms.playVisor(closing, function () {
          setSun(closing);
        }, function () {
          sunBusy = false;
        });
      } else {
        setSun(closing);
      }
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
