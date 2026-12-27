/* Eklektik World — New Year Splash Atmosphere (t819u)
 * - Photorealistic crushed-velvet Santa hat (a/ny_hat.webp) seated steadily (no jumping, no pulsing):
 *   hanging tail & pom-pom flutter gracefully in the winter breeze while the white fur cuff plays gently
 * - Festive fairy-light garland loading bar replacing the plain pre-load bar
 * - Multi-depth winter snowfall on the splash screen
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
  hatImg.src = 'a/ny_hat.webp?v=t1163u';

  var flakes = [];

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
        vx: -4 + Math.random() * 8,
        sway: 6 + Math.random() * 14,
        ph: Math.random() * Math.PI * 2,
        al: al
      });
    }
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

  // Draw photorealistic velvet Santa hat: steady seat (no jumping/pulsing),
  // natural wind flutter on hanging tail & pom-pom, gentle breeze play along the white fur cuff
  function drawSantaHat(c, drop, t) {
    if (!hatReady || !hatImg.naturalWidth) return;
    var R = drop.r;
    var drawW = R * 1.22;
    var aspect = hatImg.naturalHeight / hatImg.naturalWidth;
    var drawH = drawW * aspect;

    c.save();
    c.translate(drop.cx + R * 0.10, drop.cy - R * 0.87);
    c.rotate(0.20);

    // 1. Soft spherical contact shadow on the drop crown
    c.save();
    c.beginPath();
    var shW = drawW * 0.43;
    var shH = R * 0.12;
    c.ellipse(-drawW * 0.04, drawH * 0.03, shW, shH, 0, 0, Math.PI * 2);
    var shG = c.createRadialGradient(-drawW * 0.04, drawH * 0.03, drawW * 0.08, -drawW * 0.04, drawH * 0.03, shW * 1.08);
    shG.addColorStop(0, 'rgba(2, 6, 18, 0.72)');
    shG.addColorStop(0.62, 'rgba(2, 6, 18, 0.36)');
    shG.addColorStop(1, 'rgba(2, 6, 18, 0)');
    c.fillStyle = shG;
    c.fill();
    c.restore();

    // 2. t855u: 100% static crown & fur cuff body + natural wind flutter strictly on tail & constant-size pom-pom
    var iw = hatImg.naturalWidth;
    var ih = hatImg.naturalHeight;
    var anchorX = -drawW * 0.46;
    var anchorY = -drawH * 0.88;
    var cols = 48;
    // Organic winter breeze with variable gusts (never mechanical)
    var gust = 0.58 + 0.28 * Math.sin(t * 0.62 + 0.3) + 0.14 * Math.sin(t * 1.48 + 1.2);

    // t907u: pixel-verified transparent gap split between tail+pom-pom (top) and static body+cuff (bottom)
    // Guaranteed zero overlap with pom-pom left edge (u=0.745..0.775) or red velvet fold (u=0.69..0.71)
    var SPLIT_PTS = [
      [0.682, 0.289], [0.690, 0.295], [0.700, 0.306], [0.710, 0.325],
      [0.720, 0.380], [0.735, 0.425], [0.745, 0.482], [0.750, 0.492],
      [0.756, 0.514], [0.765, 0.538], [0.780, 0.557], [0.800, 0.582],
      [0.830, 0.602], [0.860, 0.640], [1.000, 0.640]
    ];
    function splitV(u) {
      if (u <= SPLIT_PTS[0][0]) return SPLIT_PTS[0][1];
      for (var j = 0; j < SPLIT_PTS.length - 1; j++) {
        var a = SPLIT_PTS[j], b = SPLIT_PTS[j + 1];
        if (u <= b[0]) return a[1] + ((u - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
      }
      return SPLIT_PTS[SPLIT_PTS.length - 1][1];
    }
    function offsetAt(u) {
      var dx = 0, dy = 0;
      // Strictly conical tail (0.682..0.745) + rigid pom-pom (u >= 0.745) move in the wind.
      if (u > 0.682) {
        var k = Math.min(1, (u - 0.682) / 0.068);
        var wgt = k * k * k * (10 - 15 * k + 6 * k * k);
        var waveY = Math.sin(t * 2.15 - k * 1.35 + 0.6) * 0.68 + Math.sin(t * 3.70 - k * 1.9 + 2.0) * 0.32;
        var waveX = Math.sin(t * 1.75 + 0.4) * 0.70 + Math.sin(t * 3.05 + 1.5) * 0.30;
        dy = waveY * wgt * gust * drawH * 0.082;
        dx = waveX * wgt * gust * drawW * 0.032;
      }
      return { dx: dx, dy: dy };
    }

    // Draw static crown & full white fur cuff first (100% still)
    var cutU = 0.682;
    c.drawImage(hatImg, 0, 0, iw * cutU + 1, ih, anchorX, anchorY, drawW * cutU + 0.8, drawH);
    var tailCols = 64;
    var prevX = anchorX + cutU * drawW;
    for (var i = 0; i < tailCols; i++) {
      var u0 = cutU + (1 - cutU) * (i / tailCols);
      var u1 = cutU + (1 - cutU) * ((i + 1) / tailCols);
      var um = (u0 + u1) * 0.5;
      var sv = splitV(um);
      var sx0 = Math.max(0, u0 * iw - 0.5);
      var sx1 = Math.min(iw, u1 * iw + 0.5);
      var sw = sx1 - sx0;
      // Bottom half (body + right fur cuff): 100% static
      var syBot = sv * ih;
      var dxStat = anchorX + u0 * drawW;
      var dwStat = (u1 - u0) * drawW + 1.0;
      c.drawImage(hatImg, sx0, syBot, sw, ih - syBot, dxStat - 0.4, anchorY + sv * drawH, dwStat, (1 - sv) * drawH);
      // Top half (conical tail + pom-pom): natural wind flutter
      var oM = offsetAt(um);
      var o1 = offsetAt(u1);
      var nextX = anchorX + u1 * drawW + o1.dx;
      if (nextX < prevX + 0.5) nextX = prevX + 0.5;
      var dwTop = (nextX - prevX) + 1.1;
      c.drawImage(hatImg, sx0, 0, sw, syBot, prevX - 0.4, anchorY + oM.dy, dwTop, sv * drawH);
      prevX = nextX;
    }

    c.restore();
  }

  // Draw festive fairy-light garland in place of .pre-load bar
  var BULB_PALETTE = [
    { core: '#fff5cf', body: '#ffd166', glow: '255, 204, 92' },   // warm gold
    { core: '#ffe2e2', body: '#ff5d67', glow: '255, 86, 98' },    // ruby red
    { core: '#ddffec', body: '#4ce08c', glow: '72, 224, 138' },   // emerald green
    { core: '#e0f6ff', body: '#63cbff', glow: '92, 200, 255' },   // ice blue
    { core: '#fff6da', body: '#ffb35c', glow: '255, 178, 86' }    // warm amber
  ];

  function drawGarland(c, root, t) {
    var pl = root.querySelector('.pre-load');
    if (!pl) return;
    if (!pl.classList.contains('ny-garland-on')) pl.classList.add('ny-garland-on');
    var rc = pl.getBoundingClientRect();
    if (!(rc.width > 20 && rc.height > 4)) return;

    var x0 = rc.left + 4;
    var x1 = rc.right - 4;
    var span = x1 - x0;
    var yTop = rc.top + 6;
    var sag = 7.5;

    // t874u-t875u: fast chaotic gust waves & jitter shaking the cord and bulbs in turn
    var gustPos1 = (t * 0.58) % 1.85 - 0.42;
    var gustPos2 = 1.42 - ((t * 0.41 + 0.73) % 1.85);
    function gustAt(u) {
      var d1 = u - gustPos1, d2 = u - gustPos2;
      return Math.exp(-(d1 * d1) / 0.052) * 0.9 + Math.exp(-(d2 * d2) / 0.044) * 0.75;
    }
    function wireY(u) {
      var pin = Math.sin(u * Math.PI);
      var g = gustAt(u);
      var cordShake = pin * (Math.sin(t * 9.5 + u * 11.0) * 0.65 + Math.sin(t * 17.3 - u * 16.0) * 0.45) * (0.25 + g * 1.15);
      return yTop + pin * sag + cordShake;
    }

    c.save();

    // 1. Dark spruce-green braided cord with gentle catenary sag
    c.beginPath();
    c.moveTo(x0, wireY(0));
    for (var s = 1; s <= 28; s++) {
      var su = s / 28;
      c.lineTo(x0 + span * su, wireY(su));
    }
    c.strokeStyle = 'rgba(26, 46, 36, 0.92)';
    c.lineWidth = 1.65;
    c.lineCap = 'round';
    c.stroke();

    c.beginPath();
    c.moveTo(x0, wireY(0) - 0.5);
    for (var s2 = 1; s2 <= 28; s2++) {
      var su2 = s2 / 28;
      c.lineTo(x0 + span * su2, wireY(su2) - 0.5);
    }
    c.strokeStyle = 'rgba(155, 195, 175, 0.24)';
    c.lineWidth = 0.6;
    c.stroke();

    // 2. 9 delicate glass teardrop bulbs with a smooth left-to-right loading wave
    var n = 9;
    var wavePos = (t * 0.72) % 1.35 - 0.175;

    for (var i = 0; i < n; i++) {
      var u = (i + 0.5) / n;
      var bx = x0 + span * u;
      var wy = wireY(u);
      var pal = BULB_PALETTE[i % BULB_PALETTE.length];

      var dist = Math.abs(u - wavePos);
      var wave = Math.exp(-(dist * dist) / 0.022);
      var twinkle = 0.5 + 0.5 * Math.sin(t * 2.6 + i * 1.35);
      var power = Math.min(1, 0.24 + twinkle * 0.14 + wave * 0.76);

      var slope = Math.cos(u * Math.PI) * (sag * Math.PI / span);
      // t874u-t875u: fast uneven gusty wind & chaotic shaking per bulb in turn
      var sens = [0.68, 1.18, 0.86, 1.24, 0.94, 1.30, 0.78, 1.12, 0.82][i] || 1;
      var gWave = gustAt(u);
      var localBurst = Math.pow(Math.max(0, Math.sin(t * (1.55 + ((i * 37) % 11) * 0.11) + i * 2.41) * Math.sin(t * (2.35 + ((i * 53) % 13) * 0.10) + i * 1.17)), 1.5);
      var env = 0.10 + gWave + localBurst * 1.05;
      var swing = Math.sin(t * (5.4 + (i % 4) * 1.25) + i * 2.13) * 0.58 + Math.sin(t * (8.9 + (i % 3) * 1.55) + i * 3.71) * 0.42;
      var shake = (Math.sin(t * (16.5 + i * 2.1) + i * 4.3) * 0.60 + Math.sin(t * (23.7 + i * 2.9) + i * 1.6) * 0.40) * Math.min(1.1, env * 0.85);
      var windTilt = (swing * 0.34 + shake * 0.24) * env * sens;
      if (windTilt > 0.62) windTilt = 0.62; else if (windTilt < -0.62) windTilt = -0.62;
      var tilt = Math.atan(slope) * 0.45 + windTilt;

      c.save();
      c.translate(bx, wy);
      c.rotate(tilt);

      c.fillStyle = '#25332b';
      c.fillRect(-1.7, -0.5, 3.4, 3.1);
      c.fillStyle = 'rgba(195, 220, 205, 0.32)';
      c.fillRect(-1.2, 0.2, 1.0, 1.8);

      var glowR = 9.5 + power * 12.5;
      var gl = c.createRadialGradient(0, 6.2, 0.6, 0, 6.2, glowR);
      gl.addColorStop(0, 'rgba(' + pal.glow + ', ' + (0.58 * power).toFixed(3) + ')');
      gl.addColorStop(0.42, 'rgba(' + pal.glow + ', ' + (0.22 * power).toFixed(3) + ')');
      gl.addColorStop(1, 'rgba(' + pal.glow + ', 0)');
      c.fillStyle = gl;
      c.beginPath();
      c.arc(0, 6.2, glowR, 0, Math.PI * 2);
      c.fill();

      c.beginPath();
      c.moveTo(-1.5, 2.4);
      c.bezierCurveTo(-3.4, 4.8, -3.1, 9.2, 0, 10.4);
      c.bezierCurveTo(3.1, 9.2, 3.4, 4.8, 1.5, 2.4);
      c.closePath();

      var bg = c.createRadialGradient(-0.5, 5.4, 0.4, 0, 6.4, 5.6);
      bg.addColorStop(0, pal.core);
      bg.addColorStop(0.55, pal.body);
      bg.addColorStop(1, 'rgba(' + pal.glow + ', 0.45)');
      c.globalAlpha = 0.45 + 0.55 * power;
      c.fillStyle = bg;
      c.fill();

      if (power > 0.35) {
        c.globalAlpha = Math.min(1, (power - 0.25) * 1.15);
        c.fillStyle = '#ffffff';
        c.beginPath();
        c.ellipse(0, 5.8, 1.15, 1.85, 0, 0, Math.PI * 2);
        c.fill();
      }

      c.globalAlpha = 0.65;
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.arc(-1.0, 4.8, 0.55, 0, Math.PI * 2);
      c.fill();

      c.restore();
    }

    c.restore();
  }

  // t1198u: hat opacity — 0 until the droplet has been visible for ~400 ms, then smooth fade-in.
  var dropSeenAt = 0;
  function dropletOnScreen(root) {
    try {
      var pb = root && root.querySelector('.sp-pbox');
      if (!pb) return false;
      var cs = getComputedStyle(pb);
      if (cs.visibility === 'hidden' || cs.display === 'none' || parseFloat(cs.opacity) === 0) return false;
      // Visible only if something actually paints the droplet: GL canvas, poster image or fallback video.
      var painted = false;
      var gl = root.querySelector('canvas.sp-gl');
      if (gl && parseFloat(getComputedStyle(gl).opacity) > 0.2) painted = true;
      var img = pb.querySelector('img');
      if (!painted && img && img.complete && img.naturalWidth > 0 && parseFloat(getComputedStyle(img).opacity) > 0.2) painted = true;
      var vid = pb.querySelector('video');
      if (!painted && vid && vid.readyState >= 2 && parseFloat(getComputedStyle(vid).opacity) > 0.2) painted = true;
      if (!painted && root.id === 'pre-splash' && img && img.complete && img.naturalWidth > 0) painted = true;
      if (!painted) return false;
      var rc = pb.getBoundingClientRect();
      return rc.width > 10 && rc.height > 10;
    } catch (e) { return false; }
  }
  function hatFadeAlpha(root) {
    var now = performance.now();
    if (!dropSeenAt) {
      if (!dropletOnScreen(root)) return 0;
      dropSeenAt = now;
    }
    var t = (now - dropSeenAt - 400) / 450;
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    return t * t * (3 - 2 * t);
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

    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // 1. Multi-depth winter snowfall (masked cleanly around Earth drop & Santa hat)
    var drop = getDropCircle(root);
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      f.y += f.vy * dt;
      f.x += (f.vx + Math.sin(simT * (0.7 + f.tier * 0.25) + f.ph) * f.sway) * dt;
      f.rot += f.vrot * dt;
      if (f.y > H + 12) { f.y = -12; f.x = Math.random() * W; }
      if (f.x < -12) f.x = W + 12;
      if (f.x > W + 12) f.x = -12;
      var mask = 1;
      if (drop) {
        var dx = f.x - drop.cx, dy = f.y - drop.cy;
        var dd = Math.sqrt(dx * dx + dy * dy);
        var rIn = drop.r * 1.10, rOut = drop.r * 1.28;
        if (dd <= rIn) mask = 0;
        else if (dd < rOut) {
          var mt = (dd - rIn) / (rOut - rIn);
          mask = mt * mt * (3 - 2 * mt);
        }
        if (mask > 0.01) {
          var hx = (f.x - (drop.cx + drop.r * 0.14)) / (drop.r * 0.66);
          var hy = (f.y - (drop.cy - drop.r * 1.04)) / (drop.r * 0.56);
          var hd = Math.sqrt(hx * hx + hy * hy);
          if (hd <= 0.96) mask = 0;
          else if (hd < 1.20) {
            var ht = (hd - 0.96) / 0.24;
            mask *= ht * ht * (3 - 2 * ht);
          }
        }
      }
      var fal = f.al * mask;
      if (fal <= 0.015) continue;
      if (f.tier === 0) {
        ctx.fillStyle = 'rgba(232, 246, 255, ' + fal.toFixed(2) + ')';
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      } else if (f.tier === 2) {
        var tw = 0.72 + 0.28 * Math.sin(simT * (1.1 + (f.ph % 1.4)) + f.ph);
        var sa = Math.min(1, fal * tw * 1.25);
        var core = Math.max(0.5, Math.min(1.6, 0.55 + (f.r - 3.6) * 0.28));
        var tint = (f.ph % 3);
        var rgb = tint < 1 ? '220,233,255' : (tint < 2 ? '255,255,255' : '255,243,220');
        if (f.star || core > 1.25) {
          var glow = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, core * 3.2);
          glow.addColorStop(0, 'rgba(' + rgb + ',' + (sa * 0.55).toFixed(2) + ')');
          glow.addColorStop(1, 'rgba(' + rgb + ',0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(f.x, f.y, core * 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = 'rgba(' + rgb + ',' + sa.toFixed(2) + ')';
        ctx.beginPath();
        ctx.arc(f.x, f.y, core, 0, Math.PI * 2);
        ctx.fill();
      } else {
        var sg = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
        sg.addColorStop(0, 'rgba(255, 255, 255, ' + Math.min(0.95, fal * 1.15).toFixed(2) + ')');
        sg.addColorStop(0.48, 'rgba(225, 244, 255, ' + (fal * 0.65).toFixed(2) + ')');
        sg.addColorStop(1, 'rgba(210, 238, 255, 0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 2. Velvet Santa hat with lively tail & pom-pom wind flutter + subtle fur cuff play
    var drop = getDropCircle(root);
    if (drop) {
      // t1198u: the droplet appears first; the Santa hat fades in only after the droplet is on screen.
      var hatA = hatFadeAlpha(root);
      if (hatA > 0) {
        ctx.save();
        ctx.globalAlpha = hatA;
        drawSantaHat(ctx, drop, simT);
        ctx.restore();
      }
    }

    // 3. Festive fairy-light garland loading bar
    drawGarland(ctx, root, simT * 0.55); // t1198u: ~45% slower, calmer garland
  }

  window.addEventListener('resize', resize, { passive: true });
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { rafId = requestAnimationFrame(frame); });
  } else {
    rafId = requestAnimationFrame(frame);
  }
})();
