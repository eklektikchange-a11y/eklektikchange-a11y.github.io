/* Eklektik World — New Year Splash Atmosphere (t785u)
 * - Studio-shaded velvet Santa hat perched on top of the splash liquid-Earth drop
 * - Tap-to-freeze crystalline ice crust, branching dendritic frost & ice crackle SFX
 * - Subtle depth-of-field winter snowfall on the splash screen
 */
(function () {
  'use strict';
  if (window.__EW_NY23) return;
  window.__EW_NY23 = 1;

  var cvs = null, ctx = null, rafId = 0;
  var W = 0, H = 0, DPR = 1;
  var lastT = 0, swayT = 0;
  var mountedRoot = null;

  // Freeze state
  var freezeLevel = 0;      // 0..1 current ice coverage
  var freezeTarget = 0;     // 0..1 target coverage
  var lastTapTime = 0;
  var cracks = [];          // [{nx, ny, t0, seed, branches:[...]}]
  var flakes = [];          // background splash snow
  var sparks = [];          // ice tap burst particles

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

  // Synthesize crisp crystalline ice-freeze & frost-crackle SFX via shared AudioContext
  function playFreezeSound(intensity) {
    try {
      var ac = window.__ewAC;
      if (!ac) return;
      if (ac.state === 'suspended') ac.resume().catch(function () {});
      var now = ac.currentTime;
      var master = ac.createGain();
      master.gain.setValueAtTime(0.0001, now);
      master.gain.linearRampToValueAtTime(0.18 * (0.65 + 0.35 * intensity), now + 0.012);
      master.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);
      master.connect(ac.destination);

      // 1. High-frequency crystalline ice crackle (short filtered noise bursts)
      var sr = ac.sampleRate;
      var len = Math.floor(sr * 0.42);
      var buf = ac.createBuffer(1, len, sr);
      var d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) {
        var t = i / sr;
        var env = Math.exp(-t * 9.5);
        // Sparse micro-cracks
        var pop = (Math.random() < 0.032) ? (Math.random() * 2 - 1) * 1.4 : (Math.random() * 2 - 1) * 0.28;
        d[i] = pop * env;
      }
      var ns = ac.createBufferSource();
      ns.buffer = buf;
      var hp = ac.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.setValueAtTime(4800, now);
      hp.frequency.exponentialRampToValueAtTime(8400, now + 0.35);
      hp.Q.value = 1.6;
      ns.connect(hp);
      hp.connect(master);
      ns.start(now);

      // 2. Delicate glassy frost chimes (crystalline overtones)
      var freqs = [2489, 3136, 4186, 5274];
      for (var k = 0; k < freqs.length; k++) {
        var osc = ac.createOscillator();
        var g = ac.createGain();
        var dt = k * 0.028;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freqs[k] * (0.98 + Math.random() * 0.04), now + dt);
        g.gain.setValueAtTime(0.0001, now + dt);
        g.gain.linearRampToValueAtTime(0.06 / (k + 1), now + dt + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, now + dt + 0.45);
        osc.connect(g);
        g.connect(master);
        osc.start(now + dt);
        osc.stop(now + dt + 0.48);
      }
    } catch (e) {}
  }

  function makeCrackBranches(seed) {
    var s = seed | 0;
    function rnd() { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }
    var rays = [];
    var nRays = 7 + Math.floor(rnd() * 4);
    for (var i = 0; i < nRays; i++) {
      var baseA = (i / nRays) * Math.PI * 2 + (rnd() - 0.5) * 0.38;
      var len = 0.42 + rnd() * 0.72;
      var segs = [];
      var x = 0, y = 0, a = baseA;
      var steps = 5;
      for (var j = 0; j < steps; j++) {
        a += (rnd() - 0.5) * 0.42;
        var sl = len / steps;
        x += Math.cos(a) * sl;
        y += Math.sin(a) * sl;
        var twigs = [];
        if (j >= 1 && j <= 3 && rnd() < 0.75) {
          var side = rnd() < 0.5 ? 1 : -1;
          var ta = a + side * (0.48 + rnd() * 0.42);
          var tl = sl * (0.7 + rnd() * 0.85);
          twigs.push([x + Math.cos(ta) * tl, y + Math.sin(ta) * tl]);
        }
        segs.push({ x: x, y: y, twigs: twigs });
      }
      rays.push(segs);
    }
    return rays;
  }

  function getActiveRoot() {
    var roots = document.querySelectorAll('.sp-root');
    if (!roots.length) return null;
    // Prefer the React splash root over #pre-splash once mounted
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
    // splash.mp4 (656x640) has bright Earth-drop bbox centered near 50%, 49.7%, radius ~44.5% of width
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

    // Normalize tap inside the drop circle (even taps near the drop freeze it from the closest rim!)
    var dx = (cx - drop.cx) / drop.r;
    var dy = (cy - drop.cy) / drop.r;
    var d = Math.hypot(dx, dy);
    if (d > 0.88) { dx = (dx / d) * 0.78; dy = (dy / d) * 0.78; }

    var now = performance.now();
    lastTapTime = now;
    freezeTarget = Math.min(1.0, Math.max(0.62, freezeTarget + 0.28));

    cracks.push({
      nx: dx,
      ny: dy,
      t0: now,
      branches: makeCrackBranches((now * 13) | 0)
    });
    if (cracks.length > 5) cracks.shift();

    // Burst of icy sparkle crystals at tap point
    var px = drop.cx + dx * drop.r;
    var py = drop.cy + dy * drop.r;
    for (var i = 0; i < 18; i++) {
      var a = Math.random() * Math.PI * 2;
      var sp = 28 + Math.random() * 88;
      sparks.push({
        x: px, y: py,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 12,
        life: 0.55 + Math.random() * 0.55,
        age: 0,
        r: 1.2 + Math.random() * 2.2
      });
    }

    playFreezeSound(freezeTarget);
  }

  function ensureCanvas(root) {
    if (cvs && mountedRoot === root && cvs.parentNode === root) return;
    if (cvs && cvs.parentNode) cvs.parentNode.removeChild(cvs);
    cvs = document.createElement('canvas');
    cvs.id = 'ew-ny-splash';
    cvs.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:4;transition:opacity .45s ease;';
    // Insert right after .sp-pbox so it sits above the drop but below .sp-tw title & .sp-tap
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

  // Draw realistic 3D velvet Santa Hat perched jauntily on top of the Earth-drop
  function drawSantaHat(c, drop, t, iceAmt) {
    var R = drop.r;
    var sway = Math.sin(t * 1.45) * 0.022;
    var pomBob = Math.sin(t * 2.3 + 0.6) * (R * 0.014);

    c.save();
    // Anchor right on top crown of the Earth-drop, tilted jauntily +13 deg right
    c.translate(drop.cx + R * 0.09, drop.cy - R * 0.87);
    c.rotate(0.22 + sway);

    var hw = R * 0.72; // half-width of hat brim
    var hh = R * 0.78; // crown height

    // 1. Soft contact shadow cast onto the water drop beneath the fur brim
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

    // 2. Crimson velvet hat body + graceful drooping tail to the right
    c.save();
    c.beginPath();
    // Left brim up to curved peak, then drooping tail down to right pom-pom
    c.moveTo(-hw * 0.88, R * 0.02);
    c.bezierCurveTo(-hw * 0.72, -hh * 0.68, -hw * 0.12, -hh * 1.08, hw * 0.42, -hh * 0.86);
    c.bezierCurveTo(hw * 0.92, -hh * 0.66, hw * 1.18, -hh * 0.18, hw * 1.16, R * 0.18 + pomBob);
    c.bezierCurveTo(hw * 1.00, R * 0.14 + pomBob, hw * 0.88, -hh * 0.12, hw * 0.76, -hh * 0.18);
    c.bezierCurveTo(hw * 0.78, -hh * 0.04, hw * 0.84, R * 0.02, hw * 0.88, R * 0.02);
    c.quadraticCurveTo(0, -R * 0.08, -hw * 0.88, R * 0.02);
    c.closePath();

    // Rich 3D velvet lighting gradient
    var redG = c.createLinearGradient(-hw * 0.7, -hh * 0.8, hw * 0.9, R * 0.15);
    redG.addColorStop(0, '#f0303e');
    redG.addColorStop(0.28, '#cf1625');
    redG.addColorStop(0.62, '#990b18');
    redG.addColorStop(1, '#58040d');
    c.fillStyle = redG;
    c.fill();

    // Velvet top rim highlight & soft fold crease
    c.save();
    c.clip();
    var hiG = c.createRadialGradient(-hw * 0.25, -hh * 0.62, R * 0.04, -hw * 0.15, -hh * 0.55, hw * 0.85);
    hiG.addColorStop(0, 'rgba(255, 190, 185, 0.36)');
    hiG.addColorStop(0.45, 'rgba(255, 100, 110, 0.12)');
    hiG.addColorStop(1, 'rgba(255, 100, 110, 0)');
    c.fillStyle = hiG;
    c.fillRect(-hw * 1.4, -hh * 1.3, hw * 3.0, hh * 1.8);

    // Subtle draped fabric crease shadow
    c.strokeStyle = 'rgba(48, 0, 8, 0.38)';
    c.lineWidth = Math.max(1.5, R * 0.028);
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(hw * 0.26, -hh * 0.64);
    c.quadraticCurveTo(hw * 0.68, -hh * 0.42, hw * 0.78, -hh * 0.14);
    c.stroke();

    // Frosted rime shimmer on hat when drop is frozen
    if (iceAmt > 0.05) {
      c.fillStyle = 'rgba(185, 236, 255, ' + (iceAmt * 0.22).toFixed(3) + ')';
      c.fillRect(-hw * 1.4, -hh * 1.3, hw * 3.0, hh * 1.8);
    }
    c.restore();
    c.restore();

    // 3. Fluffy shearling white fur trim hugging the top curve of the Earth-drop
    c.save();
    var nPuffs = 15;
    for (var i = 0; i < nPuffs; i++) {
      var u = (i / (nPuffs - 1)) * 2 - 1; // -1..1
      var px = u * hw * 0.90;
      // Gentle arch matching sphere curvature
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

    // 4. Fluffy white fur pom-pom bobbing at the tip of the drooping tail
    var pomX = hw * 1.12;
    var pomY = R * 0.22 + pomBob;
    var pomR = R * 0.145;
    c.save();
    for (var p = 0; p < 7; p++) {
      var pa = (p / 7) * Math.PI * 2 + 0.3;
      var ox = p === 0 ? 0 : Math.cos(pa) * pomR * 0.36;
      var oy = p === 0 ? 0 : Math.sin(pa) * pomR * 0.36;
      var sr = p === 0 ? pomR * 0.85 : pomR * 0.56;
      var ppg = c.createRadialGradient(pomX + ox - sr * 0.25, pomY + oy - sr * 0.3, sr * 0.1, pomX + ox, pomY + oy, sr);
      ppg.addColorStop(0, '#ffffff');
      ppg.addColorStop(0.62, '#eaf3ff');
      ppg.addColorStop(0.92, '#bdd4ec');
      ppg.addColorStop(1, 'rgba(165, 198, 232, 0)');
      c.fillStyle = ppg;
      c.beginPath();
      c.arc(pomX + ox, pomY + oy, sr, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();

    c.restore();
  }

  // Draw realistic crystalline ice freeze shell & branching frost cracks over the water drop
  function drawIceOverlay(c, drop, now) {
    if (freezeLevel <= 0.005) return;
    var R = drop.r;
    var fl = freezeLevel;

    c.save();
    c.beginPath();
    c.arc(drop.cx, drop.cy, R * 1.01, 0, Math.PI * 2);
    c.clip();

    // 1. Translucent glacier-ice frost glaze + rim crystallization
    var ig = c.createRadialGradient(
      drop.cx - R * 0.22, drop.cy - R * 0.24, R * 0.08,
      drop.cx, drop.cy, R * 1.02
    );
    ig.addColorStop(0, 'rgba(218, 246, 255, ' + (fl * 0.26).toFixed(3) + ')');
    ig.addColorStop(0.52, 'rgba(145, 218, 250, ' + (fl * 0.34).toFixed(3) + ')');
    ig.addColorStop(0.84, 'rgba(190, 238, 255, ' + (fl * 0.56).toFixed(3) + ')');
    ig.addColorStop(1, 'rgba(240, 252, 255, ' + (fl * 0.78).toFixed(3) + ')');
    c.fillStyle = ig;
    c.fillRect(drop.cx - R * 1.05, drop.cy - R * 1.05, R * 2.1, R * 2.1);

    // 2. Expanding frost crystal rings & branching fracture veins from each tap point
    for (var k = 0; k < cracks.length; k++) {
      var cr = cracks[k];
      var age = (now - cr.t0) / 1000;
      var grow = Math.min(1, age / 0.38);
      var ease = 1 - Math.pow(1 - grow, 3);
      var ox = drop.cx + cr.nx * R;
      var oy = drop.cy + cr.ny * R;
      var alpha = fl * Math.max(0.25, 1 - Math.max(0, age - 4.5) * 0.25);

      // Soft frosted bloom around impact point
      var fg = c.createRadialGradient(ox, oy, 2, ox, oy, R * (0.55 + 0.65 * ease));
      fg.addColorStop(0, 'rgba(242, 253, 255, ' + (alpha * 0.52).toFixed(3) + ')');
      fg.addColorStop(0.4, 'rgba(170, 230, 255, ' + (alpha * 0.26).toFixed(3) + ')');
      fg.addColorStop(1, 'rgba(170, 230, 255, 0)');
      c.fillStyle = fg;
      c.beginPath();
      c.arc(ox, oy, R * (0.55 + 0.65 * ease), 0, Math.PI * 2);
      c.fill();

      // Sharp crystalline fracture lines (dark refraction shadow + bright ice highlight)
      c.lineCap = 'round';
      c.lineJoin = 'round';
      for (var pass = 0; pass < 2; pass++) {
        c.strokeStyle = pass === 0
          ? 'rgba(28, 102, 152, ' + (alpha * 0.42).toFixed(3) + ')'
          : 'rgba(240, 252, 255, ' + (alpha * 0.88).toFixed(3) + ')';
        c.lineWidth = pass === 0 ? 2.4 : 1.15;
        var off = pass === 0 ? 1.1 : 0;

        for (var rIdx = 0; rIdx < cr.branches.length; rIdx++) {
          var segs = cr.branches[rIdx];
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
            if (segFrac > 0.7 && segs[j].twigs.length) {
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

    // 3. Crisp specular ice reflection crescent on upper-left of frozen sphere
    var spG = c.createRadialGradient(
      drop.cx - R * 0.34, drop.cy - R * 0.34, R * 0.02,
      drop.cx - R * 0.28, drop.cy - R * 0.28, R * 0.56
    );
    spG.addColorStop(0, 'rgba(255, 255, 255, ' + (fl * 0.52).toFixed(3) + ')');
    spG.addColorStop(0.5, 'rgba(205, 244, 255, ' + (fl * 0.16).toFixed(3) + ')');
    spG.addColorStop(1, 'rgba(205, 244, 255, 0)');
    c.fillStyle = spG;
    c.fillRect(drop.cx - R, drop.cy - R, R * 2, R * 2);

    // 4. Outer frozen rim glow
    c.strokeStyle = 'rgba(210, 245, 255, ' + (fl * 0.72).toFixed(3) + ')';
    c.lineWidth = Math.max(2, R * 0.022);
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
    swayT += dt;

    var departing = root.classList.contains('sp-depart');
    cvs.style.opacity = departing ? '0' : '1';

    // Gentle thaw after 6.5s of no taps
    if (freezeTarget > 0 && (now - lastTapTime) > 6500) {
      freezeTarget = Math.max(0, freezeTarget - dt * 0.16);
    }
    var rate = freezeTarget > freezeLevel ? 7.5 : 1.6;
    freezeLevel += (freezeTarget - freezeLevel) * (1 - Math.exp(-dt * rate));
    if (freezeLevel < 0.01 && freezeTarget <= 0) {
      freezeLevel = 0;
      cracks = [];
    }

    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // 1. Gentle winter bokeh snowfall
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      f.y += f.vy * dt;
      f.x += (f.vx + Math.sin(swayT * 0.9 + f.ph) * 8) * dt;
      if (f.y > H + 8) { f.y = -8; f.x = Math.random() * W; }
      if (f.x < -8) f.x = W + 8;
      if (f.x > W + 8) f.x = -8;
      ctx.fillStyle = 'rgba(232, 245, 255, ' + f.al.toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Ice freeze overlay on the liquid drop + Santa hat on top
    var drop = getDropCircle(root);
    if (drop) {
      drawIceOverlay(ctx, drop, now);
      drawSantaHat(ctx, drop, swayT, freezeLevel);
    }

    // 3. Icy crystal burst sparks on tap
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
  // Capture tap anywhere on splash to trigger freeze without blocking splash navigation
  window.addEventListener('pointerdown', function (e) {
    if (e.target && e.target.closest && e.target.closest('.sp-root')) onSplashTap(e);
  }, { capture: true, passive: true });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { rafId = requestAnimationFrame(frame); });
  } else {
    rafId = requestAnimationFrame(frame);
  }
})();
