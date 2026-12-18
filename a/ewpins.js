/* t561u: livelier world teardrops (faster spin, ±11% pulse, 2.5px bob, brighter rings, iOS canvas kick).
   t562u: Odesa house glyph scale 1.5; disc is a slightly taller oval so it fits.
   t563u: all visited pins fade out when Earth diameter < ~60% of the map width.
   t569u: fade starts at ~80% of the narrow viewport width and is gone by ~65% (CSS-px limb diameter); world pins shrink and cluster below zoom 4 so they do not pile on the Odesa house; rings attenuate below zoom 4 and hide by ~1.6.
   t569u2: fade starts at ~88% of the narrow viewport width and is fully gone by ~76%, so pins are hidden when the globe is ~290px on a 390px portrait iPhone (~75%).
   t584u: no cluster count badges; below zoom 4 every world pin stays individual, shrinks with zoom and further with screen density so neighbours do not overlap (min ~0.35x); labels hide on collision only.
   t549u: Odesa .gm-badge follows the home-pin bob; house glyph scale 1.3; world pins soft scale pulse with the spin.
   t540u: UA visited circles recolored to the world-pin green family (#78d282→#22c55e→#18602c, mint flares/glints); home house glyph ~18% taller, same width.
   t532u: UA pink circles darker & muted (deep dusty magenta #a8327f→#6f1a5c, softer glow/rings/glints).
   t525u: Ukraine markers = the original pink circles (#f0abfc) with the world-pin flare effect (expanding fading rings + small glints), no sway; drawn into the uav-pin sprites (8 staggered phases).
   t515u: world pins spin on their own axis (no float/tilt) with fading ground flares; UA pins stand still, brighter gem glow with gentle pulse + twinkle; home pin = white house on emerald disc.
   t429u–t496u: 3D visited-place pins. t496u: real 3D (SDF ray-marched once into sprite frames with studio env reflections) — UA glossy emerald sphere in a chrome ring on a chrome needle cone; world thick glossy green teardrop with a see-through hole. Fishing-float motion (bob + precessing tilt + pulse). Home unchanged. 2D fallback without WebGL. */
(function (root) {
  "use strict";
  var UA_BB = [[22.13, 44.38], [40.23, 52.38]];
  var HOME_ID = "Q1874";
  var W_CSS = 36, W_H = 50;
  var U_CSS = 26, U_H = 40;
  var H_CSS = 36, H_H = 46;
  var ROT_N = 36;
  var BOB_N = 20;
  var PHASES = 8;
  var SPIN_MS = 3000;
  var BOB_MS = 2300;
  var HOME_BOB_MS = 2400;
  var UA_BOB_MS = 2200;

  var dpr = 2;
  var reduced = false;
  var visitOn = true;
  var mapRef = null;
  var installed = false;
  var raf = 0;
  var lastTick = 0;
  var t0 = 0;
  var worldFrames = []; // ImageBitmap or canvas, ROT_N
  var uaFrames = []; // BOB_N ImageData-like {w,h,data}
  var homeFrames = [];
  var uaImg = []; // ImageData per phase for updateImage
  var uaSize = { w: 0, h: 0 };
  var worldPins = []; // {cv, ctx, phase, last}
  var homePin = null;
  var uaReady = false;
  var staticDrawn = false;

  function nowPrefersReduced() {
    try { return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch (e) { return false; }
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function shade(r, g, b, k) {
    return "rgba(" + (r * k | 0) + "," + (g * k | 0) + "," + (b * k | 0) + ",";
  }

  /* springy float: periodic overshoot (not a decaying spring) */
  function springBob(t) {
    var x = t - Math.floor(t);
    var a = Math.sin(x * Math.PI * 2);
    var b = Math.sin(x * Math.PI * 4) * 0.22;
    var c = Math.sin(x * Math.PI * 6) * 0.06;
    return a + b + c;
  }
  var WOBBLE_MS = 3900;
  var PULSE_MS = 1950;

  function floatMotion(t, phase) {
    var bob = springBob(t / BOB_MS + (phase || 0) * 1.7);
    var az = (t / WOBBLE_MS + (phase || 0) * 1.31) * Math.PI * 2;
    var pulse = 1 + 0.038 * Math.sin((t / PULSE_MS + (phase || 0) * 0.77) * Math.PI * 2);
    return {
      bob: bob,
      az: az,
      leanX: Math.sin(az) * 0.15,
      leanY: Math.cos(az) * 0.065,
      pulse: pulse,
      driftX: Math.sin(az) * 1.6,
      driftY: Math.cos(az) * 0.7
    };
  }

  function squashOf(bob, prev) {
    var v = bob - (prev || 0);
    // squash a little at the bottom of the stroke
    var down = clamp(-bob, 0, 1);
    return 1 - 0.07 * down - 0.03 * clamp(-v * 3, 0, 1);
  }

  function makeCanvas(cssW, cssH, px) {
    var c = document.createElement("canvas");
    c.width = Math.round(cssW * px);
    c.height = Math.round(cssH * px);
    var x = c.getContext("2d");
    x.imageSmoothingEnabled = true;
    x.imageSmoothingQuality = "high";
    return { c: c, x: x, w: c.width, h: c.height, px: px };
  }

  /* ---------- WORLD: green metallic teardrop, steel rim, ring hole, yaw rotation ---------- */
  function drawWorld(x, w, h, px, yaw, bob) {
    x.clearRect(0, 0, w, h);
    var tipX = w * 0.5, tipY = h - 1.5 * px;
    var lift = bob * 2.2 * px; // head rises, tip stays — scale from tip
    var sy = 1 + bob * 0.045;
    x.save();
    x.translate(tipX, tipY);
    x.scale(1, sy);
    x.translate(-tipX, -tipY - lift * 0); // tip fixed; sy already lifts the head

    var cY = Math.cos(yaw), sY = Math.sin(yaw);
    var sx = 0.74 + 0.26 * Math.abs(cY);
    var headR = 10.4 * px;
    var headCy = tipY - 30.0 * px;
    var headCx = tipX;
    var holeR = headR * 0.30;
    var holeUp = headR * 0.12;

    // contact shadow
    x.save();
    x.translate(tipX, tipY - 0.6 * px);
    x.scale(1.15, 0.32);
    var sh = x.createRadialGradient(0, 0, 0, 0, 0, 9 * px);
    sh.addColorStop(0, "rgba(0,0,0,0.45)");
    sh.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = sh;
    x.beginPath(); x.arc(0, 0, 9 * px, 0, Math.PI * 2); x.fill();
    x.restore();

    // body: teardrop path (tip at tipX,tipY; head circle)
    function dropPath(cx, cy, r, tw) {
      var top = cy - r;
      x.beginPath();
      x.moveTo(tipX, tipY);
      // right curve up to head
      x.bezierCurveTo(tipX + tw * 0.15, tipY - 10 * px, cx + r * tw, cy + r * 0.35, cx + r * tw, cy);
      x.ellipse(cx, cy, r * tw, r, 0, 0, Math.PI, true);
      x.bezierCurveTo(cx - r * tw, cy + r * 0.35, tipX - tw * 0.15, tipY - 10 * px, tipX, tipY);
      x.closePath();
    }

    // body fill (green metal) with yaw shading
    var gw = x.createLinearGradient(headCx - headR, headCy, headCx + headR, headCy + headR);
    var lit = 0.5 + 0.5 * cY; // which face
    var side = sY; // left/right
    var leftK = clamp(0.72 + 0.38 * (-side), 0.45, 1.12);
    var rightK = clamp(0.72 + 0.38 * (side), 0.45, 1.12);
    gw = x.createLinearGradient(headCx - headR * sx, 0, headCx + headR * sx, 0);
    gw.addColorStop(0, "rgb(" + (36 * leftK | 0) + "," + (130 * leftK | 0) + "," + (58 * leftK | 0) + ")");
    gw.addColorStop(0.22, "rgb(" + 120 + "," + 210 + "," + 130 + ")");
    gw.addColorStop(0.48, "rgb(" + 72 + "," + 186 + "," + 92 + ")");
    gw.addColorStop(0.72, "rgb(" + 40 + "," + 150 + "," + 70 + ")");
    gw.addColorStop(1, "rgb(" + (24 * rightK | 0) + "," + (96 * rightK | 0) + "," + (44 * rightK | 0) + ")");

    x.save();
    dropPath(headCx, headCy, headR, sx);
    x.fillStyle = gw;
    x.fill();
    // volumetric flanks (thickness, not a flat card)
    x.save();
    dropPath(headCx, headCy, headR, sx);
    x.clip();
    var fl = x.createLinearGradient(headCx - headR * sx, headCy, headCx + headR * sx, headCy);
    fl.addColorStop(0, "rgba(0,20,8,0.38)");
    fl.addColorStop(0.18, "rgba(0,0,0,0)");
    fl.addColorStop(0.5, "rgba(255,255,255,0.06)");
    fl.addColorStop(0.82, "rgba(0,0,0,0)");
    fl.addColorStop(1, "rgba(0,18,6,0.42)");
    x.fillStyle = fl;
    dropPath(headCx, headCy, headR, sx);
    x.fill();
    // equatorial belt to sell roundness
    var eq = x.createLinearGradient(0, headCy - headR * 0.35, 0, headCy + headR * 0.55);
    eq.addColorStop(0, "rgba(255,255,255,0)");
    eq.addColorStop(0.45, "rgba(255,255,255,0.10)");
    eq.addColorStop(0.7, "rgba(0,40,12,0.16)");
    eq.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = eq;
    dropPath(headCx, headCy, headR, sx);
    x.fill();
    x.restore();

    // vertical sheen (brushed)
    var vg = x.createLinearGradient(0, headCy - headR, 0, tipY);
    vg.addColorStop(0, "rgba(220,255,230,0.28)");
    vg.addColorStop(0.18, "rgba(255,255,255,0.07)");
    vg.addColorStop(0.45, "rgba(0,0,0,0.08)");
    vg.addColorStop(0.75, "rgba(0,0,0,0.18)");
    vg.addColorStop(1, "rgba(0,0,0,0.28)");
    x.fillStyle = vg;
    x.fill();
    // edge outline
    x.strokeStyle = "rgba(8,28,14,0.75)";
    x.lineWidth = 0.8 * px;
    x.stroke();
    x.restore();

    // brushed steel rim around the head
    x.save();
    x.beginPath();
    x.ellipse(headCx, headCy, headR * sx + 0.9 * px, headR + 0.9 * px, 0, 0, Math.PI * 2);
    x.ellipse(headCx, headCy, Math.max(0.2, headR * sx - 1.35 * px), headR - 1.35 * px, 0, 0, Math.PI * 2, true);
    var rg = x.createLinearGradient(headCx - headR, headCy - headR, headCx + headR, headCy + headR);
    rg.addColorStop(0, "#f2f3f5");
    rg.addColorStop(0.22, "#c4c7cc");
    rg.addColorStop(0.5, "#8b8f96");
    rg.addColorStop(0.78, "#5c5f66");
    rg.addColorStop(1, "#d5d7db");
    x.fillStyle = rg;
    x.fill();
    // inner rim lip
    x.beginPath();
    x.ellipse(headCx, headCy, Math.max(0.2, headR * sx - 1.35 * px), headR - 1.35 * px, 0, 0, Math.PI * 2);
    x.strokeStyle = "rgba(255,255,255,0.28)";
    x.lineWidth = 0.6 * px;
    x.stroke();
    x.restore();

    // hole: ellipse whose width follows cos(yaw); at side-on, a thin steel tube
    var holeSx = Math.max(0.12, Math.abs(cY));
    var hx = headCx + sY * headR * 0.06;
    var hy = headCy - holeUp;
    var hrX = holeR * holeSx * sx / Math.max(0.4, Math.abs(cY) * 0.4 + 0.6);
    hrX = holeR * (0.18 + 0.82 * Math.abs(cY)) * sx;
    var hrY = holeR;
    // steel ring around the hole
    x.save();
    x.beginPath();
    x.ellipse(hx, hy, hrX + 1.15 * px, hrY + 1.15 * px, 0, 0, Math.PI * 2);
    x.ellipse(hx, hy, Math.max(0.15 * px, hrX - 0.15 * px), Math.max(0.15 * px, hrY - 0.15 * px), 0, 0, Math.PI * 2, true);
    var hg = x.createLinearGradient(hx - hrX, hy - hrY, hx + hrX, hy + hrY);
    hg.addColorStop(0, "#eceef1");
    hg.addColorStop(0.35, "#9aa0a8");
    hg.addColorStop(0.7, "#4a4e55");
    hg.addColorStop(1, "#cfd2d6");
    x.fillStyle = hg;
    x.fill();
    // punch the hole (see through) — dark glass / inner cavity
    x.beginPath();
    x.ellipse(hx, hy, Math.max(0.2 * px, hrX - 0.05 * px), Math.max(0.2 * px, hrY - 0.05 * px), 0, 0, Math.PI * 2);
    var cav = x.createRadialGradient(hx - hrX * 0.2, hy - hrY * 0.25, 0, hx, hy, hrY);
    cav.addColorStop(0, "rgba(18, 36, 24, 0.2)");
    cav.addColorStop(0.7, "rgba(6, 12, 8, 0.85)");
    cav.addColorStop(1, "rgba(0,0,0,0.92)");
    x.fillStyle = cav;
    x.fill();
    // inner highlight on the steel ring
    x.beginPath();
    x.ellipse(hx, hy, hrX + 1.15 * px, hrY + 1.15 * px, 0, 0, Math.PI * 2);
    x.strokeStyle = "rgba(255,255,255,0.35)";
    x.lineWidth = 0.5 * px;
    x.stroke();
    x.restore();

    // specular on green metal (moves with yaw)
    var spx = headCx - side * headR * sx * 0.42;
    var spy = headCy - headR * 0.45;
    var sp = x.createRadialGradient(spx, spy, 0, spx, spy, headR * 0.7);
    sp.addColorStop(0, "rgba(255,255,255," + (0.42 * (0.55 + 0.45 * Math.abs(cY))) + ")");
    sp.addColorStop(0.35, "rgba(210,255,220,0.12)");
    sp.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = sp;
    x.beginPath();
    x.ellipse(spx, spy, headR * sx * 0.45, headR * 0.38, -0.4, 0, Math.PI * 2);
    x.fill();

    x.restore();
  }

  /* ---------- UA: glossy emerald/teal ball on a short steel needle ---------- */
  function drawUa(x, w, h, px, bob, mot) {
    x.clearRect(0, 0, w, h);
    var tipX = w * 0.5, tipY = h - 1.2 * px;
    var sq = squashOf(bob, 0);
    var lift = (bob * 0.5 + 0.5) * 3.1 * px; // 0..3px from tip, tip stays
    var leanX = mot && mot.leanX != null ? mot.leanX : 0;
    var leanY = mot && mot.leanY != null ? mot.leanY : 0;
    var pulse = mot && mot.pulse != null ? mot.pulse : 1;
    var driftX = (mot && mot.driftX != null ? mot.driftX : 0) * px;
    x.save();
    x.translate(tipX, tipY);
    x.transform(1, leanY, leanX, 1, driftX, 0);
    x.scale((2 - sq) * pulse, sq * pulse);
    x.translate(-tipX, -tipY);

    var ballR = 7.2 * px;
    var ballCy = tipY - 15.6 * px - lift;
    var ballCx = tipX;
    var needleTop = ballCy + ballR * 0.55;

    // shadow
    x.save();
    x.translate(tipX, tipY - 0.4 * px);
    x.scale(1.1, 0.28);
    var sh = x.createRadialGradient(0, 0, 0, 0, 0, 7 * px);
    sh.addColorStop(0, "rgba(0,0,0,0.4)");
    sh.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = sh;
    x.beginPath(); x.arc(0, 0, 7 * px, 0, Math.PI * 2); x.fill();
    x.restore();

    // steel needle
    var nw = 1.15 * px;
    var ng = x.createLinearGradient(tipX - 3 * px, 0, tipX + 3 * px, 0);
    ng.addColorStop(0, "#6a6e75");
    ng.addColorStop(0.35, "#e6e8ec");
    ng.addColorStop(0.55, "#9aa0a8");
    ng.addColorStop(1, "#4a4e55");
    x.beginPath();
    x.moveTo(tipX - nw, needleTop);
    x.lineTo(tipX + nw, needleTop);
    x.lineTo(tipX + 0.35 * px, tipY);
    x.lineTo(tipX - 0.35 * px, tipY);
    x.closePath();
    x.fillStyle = ng;
    x.fill();
    x.strokeStyle = "rgba(0,0,0,0.25)";
    x.lineWidth = 0.4 * px;
    x.stroke();

    // ball
    var bg = x.createRadialGradient(ballCx - ballR * 0.35, ballCy - ballR * 0.42, ballR * 0.1, ballCx, ballCy + ballR * 0.1, ballR);
    bg.addColorStop(0, "#ccfbf1");
    bg.addColorStop(0.18, "#2dd4bf");
    bg.addColorStop(0.45, "#0d9488");
    bg.addColorStop(0.78, "#0f766e");
    bg.addColorStop(1, "#134e4a");
    x.beginPath();
    x.arc(ballCx, ballCy, ballR, 0, Math.PI * 2);
    x.fillStyle = bg;
    x.fill();
    // equator gloss
    var eg = x.createLinearGradient(0, ballCy - ballR, 0, ballCy + ballR);
    eg.addColorStop(0, "rgba(255,255,255,0.18)");
    eg.addColorStop(0.4, "rgba(255,255,255,0)");
    eg.addColorStop(0.75, "rgba(0,30,28,0.18)");
    eg.addColorStop(1, "rgba(0,28,26,0.28)");
    x.fillStyle = eg;
    x.fill();
    // specular
    x.beginPath();
    x.ellipse(ballCx - ballR * 0.32, ballCy - ballR * 0.38, ballR * 0.32, ballR * 0.22, -0.5, 0, Math.PI * 2);
    var sp = x.createRadialGradient(ballCx - ballR * 0.32, ballCy - ballR * 0.38, 0, ballCx - ballR * 0.32, ballCy - ballR * 0.38, ballR * 0.32);
    sp.addColorStop(0, "rgba(255,255,255,0.95)");
    sp.addColorStop(0.4, "rgba(255,255,255,0.45)");
    sp.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = sp;
    x.fill();
    // rim
    x.beginPath();
    x.arc(ballCx, ballCy, ballR, 0, Math.PI * 2);
    x.strokeStyle = "rgba(15,60,55,0.45)";
    x.lineWidth = 0.6 * px;
    x.stroke();

    x.restore();
  }

  /* ---------- HOME: green ring, white disc, green house, pointed tip ---------- */
  function drawHome(x, w, h, px, bob) {
    x.clearRect(0, 0, w, h);
    var tipX = w * 0.5, tipY = h - 1.2 * px;
    var sq = squashOf(bob, 0);
    var lift = (bob * 0.5 + 0.5) * 2.6 * px;
    x.save();
    x.translate(tipX, tipY);
    x.scale(2 - sq, sq);
    x.translate(-tipX, -tipY);

    var rx = 13.2 * px, ry = 15.5 * px;
    var cy = tipY - 18.6 * px - lift;
    var cx = tipX;

    // shadow
    x.save();
    x.translate(tipX, tipY - 0.4 * px);
    x.scale(1.2, 0.3);
    var sh = x.createRadialGradient(0, 0, 0, 0, 0, 10 * px);
    sh.addColorStop(0, "rgba(0,0,0,0.38)");
    sh.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = sh;
    x.beginPath(); x.arc(0, 0, 10 * px, 0, Math.PI * 2); x.fill();
    x.restore();

    // pointer (same green as the ring)
    x.beginPath();
    x.moveTo(cx - 6.2 * px, cy + ry * 0.55);
    x.lineTo(cx, tipY);
    x.lineTo(cx + 6.2 * px, cy + ry * 0.55);
    x.closePath();
    var pg = x.createLinearGradient(cx - 6 * px, cy, cx + 6 * px, tipY);
    pg.addColorStop(0, "#22c55e");
    pg.addColorStop(0.5, "#16a34a");
    pg.addColorStop(1, "#146c36");
    x.fillStyle = pg;
    x.fill();
    x.strokeStyle = "rgba(8,40,16,0.4)";
    x.lineWidth = 0.5 * px;
    x.stroke();

    // t562u: slightly taller oval disc so the 1.5 house glyph fits; same width
    var dg = x.createRadialGradient(cx - rx * 0.35, cy - ry * 0.45, ry * 0.1, cx, cy, ry);
    dg.addColorStop(0, "#4ade80");
    dg.addColorStop(0.55, "#16a34a");
    dg.addColorStop(1, "#0b5d2c");
    x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); x.fillStyle = dg; x.fill();
    x.beginPath(); x.ellipse(cx, cy, rx - 1.25 * px, ry - 1.25 * px, 0, 0, Math.PI * 2);
    x.strokeStyle = "#ffffff"; x.lineWidth = 2.1 * px; x.stroke();
    x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    x.strokeStyle = "rgba(4,40,18,0.7)"; x.lineWidth = 0.7 * px; x.stroke();
    // gloss
    x.save(); x.beginPath(); x.ellipse(cx, cy, rx - 2.4 * px, ry - 2.4 * px, 0, 0, Math.PI * 2); x.clip();
    var gl = x.createLinearGradient(0, cy - ry, 0, cy + ry * 0.1);
    gl.addColorStop(0, "rgba(255,255,255,0.28)"); gl.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = gl; x.fillRect(cx - rx, cy - ry, rx * 2, ry * 1.1); x.restore();
    // white house (t562u: ~50% taller, same width, inside the oval disc)
    var hs = 15.5 * px;
    x.save();
    x.translate(cx, cy + 0.9 * px);
    x.scale(1, 1.5);
    x.shadowColor = "rgba(0,35,15,0.65)"; x.shadowBlur = 1.6 * px; x.shadowOffsetY = 0.5 * px;
    x.fillStyle = "#ffffff";
    x.lineJoin = "round";
    x.beginPath();
    x.moveTo(-hs * 0.60, -hs * 0.04);
    x.lineTo(0, -hs * 0.60);
    x.lineTo(hs * 0.60, -hs * 0.04);
    x.lineTo(hs * 0.42, -hs * 0.04);
    x.lineTo(hs * 0.42, hs * 0.44);
    x.lineTo(-hs * 0.42, hs * 0.44);
    x.lineTo(-hs * 0.42, -hs * 0.04);
    x.closePath();
    x.fill();
    x.shadowColor = "rgba(0,0,0,0)";
    x.fillStyle = "#0f7a3a";
    x.fillRect(-hs * 0.11, hs * 0.12, hs * 0.22, hs * 0.32);

    // t788u: snow cap draping over house roof + tiny icicles
    x.shadowColor = "rgba(120,200,255,0.45)"; x.shadowBlur = 1.4 * px; x.shadowOffsetY = 0;
    x.fillStyle = "#f4fbff";
    x.beginPath();
    x.moveTo(-hs * 0.65, -hs * 0.01);
    x.quadraticCurveTo(-hs * 0.34, -hs * 0.38, 0, -hs * 0.67);
    x.quadraticCurveTo(hs * 0.34, -hs * 0.38, hs * 0.65, -hs * 0.01);
    x.quadraticCurveTo(hs * 0.48, hs * 0.05, hs * 0.36, -hs * 0.08);
    x.quadraticCurveTo(hs * 0.18, -hs * 0.25, 0, -hs * 0.46);
    x.quadraticCurveTo(-hs * 0.18, -hs * 0.25, -hs * 0.36, -hs * 0.08);
    x.quadraticCurveTo(-hs * 0.48, hs * 0.05, -hs * 0.65, -hs * 0.01);
    x.closePath();
    x.fill();
    x.fillStyle = "rgba(186,236,255,0.92)";
    x.beginPath();
    x.moveTo(-hs * 0.54, hs * 0.01); x.lineTo(-hs * 0.50, hs * 0.13); x.lineTo(-hs * 0.46, hs * 0.01);
    x.moveTo(hs * 0.46, hs * 0.01); x.lineTo(hs * 0.50, hs * 0.14); x.lineTo(hs * 0.54, hs * 0.01);
    x.fill();
    x.restore();

    // t788u: snow frosting on top of emerald disc + snowdrift at base
    x.save();
    x.beginPath(); x.ellipse(cx, cy, rx - 0.6 * px, ry - 0.6 * px, 0, 0, Math.PI * 2); x.clip();
    var ts = x.createLinearGradient(0, cy - ry, 0, cy - ry * 0.42);
    ts.addColorStop(0, "rgba(255,255,255,0.96)");
    ts.addColorStop(0.6, "rgba(220,244,255,0.82)");
    ts.addColorStop(1, "rgba(200,235,255,0)");
    x.fillStyle = ts;
    x.beginPath();
    x.moveTo(cx - rx, cy - ry * 0.58);
    x.quadraticCurveTo(cx - rx * 0.4, cy - ry * 0.40, cx, cy - ry * 0.52);
    x.quadraticCurveTo(cx + rx * 0.45, cy - ry * 0.36, cx + rx, cy - ry * 0.58);
    x.lineTo(cx + rx, cy - ry * 1.1);
    x.lineTo(cx - rx, cy - ry * 1.1);
    x.closePath();
    x.fill();
    x.fillStyle = "rgba(240,250,255,0.88)";
    x.beginPath();
    x.ellipse(cx, cy + ry * 0.92, rx * 0.95, ry * 0.30, 0, 0, Math.PI * 2);
    x.fill();
    x.restore();

    // t788u: tiny twinkling fairy-light garland across the house eaves
    var wireY = cy + 0.6 * px;
    x.save();
    x.strokeStyle = "rgba(18,52,32,0.75)";
    x.lineWidth = 0.65 * px;
    x.beginPath();
    x.moveTo(cx - rx * 0.78, wireY - 1.5 * px);
    x.quadraticCurveTo(cx, wireY + 3.2 * px, cx + rx * 0.78, wireY - 1.5 * px);
    x.stroke();
    var bulbs = [
      { t: 0.08, c: "#ffd166" },
      { t: 0.24, c: "#ff4d5a" },
      { t: 0.41, c: "#67e8f9" },
      { t: 0.58, c: "#fde047" },
      { t: 0.75, c: "#fb7185" },
      { t: 0.92, c: "#6ee7b7" }
    ];
    for (var bi = 0; bi < bulbs.length; bi++) {
      var u = bulbs[bi].t, iu = 1 - u;
      var bx = iu * iu * (cx - rx * 0.78) + 2 * iu * u * cx + u * u * (cx + rx * 0.78);
      var by = iu * iu * (wireY - 1.5 * px) + 2 * iu * u * (wireY + 3.2 * px) + u * u * (wireY - 1.5 * px);
      var tw = 0.65 + 0.35 * Math.sin(bob * Math.PI + bi * 1.4);
      var bg = x.createRadialGradient(bx, by, 0, bx, by, 2.8 * px);
      bg.addColorStop(0, bulbs[bi].c);
      bg.addColorStop(0.45, bulbs[bi].c);
      bg.addColorStop(1, "rgba(255,255,255,0)");
      x.globalAlpha = 0.58 * tw;
      x.fillStyle = bg;
      x.beginPath(); x.arc(bx, by, 2.8 * px, 0, Math.PI * 2); x.fill();
      x.globalAlpha = 0.95;
      x.fillStyle = bulbs[bi].c;
      x.beginPath(); x.arc(bx, by, 1.05 * px, 0, Math.PI * 2); x.fill();
      x.fillStyle = "#ffffff";
      x.beginPath(); x.arc(bx - 0.25 * px, by - 0.25 * px, 0.38 * px, 0, Math.PI * 2); x.fill();
    }
    x.restore();

    x.restore();
  }

  /* ---------- t496u: real 3D pins (SDF ray-marched once into sprite atlases, env-map reflections) ---------- */
  var W_FR = 80, UA_FR = 60, UA_LOOP_MS = 4400;
  var WC_W = 56, WC_PB = 9, WC_PT = 14; /* world canvas: top pad for pulse+bob, bottom pad for flares */
  var RING_MS = 2600, RINGS = 3, SPARKS = 5, SPARK_MS = 2100;
  var UP_CSS = 44, UP_PX = 2, UP_FR = 120, UP_LOOP_MS = 5200, UP_DOT = 5.6;
  var uaStatic = null, SPARKP = null, GLOWP = null;
  var GL3D = false;
  var VIEW = { ylo: -0.04, yhi: 1.06 };
  var FS3D = [
    "precision highp float;",
    "uniform vec2 uRes, uTile; uniform float uCols, uN, uMode, uHalfW, uYlo, uYhi;",
    "const float TILT = 0.0; const float ELEV = 0.26;",
    "vec3 rotA(vec3 v, vec3 k, float a){ float c=cos(a), s=sin(a); return v*c + cross(k,v)*s + k*dot(k,v)*(1.0-c); }",
    "float sdRC(vec3 p, float r1, float r2, float h){ vec2 q=vec2(length(p.xz),p.y); float b=(r1-r2)/h; float a=sqrt(1.0-b*b); float k=dot(q,vec2(-b,a));",
    "  if(k<0.0) return length(q)-r1; if(k>a*h) return length(q-vec2(0.0,h))-r2; return dot(q,vec2(a,b))-r1; }",
    "float smax(float a,float b,float k){ float h=clamp(0.5-0.5*(b-a)/k,0.0,1.0); return mix(b,a,h)+k*h*(1.0-h); }",
    "float sdTorus(vec3 p, vec2 t){ vec2 q=vec2(length(p.xz)-t.x,p.y); return length(q)-t.y; }",
    "float gYaw, gAz; vec3 gK;",
    "vec3 toObj(vec3 P){ vec3 p = rotA(P, gK, -TILT); float c=cos(-gYaw), s=sin(-gYaw); return vec3(c*p.x+s*p.z, p.y, -s*p.x+c*p.z); }",
    "vec2 mapO(vec3 p){",
    "  if(uMode<0.5){ vec3 q=p; q.z/=0.80; float d=sdRC(q,0.014,0.262,0.655)*0.80;",
    "    float dh=length(p.xy-vec2(0.0,0.67))-0.098; d=smax(d,-dh,0.05); return vec2(d,0.0); }",
    "  float ds=length(p-vec3(0.0,0.70,0.0))-0.200;",
    "  float dr=sdTorus(p-vec3(0.0,0.56,0.0),vec2(0.134,0.034));",
    "  float dc=sdRC(p,0.005,0.044,0.545);",
    "  float dk=sdTorus(p-vec3(0.0,0.515,0.0),vec2(0.048,0.017));",
    "  float dm=min(min(dr,dc),dk);",
    "  return ds<dm ? vec2(ds,1.0) : vec2(dm,2.0); }",
    "vec2 map(vec3 P){ return mapO(toObj(P)); }",
    "vec3 nrm(vec3 p){ const vec2 e=vec2(1.0,-1.0)*0.0006; return normalize(e.xyy*map(p+e.xyy).x+e.yyx*map(p+e.yyx).x+e.yxy*map(p+e.yxy).x+e.xxx*map(p+e.xxx).x); }",
    "float ao(vec3 p, vec3 n){ float o=0.0, w=1.0; for(int i=1;i<=5;i++){ float h=0.012*float(i)*float(i); o+=w*(h-map(p+n*h).x); w*=0.6; } return clamp(1.0-2.2*o,0.0,1.0); }",
    "vec3 KEY = normalize(vec3(-0.55,0.68,0.55));",
    "vec3 env(vec3 r){ float y=r.y;",
    "  vec3 c=mix(vec3(0.16,0.19,0.21),vec3(0.50,0.56,0.66),smoothstep(-0.30,0.90,y));",
    "  c+=vec3(0.95,0.95,0.92)*0.75*exp(-pow((y-0.04)*7.0,2.0));",
    "  c+=vec3(7.0)*smoothstep(0.935,0.985,dot(r,KEY));",
    "  c+=vec3(1.7,1.8,1.9)*smoothstep(0.88,0.955,dot(r,normalize(vec3(0.75,0.22,0.62))));",
    "  c+=vec3(2.6,2.7,2.8)*smoothstep(0.84,0.95,dot(r,normalize(vec3(0.35,0.45,-0.82))));",
    "  c+=vec3(1.2)*smoothstep(0.80,0.93,dot(r,normalize(vec3(-0.9,0.1,-0.3))));",
    "  return c; }",
    "vec3 lin(vec3 c){ return pow(c,vec3(2.2)); }",
    "void main(){",
    "  vec2 fc=gl_FragCoord.xy; float top=uRes.y-fc.y;",
    "  float cx=floor(fc.x/uTile.x), ry=floor(top/uTile.y); float idx=ry*uCols+cx;",
    "  if(idx>=uN){ gl_FragColor=vec4(0.0); return; }",
    "  vec2 lp=vec2(fc.x-cx*uTile.x, top-ry*uTile.y);",
    "  float sx=(lp.x/uTile.x*2.0-1.0)*uHalfW; float sy=mix(uYhi,uYlo,lp.y/uTile.y);",
    "  float u=idx/uN;",
    "  if(uMode<0.5){ gYaw=6.2831853*u; gAz=12.5663706*u+0.6; } else { gYaw=0.0; gAz=6.2831853*u+0.85; }",
    "  gK=normalize(vec3(sin(gAz),0.0,-cos(gAz)));",
    "  vec3 rd=normalize(vec3(0.0,-sin(ELEV),-cos(ELEV))); vec3 up=vec3(0.0,cos(ELEV),-sin(ELEV));",
    "  vec3 ro=vec3(sx,0.0,0.0)+up*sy-rd*3.0;",
    "  float t=0.0; vec2 h=vec2(1.0); bool hit=false;",
    "  for(int i=0;i<110;i++){ h=map(ro+rd*t); if(h.x<0.0005){hit=true;break;} t+=h.x*0.85; if(t>6.0) break; }",
    "  if(!hit){ gl_FragColor=vec4(0.0); return; }",
    "  vec3 p=ro+rd*t; vec3 n=nrm(p); vec3 V=-rd; float ndv=clamp(dot(n,V),0.0,1.0);",
    "  vec3 R=reflect(rd,n); float occ=ao(p,n); vec3 col;",
    "  float fr=pow(1.0-ndv,5.0);",
    "  if(h.y>1.5){",
    "    vec3 F0=vec3(0.90,0.91,0.93); vec3 F=F0+(1.0-F0)*fr;",
    "    col=env(R)*F*(0.55+0.45*occ);",
    "    col+=vec3(9.0)*pow(max(dot(R,KEY),0.0),220.0);",
    "  } else {",
    "    vec3 alb = uMode<0.5 ? lin(vec3(0.30,0.80,0.40)) : lin(vec3(0.21,0.65,0.61));",
    "    float wrap=max((dot(n,KEY)+0.35)/1.35,0.0);",
    "    vec3 amb=mix(vec3(0.05,0.06,0.07),vec3(0.42,0.47,0.55),n.y*0.5+0.5);",
    "    vec3 dif=alb*(wrap*1.15+amb*0.9)*occ;",
    "    float back=pow(clamp(dot(n,-KEY)*0.5+0.5,0.0,1.0),3.0);",
    "    vec3 glow=alb*(0.55*pow(1.0-ndv,1.5)+0.25*back)*(uMode<0.5?1.0:0.8);",
    "    float F=0.045+0.955*fr;",
    "    vec3 spec=env(R)*F*(0.6+0.4*occ);",
    "    float hs=pow(max(dot(R,KEY),0.0),uMode<0.5?160.0:260.0)*(uMode<0.5?7.0:10.0);",
    "    float rim=pow(1.0-ndv,3.0)*0.35;",
    "    col=dif+glow+spec+vec3(hs)+vec3(0.6,0.9,0.85)*rim*alb*2.0;",
    "    if(uMode>0.5){ col+=lin(vec3(0.30,0.98,0.86))*(0.16+0.40*pow(ndv,1.6)); }",
    "  }",
    "  col=1.0-exp(-col*1.15); col=pow(col,vec3(1.0/2.2));",
    "  gl_FragColor=vec4(col,1.0);",
    "}"
  ].join("\n");

  var GLC = null;
  function render3D(mode, n, cssW, cssH, px) {
    var SS = 2;
    var tw = Math.round(cssW * px), th = Math.round(cssH * px);
    var cols = Math.ceil(Math.sqrt(n * th / tw));
    var rows = Math.ceil(n / cols);
    if (!GLC) {
      var c = document.createElement("canvas");
      var gl = c.getContext("webgl", { alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false });
      if (!gl) throw new Error("no webgl");
      function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
      var pr = gl.createProgram();
      gl.attachShader(pr, sh(gl.VERTEX_SHADER, "attribute vec2 a;void main(){gl_Position=vec4(a,0.0,1.0);}"));
      gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS3D));
      gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
      var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      var loc = gl.getAttribLocation(pr, "a"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      gl.useProgram(pr);
      GLC = { c: c, gl: gl, pr: pr };
    }
    var g = GLC.gl, max = g.getParameter(g.MAX_RENDERBUFFER_SIZE) || 4096;
    if (cols * tw * SS > max || rows * th * SS > max) SS = 1;
    var W = cols * tw * SS, H = rows * th * SS;
    GLC.c.width = W; GLC.c.height = H;
    if (g.drawingBufferWidth !== W || g.drawingBufferHeight !== H) {
      SS = 1; W = cols * tw; H = rows * th; GLC.c.width = W; GLC.c.height = H;
    }
    g.viewport(0, 0, W, H);
    g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT);
    function U(nm) { return g.getUniformLocation(GLC.pr, nm); }
    g.uniform2f(U("uRes"), W, H);
    g.uniform2f(U("uTile"), tw * SS, th * SS);
    g.uniform1f(U("uCols"), cols);
    g.uniform1f(U("uN"), n);
    g.uniform1f(U("uMode"), mode);
    g.uniform1f(U("uHalfW"), (VIEW.yhi - VIEW.ylo) * cssW / cssH * 0.5);
    g.uniform1f(U("uYlo"), VIEW.ylo);
    g.uniform1f(U("uYhi"), VIEW.yhi);
    g.drawArrays(g.TRIANGLES, 0, 3);
    if (g.isContextLost && g.isContextLost()) throw new Error("ctx lost");
    var out = [], i, s, cx, ry;
    for (i = 0; i < n; i++) {
      cx = i % cols; ry = (i / cols) | 0;
      s = makeCanvas(cssW, cssH, px);
      s.x.drawImage(GLC.c, cx * tw * SS, ry * th * SS, tw * SS, th * SS, 0, 0, s.w, s.h);
      out.push(s.c);
    }
    // sanity: something opaque in frame 0
    var probe = out[0].getContext("2d").getImageData(0, 0, tw, th).data, k, a = 0;
    for (k = 3; k < probe.length; k += 16) a += probe[k];
    if (a < 255 * 40) throw new Error("empty 3D render");
    return out;
  }
  function freeGL() {
    try { var e = GLC && GLC.gl.getExtension("WEBGL_lose_context"); if (e) e.loseContext(); } catch (er) {}
    GLC = null;
  }
  /* tip position inside a frame (y px from top), same for every frame */
  function tipY(h) { return h * (VIEW.yhi / (VIEW.yhi - VIEW.ylo)); }
  function groundShadow(x, cx, cy, px, rx, lift01) {
    x.save();
    x.translate(cx, cy);
    var k = 1 - 0.22 * lift01;
    x.scale(1.2 * k, 0.34 * k);
    var r = rx * px;
    var sh = x.createRadialGradient(0, 0, 0, 0, 0, r);
    sh.addColorStop(0, "rgba(0,0,0," + (0.5 - 0.18 * lift01).toFixed(3) + ")");
    sh.addColorStop(0.55, "rgba(0,0,0," + (0.2 - 0.07 * lift01).toFixed(3) + ")");
    sh.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = sh;
    x.beginPath(); x.arc(0, 0, r, 0, Math.PI * 2); x.fill();
    x.restore();
  }
  /* t515u: UA loop frame — pin stands still; halo breathes, gem glows, a star glint twinkles */
  var UA_HALO = null, SPARK = null, GLOWB = null, SHADOWB = null;
  function radialSprite(r, stops) {
    var c = document.createElement("canvas"); c.width = c.height = Math.max(2, Math.ceil(r * 2));
    var x = c.getContext("2d"), g = x.createRadialGradient(r, r, 0, r, r, r), i;
    for (i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], stops[i][1]);
    x.fillStyle = g; x.fillRect(0, 0, c.width, c.height); return c;
  }
  function sprites(px) {
    UA_HALO = radialSprite(32 * px, [[0, "rgba(150,255,235,0.95)"], [0.5, "rgba(80,240,205,0.6)"], [0.72, "rgba(40,210,180,0.26)"], [1, "rgba(20,160,140,0)"]]);
    SPARK = (function () {
      var r = 8 * px, c = radialSprite(r, [[0, "rgba(255,255,255,1)"], [0.22, "rgba(200,255,220,0.85)"], [0.55, "rgba(90,240,150,0.25)"], [1, "rgba(60,220,120,0)"]]);
      var x = c.getContext("2d"); x.globalCompositeOperation = "lighter"; x.strokeStyle = "rgba(235,255,240,0.9)"; x.lineCap = "round";
      x.lineWidth = 0.55 * px; x.beginPath(); x.moveTo(r, r * 0.12); x.lineTo(r, r * 1.88); x.moveTo(r * 0.12, r); x.lineTo(r * 1.88, r); x.stroke();
      return c;
    })();
    GLOWB = radialSprite(24 * px, [[0, "rgba(140,255,180,0.55)"], [0.4, "rgba(60,220,120,0.22)"], [1, "rgba(30,180,90,0)"]]);
    SHADOWB = radialSprite(24 * px, [[0, "rgba(0,0,0,0.5)"], [0.55, "rgba(0,0,0,0.2)"], [1, "rgba(0,0,0,0)"]]);
  }
  function composeUa(x, w, h, px, base, k) {
    var u = k / UA_FR;
    var p = 0.5 + 0.5 * Math.sin(u * Math.PI * 2);
    var ty = tipY(h), unit = h / (VIEW.yhi - VIEW.ylo);
    var bcx = w * 0.5, bcy = ty - 0.70 * Math.cos(0.26) * unit, br = 0.2 * unit;
    x.clearRect(0, 0, w, h);
    groundShadow(x, w * 0.5, ty, px, 6.5, 0);
    var hr = Math.min(w * 0.5, br * (1.5 + 0.35 * p));
    x.globalAlpha = 0.45 + 0.55 * p;
    x.drawImage(UA_HALO, bcx - hr, bcy - hr, hr * 2, hr * 2);
    x.globalAlpha = 1;
    x.drawImage(base, 0, 0);
    // inner glow breathing on the gem only
    x.save();
    x.globalCompositeOperation = "source-atop";
    var g = x.createRadialGradient(bcx, bcy, 0, bcx, bcy, br * 1.05);
    g.addColorStop(0, "rgba(150,255,230," + (0.10 + 0.22 * p).toFixed(3) + ")");
    g.addColorStop(0.7, "rgba(90,240,200," + (0.06 + 0.12 * p).toFixed(3) + ")");
    g.addColorStop(1, "rgba(60,220,180,0)");
    x.fillStyle = g; x.fillRect(bcx - br * 1.1, bcy - br * 1.1, br * 2.2, br * 2.2);
    x.restore();
    // twinkle: a short star glint on the highlight once per loop
    var tw = (u - 0.60) / 0.16;
    if (tw > 0 && tw < 1) {
      var a = Math.sin(tw * Math.PI), sz = br * (0.55 + 0.75 * a);
      x.save(); x.globalCompositeOperation = "lighter"; x.globalAlpha = a;
      x.drawImage(SPARK, bcx - br * 0.38 - sz, bcy - br * 0.42 - sz, sz * 2, sz * 2);
      x.restore();
    }
  }
  function prerender3D() {
    var wb = render3D(0, W_FR, W_CSS, W_H, dpr);
    freeGL();
    if (!SPARK) sprites(dpr);
    return { world: wb, ua: [] };
  }

  /* t540u: green UA dot (world-pin family) + flares (rings expand & fade, glints drift out & fade) */
  function composePink(x, w, h, px, k, still) {
    var u = k / UP_FR, cx = w * 0.5, cy = h * 0.5, dr = UP_DOT * px, j, ur, rx, al;
    x.clearRect(0, 0, w, h);
    if (!still) {
      x.globalCompositeOperation = "lighter";
      var gp = 0.5 + 0.5 * Math.sin(u * Math.PI * 4);
      x.globalAlpha = 0.18 + 0.12 * gp;
      x.drawImage(GLOWP, cx - dr * 2.4, cy - dr * 2.4, dr * 4.8, dr * 4.8);
      x.strokeStyle = "rgb(130,255,175)";
      for (j = 0; j < RINGS; j++) {
        ur = (u * 2 + j / RINGS) % 1;
        rx = dr + 13.5 * px * (1 - (1 - ur) * (1 - ur));
        al = 0.42 * (1 - ur) * (1 - ur);
        x.globalAlpha = al; x.lineWidth = (0.35 + 1.1 * (1 - ur)) * px;
        x.beginPath(); x.ellipse(cx, cy + 1.2 * px, rx, rx * 0.55, 0, 0, Math.PI * 2); x.stroke();
      }
      x.globalAlpha = 1; x.globalCompositeOperation = "source-over";
    }
    // green circle, same family as the world teardrops
    x.beginPath(); x.arc(cx, cy, dr, 0, Math.PI * 2);
    var fg = x.createRadialGradient(cx - dr * 0.35, cy - dr * 0.4, dr * 0.1, cx, cy, dr);
    fg.addColorStop(0, "#78d282"); fg.addColorStop(0.55, "#22c55e"); fg.addColorStop(1, "#18602c");
    x.globalAlpha = 0.95; x.fillStyle = fg; x.fill();
    x.lineWidth = 1 * px; x.strokeStyle = "#0a2816"; x.stroke();
    x.globalAlpha = 1;
    if (still) return;
    x.globalCompositeOperation = "lighter";
    for (j = 0; j < SPARKS; j++) {
      var cyc = u * 4 + j / SPARKS, ci = Math.floor(cyc), us = cyc - ci;
      var ang = hash01(ci * 7 + j * 3 + 0.37) * Math.PI * 2, d = dr + 12 * px * us;
      var a = Math.sin(Math.PI * Math.min(1, us * 1.6)) * (1 - us), sz = (1.4 + 2.2 * (1 - us)) * px;
      if (a <= 0.01) continue;
      x.globalAlpha = a * 0.55;
      x.drawImage(SPARKP, cx + Math.cos(ang) * d - sz, cy + 1.2 * px + Math.sin(ang) * d * 0.55 - us * 3 * px - sz, sz * 2, sz * 2);
    }
    x.globalAlpha = 1; x.globalCompositeOperation = "source-over";
  }
  function buildPink() {
    var px = UP_PX, r = 8 * px;
    SPARKP = radialSprite(r, [[0, "rgba(245,255,248,0.9)"], [0.22, "rgba(180,255,210,0.65)"], [0.55, "rgba(70,220,130,0.2)"], [1, "rgba(40,160,90,0)"]]);
    (function () { var x = SPARKP.getContext("2d"); x.globalCompositeOperation = "lighter"; x.strokeStyle = "rgba(220,255,230,0.6)"; x.lineCap = "round";
      x.lineWidth = 0.55 * px; x.beginPath(); x.moveTo(r, r * 0.12); x.lineTo(r, r * 1.88); x.moveTo(r * 0.12, r); x.lineTo(r * 1.88, r); x.stroke(); })();
    GLOWP = radialSprite(24 * px, [[0, "rgba(80,230,140,0.45)"], [0.45, "rgba(34,180,80,0.16)"], [1, "rgba(16,100,50,0)"]]);
    var out = [], k, s;
    for (k = 0; k < UP_FR; k++) { s = makeCanvas(UP_CSS, UP_CSS, px); composePink(s.x, s.w, s.h, px, k, false); out.push(s.x.getImageData(0, 0, s.w, s.h)); }
    s = makeCanvas(UP_CSS, UP_CSS, px); composePink(s.x, s.w, s.h, px, 0, true); uaStatic = s.x.getImageData(0, 0, s.w, s.h);
    uaFrames = out;
    uaSize = { w: s.w, h: s.h };
  }
  function prerender() {
    prerenderPins();
    try { buildPink(); } catch (e) { try { console.warn("ewpins pink", e); } catch (e2) {} }
  }
  function prerenderPins() {
    dpr = Math.max(2, Math.min(3, (typeof window !== "undefined" && window.devicePixelRatio) || 2));
    try {
      var r3 = prerender3D();
      worldFrames = r3.world; uaFrames = r3.ua;
      homeFrames = [];
      for (var hi = 0; hi < BOB_N; hi++) { var hs = makeCanvas(H_CSS, H_H, dpr); drawHome(hs.x, hs.w, hs.h, dpr, springBob(hi / BOB_N)); homeFrames.push(hs.c); }
      uaSize = { w: Math.round(U_CSS * dpr), h: Math.round(U_H * dpr) };
      GL3D = true;
      try { root.__ewPins3D = true; } catch (e) {}
      return;
    } catch (e3) { GL3D = false; freeGL(); try { console.warn("ewpins 3D fallback", e3); } catch (e) {} }
    prerender2D();
  }
  function prerender2D() {
    dpr = Math.max(2, Math.min(3, (typeof window !== "undefined" && window.devicePixelRatio) || 2));
    sprites(dpr);
    worldFrames = [];
    uaFrames = [];
    homeFrames = [];
    var i, s, bob;
    for (i = 0; i < ROT_N; i++) {
      s = makeCanvas(W_CSS, W_H, dpr);
      drawWorld(s.x, s.w, s.h, dpr, (i / ROT_N) * Math.PI * 2, 0);
      worldFrames.push(s.c);
    }
    for (i = 0; i < BOB_N; i++) {
      bob = springBob(i / BOB_N);
      var u = i / BOB_N;
      var mot = { leanX: 0, leanY: 0, pulse: 1 + 0.03 * Math.sin(u * Math.PI * 2), driftX: 0 };
      s = makeCanvas(U_CSS, U_H, dpr);
      drawUa(s.x, s.w, s.h, dpr, 0, mot);
      uaFrames.push(s.x.getImageData(0, 0, s.w, s.h));
      s = makeCanvas(H_CSS, H_H, dpr);
      drawHome(s.x, s.w, s.h, dpr, bob);
      homeFrames.push(s.c);
    }
    uaSize = { w: Math.round(U_CSS * dpr), h: Math.round(U_H * dpr) };
  }

  function frameAt(arr, t, period, phase01) {
    var u = (t / period + (phase01 || 0)) % 1;
    if (u < 0) u += 1;
    return arr[Math.floor(u * arr.length) % arr.length];
  }

  function bindCanvas(cv, cssW, cssH) {
    cv.width = Math.round(cssW * dpr);
    cv.height = Math.round(cssH * dpr);
    cv.style.width = cssW + "px";
    cv.style.height = cssH + "px";
    var ctx = cv.getContext("2d");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    return ctx;
  }

  /* t515u: world pin = steady spin on own axis + ground flares (rings + glints) that expand and fade */
  function worldTipCss() { return GL3D ? tipY(W_H) : W_H - 1.5; }
  function hash01(n) { var v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }
  function worldPinScale(cv) {
    /* t604u: kickCanvas sets an inline transform, which used to wipe CSS scale(var(--ewps)). Compose both. */
    var s = 1, gm, v, st;
    try {
      gm = cv && cv.closest ? cv.closest(".gm") : (cv && cv.parentElement);
      if (gm && !gm.classList.contains("gm-home")) {
        v = gm.style.getPropertyValue("--ewps");
        if (!v) {
          st = typeof getComputedStyle === "function" ? getComputedStyle(gm) : null;
          v = st ? st.getPropertyValue("--ewps") : "";
        }
        if (v) s = parseFloat(v);
        if (!(s > 0)) s = 1;
        if (gm.classList.contains("gm-small")) s *= 0.7;
        if (gm.classList.contains("gm-sel")) s *= 1.28;
      }
    } catch (e) {}
    return s;
  }
  function kickCanvas(cv) {
    /* iOS Safari often keeps a stale bitmap of a canvas inside a transformed MapLibre marker (esp. with CSS filter). */
    if (!cv) return;
    var on = cv._ewk;
    cv._ewk = !on;
    var s = worldPinScale(cv);
    cv.style.transform = "translateZ(" + (on ? "0" : "0.01px") + ") scale(" + s + ")";
  }
  function drawWorldTo(ctx, cv, phase, t, frozen) {
    var W = cv.width, H = cv.height, px = W / WC_W;
    var top = WC_PT * px;
    var tx = W * 0.5, ty = top + worldTipCss() * px, ox = (WC_W - W_CSS) * 0.5 * px;
    var n = worldFrames.length, f = frozen ? 0 : ((t / SPIN_MS + phase) % 1) * n;
    var fi = Math.floor(f) % n, fr = f - Math.floor(f), j, u, rx, al;
    var pulse = frozen ? 1 : (1 + 0.11 * Math.sin((t / 1800 + phase * 0.73) * Math.PI * 2));
    var bob = frozen ? 0 : Math.sin((t / BOB_MS + phase * 1.37) * Math.PI * 2) * 2.5 * px;
    var yaw = (t / SPIN_MS + phase) * Math.PI * 2;
    ctx.clearRect(0, 0, W, H);
    var sw = 9.5 * px * 1.2, sh = 9.5 * px * 0.34;
    ctx.drawImage(SHADOWB, tx - sw, ty - sh, sw * 2, sh * 2);
    var ra = worldRingAmt; if (!(ra > 0)) ra = 0; if (ra > 1) ra = 1;
    if (!frozen && ra > 0.02) {
      ctx.globalCompositeOperation = "lighter";
      var gp = 0.5 + 0.5 * Math.sin((t / RING_MS + phase) * Math.PI * 2);
      ctx.globalAlpha = (0.7 + 0.28 * gp) * ra;
      ctx.drawImage(GLOWB, tx - 8 * px, ty - 3 * px, 16 * px, 6 * px);
      ctx.strokeStyle = "rgb(170,255,210)";
      for (j = 0; j < RINGS; j++) { // back halves (behind the pin)
        u = (t / RING_MS + phase + j / RINGS) % 1; rx = (1.2 + 9 * (1 - (1 - u) * (1 - u))) * px * (0.55 + 0.45 * ra); al = 0.50 * (1 - u) * (1 - u) * ra;
        ctx.globalAlpha = al * 0.8; ctx.lineWidth = (0.35 + 0.9 * (1 - u)) * px * (0.65 + 0.35 * ra);
        ctx.beginPath(); ctx.ellipse(tx, ty, rx, rx * 0.32, 0, Math.PI, Math.PI * 2); ctx.stroke();
      }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
    }
    ctx.save();
    ctx.translate(tx, ty);
    ctx.translate(0, -bob);
    ctx.scale(pulse, pulse);
    ctx.translate(-tx, -ty);
    ctx.drawImage(worldFrames[fi], ox, top);
    if (!frozen && fr > 0.02) { ctx.globalAlpha = fr; ctx.drawImage(worldFrames[(fi + 1) % n], ox, top); ctx.globalAlpha = 1; }
    if (!frozen) {
      /* highlight sweep that travels with the spin, so rotation reads even at a small size */
      var hx = tx + Math.sin(yaw) * 7 * px, hy = ty - bob - 22 * px * pulse;
      var hg = ctx.createRadialGradient(hx, hy, 0, hx, hy, 11 * px);
      hg.addColorStop(0, "rgba(255,255,255,0.55)");
      hg.addColorStop(0.35, "rgba(210,255,230,0.18)");
      hg.addColorStop(1, "rgba(255,255,255,0)");
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = hg;
      ctx.beginPath(); ctx.ellipse(hx, hy, 9 * px, 7 * px, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = "source-over";
    }
    ctx.restore();
    if (frozen) { kickCanvas(cv); return; }
    ctx.globalCompositeOperation = "lighter";
    if (ra > 0.02) {
    for (j = 0; j < RINGS; j++) { // front halves
      u = (t / RING_MS + phase + j / RINGS) % 1; rx = (1.2 + 9 * (1 - (1 - u) * (1 - u))) * px * (0.55 + 0.45 * ra); al = 0.50 * (1 - u) * (1 - u) * ra;
      ctx.globalAlpha = al; ctx.lineWidth = (0.35 + 0.9 * (1 - u)) * px * (0.65 + 0.35 * ra);
      ctx.beginPath(); ctx.ellipse(tx, ty, rx, rx * 0.32, 0, 0, Math.PI); ctx.stroke();
    }
    for (j = 0; j < SPARKS; j++) { // small glints drifting out from the base and fading
      var per = SPARK_MS * (0.8 + 0.4 * hash01(j + phase * 13));
      var cyc = t / per + phase * 3 + j / SPARKS, ci = Math.floor(cyc); u = cyc - ci;
      var ang = hash01(ci * 7 + j * 3 + phase * 91) * Math.PI * 2, d = (3 + 13 * u) * px;
      var a = Math.sin(Math.PI * Math.min(1, u * 1.6)) * (1 - u) * ra, sz = (1.6 + 2.4 * (1 - u)) * px;
      if (a <= 0.01) continue;
      ctx.globalAlpha = a;
      ctx.drawImage(SPARK, tx + Math.cos(ang) * d - sz, ty + Math.sin(ang) * d * 0.3 - u * 3 * px - sz, sz * 2, sz * 2);
    }
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
    kickCanvas(cv);
  }
  function homeBobAt(t, phase, frozen) {
    if (frozen || !homeFrames.length) return 0;
    var u = (t / HOME_BOB_MS + (phase || 0)) % 1;
    if (u < 0) u += 1;
    var idx = Math.floor(u * homeFrames.length) % homeFrames.length;
    return springBob(idx / BOB_N);
  }
  function syncHomeBadge(t, frozen) {
    if (!homePin || !homePin.badge) return;
    var bob = homeBobAt(t, homePin.phase, frozen);
    homePin.badge.style.transform = "translateX(-50%) translateY(" + (-bob * 1.3).toFixed(2) + "px)";
  }
  function drawHomeTo(ctx, cv, phase, t, frozen) {
    var src = frozen ? homeFrames[0] : frameAt(homeFrames, t, HOME_BOB_MS, phase);
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.drawImage(src, 0, 0);
    syncHomeBadge(t, frozen);
  }

  function spaceHidden() {
    try {
      var w = root;
      if (w.__spaceMode && w.__spaceMode !== "map") return true;
      var sp = w.__space && w.__space.active && w.__space.active();
      if (sp) return true;
    } catch (e) {}
    return false;
  }

  function uaInView(map) {
    if (!map) return false;
    try {
      if (map.getZoom() < 3) return false;
      var b = map.getBounds();
      if (b.getEast() < UA_BB[0][0] || b.getWest() > UA_BB[1][0] || b.getNorth() < UA_BB[0][1] || b.getSouth() > UA_BB[1][1]) return false;
      return true;
    } catch (e) { return false; }
  }

  function updateUaImages(t, frozen) {
    if (!mapRef || !uaReady) return;
    var i, fr, name;
    for (i = 0; i < PHASES; i++) {
      if (frozen) fr = uaStatic || uaFrames[0];
      else fr = frameAt(uaFrames, t, UP_LOOP_MS, i / PHASES);
      name = "ew-ua-" + i;
      try { mapRef.updateImage(name, fr); } catch (e) {}
    }
  }

  function tick(ts) {
    raf = requestAnimationFrame(tick);
    if (ts - lastTick < 16) return; // 60fps cap
    lastTick = ts;
    if (!t0) t0 = ts;
    var t = ts - t0;
    var hidden = false;
    try { hidden = !!document.hidden; } catch (e) {}
    var freeze = reduced || hidden || !visitOn || spaceHidden();
    if (freeze && staticDrawn) return;
    // HTML pins
    var i, p;
    for (i = worldPins.length - 1; i >= 0; i--) {
      if (!worldPins[i].cv.isConnected) worldPins.splice(i, 1);
    }
    for (i = 0; i < worldPins.length; i++) {
      p = worldPins[i];
      if (p.cv.closest && p.cv.closest(".visit-off")) continue;
      drawWorldTo(p.ctx, p.cv, p.phase, t, freeze);
    }
    if (homePin && homePin.cv.isConnected) {
      if (!(homePin.cv.closest && homePin.cv.closest(".visit-off")))
        drawHomeTo(homePin.ctx, homePin.cv, homePin.phase, t, freeze);
    }
    // UA sprites: 30fps is enough; skip if off-screen
    if (uaReady && visitOn && !spaceHidden() && (frozenNeed(freeze) || (ts / 33 | 0) !== ((ts - (ts - lastTick)) / 33 | 0) || true)) {
      if (!freeze && uaInView(mapRef)) updateUaImages(t, false);
      else if (freeze && !staticDrawn) updateUaImages(t, true);
    }
    staticDrawn = freeze;
  }
  function frozenNeed(f) { return f; }

  function startLoop() {
    if (raf) return;
    lastTick = 0;
    staticDrawn = false;
    raf = requestAnimationFrame(tick);
  }
  function stopLoop() {
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
  }

  function bindWorld(cv, phase) {
    if (!worldFrames.length) prerender();
    var tipC = worldTipCss();
    var ctx = bindCanvas(cv, WC_W, Math.ceil(WC_PT + tipC + WC_PB));
    cv.style.left = (-WC_W / 2) + "px";
    cv.style.top = (-(WC_PT + tipC)).toFixed(2) + "px";
    cv.style.transformOrigin = (WC_W / 2) + "px " + (WC_PT + tipC).toFixed(2) + "px";
    cv.style.filter = "none";
    var rec = { cv: cv, ctx: ctx, phase: phase || Math.random(), last: -1 };
    worldPins.push(rec);
    drawWorldTo(ctx, cv, rec.phase, 0, reduced);
    startLoop();
    return rec;
  }
  function bindHome(cv) {
    if (!homeFrames.length) prerender();
    var ctx = bindCanvas(cv, H_CSS, H_H);
    var badge = null;
    try { badge = cv.parentNode && cv.parentNode.querySelector(".gm-badge"); } catch (e) {}
    homePin = { cv: cv, ctx: ctx, phase: Math.random() * 0.8, badge: badge };
    drawHomeTo(ctx, cv, homePin.phase, 0, reduced);
    startLoop();
    return homePin;
  }

  function addUaImages(map) {
    var i, fr, name;
    if (!uaFrames.length) prerender();
    for (i = 0; i < PHASES; i++) {
      name = "ew-ua-" + i;
      fr = uaStatic || uaFrames[0];
      try {
        if (map.hasImage && map.hasImage(name)) { try { map.removeImage(name); } catch (e0) {} }
        map.addImage(name, fr, { pixelRatio: UP_PX });
      } catch (e) {
        try { map.addImage(name, fr, { pixelRatio: UP_PX }); } catch (e2) {}
      }
    }
    uaReady = true;
  }

  var UA_ICON_SIZE = ["interpolate", ["linear"], ["zoom"], 3, 0.5, 5, 0.62, 7, 0.8, 11, 1.1];
  function installLayer(map) {
    if (!map) return;
    mapRef = map;
    addUaImages(map);
    try { if (map.getLayer && map.getLayer("uav-dot")) map.setLayoutProperty("uav-dot", "visibility", "none"); } catch (e) {}
    try { if (map.getLayer && map.getLayer("uav-dot")) { map.setPaintProperty("uav-dot", "circle-opacity", 0); map.setPaintProperty("uav-dot", "circle-stroke-opacity", 0); } } catch (e) {}
    if (map.getLayer && map.getLayer("uav-pin")) {
      try { map.setLayoutProperty("uav-pin", "icon-anchor", "center"); map.setLayoutProperty("uav-pin", "icon-size", UA_ICON_SIZE); } catch (e) {}
    } else {
      var expr = ["concat", "ew-ua-", ["to-string", ["%", ["to-number", ["slice", ["get", "id"], -1, ["length", ["get", "id"]]]], PHASES]]];
      // fallback phase: hash of id length + first char code isn't in expressions easily.
      // Use property `a` already on features (0..2π) → 0..7
      expr = ["concat", "ew-ua-", ["to-string", ["%", ["floor", ["*", ["/", ["+", ["get", "a"], 6.283], 6.283], PHASES]], PHASES]]];
      try {
        map.addLayer({
          id: "uav-pin",
          type: "symbol",
          source: "uav",
          minzoom: 3,
          filter: ["!=", ["get", "id"], HOME_ID],
          layout: {
            "icon-image": expr,
            "icon-anchor": "center",
            "icon-size": UA_ICON_SIZE,
            "icon-allow-overlap": true,
            "icon-ignore-placement": true,
            "icon-padding": 0,
            "icon-optional": false,
            visibility: visitOn ? "visible" : "none"
          },
          paint: {
            "icon-opacity": ["interpolate", ["linear"], ["zoom"], 3, 0, 3.5, 1]
          }
        }, map.getLayer("uav-sel") ? "uav-sel" : undefined);
      } catch (e) { console.warn("uav-pin", e); }
    }
    // selection halo: mint, matching the green UA circles (t540u)
    try {
      if (map.getLayer("uav-sel")) {
        map.setPaintProperty("uav-sel", "circle-color", "rgba(130,255,175,0.18)");
        map.setPaintProperty("uav-sel", "circle-stroke-color", "#4ade80");
      }
    } catch (e) {}
    hookVisitFade(map);
    startLoop();
    installed = true;
  }

  var lastFade = -1, fadeHooked = false, lastPinScale = -1, lastRingAmt = -1, worldRingAmt = 1;
  function viewWidthPx(map) {
    try {
      var c = map && map.getContainer && map.getContainer();
      var wrap = c && c.closest && c.closest(".globe-wrap");
      var w = 0, n;
      if (c && c.clientWidth) w = c.clientWidth;
      if (wrap && wrap.clientWidth && (w === 0 || wrap.clientWidth < w)) w = wrap.clientWidth;
      n = (typeof window !== "undefined" && window.innerWidth) || 0;
      if (n && (w === 0 || n < w)) w = n;
      return w || 390;
    } catch (e) { return 390; }
  }
  function destLngLat(lng, lat, bearingDeg) {
    var lat1 = lat * Math.PI / 180, lon1 = lng * Math.PI / 180, th = bearingDeg * Math.PI / 180;
    var lat2 = Math.asin(Math.cos(lat1) * Math.cos(th));
    var lon2 = lon1 + Math.atan2(Math.sin(th) * Math.cos(lat1), -Math.sin(lat1) * Math.sin(lat2));
    return { lng: lon2 * 180 / Math.PI, lat: Math.max(-89.9, Math.min(89.9, lat2 * 180 / Math.PI)) };
  }
  function earthDiameterPx(map) {
    try {
      var c = map && map.getCenter && map.getCenter();
      if (c && map.project) {
        var p0 = map.project(c), i, p, d, best = 0, bears = [0, 45, 90, 135, 180, 225, 270, 315];
        for (i = 0; i < bears.length; i++) {
          p = map.project(destLngLat(c.lng, c.lat, bears[i]));
          d = 2 * Math.hypot(p.x - p0.x, p.y - p0.y);
          if (d > best && isFinite(d)) best = d;
        }
        if (best > 8) return best;
      }
    } catch (e) {}
    try {
      var tr = map.transform, world = 0, cssW, canvas;
      if (tr && tr.worldSize) world = tr.worldSize;
      else {
        var z = map.getZoom(), ts = 512;
        try { if (tr && tr.tileSize) ts = tr.tileSize; } catch (e2) {}
        world = ts * Math.pow(2, z);
      }
      cssW = (map.getContainer && map.getContainer() && map.getContainer().clientWidth) || 0;
      canvas = map.getCanvas && map.getCanvas();
      if (world && canvas && canvas.width && cssW && canvas.width > cssW * 1.25)
        world = world * (cssW / canvas.width);
      if (world) return world / Math.PI;
    } catch (e3) {}
    return 1e9;
  }
  function pinScaleOf(z) {
    /* t648u: t604u curve +30% — ~0.42 at globe, 0.52 at z=2, 1.30 at z>=5. */
    if (!(z > 0) && z !== 0) return 1;
    if (z >= 5) return 1.30;
    if (z <= 1.5) return 0.416;
    if (z <= 2) return 0.416 + 0.104 * (z - 1.5) / 0.5;
    return 0.52 + 0.78 * (z - 2) / 3;
  }
  function ringAmtOf(z) {
    if (!(z > 0) && z !== 0) return 1;
    if (z >= 4) return 1;
    if (z <= 1.6) return 0;
    return (z - 1.6) / 2.4;
  }
  function visitFadeOf(map) {
    if (!map) return 1;
    try {
      var w = viewWidthPx(map), d = earthDiameterPx(map);
      if (!d || !w || d > 1e8) return 1;
      var q = d / w, a = 0.76, b = 0.88;
      if (q <= a) return 0;
      if (q >= b) return 1;
      return (q - a) / (b - a);
    } catch (e) { return 1; }
  }
  function applyVisitFade(map) {
    if (!map) return 1;
    var f = visitFadeOf(map);
    var z = 0, ps = 1, ra = 1, dirty;
    try { z = map.getZoom(); } catch (e0) {}
    ps = pinScaleOf(z);
    ra = ringAmtOf(z);
    dirty = lastFade < 0 || Math.abs(f - lastFade) >= 0.008 || Math.abs(ps - lastPinScale) >= 0.0005 || Math.abs(ra - lastRingAmt) >= 0.02;
    if (!dirty) return f;
    lastFade = f;
    lastPinScale = ps;
    lastRingAmt = ra;
    worldRingAmt = ra;
    try {
      var el = map.getContainer();
      var applyTo = function (node) {
        if (!node || !node.style) return;
        node.style.setProperty("--ewvf", f.toFixed(3));
        node.style.setProperty("--ewps", ps.toFixed(3));
        node.style.setProperty("--ewring", ra.toFixed(3));
        if (f <= 0.001) node.classList.add("ew-visit-far");
        else node.classList.remove("ew-visit-far");
        if (ra <= 0.04) node.classList.add("gm-rings-off");
        else node.classList.remove("gm-rings-off");
      };
      applyTo(el);
      applyTo(el.closest ? el.closest(".globe-wrap") : el.parentNode);
    } catch (e) {}
    try {
      if (typeof window !== "undefined" && typeof window.__ewSyncPins === "function") window.__ewSyncPins();
    } catch (eS) {}
    try {
      if (map.getLayer && map.getLayer("uav-pin")) {
        map.setPaintProperty("uav-pin", "icon-opacity", ["*", f, ["interpolate", ["linear"], ["zoom"], 3, 0, 3.5, 1]]);
      }
      if (map.getLayer && map.getLayer("uav-sel")) {
        map.setPaintProperty("uav-sel", "circle-opacity", f);
        map.setPaintProperty("uav-sel", "circle-stroke-opacity", f);
      }
    } catch (e2) {}
    return f;
  }
  function hookVisitFade(map) {
    if (!map || fadeHooked) { applyVisitFade(map); return; }
    fadeHooked = true;
    var bump = function () { applyVisitFade(map); };
    try { map.on("render", bump); } catch (e) {}
    try { map.on("resize", bump); } catch (e2) {}
    try { map.on("move", bump); } catch (e3) {}
    try { map.on("zoom", bump); } catch (e4) {}
    bump();
  }

  function setVisit(on) {
    visitOn = !!on;
    staticDrawn = false;
    if (mapRef) {
      try { if (mapRef.getLayer("uav-pin")) mapRef.setLayoutProperty("uav-pin", "visibility", visitOn ? "visible" : "none"); } catch (e) {}
      try { if (mapRef.getLayer("uav-dot")) mapRef.setLayoutProperty("uav-dot", "visibility", "none"); } catch (e) {}
    }
    if (visitOn) startLoop();
  }

  function pickUa(map, point, radius) {
    if (!map || !visitOn) return null;
    var rr = radius || 18;
    try {
      var pp = point;
      var hits = map.queryRenderedFeatures([[pp.x - rr, pp.y - rr], [pp.x + rr, pp.y + rr]], { layers: ["uav-pin"] });
      if (!hits || !hits.length) return null;
      var best = null, bd = 1e9, i, g, q, dd;
      for (i = 0; i < hits.length; i++) {
        g = hits[i];
        q = map.project(g.geometry.coordinates);
        dd = Math.hypot(q.x - pp.x, q.y - pp.y);
        // icon is above the point (anchor bottom), so a click on the ball is a bit above the coord
        if (dd < bd) { bd = dd; best = g; }
      }
      return best;
    } catch (e) { return null; }
  }

  function setReduced(on) {
    reduced = !!on;
    staticDrawn = false;
  }

  function init() {
    reduced = nowPrefersReduced();
    try {
      if (window.matchMedia) {
        var mq = window.matchMedia("(prefers-reduced-motion: reduce)");
        var fn = function () { setReduced(mq.matches); };
        if (mq.addEventListener) mq.addEventListener("change", fn);
        else if (mq.addListener) mq.addListener(fn);
      }
    } catch (e) {}
    prerender();
  }

  // sizes for CSS / declutter
  var SIZES = { world: { w: W_CSS, h: W_H }, ua: { w: UP_CSS, h: UP_CSS }, home: { w: H_CSS, h: H_H } };

  function viewStatePublic() {
    try { return root.__ewPins.viewState(); } catch (e) { return null; }
  }
  try { root.__ewView = viewStatePublic; } catch (eV) {}
  root.__ewPins = {
    init: init,
    prerender: prerender,
    bindWorld: bindWorld,
    bindHome: bindHome,
    install: installLayer,
    setVisit: setVisit,
    pickUa: pickUa,
    sizes: SIZES,
    HOME_ID: HOME_ID,
    applyFade: applyVisitFade,
    visitFade: visitFadeOf,
    earthDiameter: earthDiameterPx,
    viewWidth: viewWidthPx,
    pinScale: pinScaleOf,
    ringAmt: ringAmtOf,
    viewState: function () {
      var z = 0, d = 0, w = 0;
      try { if (mapRef) z = mapRef.getZoom(); } catch (e) {}
      try { d = earthDiameterPx(mapRef); w = viewWidthPx(mapRef); } catch (e2) {}
      return { z: z, d: d, w: w, q: w ? d / w : 0, fade: visitFadeOf(mapRef), scale: pinScaleOf(z), ring: ringAmtOf(z) };
    },
    drawWorld: drawWorld,
    drawUa: drawUa,
    drawHome: drawHome,
    _frames: function () { return { world: worldFrames, ua: uaFrames, gl: GL3D }; },
    _preview: function (host) {
      if (!worldFrames.length) init();
      host.innerHTML = "";
      function shot(label, draw, cssW, cssH, n, fnArg) {
        var row = document.createElement("div");
        row.style.cssText = "display:flex;gap:8px;align-items:flex-end;margin:12px 8px;flex-wrap:wrap;background:#1a2332;padding:12px;border-radius:10px";
        var t = document.createElement("div");
        t.textContent = label;
        t.style.cssText = "color:#fff;width:100%;font:600 13px sans-serif";
        row.appendChild(t);
        var i, s;
        for (i = 0; i < n; i++) {
          s = makeCanvas(cssW, cssH, dpr);
          s.c.style.width = cssW + "px";
          s.c.style.height = cssH + "px";
          fnArg(s, i, n);
          row.appendChild(s.c);
        }
        host.appendChild(row);
      }
      shot("WORLD yaw", drawWorld, W_CSS, W_H, 12, function (s, i, n) { drawWorld(s.x, s.w, s.h, dpr, (i / n) * Math.PI * 2, 0); });
      shot("UA bob", drawUa, U_CSS, U_H, 10, function (s, i, n) { drawUa(s.x, s.w, s.h, dpr, springBob(i / n)); });
      shot("HOME bob", drawHome, H_CSS, H_H, 10, function (s, i, n) { drawHome(s.x, s.w, s.h, dpr, springBob(i / n)); });
    }
  };
  try { if (document.readyState !== "loading") init(); else document.addEventListener("DOMContentLoaded", init); } catch (e) { init(); }
})(typeof window !== "undefined" ? window : self);
