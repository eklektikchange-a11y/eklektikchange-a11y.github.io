/* Eklektik World — New Year Splash Atmosphere (t788u)
 * - Live cloth-fluttering velvet Santa hat with damped spring-mass physics on tail & bouncing/vibrating pom-pom
 * - Liquid-nitrogen ("азотный лёд") flash-freeze on tap: jagged crystallization wave, dendritic hoarfrost, internal fractures, cold cryo-mist plumes & cryogenic crackle/hiss SFX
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

  // Live Santa hat cloth & pom-pom spring-damper physics
  var hatTilt = 0, hatTiltV = 0;
  var tailWave = 0, tailWaveV = 0;
  var pomXOff = 0, pomYOff = 0, pomVX = 0, pomVY = 0;

  // Liquid-nitrogen freeze state
  var freezeLevel = 0;
  var freezeTarget = 0;
  var lastTapTime = 0;
  var fronts = [];     // [{nx, ny, t0, seed, lobes:[...], branches:[...]}]
  var mist = [];       // cold white liquid-nitrogen vapor plumes
  var flakes = [];     // background snowfall
  var sparks = [];     // ice crystal shards burst on tap

  function initFlakes(w, h) {
    flakes = [];
    var count = Math.min(48, Math.max(26, Math.round((w * h) / 14000)));
    for (var i = 0; i < count; i++) {
      flakes.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0.9 + Math.random() * 2.4,
        vy: 12 + Math.random() * 24,
        vx: -6 + Math.random() * 12,
        ph: Math.random() * Math.PI * 2,
        al: 0.22 + Math.random() * 0.52
      });
    }
  }

  // Synthesize realistic liquid-nitrogen flash-freeze SFX: rapid cryogenic hiss + sharp glass-ice crackle + crystalline pings
  function playCryoFreezeSound(intensity) {
    try {
      var ac = window.__ewAC;
      if (!ac) return;
      if (ac.state === 'suspended') ac.resume().catch(function () {});
      var now = ac.currentTime;
      var master = ac.createGain();
      master.gain.setValueAtTime(0.0001, now);
      master.gain.linearRampToValueAtTime(0.21 * (0.68 + 0.32 * intensity), now + 0.01);
      master.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);
      master.connect(ac.destination);

      var sr = ac.sampleRate;
      // 1. Cryogenic LN2 flash-freeze crackle + rapid frost hiss
      var len = Math.floor(sr * 0.65);
      var buf = ac.createBuffer(1, len, sr);
      var d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) {
        var t = i / sr;
        var hissEnv = Math.exp(-t * 5.2) * (1 - Math.exp(-t / 0.015));
        var crackEnv = Math.exp(-t * 8.5);
        var pop = (Math.random() < 0.045) ? (Math.random() * 2 - 1) * 1.65 : 0;
        var hiss = (Math.random() * 2 - 1) * 0.32 * hissEnv;
        d[i] = pop * crackEnv + hiss;
      }
      var ns = ac.createBufferSource();
      ns.buffer = buf;
      var bp = ac.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(3600, now);
      bp.frequency.exponentialRampToValueAtTime(9200, now + 0.45);
      bp.Q.value = 1.2;
      ns.connect(bp);
      bp.connect(master);
      ns.start(now);

      // 2. Sharp brittle nitrogen-ice crystalline stress pings
      var freqs = [2637, 3520, 4435, 5588, 6645];
      for (var k = 0; k < freqs.length; k++) {
        var osc = ac.createOscillator();
        var g = ac.createGain();
        var dt = k * 0.022;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freqs[k] * (0.97 + Math.random() * 0.06), now + dt);
        g.gain.setValueAtTime(0.0001, now + dt);
        g.gain.linearRampToValueAtTime(0.055 / (k * 0.7 + 1), now + dt + 0.005);
        g.gain.exponentialRampToValueAtTime(0.0001, now + dt + 0.38);
        osc.connect(g);
        g.connect(master);
        osc.start(now + dt);
        osc.stop(now + dt + 0.42);
      }
    } catch (e) {}
  }

  function makeDendriticBranches(seed) {
    var s = seed | 0;
    function rnd() { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }
    // Jagged irregular nitrogen crystallization front lobes (28 radial angles)
    var lobes = [];
    for (var li = 0; li < 28; li++) {
      lobes.push(0.76 + rnd() * 0.48);
    }
    // Deep fractal dendritic frost needles + internal ice stress fractures
    var rays = [];
    var nRays = 9 + Math.floor(rnd() * 4);
    for (var i = 0; i < nRays; i++) {
      var baseA = (i / nRays) * Math.PI * 2 + (rnd() - 0.5) * 0.34;
      var len = 0.58 + rnd() * 0.92;
      var segs = [];
      var x = 0, y = 0, a = baseA;
      var steps = 6;
      for (var j = 0; j < steps; j++) {
        a += (rnd() - 0.5) * 0.38;
        var sl = len / steps;
        x += Math.cos(a) * sl;
        y += Math.sin(a) * sl;
        var twigs = [];
        if (j >= 1 && j <= 4) {
          for (var side = -1; side <= 1; side += 2) {
            if (rnd() < 0.72) {
              // Real ice crystals branch at ~60 deg (hexagonal symmetry!)
              var ta = a + side * (1.02 + (rnd() - 0.5) * 0.25);
              var tl = sl * (0.65 + rnd() * 0.95);
              twigs.push([x + Math.cos(ta) * tl, y + Math.sin(ta) * tl]);
            }
          }
        }
        segs.push({ x: x, y: y, twigs: twigs });
      }
      rays.push(segs);
    }
    return { lobes: lobes, rays: rays };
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
    if (d > 0.88) { dx = (dx / d) * 0.78; dy = (dy / d) * 0.78; }

    var now = performance.now();
    lastTapTime = now;
    freezeTarget = Math.min(1.0, Math.max(0.72, freezeTarget + 0.28));

    // Physical recoil impulse on Santa hat & bouncing pom-pom when you knock the drop!
    var dir = dx >= 0 ? -1 : 1;
    hatTiltV += dir * (1.2 + Math.random() * 0.7);
    tailWaveV += dir * (3.6 + Math.random() * 1.4);
    pomVX += dir * (145 + Math.random() * 60);
    pomVY -= (165 + Math.random() * 75);

    var dend = makeDendriticBranches((now * 17) | 0);
    fronts.push({
      nx: dx,
      ny: dy,
      t0: now,
      lobes: dend.lobes,
      rays: dend.rays
    });
    if (fronts.length > 5) fronts.shift();

    // Burst of crisp ice crystal shards + billowing cold white liquid-nitrogen vapor plumes
    var px = drop.cx + dx * drop.r;
    var py = drop.cy + dy * drop.r;
    for (var i = 0; i < 22; i++) {
      var a = Math.random() * Math.PI * 2;
      var sp = 32 + Math.random() * 105;
      sparks.push({
        x: px, y: py,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 14,
        life: 0.55 + Math.random() * 0.60,
        age: 0,
        r: 1.1 + Math.random() * 2.3
      });
    }
    for (var m = 0; m < 14; m++) {
      var ma = Math.random() * Math.PI * 2;
      var md = Math.random() * drop.r * 0.35;
      mist.push({
        x: px + Math.cos(ma) * md,
        y: py + Math.sin(ma) * md,
        vx: (Math.random() - 0.5) * 26,
        vy: 14 + Math.random() * 26, // heavy cold nitrogen vapor sinks gently downward!
        r: drop.r * (0.12 + Math.random() * 0.18),
        age: 0,
        life: 1.6 + Math.random() * 1.4,
        al: 0.16 + Math.random() * 0.16
      });
    }

    playCryoFreezeSound(freezeTarget);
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
    // Organic breeze gusts + micro-vibration so the hat & pom-pom feel genuinely alive
    var gust = Math.sin(t * 1.85) * 0.55 + Math.sin(t * 3.4 + 1.1) * 0.30 + Math.sin(t * 5.7) * 0.15;

    // Hat body gentle elastic spring
    var tiltTarget = gust * 0.045;
    hatTiltV += ((tiltTarget - hatTilt) * 32 - hatTiltV * 4.8) * dt;
    hatTilt += hatTiltV * dt;

    // Tail cloth flutter spring
    var waveTarget = gust * 0.22 + Math.sin(t * 4.6) * 0.07;
    tailWaveV += ((waveTarget - tailWave) * 44 - tailWaveV * 4.2) * dt;
    tailWave += tailWaveV * dt;

    // Pom-pom lively bouncing & vibrating 2D spring-mass pendulum
    var pxTarget = gust * 6.5 + Math.sin(t * 3.9 + 0.5) * 3.0;
    var pyTarget = Math.sin(t * 4.8) * 3.8 + Math.abs(Math.sin(t * 2.4)) * 2.4;
    pomVX += ((pxTarget - pomXOff) * 58 - pomVX * 4.2) * dt;
    pomVY += ((pyTarget - pomYOff) * 72 - pomVY * 3.9) * dt;
    pomXOff += pomVX * dt;
    pomYOff += pomVY * dt;
  }

  // Draw live fluttering 3D velvet Santa Hat with bouncing/vibrating pom-pom
  function drawSantaHat(c, drop, t, iceAmt) {
    var R = drop.r;
    var hw = R * 0.72;
    var hh = R * 0.78;
    var sc = R / 150;
    var pxO = pomXOff * sc;
    var pyO = pomYOff * sc;
    var tw = tailWave * R * 0.14;

    c.save();
    c.translate(drop.cx + R * 0.09, drop.cy - R * 0.87);
    c.rotate(0.22 + hatTilt);

    // 1. Contact shadow on the drop
    c.save();
    c.beginPath();
    c.ellipse(0, R * 0.06, hw * 0.96, R * 0.14, 0, 0, Math.PI * 2);
    var shG = c.createRadialGradient(0, R * 0.06, hw * 0.15, 0, R * 0.06, hw * 1.0);
    shG.addColorStop(0, 'rgba(2, 6, 18, 0.68)');
    shG.addColorStop(0.65, 'rgba(2, 6, 18, 0.38)');
    shG.addColorStop(1, 'rgba(2, 6, 18, 0)');
    c.fillStyle = shG;
    c.fill();
    c.restore();

    // 2. Crimson velvet hat cone + live waving drooping tail connected to spring-physics pom-pom
    var tipX = hw * 1.16 + pxO;
    var tipY = R * 0.18 + pyO;
    c.save();
    c.beginPath();
    c.moveTo(-hw * 0.88, R * 0.02);
    c.bezierCurveTo(-hw * 0.72, -hh * 0.68, -hw * 0.12 + tw * 0.3, -hh * 1.08 + tw * 0.2, hw * 0.42 + tw * 0.6, -hh * 0.86 + tw * 0.35);
    c.bezierCurveTo(hw * 0.94 + tw, -hh * 0.62 + pyO * 0.35, hw * 1.20 + pxO * 0.75, -hh * 0.16 + pyO * 0.7, tipX, tipY);
    c.bezierCurveTo(hw * 0.98 + pxO * 0.5, R * 0.14 + pyO * 0.7, hw * 0.88 + tw * 0.5, -hh * 0.12 + pyO * 0.25, hw * 0.76 + tw * 0.25, -hh * 0.18);
    c.bezierCurveTo(hw * 0.78, -hh * 0.04, hw * 0.84, R * 0.02, hw * 0.88, R * 0.02);
    c.quadraticCurveTo(0, -R * 0.08, -hw * 0.88, R * 0.02);
    c.closePath();

    var redG = c.createLinearGradient(-hw * 0.7, -hh * 0.8, hw * 0.9, R * 0.15);
    redG.addColorStop(0, '#f43240');
    redG.addColorStop(0.28, '#cf1625');
    redG.addColorStop(0.62, '#990b18');
    redG.addColorStop(1, '#58040d');
    c.fillStyle = redG;
    c.fill();

    c.save();
    c.clip();
    var hiG = c.createRadialGradient(-hw * 0.25 + tw * 0.2, -hh * 0.62, R * 0.04, -hw * 0.15, -hh * 0.55, hw * 0.85);
    hiG.addColorStop(0, 'rgba(255, 195, 190, 0.38)');
    hiG.addColorStop(0.45, 'rgba(255, 100, 110, 0.13)');
    hiG.addColorStop(1, 'rgba(255, 100, 110, 0)');
    c.fillStyle = hiG;
    c.fillRect(-hw * 1.5, -hh * 1.4, hw * 3.4, hh * 2.0);

    // Dynamic velvet fold crease
    c.strokeStyle = 'rgba(48, 0, 8, 0.38)';
    c.lineWidth = Math.max(1.5, R * 0.028);
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(hw * 0.26 + tw * 0.35, -hh * 0.64);
    c.quadraticCurveTo(hw * 0.68 + tw * 0.6, -hh * 0.42 + pyO * 0.2, hw * 0.78 + tw * 0.25, -hh * 0.14);
    c.stroke();

    if (iceAmt > 0.05) {
      c.fillStyle = 'rgba(185, 236, 255, ' + (iceAmt * 0.24).toFixed(3) + ')';
      c.fillRect(-hw * 1.5, -hh * 1.4, hw * 3.4, hh * 2.0);
    }
    c.restore();
    c.restore();

    // 3. Fluffy white shearling fur brim
    c.save();
    var nPuffs = 15;
    for (var i = 0; i < nPuffs; i++) {
      var u = (i / (nPuffs - 1)) * 2 - 1;
      var px = u * hw * 0.90;
      var py = (u * u) * R * 0.075 - R * 0.015;
      var pr = R * (0.108 - Math.abs(u) * 0.016) * (0.94 + 0.12 * Math.sin(i * 2.7));
      var pg = c.createRadialGradient(px - pr * 0.28, py - pr * 0.32, pr * 0.08, px, py, pr);
      pg.addColorStop(0, '#ffffff');
      pg.addColorStop(0.58, '#edf5ff');
      pg.addColorStop(0.88, '#c5d8ee');
      pg.addColorStop(1, 'rgba(170, 198, 228, 0)');
      c.fillStyle = pg;
      c.beginPath();
      c.arc(px, py, pr, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();

    // 4. Bouncing, vibrating fluffy pom-pom (балабон) with subtle squash & stretch from velocity!
    var pomX = tipX - R * 0.02;
    var pomY = tipY + R * 0.04;
    var pomR = R * 0.148;
    var velMag = Math.min(1, Math.hypot(pomVX, pomVY) / 260);
    var sqX = 1 + velMag * 0.10 * Math.sin(t * 22);
    var sqY = 1 / sqX;
    c.save();
    c.translate(pomX, pomY);
    c.scale(sqX, sqY);
    for (var p = 0; p < 8; p++) {
      var pa = (p / 8) * Math.PI * 2 + 0.3;
      var ox = p === 0 ? 0 : Math.cos(pa) * pomR * 0.36;
      var oy = p === 0 ? 0 : Math.sin(pa) * pomR * 0.36;
      var sr = p === 0 ? pomR * 0.85 : pomR * 0.56;
      var ppg = c.createRadialGradient(ox - sr * 0.25, oy - sr * 0.3, sr * 0.1, ox, oy, sr);
      ppg.addColorStop(0, '#ffffff');
      ppg.addColorStop(0.62, '#eaf3ff');
      ppg.addColorStop(0.92, '#bdd4ec');
      ppg.addColorStop(1, 'rgba(165, 198, 232, 0)');
      c.fillStyle = ppg;
      c.beginPath();
      c.arc(ox, oy, sr, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();

    c.restore();
  }

  // Draw hyper-realistic Liquid Nitrogen ("азотный лёд") flash-freeze overlay
  function drawNitrogenIce(c, drop, now) {
    if (freezeLevel <= 0.005) return;
    var R = drop.r;
    var fl = freezeLevel;

    c.save();
    c.beginPath();
    c.arc(drop.cx, drop.cy, R * 1.01, 0, Math.PI * 2);
    c.clip();

    // 1. Expanding jagged crystalline nitrogen-freeze fronts from each tap point
    for (var k = 0; k < fronts.length; k++) {
      var fr = fronts[k];
      var age = (now - fr.t0) / 1000;
      // Fast liquid-nitrogen crystallization wave (0.55s to sweep the whole drop!)
      var wave = Math.min(1, age / 0.55);
      var ease = 1 - Math.pow(1 - wave, 3);
      var maxRad = R * (0.25 + 1.85 * ease);
      var ox = drop.cx + fr.nx * R;
      var oy = drop.cy + fr.ny * R;
      var alpha = fl * Math.max(0.28, 1 - Math.max(0, age - 5.0) * 0.22);

      // Jagged frosted nitrogen-ice polygon mask
      c.save();
      c.beginPath();
      var nL = fr.lobes.length;
      for (var li = 0; li <= nL; li++) {
        var ang = (li / nL) * Math.PI * 2;
        var rad = maxRad * fr.lobes[li % nL];
        var lx = ox + Math.cos(ang) * rad;
        var ly = oy + Math.sin(ang) * rad;
        if (li === 0) c.moveTo(lx, ly); else c.lineTo(lx, ly);
      }
      c.closePath();

      // Translucent frosted white-cyan nitrogen ice sheet with bright freezing leading edge!
      var ng = c.createRadialGradient(ox, oy, 2, ox, oy, maxRad * 1.05);
      ng.addColorStop(0, 'rgba(235, 250, 255, ' + (alpha * 0.44).toFixed(3) + ')');
      ng.addColorStop(0.55, 'rgba(155, 224, 252, ' + (alpha * 0.34).toFixed(3) + ')');
      ng.addColorStop(0.86, 'rgba(225, 248, 255, ' + (alpha * 0.62).toFixed(3) + ')');
      ng.addColorStop(0.97, 'rgba(255, 255, 255, ' + (alpha * 0.85 * (1 - wave * 0.55)).toFixed(3) + ')');
      ng.addColorStop(1, 'rgba(210, 244, 255, 0)');
      c.fillStyle = ng;
      c.fill();

      // Crisp glittering crystallization rim while actively freezing
      if (wave < 0.98) {
        c.strokeStyle = 'rgba(240, 253, 255, ' + (alpha * (1 - wave) * 0.95).toFixed(3) + ')';
        c.lineWidth = 2.0;
        c.stroke();
      }
      c.restore();

      // Dendritic hexagonal hoarfrost needles & deep crystalline stress fractures
      c.lineCap = 'round';
      c.lineJoin = 'round';
      for (var pass = 0; pass < 2; pass++) {
        c.strokeStyle = pass === 0
          ? 'rgba(16, 78, 128, ' + (alpha * 0.46).toFixed(3) + ')'
          : 'rgba(242, 253, 255, ' + (alpha * 0.92).toFixed(3) + ')';
        c.lineWidth = pass === 0 ? 2.5 : 1.15;
        var off = pass === 0 ? 1.1 : 0;

        for (var rIdx = 0; rIdx < fr.rays.length; rIdx++) {
          var segs = fr.rays[rIdx];
          var maxS = Math.ceil(segs.length * ease);
          c.beginPath();
          c.moveTo(ox + off, oy + off);
          var prevX = ox, prevY = oy;
          for (var j = 0; j < maxS; j++) {
            var segFrac = Math.min(1, segs.length * ease - j);
            var tx = ox + segs[j].x * R;
            var ty = oy + segs[j].y * R;
            var cx2 = prevX + (tx - prevX) * segFrac;
            var cy2 = prevY + (ty - prevY) * segFrac;
            c.lineTo(cx2 + off, cy2 + off);
            if (segFrac > 0.65 && segs[j].twigs.length) {
              for (var tw = 0; tw < segs[j].twigs.length; tw++) {
                var twx = ox + segs[j].twigs[tw][0] * R;
                var twy = oy + segs[j].twigs[tw][1] * R;
                c.moveTo(cx2 + off, cy2 + off);
                c.lineTo(twx + off, twy + off);
                c.moveTo(cx2 + off, cy2 + off);
              }
            }
            prevX = tx;
            prevY = ty;
          }
          c.stroke();
        }
      }
    }

    // 2. Overall frosted specular ice-glass sheen & frozen sapphire rim
    var spG = c.createRadialGradient(
      drop.cx - R * 0.34, drop.cy - R * 0.34, R * 0.02,
      drop.cx - R * 0.28, drop.cy - R * 0.28, R * 0.58
    );
    spG.addColorStop(0, 'rgba(255, 255, 255, ' + (fl * 0.54).toFixed(3) + ')');
    spG.addColorStop(0.5, 'rgba(205, 244, 255, ' + (fl * 0.16).toFixed(3) + ')');
    spG.addColorStop(1, 'rgba(205, 244, 255, 0)');
    c.fillStyle = spG;
    c.fillRect(drop.cx - R, drop.cy - R, R * 2, R * 2);

    c.strokeStyle = 'rgba(218, 248, 255, ' + (fl * 0.78).toFixed(3) + ')';
    c.lineWidth = Math.max(2, R * 0.024);
    c.beginPath();
    c.arc(drop.cx, drop.cy, R * 0.992, 0, Math.PI * 2);
    c.stroke();

    c.restore();
  }

  function frame(now) {
    rafId = requestAnimationFrame(frame);
    var root = getActiveRoot();
    if (!root) {
      if (cvs && cvs.parentNode) cvs.parentNode.removeChild(cvs);
      cvs = null; mountedRoot = null;
      return;
    }

    ensureCanvas(root);
    if (!ctx) return;

    var dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 0.016;
    lastT = now;
    simT += dt;

    var departing = root.classList.contains('sp-depart');
    cvs.style.opacity = departing ? '0' : '1';

    stepHatPhysics(dt, simT);

    // Gentle thaw after 7s of no taps
    if (freezeTarget > 0 && (now - lastTapTime) > 7000) {
      freezeTarget = Math.max(0, freezeTarget - dt * 0.15);
    }
    var rate = freezeTarget > freezeLevel ? 8.5 : 1.5;
    freezeLevel += (freezeTarget - freezeLevel) * (1 - Math.exp(-dt * rate));
    if (freezeLevel < 0.01 && freezeTarget <= 0) {
      freezeLevel = 0;
      fronts = [];
    }

    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // 1. Winter bokeh snowfall
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      f.y += f.vy * dt;
      f.x += (f.vx + Math.sin(simT * 0.9 + f.ph) * 8) * dt;
      if (f.y > H + 8) { f.y = -8; f.x = Math.random() * W; }
      if (f.x < -8) f.x = W + 8;
      if (f.x > W + 8) f.x = -8;
      ctx.fillStyle = 'rgba(232, 245, 255, ' + f.al.toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }

    var drop = getDropCircle(root);
    if (drop) {
      // Spawn subtle ongoing cold LN2 vapor wisps while heavily frozen
      if (freezeLevel > 0.35 && Math.random() < dt * 8 && mist.length < 36) {
        var wa = Math.random() * Math.PI * 2;
        var wr = drop.r * (0.4 + Math.random() * 0.58);
        mist.push({
          x: drop.cx + Math.cos(wa) * wr,
          y: drop.cy + Math.sin(wa) * wr,
          vx: (Math.random() - 0.5) * 14,
          vy: 16 + Math.random() * 22,
          r: drop.r * (0.10 + Math.random() * 0.14),
          age: 0,
          life: 1.5 + Math.random() * 1.2,
          al: 0.12 * freezeLevel
        });
      }

      drawNitrogenIce(ctx, drop, now);

      // Billowing cold liquid-nitrogen vapor / cryo-mist plumes
      for (var mi = mist.length - 1; mi >= 0; mi--) {
        var mp = mist[mi];
        mp.age += dt;
        if (mp.age >= mp.life) { mist.splice(mi, 1); continue; }
        mp.x += mp.vx * dt;
        mp.y += mp.vy * dt;
        var pFrac = mp.age / mp.life;
        var curR = mp.r * (0.7 + 1.15 * pFrac);
        var mAl = mp.al * Math.sin(Math.PI * pFrac);
        var mg = ctx.createRadialGradient(mp.x, mp.y, 0, mp.x, mp.y, curR);
        mg.addColorStop(0, 'rgba(226, 248, 255, ' + mAl.toFixed(3) + ')');
        mg.addColorStop(0.55, 'rgba(186, 232, 252, ' + (mAl * 0.45).toFixed(3) + ')');
        mg.addColorStop(1, 'rgba(186, 232, 252, 0)');
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(mp.x, mp.y, curR, 0, Math.PI * 2);
        ctx.fill();
      }

      drawSantaHat(ctx, drop, simT, freezeLevel);
    }

    // Ice crystal shards burst on tap
    for (var s = sparks.length - 1; s >= 0; s--) {
      var p = sparks[s];
      p.age += dt;
      if (p.age >= p.life) { sparks.splice(s, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 45 * dt;
      var a = (1 - p.age / p.life);
      ctx.fillStyle = 'rgba(225, 250, 255, ' + (a * 0.92).toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * (0.4 + 0.6 * a), 0, Math.PI * 2);
      ctx.fill();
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
