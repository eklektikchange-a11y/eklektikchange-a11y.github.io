/* Eklektik World — New Year Splash Atmosphere (t789u)
 * - Photorealistic crushed-velvet Santa hat (a/ny_hat.webp) with deep natural folds, plush fur & live spring-damper strip-mesh cloth/pom-pom physics
 * - Crystal-clear transparent Baikal-style lake ice on tap: 5 distinct randomized fracture patterns per tap (3D depth cleavage ribbons, trapped micro-bubbles, prismatic glass sheen)
 * - Authentic resonant ice creak/groan ("скрип льда") + multi-stage brittle fracture crackle ("треск") SFX
 * - Subtle depth-of-field winter snowfall on the splash screen
 */
(function () {
  'use strict';
  if (window.__EW_NY23) return;
  window.__EW_NY23 = 1;

  var cvs = null, ctx = null, rafId = 0;
  var W = 0, H = 0, DPR = 1;
  var lastT = 0, simT = 0;
  var mountedRoot = null;

  // Preload photorealistic velvet Santa hat asset
  var hatImg = new Image();
  var hatReady = false;
  hatImg.decoding = 'async';
  hatImg.onload = function () { hatReady = true; };
  hatImg.src = 'a/ny_hat.webp?v=t789u';

  // Live Santa hat spring-damper physics (no left-right sway; gentle pulse + vertical touch bounce + velvet cloth ripples/folds)
  var hatJump = 0, hatJumpV = 0;
  var hatSquash = 0, hatSquashV = 0;
  var hatRipples = [];
  var hatBuf = null, hatBufCtx = null;

  // Transparent Baikal ice state
  var freezeLevel = 0;
  var freezeTarget = 0;
  var lastTapTime = 0;
  var freezeLayers = []; // max 3 transparent layers so the Earth-drop stays crystal clear
  var styleDeck = [0, 1, 2, 3, 4];
  var stylePos = 0;
  var lastStyle = -1;
  var flakes = [];
  var shards = []; // tiny flying transparent ice splinters on tap

  function nextFreezeStyle() {
    if (stylePos >= styleDeck.length) {
      // Fisher-Yates shuffle ensuring no immediate repeat of lastStyle
      for (var i = styleDeck.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var tmp = styleDeck[i]; styleDeck[i] = styleDeck[j]; styleDeck[j] = tmp;
      }
      if (styleDeck[0] === lastStyle) {
        var sw = styleDeck[0]; styleDeck[0] = styleDeck[1]; styleDeck[1] = sw;
      }
      stylePos = 0;
    }
    lastStyle = styleDeck[stylePos++];
    return lastStyle;
  }

  function makeRng(seed) {
    var s = (seed ^ 0x9e3779b9) >>> 0;
    return function () {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function initFlakes(w, h) {
    flakes = [];
    var count = Math.min(64, Math.max(34, Math.round((w * h) / 10500)));
    for (var i = 0; i < count; i++) {
      var pick = Math.random();
      var tier = pick < 0.56 ? 0 : (pick < 0.88 ? 1 : 2);
      var r = tier === 0 ? (0.55 + Math.random() * 0.85)
            : tier === 1 ? (1.6 + Math.random() * 1.7)
            : (3.6 + Math.random() * 3.1);
      var vy = tier === 0 ? (7 + Math.random() * 11)
             : tier === 1 ? (15 + Math.random() * 18)
             : (24 + Math.random() * 22);
      var al = tier === 0 ? (0.22 + Math.random() * 0.34)
             : tier === 1 ? (0.36 + Math.random() * 0.38)
             : (0.28 + Math.random() * 0.38);
      flakes.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: r,
        tier: tier,
        star: tier === 2 && Math.random() < 0.48,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 0.7,
        vy: vy,
        vx: -4 + Math.random() * 11,
        sway: tier === 0 ? 5 : (tier === 1 ? 11 : 18),
        ph: Math.random() * Math.PI * 2,
        al: al
      });
    }
  }

  // Authentic thick Baikal lake ice SFX: deep resonant stick-slip creak ("скрип") + sharp brittle snaps ("треск")
  function playIceCreakAndCrack(styleIdx, intensity) {
    try {
      var ac = window.__ewAC;
      if (!ac) return;
      if (ac.state === 'suspended') ac.resume().catch(function () {});
      var now = ac.currentTime;
      var sr = ac.sampleRate;

      var master = ac.createGain();
      master.gain.setValueAtTime(0.0001, now);
      master.gain.linearRampToValueAtTime(0.28 * (0.72 + 0.28 * intensity), now + 0.008);
      master.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);
      master.connect(ac.destination);

      // --- 1. DEEP RESONANT ICE CREAK / GROAN ("скрип толстого льда") ---
      // Stick-slip friction buffer modulated through a high-Q resonant ice-plate filter
      var creakDur = 0.52 + Math.random() * 0.34;
      var creakLen = Math.floor(sr * creakDur);
      var creakBuf = ac.createBuffer(1, creakLen, sr);
      var cd = creakBuf.getChannelData(0);
      var basePitch = 155 + (styleIdx * 36) + Math.random() * 95; // varies per tap
      var endPitch = basePitch * (0.72 + Math.random() * 0.85);
      var slipRate = 19 + Math.random() * 22; // stick-slip stutter rate (Hz)
      var ph = 0;
      for (var i = 0; i < creakLen; i++) {
        var t = i / sr;
        var u = t / creakDur;
        // Organic stick-slip envelope (rises quickly, groans, trails off)
        var env = Math.sin(Math.pow(u, 0.65) * Math.PI) * Math.exp(-u * 1.45);
        // Pitch glide with slight stress bend
        var f = basePitch + (endPitch - basePitch) * Math.pow(u, 0.85) + Math.sin(t * 14) * 14;
        ph += (2 * Math.PI * f) / sr;
        // Stick-slip sawtooth-like ice friction + tiny gritty micro-noise
        var slip = 0.55 + 0.45 * Math.sin(2 * Math.PI * slipRate * t + Math.sin(t * 7.3) * 2.1);
        var saw = (2 / Math.PI) * Math.asin(Math.sin(ph)) + 0.35 * Math.sin(ph * 2.01);
        var grit = (Math.random() * 2 - 1) * 0.22;
        cd[i] = (saw * 0.72 + grit) * slip * env;
      }
      var creakSrc = ac.createBufferSource();
      creakSrc.buffer = creakBuf;
      var creakBp = ac.createBiquadFilter();
      creakBp.type = 'bandpass';
      creakBp.frequency.setValueAtTime(basePitch * 2.3, now);
      creakBp.frequency.exponentialRampToValueAtTime(Math.max(180, endPitch * 2.8), now + creakDur);
      creakBp.Q.value = 4.6;
      var creakGain = ac.createGain();
      creakGain.gain.value = 0.62;
      creakSrc.connect(creakBp);
      creakBp.connect(creakGain);
      creakGain.connect(master);
      creakSrc.start(now + 0.015);

      // --- 2. SHARP BRITTLE ICE CRACKS ("треск льда") ---
      // 4-6 staggered dry brittle fracture snaps shooting across the ice dome
      var nCracks = 4 + Math.floor(Math.random() * 3);
      for (var c = 0; c < nCracks; c++) {
        var dt = c === 0 ? 0.002 : (0.025 + c * 0.055 + Math.random() * 0.055);
        var snapDur = 0.028 + Math.random() * 0.032;
        var snapLen = Math.floor(sr * snapDur);
        var snapBuf = ac.createBuffer(1, snapLen, sr);
        var sd = snapBuf.getChannelData(0);
        var snapFreq = 1550 + Math.random() * 4200;
        for (var s = 0; s < snapLen; s++) {
          var st = s / sr;
          // Ultra-sharp brittle transient impulse + short ringing glass crack
          var sEnv = Math.exp(-st * (85 + Math.random() * 45));
          var click = s < 14 ? (1 - s / 14) * 1.4 : 0;
          var ring = Math.sin(2 * Math.PI * snapFreq * st) * 0.42 + Math.sin(2 * Math.PI * snapFreq * 1.63 * st) * 0.24;
          sd[s] = ((Math.random() * 2 - 1) * 0.85 + ring + click) * sEnv;
        }
        var snapSrc = ac.createBufferSource();
        snapSrc.buffer = snapBuf;
        var snapBp = ac.createBiquadFilter();
        snapBp.type = 'bandpass';
        snapBp.frequency.value = snapFreq;
        snapBp.Q.value = 1.9 + Math.random() * 2.4;
        var snapG = ac.createGain();
        snapG.gain.value = (c === 0 ? 0.88 : (0.58 / (0.65 + c * 0.35))) * (0.8 + Math.random() * 0.35);
        snapSrc.connect(snapBp);
        snapBp.connect(snapG);
        snapG.connect(master);
        snapSrc.start(now + dt);
      }

      // --- 3. FINE CRYSTALLINE MICRO-CRACKLE TAIL ---
      var tailDur = 0.48;
      var tailLen = Math.floor(sr * tailDur);
      var tailBuf = ac.createBuffer(1, tailLen, sr);
      var td = tailBuf.getChannelData(0);
      for (var k = 0; k < tailLen; k++) {
        var kt = k / sr;
        var tEnv = Math.exp(-kt * 6.5);
        td[k] = (Math.random() < 0.032 ? (Math.random() * 2 - 1) * 1.35 : 0) * tEnv;
      }
      var tailSrc = ac.createBufferSource();
      tailSrc.buffer = tailBuf;
      var tailHp = ac.createBiquadFilter();
      tailHp.type = 'highpass';
      tailHp.frequency.value = 3400 + Math.random() * 1800;
      var tailG = ac.createGain();
      tailG.gain.value = 0.34;
      tailSrc.connect(tailHp);
      tailHp.connect(tailG);
      tailG.connect(master);
      tailSrc.start(now + 0.04);
    } catch (e) {}
  }

  // Build a jagged natural ice fracture ribbon (polyline + 3D depth extrusion vector + micro-splinters)
  function makeFractureRibbon(rnd, x0, y0, angle, length, steps, jitter, depthMag, widthPx) {
    var pts = [{ x: x0, y: y0 }];
    var x = x0, y = y0, a = angle;
    var sl = length / steps;
    var splinters = [];
    for (var i = 0; i < steps; i++) {
      a += (rnd() - 0.5) * jitter;
      x += Math.cos(a) * sl * (0.78 + rnd() * 0.44);
      y += Math.sin(a) * sl * (0.78 + rnd() * 0.44);
      pts.push({ x: x, y: y });
      if (i >= 1 && i < steps - 1 && rnd() < 0.62) {
        var side = rnd() < 0.5 ? -1 : 1;
        var sa = a + side * (0.38 + rnd() * 0.72);
        var sLen = sl * (0.65 + rnd() * 1.35);
        var mx = x + Math.cos(sa) * sLen * 0.52;
        var my = y + Math.sin(sa) * sLen * 0.52;
        var ex = mx + Math.cos(sa + (rnd() - 0.5) * 0.38) * sLen * 0.55;
        var ey = my + Math.sin(sa + (rnd() - 0.5) * 0.38) * sLen * 0.55;
        splinters.push({ x0: x, y0: y, mx: mx, my: my, x1: ex, y1: ey, w: 0.45 + rnd() * 0.55 });
      }
    }
    // Depth-ribbon offset perpendicular to crack direction (simulates 3D angled crack slicing down into thick clear ice)
    var perp = angle + (rnd() < 0.5 ? Math.PI * 0.5 : -Math.PI * 0.5) + (rnd() - 0.5) * 0.35;
    return {
      pts: pts,
      dx: Math.cos(perp) * depthMag,
      dy: Math.sin(perp) * depthMag,
      w: widthPx,
      alpha: 0.68 + rnd() * 0.30,
      splinters: splinters
    };
  }

  // Build a localized liquid-to-ice freeze crystallization layer radiating from tap point (t806u)
  function buildFreezeLayer(nx, ny, style, seed, now) {
    var rnd = makeRng(seed);
    var ribbons = [];
    var rings = [];
    var facets = [];
    var bubbles = [];
    var dendrites = [];

    var freezeR = 0.46 + rnd() * 0.28;

    // Feathery dendritic ice-crystal ferns growing radially from tap point as liquid freezes
    var nArms = 7 + Math.floor(rnd() * 5);
    var baseRot = rnd() * Math.PI * 2;
    for (var a = 0; a < nArms; a++) {
      var ang = baseRot + (a / nArms) * Math.PI * 2 + (rnd() - 0.5) * 0.34;
      var len = freezeR * (0.58 + rnd() * 0.46);
      var sub = [];
      var nSub = 3 + Math.floor(rnd() * 3);
      for (var sb = 1; sb <= nSub; sb++) {
        var frac = sb / (nSub + 0.7);
        var sLen = len * (0.24 + (1 - frac) * 0.22) * (0.7 + rnd() * 0.5);
        var side = (sb % 2 === 0 ? 1 : -1);
        sub.push({ frac: frac, ang: ang + side * (0.48 + rnd() * 0.28), len: sLen });
        if (rnd() < 0.72) {
          sub.push({ frac: frac + 0.04, ang: ang - side * (0.48 + rnd() * 0.28), len: sLen * (0.65 + rnd() * 0.3) });
        }
      }
      dendrites.push({
        x0: nx, y0: ny,
        ang: ang, len: len,
        bend: (rnd() - 0.5) * 0.28,
        w: 0.55 + rnd() * 0.55,
        al: 0.45 + rnd() * 0.38,
        sub: sub
      });
    }

    // Delicate, shorter, fine micro-cracks confined inside the frozen patch (NO cross-globe slashes)
    if (style === 0 || style === 1) {
      var nCracks = 4 + Math.floor(rnd() * 4);
      for (var i = 0; i < nCracks; i++) {
        var ca = (i / nCracks) * Math.PI * 2 + (rnd() - 0.5) * 0.45;
        var cLen = freezeR * (0.36 + rnd() * 0.42);
        ribbons.push(makeFractureRibbon(rnd, nx, ny, ca, cLen, 4, 0.32, 0.014 + rnd() * 0.018, 0.45 + rnd() * 0.38));
      }
      var nRings = 1 + Math.floor(rnd() * 2);
      for (var k = 0; k < nRings; k++) {
        var rad = freezeR * (0.28 + k * 0.26 + rnd() * 0.08);
        var a0 = rnd() * Math.PI * 2;
        rings.push({ cx: nx, cy: ny, rad: rad, a0: a0, a1: a0 + 1.2 + rnd() * 1.9, w: 0.5 + rnd() * 0.35 });
      }
    } else if (style === 2 || style === 3) {
      var nFac = 4 + Math.floor(rnd() * 4);
      for (var f = 0; f < nFac; f++) {
        var fa = (f / nFac) * Math.PI * 2 + rnd() * 0.5;
        var fd = freezeR * (0.14 + rnd() * 0.45);
        var fx = nx + Math.cos(fa) * fd;
        var fy = ny + Math.sin(fa) * fd;
        var fr = freezeR * (0.22 + rnd() * 0.26);
        var sides = 5 + Math.floor(rnd() * 2);
        var poly = [];
        for (var p = 0; p < sides; p++) {
          var pa = (p / sides) * Math.PI * 2 + rnd() * 0.35;
          var pr = fr * (0.72 + rnd() * 0.42);
          poly.push({ x: fx + Math.cos(pa) * pr, y: fy + Math.sin(pa) * pr });
        }
        facets.push({ poly: poly, sheen: 0.06 + rnd() * 0.08 });
      }
      for (var rf = 0; rf < 3; rf++) {
        var rfa = rnd() * Math.PI * 2;
        ribbons.push(makeFractureRibbon(rnd, nx, ny, rfa, freezeR * (0.42 + rnd() * 0.32), 4, 0.26, 0.015 + rnd() * 0.016, 0.45 + rnd() * 0.3));
      }
    } else {
      var nL = 4 + Math.floor(rnd() * 3);
      for (var l = 0; l < nL; l++) {
        var la = (l / nL) * Math.PI * 2 + (rnd() - 0.5) * 0.55;
        ribbons.push(makeFractureRibbon(rnd, nx, ny, la, freezeR * (0.44 + rnd() * 0.38), 5, 0.45, 0.012 + rnd() * 0.016, 0.42 + rnd() * 0.35));
      }
    }

    var nBub = 16 + Math.floor(rnd() * 14);
    for (var b = 0; b < nBub; b++) {
      var ba = rnd() * Math.PI * 2;
      var bd = Math.sqrt(rnd()) * freezeR * 0.92;
      bubbles.push({
        x: nx + Math.cos(ba) * bd,
        y: ny + Math.sin(ba) * bd,
        r: 0.004 + rnd() * 0.011,
        al: 0.22 + rnd() * 0.48
      });
    }

    return {
      nx: nx,
      ny: ny,
      freezeR: freezeR,
      style: style,
      t0: now,
      dendrites: dendrites,
      ribbons: ribbons,
      rings: rings,
      facets: facets,
      bubbles: bubbles
    };
  }

  function getActiveRoot() {
    var roots = document.querySelectorAll('.sp-root');
    if (!roots.length) return null;
    for (var i = roots.length - 1; i >= 0; i--) {
      if (roots[i].id !== 'pre-splash') return roots[i];
    }
    return roots[0];
  }

  function getDropCircle(root) {
    var pb = root && root.querySelector('.sp-pbox');
    if (!pb) return null;
    var rc = pb.getBoundingClientRect();
    if (!(rc.width > 10 && rc.height > 10)) return null;
    return {
      cx: rc.left + rc.width * 0.50,
      cy: rc.top + rc.height * 0.497,
      r: rc.width * 0.445,
      rc: rc
    };
  }

  function onSplashTap(e) {
    var root = getActiveRoot();
    if (!root || root.classList.contains('sp-depart')) return;
    var drop = getDropCircle(root);
    if (!drop) return;

    var cx = e.clientX, cy = e.clientY;
    if ((cx == null || cy == null) && e.touches && e.touches[0]) {
      cx = e.touches[0].clientX;
      cy = e.touches[0].clientY;
    }
    if (cx == null || cy == null) return;

    var dx = (cx - drop.cx) / drop.r;
    var dy = (cy - drop.cy) / drop.r;
    var d = Math.hypot(dx, dy);
    if (d > 0.86) { dx = (dx / d) * 0.76; dy = (dy / d) * 0.76; }

    var now = performance.now();
    lastTapTime = now;
    freezeTarget = Math.min(1.0, Math.max(0.76, freezeTarget + 0.24));

    // Tactile vertical bounce + spreading velvet ripple & fold waves on touch (no left-right sway)
    hatJumpV -= (drop.r * 1.05 + Math.random() * drop.r * 0.28);
    hatSquashV += (3.6 + Math.random() * 1.1);
    var relX = Math.max(-1, Math.min(1, (cx - drop.cx) / Math.max(1, drop.r)));
    var relY = Math.max(-1, Math.min(1, (cy - (drop.cy - drop.r * 0.95)) / Math.max(1, drop.r)));
    hatRipples.push({ t0: simT, ox: relX, oy: relY, amp: 1.0 });
    if (hatRipples.length > 4) hatRipples.shift();

    // Every single tap creates a brand-new, visually distinct transparent Baikal ice pattern
    var style = nextFreezeStyle();
    var seed = ((now * 31) | 0) ^ ((Math.random() * 0xffffffff) | 0);
    freezeLayers.push(buildFreezeLayer(dx, dy, style, seed, now));
    if (freezeLayers.length > 5) freezeLayers.shift();

    // Crisp transparent ice crystal splinters flying from tap point
    var px = drop.cx + dx * drop.r;
    var py = drop.cy + dy * drop.r;
    for (var i = 0; i < 16; i++) {
      var a = Math.random() * Math.PI * 2;
      var sp = 36 + Math.random() * 115;
      shards.push({
        x: px, y: py,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 18,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 10,
        len: 2.2 + Math.random() * 4.4,
        life: 0.45 + Math.random() * 0.50,
        age: 0
      });
    }

    playIceCreakAndCrack(style, freezeTarget);
  }

  function ensureCanvas(root) {
    if (cvs && mountedRoot === root && cvs.parentNode === root) return;
    if (cvs && cvs.parentNode) cvs.parentNode.removeChild(cvs);
    cvs = document.createElement('canvas');
    cvs.id = 'ew-ny-splash';
    cvs.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:4;transition:opacity .45s ease;';
    var tw = root.querySelector('.sp-tw');
    if (tw && tw.parentNode === root) root.insertBefore(cvs, tw);
    else root.appendChild(cvs);
    ctx = cvs.getContext('2d');
    mountedRoot = root;
    resize();
  }

  function resize() {
    if (!cvs) return;
    DPR = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth;
    H = window.innerHeight;
    cvs.width = Math.round(W * DPR);
    cvs.height = Math.round(H * DPR);
    if (!flakes.length) initFlakes(W, H);
  }

  function stepHatPhysics(dt, t) {
    // Vertical spring-damper bounce (hat lifts up on touch and cushions back down softly)
    hatJumpV += ((0 - hatJump) * 95 - hatJumpV * 7.2) * dt;
    hatJump += hatJumpV * dt;
    if (hatJump > 4) { hatJump = 4; if (hatJumpV > 0) hatJumpV *= -0.25; }

    // Elastic squash-and-stretch on impact & rebound
    hatSquashV += ((0 - hatSquash) * 72 - hatSquashV * 6.0) * dt;
    hatSquash += hatSquashV * dt;

    // Prune expired cloth ripples (>1.55s)
    for (var i = hatRipples.length - 1; i >= 0; i--) {
      if (t - hatRipples[i].t0 > 1.55) hatRipples.splice(i, 1);
    }
  }

  // Draw photorealistic crushed-velvet Santa hat: steady upright seat (no left-right sway),
  // gentle breathing pulse, spring vertical bounce on touch, and spreading cloth ripples & velvet folds
  function drawSantaHat(c, drop, t, iceAmt) {
    if (!hatReady || !hatImg.naturalWidth) return;
    var R = drop.r;
    var drawW = R * 1.48;
    var aspect = hatImg.naturalHeight / hatImg.naturalWidth;
    var drawH = drawW * aspect;

    // No idle pulsing — hat sits naturally; only right tip & pom-pom flutter gently in the winter breeze (t806u)
    var pulse = 1;
    var lift = Math.max(0, -hatJump);
    var liftNorm = Math.min(1, lift / Math.max(1, R * 0.25));

    c.save();
    // Seat the fur cuff naturally along the top-right curve of the liquid Earth drop (fixed angle, no left-right sway)
    c.translate(drop.cx + R * 0.11, drop.cy - R * 0.86);
    c.rotate(0.20);

    // 1. Soft spherical contact shadow on the drop crown (expands & softens slightly as hat bounces upward)
    c.save();
    c.beginPath();
    var shW = drawW * (0.43 + liftNorm * 0.08);
    var shH = R * (0.12 + liftNorm * 0.03);
    c.ellipse(-drawW * 0.04, drawH * 0.03, shW, shH, 0, 0, Math.PI * 2);
    var shG = c.createRadialGradient(-drawW * 0.04, drawH * 0.03, drawW * 0.08, -drawW * 0.04, drawH * 0.03, shW * 1.08);
    var shAlpha = 0.72 * (1 - liftNorm * 0.36);
    shG.addColorStop(0, 'rgba(2, 6, 18, ' + shAlpha.toFixed(3) + ')');
    shG.addColorStop(0.62, 'rgba(2, 6, 18, ' + (shAlpha * 0.5).toFixed(3) + ')');
    shG.addColorStop(1, 'rgba(2, 6, 18, 0)');
    c.fillStyle = shG;
    c.fill();
    c.restore();

    // Apply vertical jump + gentle breathing pulse + soft elastic cushion squash
    c.translate(0, hatJump);
    var sx = pulse * (1 + hatSquash * 0.055);
    var sy = pulse * (1 - hatSquash * 0.055);
    c.scale(sx, sy);

    var iw = hatImg.naturalWidth;
    var ih = hatImg.naturalHeight;
    var anchorX = -drawW * 0.46;
    var anchorY = -drawH * 0.88;

    // 2. Render hat onto cached offscreen buffer with spreading vertical cloth ripples & dynamic velvet fold shading
    var pad = Math.ceil(R * 0.14);
    var bw = Math.max(2, Math.ceil((drawW + pad * 2) * DPR));
    var bh = Math.max(2, Math.ceil((drawH + pad * 2) * DPR));
    if (!hatBuf) {
      hatBuf = document.createElement('canvas');
      hatBufCtx = hatBuf.getContext('2d');
    }
    if (hatBuf.width !== bw || hatBuf.height !== bh) {
      hatBuf.width = bw;
      hatBuf.height = bh;
    }
    var bc = hatBufCtx;
    bc.save();
    bc.setTransform(DPR, 0, 0, DPR, 0, 0);
    bc.clearRect(0, 0, drawW + pad * 2, drawH + pad * 2);

    var hasRipples = hatRipples.length > 0;
    // Seamless static crown + gentle breeze flutter on the right hanging tip & pom-pom (u >= 0.56)
    var splitU = 0.56;
    var splitSrcX = Math.floor(iw * splitU);
    var splitDstX = pad + drawW * splitU;
    bc.drawImage(hatImg, 0, 0, splitSrcX + 1, ih, pad, pad, (splitDstX - pad) + 1, drawH);

    var vCols = 22;
    var tailU = 1 - splitU;
    var windAt = function (u) {
      var k = Math.max(0, (u - splitU) / tailU);
      var wgt = k * k * (0.45 + 0.55 * k);
      var dy = (Math.sin(t * 1.85 - k * 2.4) * 0.72 + Math.sin(t * 3.45 - k * 3.8 + 0.6) * 0.28) * wgt * drawH * 0.038;
      var dx = (Math.cos(t * 1.45 - k * 1.9) * 0.65 + Math.sin(t * 2.9 - k * 3.1) * 0.35) * wgt * drawW * 0.022;
      if (hasRipples) {
        for (var r = 0; r < hatRipples.length; r++) {
          var rp = hatRipples[r];
          var age = t - rp.t0;
          if (age < 0 || age > 1.55) continue;
          var env = Math.exp(-age * 2.4) * Math.min(1, age * 16);
          dy += Math.sin(age * 16 - k * 5) * env * wgt * drawH * 0.035;
        }
      }
      return { dx: dx, dy: dy };
    };
    var prevX = splitDstX;
    for (var vi = 0; vi < vCols; vi++) {
      var u0 = splitU + (vi / vCols) * tailU;
      var u1 = splitU + ((vi + 1) / vCols) * tailU;
      var um = (u0 + u1) * 0.5;
      var wM = windAt(um);
      var w1 = windAt(u1);
      var nextX = pad + u1 * drawW + w1.dx;
      if (nextX < prevX + 0.5) nextX = prevX + 0.5;
      var sx0 = Math.max(0, u0 * iw - 0.6);
      var sx1 = Math.min(iw, u1 * iw + 0.6);
      var dw = (nextX - prevX) + 1.4;
      bc.drawImage(hatImg, sx0, 0, sx1 - sx0, ih, prevX - 0.5, pad + wM.dy, dw, drawH);
      prevX = nextX;
    }

    // 3. Dynamic crushed-velvet fold creases & specular shimmer spreading with each ripple (clipped strictly to hat alpha!)
    if (hasRipples) {
      bc.globalCompositeOperation = 'source-atop';
      for (var r2 = 0; r2 < hatRipples.length; r2++) {
        var rp2 = hatRipples[r2];
        var age2 = t - rp2.t0;
        if (age2 < 0 || age2 > 1.55) continue;
        var env2 = Math.exp(-age2 * 2.2) * Math.min(1, age2 * 16);
        var cxR = pad + drawW * (0.5 + rp2.ox * 0.22);
        var cyR = pad + drawH * (0.76 + rp2.oy * 0.12);
        var rad = age2 * drawW * 1.18;
        var band = drawW * 0.24;
        if (rad > 1) {
          var rIn = Math.max(0.5, rad - band);
          var rOut = rad + band;
          var fg = bc.createRadialGradient(cxR, cyR, rIn, cxR, cyR, rOut);
          fg.addColorStop(0, 'rgba(0, 0, 0, 0)');
          fg.addColorStop(0.28, 'rgba(38, 2, 8, ' + (env2 * 0.28).toFixed(3) + ')');
          fg.addColorStop(0.52, 'rgba(255, 195, 195, ' + (env2 * 0.26).toFixed(3) + ')');
          fg.addColorStop(0.76, 'rgba(42, 4, 10, ' + (env2 * 0.22).toFixed(3) + ')');
          fg.addColorStop(1, 'rgba(0, 0, 0, 0)');
          bc.fillStyle = fg;
          bc.fillRect(0, 0, drawW + pad * 2, drawH + pad * 2);
        }
      }
      bc.globalCompositeOperation = 'source-over';
    }
    bc.restore();

    c.drawImage(hatBuf, 0, 0, bw, bh, anchorX - pad, anchorY - pad, drawW + pad * 2, drawH + pad * 2);

    // 4. Subtle cool sapphire-cyan bounce reflection on the underside of the fur cuff when the drop freezes
    if (iceAmt > 0.05) {
      c.save();
      c.globalCompositeOperation = 'screen';
      var bG = c.createRadialGradient(-drawW * 0.04, drawH * 0.06, drawW * 0.04, -drawW * 0.04, drawH * 0.06, drawW * 0.42);
      bG.addColorStop(0, 'rgba(130, 225, 255, ' + (iceAmt * 0.22).toFixed(3) + ')');
      bG.addColorStop(1, 'rgba(130, 225, 255, 0)');
      c.fillStyle = bG;
      c.beginPath();
      c.ellipse(-drawW * 0.04, drawH * 0.04, drawW * 0.42, R * 0.14, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }

    c.restore();
  }

  // Draw crystal-clear transparent Baikal-style thick lake ice over the Earth water drop
  function drawBaikalIce(c, drop, now, iceAmt) {
    if (iceAmt < 0.01 || !freezeLayers.length) return;
    var R = drop.r;

    c.save();
    c.beginPath();
    c.arc(drop.cx, drop.cy, R * 1.008, 0, Math.PI * 2);
    c.clip();

    // 1. Ultra-transparent crystal glass ice tint (Earth underneath stays sharply visible — NO milky veil!)
    var glassG = c.createRadialGradient(
      drop.cx - R * 0.25, drop.cy - R * 0.25, R * 0.08,
      drop.cx, drop.cy, R * 1.02
    );
    glassG.addColorStop(0, 'rgba(190, 240, 255, ' + (iceAmt * 0.045).toFixed(3) + ')');
    glassG.addColorStop(0.62, 'rgba(60, 165, 215, ' + (iceAmt * 0.075).toFixed(3) + ')');
    glassG.addColorStop(0.88, 'rgba(18, 92, 145, ' + (iceAmt * 0.18).toFixed(3) + ')');
    glassG.addColorStop(1, 'rgba(185, 240, 255, ' + (iceAmt * 0.34).toFixed(3) + ')');
    c.fillStyle = glassG;
    c.fillRect(drop.cx - R * 1.05, drop.cy - R * 1.05, R * 2.1, R * 2.1);

    // 2. Render each active freeze layer: gradual expanding freeze front + frost ferns + localized fine cracks (t806u)
    for (var li = 0; li < freezeLayers.length; li++) {
      var L = freezeLayers[li];
      var age = (now - L.t0) * 0.001;
      var prog = Math.min(1, 1 - Math.pow(1 - Math.min(1, age / 1.15), 2.4));
      var crackProg = Math.min(1, 1 - Math.pow(1 - Math.min(1, age / 0.85), 2.2));
      var layerWeight = (li === freezeLayers.length - 1 ? 1.0 : (li === freezeLayers.length - 2 ? 0.62 : 0.36)) * iceAmt;
      if (layerWeight < 0.03) continue;

      var tcx = drop.cx + L.nx * R;
      var tcy = drop.cy + L.ny * R;
      var curR = Math.max(4, L.freezeR * R * prog);

      var patchG = c.createRadialGradient(tcx, tcy, curR * 0.05, tcx, tcy, curR);
      patchG.addColorStop(0, "rgba(210, 244, 255, " + (0.16 * layerWeight).toFixed(3) + ")");
      patchG.addColorStop(0.68, "rgba(150, 222, 250, " + (0.11 * layerWeight).toFixed(3) + ")");
      patchG.addColorStop(0.92, "rgba(225, 248, 255, " + (0.20 * layerWeight * (1.15 - prog * 0.55)).toFixed(3) + ")");
      patchG.addColorStop(1, "rgba(180, 235, 255, 0)");
      c.fillStyle = patchG;
      c.beginPath();
      c.arc(tcx, tcy, curR, 0, Math.PI * 2);
      c.fill();

      if (L.dendrites && L.dendrites.length) {
        c.lineCap = "round";
        for (var di = 0; di < L.dendrites.length; di++) {
          var D = L.dendrites[di];
          var dLen = D.len * R * prog;
          if (dLen < 2) continue;
          var x0 = drop.cx + D.x0 * R, y0 = drop.cy + D.y0 * R;
          var xm = x0 + Math.cos(D.ang + D.bend * 0.5) * dLen * 0.52;
          var ym = y0 + Math.sin(D.ang + D.bend * 0.5) * dLen * 0.52;
          var x1 = x0 + Math.cos(D.ang + D.bend) * dLen;
          var y1 = y0 + Math.sin(D.ang + D.bend) * dLen;
          c.strokeStyle = "rgba(232, 250, 255, " + (D.al * layerWeight * 0.72).toFixed(3) + ")";
          c.lineWidth = D.w;
          c.beginPath();
          c.moveTo(x0, y0);
          c.quadraticCurveTo(xm, ym, x1, y1);
          c.stroke();

          for (var si = 0; si < D.sub.length; si++) {
            var S = D.sub[si];
            if (prog < S.frac * 0.9) continue;
            var sP = Math.min(1, (prog - S.frac * 0.9) / Math.max(0.12, 1 - S.frac * 0.9));
            var sx = x0 + Math.cos(D.ang + D.bend * S.frac) * (D.len * R * S.frac);
            var sy = y0 + Math.sin(D.ang + D.bend * S.frac) * (D.len * R * S.frac);
            var sl = S.len * R * sP;
            c.strokeStyle = "rgba(218, 246, 255, " + (D.al * layerWeight * 0.52).toFixed(3) + ")";
            c.lineWidth = Math.max(0.45, D.w * 0.72);
            c.beginPath();
            c.moveTo(sx, sy);
            c.lineTo(sx + Math.cos(S.ang) * sl, sy + Math.sin(S.ang) * sl);
            c.stroke();
          }
        }
      }

      if (L.facets && L.facets.length) {
        for (var fi = 0; fi < L.facets.length; fi++) {
          var F = L.facets[fi];
          c.beginPath();
          for (var pi = 0; pi < F.poly.length; pi++) {
            var fx = tcx + (drop.cx + F.poly[pi].x * R - tcx) * prog;
            var fy = tcy + (drop.cy + F.poly[pi].y * R - tcy) * prog;
            if (pi === 0) c.moveTo(fx, fy);
            else c.lineTo(fx, fy);
          }
          c.closePath();
          c.fillStyle = "rgba(190, 240, 255, " + (F.sheen * layerWeight).toFixed(3) + ")";
          c.fill();
          c.strokeStyle = "rgba(232, 250, 255, " + (0.28 * layerWeight).toFixed(3) + ")";
          c.lineWidth = 0.7;
          c.stroke();
        }
      }

      for (var ri = 0; ri < L.ribbons.length; ri++) {
        var rb = L.ribbons[ri];
        var pts = rb.pts;
        var maxIdx = Math.max(1, Math.min(pts.length - 1, Math.floor(crackProg * (pts.length - 1))));
        var frac = Math.min(1, crackProg * (pts.length - 1) - Math.floor(crackProg * (pts.length - 1)));
        if (crackProg >= 1) { maxIdx = pts.length - 1; frac = 0; }

        var vis = [];
        for (var k = 0; k <= maxIdx; k++) {
          vis.push({ x: drop.cx + pts[k].x * R, y: drop.cy + pts[k].y * R });
        }
        if (maxIdx < pts.length - 1 && frac > 0.01) {
          var pA = pts[maxIdx], pB = pts[maxIdx + 1];
          vis.push({
            x: drop.cx + (pA.x + (pB.x - pA.x) * frac) * R,
            y: drop.cy + (pA.y + (pB.y - pA.y) * frac) * R
          });
        }
        if (vis.length < 2) continue;

        var rAl = rb.alpha * layerWeight * 0.85;
        c.beginPath();
        c.moveTo(vis[0].x, vis[0].y);
        for (var v4 = 1; v4 < vis.length; v4++) c.lineTo(vis[v4].x, vis[v4].y);
        c.strokeStyle = "rgba(175, 236, 255, " + (0.28 * rAl).toFixed(3) + ")";
        c.lineWidth = rb.w * 1.9;
        c.lineCap = "round";
        c.lineJoin = "round";
        c.stroke();

        c.strokeStyle = "rgba(255, 255, 255, " + (0.78 * rAl).toFixed(3) + ")";
        c.lineWidth = Math.max(0.55, rb.w * 0.82);
        c.stroke();
      }

      if (L.rings && L.rings.length && crackProg > 0.25) {
        var rgAl = Math.min(1, (crackProg - 0.25) / 0.75) * layerWeight * 0.72;
        for (var rgi = 0; rgi < L.rings.length; rgi++) {
          var rg = L.rings[rgi];
          c.beginPath();
          c.arc(drop.cx + rg.cx * R, drop.cy + rg.cy * R, rg.rad * R, rg.a0, rg.a0 + (rg.a1 - rg.a0) * crackProg);
          c.strokeStyle = "rgba(235, 250, 255, " + (0.55 * rgAl).toFixed(3) + ")";
          c.lineWidth = rg.w;
          c.stroke();
        }
      }

      if (L.bubbles && prog > 0.2) {
        var bAl = Math.min(1, (prog - 0.2) / 0.8) * layerWeight;
        for (var bi = 0; bi < L.bubbles.length; bi++) {
          var B = L.bubbles[bi];
          var bx = drop.cx + B.x * R;
          var by = drop.cy + B.y * R;
          if (Math.hypot(bx - tcx, by - tcy) > curR) continue;
          var br = Math.max(0.6, B.r * R);
          c.fillStyle = "rgba(232, 250, 255, " + (B.al * bAl * 0.72).toFixed(3) + ")";
          c.beginPath();
          c.arc(bx, by, br, 0, Math.PI * 2);
          c.fill();
        }
      }
    }

    // 3. Crisp wet-glass spherical specular highlight + razor-sharp refractive Fresnel rim
    c.save();
    c.beginPath();
    c.arc(drop.cx, drop.cy, R * 0.992, 0, Math.PI * 2);
    c.strokeStyle = 'rgba(215, 246, 255, ' + (0.58 * iceAmt).toFixed(3) + ')';
    c.lineWidth = 1.9;
    c.stroke();

    // Subtle glassy curved reflection arc on upper-left dome
    c.beginPath();
    c.arc(drop.cx, drop.cy, R * 0.87, -Math.PI * 0.82, -Math.PI * 0.44);
    c.strokeStyle = 'rgba(245, 253, 255, ' + (0.38 * iceAmt).toFixed(3) + ')';
    c.lineWidth = 2.6;
    c.lineCap = 'round';
    c.stroke();
    c.restore();

    c.restore();
  }

  function frame(now) {
    rafId = requestAnimationFrame(frame);
    var dt = lastT ? Math.min(0.05, (now - lastT) * 0.001) : 0.016;
    lastT = now;
    simT += dt;

    var root = getActiveRoot();
    if (!root) {
      if (cvs && cvs.parentNode) cvs.parentNode.removeChild(cvs);
      cvs = null; ctx = null; mountedRoot = null;
      return;
    }

    ensureCanvas(root);
    if (!ctx) return;
    if (root.classList.contains('sp-depart')) {
      cvs.style.opacity = '0';
    } else if (cvs.style.opacity !== '1') {
      cvs.style.opacity = '1';
    }

    // Smooth crystal-ice melt after 6.5s of no taps
    if (freezeTarget > 0 && now - lastTapTime > 6500) {
      freezeTarget = Math.max(0, freezeTarget - dt * 0.22);
      if (freezeTarget <= 0.005) {
        freezeTarget = 0;
        if (freezeLevel < 0.02) freezeLayers = [];
      }
    }
    freezeLevel += (freezeTarget - freezeLevel) * Math.min(1, dt * (freezeTarget > freezeLevel ? 8.5 : 2.6));

    stepHatPhysics(dt, simT);

    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // 1. Multi-depth winter snowfall (varied sizes: tiny distant specks, medium soft flakes, foreground bokeh/crystals)
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      f.y += f.vy * dt;
      f.x += (f.vx + Math.sin(simT * (0.7 + f.tier * 0.25) + f.ph) * f.sway) * dt;
      f.rot += f.vrot * dt;
      if (f.y > H + 12) { f.y = -12; f.x = Math.random() * W; }
      if (f.x < -12) f.x = W + 12;
      if (f.x > W + 12) f.x = -12;
      if (f.tier === 0) {
        ctx.fillStyle = "rgba(232, 246, 255, " + f.al.toFixed(2) + ")";
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      } else {
        var sg = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
        sg.addColorStop(0, "rgba(255, 255, 255, " + Math.min(0.95, f.al * 1.15).toFixed(2) + ")");
        sg.addColorStop(0.48, "rgba(225, 244, 255, " + (f.al * 0.65).toFixed(2) + ")");
        sg.addColorStop(1, "rgba(210, 238, 255, 0)");
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
        if (f.star) {
          ctx.save();
          ctx.translate(f.x, f.y);
          ctx.rotate(f.rot);
          ctx.strokeStyle = "rgba(240, 250, 255, " + (f.al * 0.65).toFixed(2) + ")";
          ctx.lineWidth = 0.7;
          var sr = f.r * 0.85;
          ctx.beginPath();
          for (var a = 0; a < 3; a++) {
            var an = (a * Math.PI) / 3;
            ctx.moveTo(-Math.cos(an) * sr, -Math.sin(an) * sr);
            ctx.lineTo(Math.cos(an) * sr, Math.sin(an) * sr);
          }
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    // 2. Transparent Baikal lake ice + photorealistic velvet Santa hat
    var drop = getDropCircle(root);
    if (drop) {
      drawBaikalIce(ctx, drop, now, freezeLevel);
      drawSantaHat(ctx, drop, simT, freezeLevel);
    }

    // 3. Flying transparent crystalline ice splinters on tap
    for (var s = shards.length - 1; s >= 0; s--) {
      var p = shards[s];
      p.age += dt;
      if (p.age >= p.life) { shards.splice(s, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 65 * dt;
      p.rot += p.vr * dt;
      var al = 1 - p.age / p.life;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.strokeStyle = 'rgba(235, 252, 255, ' + (al * 0.88).toFixed(3) + ')';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(-p.len, 0);
      ctx.lineTo(p.len, 0);
      ctx.stroke();
      ctx.restore();
    }
  }

  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('pointerdown', function (e) {
    if (e.target && e.target.closest && e.target.closest('.sp-root')) onSplashTap(e);
  }, { capture: true, passive: true });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { rafId = requestAnimationFrame(frame); });
  } else {
    rafId = requestAnimationFrame(frame);
  }
})();
