/* Eklektik World — New Year Splash Atmosphere (t816u)
 * - Photorealistic crushed-velvet Santa hat (a/ny_hat.webp) sitting calmly on the Earth drop (no jumping, no pulsing)
 * - Delicate clinging frost/snow caps dusted along the upper edges of the "EKLEKTIK WORLD" splash title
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

  // Title snow overlay cache
  var titleSnowCvs = null;
  var titleSnowKey = '';
  var titleSnowTitleEl = null;

  // Preload photorealistic velvet Santa hat asset
  var hatImg = new Image();
  var hatReady = false;
  hatImg.decoding = 'async';
  hatImg.onload = function () { hatReady = true; };
  hatImg.src = 'a/ny_hat.webp?v=t789u';

  var flakes = [];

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
    titleSnowKey = '';
  }

  // Draw calm, static photorealistic crushed-velvet Santa hat (no jumping, no pulsing)
  function drawSantaHat(c, drop) {
    if (!hatReady || !hatImg.naturalWidth) return;
    var R = drop.r;
    var drawW = R * 1.48;
    var aspect = hatImg.naturalHeight / hatImg.naturalWidth;
    var drawH = drawW * aspect;

    c.save();
    c.translate(drop.cx + R * 0.11, drop.cy - R * 0.86);
    c.rotate(0.20);

    // Soft spherical contact shadow on the drop crown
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

    var anchorX = -drawW * 0.46;
    var anchorY = -drawH * 0.88;
    c.drawImage(hatImg, anchorX, anchorY, drawW, drawH);
    c.restore();
  }

  // Draw clinging snow dusting along the upper edges of "EKLEKTIK WORLD"
  function drawTrackedLine(c, text, cx, cy, ls) {
    var chars = text.split('');
    var widths = [];
    var totalW = 0;
    for (var i = 0; i < chars.length; i++) {
      var mw = c.measureText(chars[i]).width;
      widths.push(mw);
      totalW += mw;
      if (i < chars.length - 1) totalW += ls;
    }
    var x = cx - totalW * 0.5;
    for (var j = 0; j < chars.length; j++) {
      c.fillText(chars[j], x, cy);
      x += widths[j] + ls;
    }
  }

  function syncTitleSnow(root) {
    var titleEl = root.querySelector('.sp-title');
    if (!titleEl) return;
    var rc = titleEl.getBoundingClientRect();
    if (!(rc.width > 20 && rc.height > 20)) return;

    var cs = getComputedStyle(titleEl);
    var fs = parseFloat(cs.fontSize) || 31;
    var lh = parseFloat(cs.lineHeight) || (fs * 1.22);
    var ls = parseFloat(cs.letterSpacing);
    if (!isFinite(ls)) ls = fs * 0.3;
    var ff = cs.fontFamily || '"Josefin Sans", sans-serif';
    var fw = cs.fontWeight || '400';

    var key = Math.round(rc.width) + 'x' + Math.round(rc.height) + ':' + fs.toFixed(1) + ':' + lh.toFixed(1) + ':' + ls.toFixed(1) + ':' + DPR;
    if (titleSnowTitleEl !== titleEl || !titleSnowCvs || titleSnowCvs.parentNode !== titleEl) {
      if (titleSnowCvs && titleSnowCvs.parentNode) titleSnowCvs.parentNode.removeChild(titleSnowCvs);
      titleEl.style.position = 'relative';
      titleSnowCvs = document.createElement('canvas');
      titleSnowCvs.className = 'ew-title-snow';
      titleSnowCvs.style.cssText = 'position:absolute;left:-10px;top:-10px;pointer-events:none;z-index:2;';
      titleEl.appendChild(titleSnowCvs);
      titleSnowTitleEl = titleEl;
      titleSnowKey = '';
    }
    if (titleSnowKey === key) return;
    titleSnowKey = key;

    var pad = 10;
    var cw = Math.ceil(rc.width) + pad * 2;
    var ch = Math.ceil(rc.height) + pad * 2;
    titleSnowCvs.style.width = cw + 'px';
    titleSnowCvs.style.height = ch + 'px';
    titleSnowCvs.width = Math.round(cw * DPR);
    titleSnowCvs.height = Math.round(ch * DPR);

    // Build 1x CSS-pixel text mask to find exact letter top edges
    var mask = document.createElement('canvas');
    mask.width = cw;
    mask.height = ch;
    var mc = mask.getContext('2d');
    mc.clearRect(0, 0, cw, ch);
    mc.fillStyle = '#ffffff';
    mc.font = fw + ' ' + fs + 'px ' + ff;
    mc.textBaseline = 'middle';
    mc.textAlign = 'left';

    var lines = ['EKLEKTIK', 'WORLD'];
    var cx = pad + rc.width * 0.5;
    for (var li = 0; li < lines.length; li++) {
      var cy = pad + lh * (li + 0.5);
      drawTrackedLine(mc, lines[li], cx, cy, ls);
    }

    var img = mc.getImageData(0, 0, cw, ch);
    var data = img.data;

    var sc = titleSnowCvs.getContext('2d');
    sc.setTransform(DPR, 0, 0, DPR, 0, 0);
    sc.clearRect(0, 0, cw, ch);

    var rnd = makeRng(20261219);

    // 1. Subtle clinging frost sheen strictly inside the upper rim of the letters
    sc.save();
    sc.drawImage(mask, 0, 0);
    sc.globalCompositeOperation = 'source-in';
    for (var li2 = 0; li2 < lines.length; li2++) {
      var yBandTop = pad + li2 * lh + (lh - fs) * 0.35;
      var yBandBot = yBandTop + fs * 0.42;
      var fg = sc.createLinearGradient(0, yBandTop, 0, yBandBot);
      fg.addColorStop(0, 'rgba(248, 253, 255, 0.52)');
      fg.addColorStop(0.55, 'rgba(225, 242, 255, 0.20)');
      fg.addColorStop(1, 'rgba(215, 238, 255, 0)');
      sc.fillStyle = fg;
      sc.fillRect(0, yBandTop, cw, yBandBot - yBandTop);
    }
    // Micro clinging snow specks inside the upper half of letters
    for (var sp = 0; sp < 140; sp++) {
      var sx = Math.floor(rnd() * cw);
      var sy = Math.floor(rnd() * ch);
      var a = data[(sy * cw + sx) * 4 + 3];
      if (a > 120) {
        // favor upper half of each line
        var inLineY = ((sy - pad) % lh + lh) % lh;
        if (inLineY < lh * 0.55) {
          sc.fillStyle = 'rgba(255, 255, 255, ' + (0.35 + rnd() * 0.45).toFixed(2) + ')';
          sc.beginPath();
          sc.arc(sx + rnd() * 0.8, sy + rnd() * 0.8, 0.55 + rnd() * 0.85, 0, Math.PI * 2);
          sc.fill();
        }
      }
    }
    sc.restore();

    // 2. Natural delicate snow caps perched on top edges of letters (line by line)
    for (var rIdx = 0; rIdx < lines.length; rIdx++) {
      var yStart = Math.max(0, Math.floor(pad + rIdx * lh - 2));
      var yEnd = Math.min(ch - 1, Math.ceil(pad + (rIdx + 1) * lh));
      var yTopLimit = yStart + Math.floor((yEnd - yStart) * 0.56);

      // Collect top-edge pixels per column x
      var topY = new Int16Array(cw);
      for (var x = 0; x < cw; x++) {
        topY[x] = -1;
        for (var y = yStart; y <= yTopLimit; y++) {
          if (data[(y * cw + x) * 4 + 3] > 95) {
            topY[x] = y;
            break;
          }
        }
      }

      // Group contiguous x runs with similar topY into snow-cap segments
      var segs = [];
      var cur = null;
      for (var x2 = 0; x2 < cw; x2++) {
        var ty = topY[x2];
        if (ty >= 0) {
          if (!cur || Math.abs(ty - cur.lastY) > 3) {
            if (cur) segs.push(cur);
            cur = { xs: [x2], ys: [ty], lastY: ty };
          } else {
            cur.xs.push(x2);
            cur.ys.push(ty);
            cur.lastY = ty;
          }
        } else if (cur) {
          segs.push(cur);
          cur = null;
        }
      }
      if (cur) segs.push(cur);

      // Render soft snow puffs along ~78% of segments so it feels organic & lightly dusted
      for (var si = 0; si < segs.length; si++) {
        var sg = segs[si];
        var len = sg.xs.length;
        if (len < 2) continue;
        // Skip a few tiny segments at random for natural unevenness
        if (len < 4 && rnd() < 0.35) continue;

        var maxThick = Math.min(3.5, 1.35 + len * 0.11 + rnd() * 0.7);
        var phase = rnd() * Math.PI * 2;

        // Subtle cool underside contact shadow on the letter top
        sc.save();
        for (var k = 0; k < len; k++) {
          var u = len > 1 ? k / (len - 1) : 0.5;
          var env = Math.sin(u * Math.PI); // smoothly tapers to 0 at edges
          var mound = (0.55 + 0.45 * Math.sin(u * Math.PI * (1.2 + rnd() * 0.2) + phase)) * env;
          var rPuff = Math.max(0.75, maxThick * (0.42 + 0.58 * mound));
          var px = sg.xs[k];
          var py = sg.ys[k];

          // Tiny cool blue-white shadow right where snow clings to the letter
          sc.fillStyle = 'rgba(162, 208, 242, 0.34)';
          sc.beginPath();
          sc.arc(px, py + 0.85, rPuff * 0.92, 0, Math.PI * 2);
          sc.fill();
        }

        // Main fluffy white clinging snow ridge
        for (var k2 = 0; k2 < len; k2++) {
          var u2 = len > 1 ? k2 / (len - 1) : 0.5;
          var env2 = Math.pow(Math.sin(u2 * Math.PI), 0.72);
          var jitter = (rnd() - 0.5) * 0.45;
          var rPuff2 = Math.max(0.65, maxThick * (0.38 + 0.62 * env2));
          var px2 = sg.xs[k2];
          var py2 = sg.ys[k2] - rPuff2 * 0.34 + jitter;

          var g = sc.createRadialGradient(px2, py2 - rPuff2 * 0.25, 0.1, px2, py2, rPuff2 * 1.15);
          g.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
          g.addColorStop(0.68, 'rgba(238, 248, 255, 0.86)');
          g.addColorStop(1, 'rgba(205, 232, 252, 0)');
          sc.fillStyle = g;
          sc.beginPath();
          sc.arc(px2, py2, rPuff2 * 1.15, 0, Math.PI * 2);
          sc.fill();
        }

        // Occasional tiny sparkling snow grain on the crest
        if (len >= 5 && rnd() < 0.72) {
          var gi = Math.floor(len * (0.25 + rnd() * 0.5));
          sc.fillStyle = 'rgba(255, 255, 255, 0.95)';
          sc.beginPath();
          sc.arc(sg.xs[gi], sg.ys[gi] - maxThick * 0.52, 0.75 + rnd() * 0.4, 0, Math.PI * 2);
          sc.fill();
        }
        sc.restore();
      }
    }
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

    function wireY(u) {
      return yTop + Math.sin(u * Math.PI) * sag;
    }

    c.save();

    // 1. Subtle dark spruce-green braided cord with a gentle catenary sag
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

    // Fine specular glint along upper wire edge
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
    var wavePos = (t * 0.72) % 1.35 - 0.175; // smooth sweep across 0..1 with brief breathe

    for (var i = 0; i < n; i++) {
      var u = (i + 0.5) / n;
      var bx = x0 + span * u;
      var wy = wireY(u);
      var pal = BULB_PALETTE[i % BULB_PALETTE.length];

      // Loading wave intensity + gentle natural warm twinkle
      var dist = Math.abs(u - wavePos);
      var wave = Math.exp(-(dist * dist) / 0.022);
      var twinkle = 0.5 + 0.5 * Math.sin(t * 2.6 + i * 1.35);
      var power = Math.min(1, 0.24 + twinkle * 0.14 + wave * 0.76);

      // Slight natural tilt following the cord slope
      var slope = Math.cos(u * Math.PI) * (sag * Math.PI / span);
      var tilt = Math.atan(slope) * 0.45;

      c.save();
      c.translate(bx, wy);
      c.rotate(tilt);

      // Tiny metallic socket
      c.fillStyle = '#25332b';
      c.fillRect(-1.7, -0.5, 3.4, 3.1);
      c.fillStyle = 'rgba(195, 220, 205, 0.32)';
      c.fillRect(-1.2, 0.2, 1.0, 1.8);

      // Outer warm atmospheric bloom
      var glowR = 9.5 + power * 12.5;
      var gl = c.createRadialGradient(0, 6.2, 0.6, 0, 6.2, glowR);
      gl.addColorStop(0, 'rgba(' + pal.glow + ', ' + (0.58 * power).toFixed(3) + ')');
      gl.addColorStop(0.42, 'rgba(' + pal.glow + ', ' + (0.22 * power).toFixed(3) + ')');
      gl.addColorStop(1, 'rgba(' + pal.glow + ', 0)');
      c.fillStyle = gl;
      c.beginPath();
      c.arc(0, 6.2, glowR, 0, Math.PI * 2);
      c.fill();

      // Glass teardrop bulb body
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

      // Hot filament core highlight when lit by the loading wave
      if (power > 0.35) {
        c.globalAlpha = Math.min(1, (power - 0.25) * 1.15);
        c.fillStyle = '#ffffff';
        c.beginPath();
        c.ellipse(0, 5.8, 1.15, 1.85, 0, 0, Math.PI * 2);
        c.fill();
      }

      // Tiny crisp glass specular dot
      c.globalAlpha = 0.65;
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.arc(-1.0, 4.8, 0.55, 0, Math.PI * 2);
      c.fill();

      c.restore();
    }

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
      titleSnowCvs = null; titleSnowTitleEl = null; titleSnowKey = '';
      return;
    }

    ensureCanvas(root);
    if (!ctx) return;
    if (root.classList.contains('sp-depart')) {
      cvs.style.opacity = '0';
    } else if (cvs.style.opacity !== '1') {
      cvs.style.opacity = '1';
    }

    syncTitleSnow(root);

    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // 1. Multi-depth winter snowfall
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      f.y += f.vy * dt;
      f.x += (f.vx + Math.sin(simT * (0.7 + f.tier * 0.25) + f.ph) * f.sway) * dt;
      f.rot += f.vrot * dt;
      if (f.y > H + 12) { f.y = -12; f.x = Math.random() * W; }
      if (f.x < -12) f.x = W + 12;
      if (f.x > W + 12) f.x = -12;
      if (f.tier === 0) {
        ctx.fillStyle = 'rgba(232, 246, 255, ' + f.al.toFixed(2) + ')';
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      } else {
        var sg = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
        sg.addColorStop(0, 'rgba(255, 255, 255, ' + Math.min(0.95, f.al * 1.15).toFixed(2) + ')');
        sg.addColorStop(0.48, 'rgba(225, 244, 255, ' + (f.al * 0.65).toFixed(2) + ')');
        sg.addColorStop(1, 'rgba(210, 238, 255, 0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
        if (f.star) {
          ctx.save();
          ctx.translate(f.x, f.y);
          ctx.rotate(f.rot);
          ctx.strokeStyle = 'rgba(240, 250, 255, ' + (f.al * 0.65).toFixed(2) + ')';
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

    // 2. Calm static photorealistic velvet Santa hat
    var drop = getDropCircle(root);
    if (drop) {
      drawSantaHat(ctx, drop);
    }

    // 3. Festive fairy-light garland loading bar
    drawGarland(ctx, root, simT);
  }

  window.addEventListener('resize', resize, { passive: true });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { titleSnowKey = ''; });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { rafId = requestAnimationFrame(frame); });
  } else {
    rafId = requestAnimationFrame(frame);
  }
})();
