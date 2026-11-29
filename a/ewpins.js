/* t429u–t479u: 3D visited-place pins. Fishing-float motion (bob + precessing wobble + pulse). UA emerald/teal; world lighter volumetric green. Home unchanged. */
(function (root) {
  "use strict";
  var UA_BB = [[22.13, 44.38], [40.23, 52.38]];
  var HOME_ID = "Q1874";
  var W_CSS = 36, W_H = 50;
  var U_CSS = 26, U_H = 40;
  var H_CSS = 36, H_H = 42;
  var ROT_N = 36;
  var BOB_N = 20;
  var PHASES = 8;
  var SPIN_MS = 7200;
  var BOB_MS = 2600;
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

    var r = 13.2 * px;
    var cy = tipY - 16.4 * px - lift;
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
    x.moveTo(cx - 6.2 * px, cy + r * 0.62);
    x.lineTo(cx, tipY);
    x.lineTo(cx + 6.2 * px, cy + r * 0.62);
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

    // disc + ring
    x.beginPath();
    x.arc(cx, cy, r, 0, Math.PI * 2);
    x.fillStyle = "#f8fafc";
    x.fill();
    // 3D green ring
    x.save();
    x.beginPath();
    x.arc(cx, cy, r, 0, Math.PI * 2);
    x.arc(cx, cy, r - 3.3 * px, 0, Math.PI * 2, true);
    var rg = x.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    rg.addColorStop(0, "#86efac");
    rg.addColorStop(0.25, "#22c55e");
    rg.addColorStop(0.55, "#16a34a");
    rg.addColorStop(0.85, "#146c36");
    rg.addColorStop(1, "#4ade80");
    x.fillStyle = rg;
    x.fill();
    x.restore();
    // inner lip
    x.beginPath();
    x.arc(cx, cy, r - 3.3 * px, 0, Math.PI * 2);
    x.strokeStyle = "rgba(255,255,255,0.7)";
    x.lineWidth = 0.7 * px;
    x.stroke();
    // outer edge
    x.beginPath();
    x.arc(cx, cy, r, 0, Math.PI * 2);
    x.strokeStyle = "rgba(8,40,16,0.45)";
    x.lineWidth = 0.7 * px;
    x.stroke();

    // green house icon
    var hs = 11.2 * px;
    x.save();
    x.translate(cx, cy + 0.6 * px);
    x.fillStyle = "#15803d";
    x.strokeStyle = "#15803d";
    x.lineWidth = 1.15 * px;
    x.lineJoin = "round";
    x.lineCap = "round";
    // roof
    x.beginPath();
    x.moveTo(-hs * 0.62, -hs * 0.05);
    x.lineTo(0, -hs * 0.62);
    x.lineTo(hs * 0.62, -hs * 0.05);
    x.stroke();
    // body
    x.beginPath();
    x.moveTo(-hs * 0.42, -hs * 0.02);
    x.lineTo(-hs * 0.42, hs * 0.48);
    x.lineTo(hs * 0.42, hs * 0.48);
    x.lineTo(hs * 0.42, -hs * 0.02);
    x.closePath();
    x.fill();
    // door (cut as white)
    x.fillStyle = "#f8fafc";
    x.fillRect(-hs * 0.12, hs * 0.14, hs * 0.24, hs * 0.34);
    x.restore();

    x.restore();
  }

  function prerender() {
    dpr = Math.max(2, Math.min(3, (typeof window !== "undefined" && window.devicePixelRatio) || 2));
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
      var u = i / BOB_N, az = u * Math.PI * 2 + 0.85;
      var mot = { leanX: Math.sin(az) * 0.15, leanY: Math.cos(az) * 0.065, pulse: 1 + 0.038 * Math.sin(u * Math.PI * 4), driftX: Math.sin(az) * 1.6 };
      s = makeCanvas(U_CSS, U_H, dpr);
      drawUa(s.x, s.w, s.h, dpr, bob, mot);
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

  function drawWorldTo(ctx, cv, phase, t, frozen) {
    var yawI = frozen ? 0 : Math.floor(((t / SPIN_MS + phase) % 1) * ROT_N + ROT_N) % ROT_N;
    var mot = frozen ? { bob: 0, leanX: 0, leanY: 0, pulse: 1, driftX: 0 } : floatMotion(t, phase);
    var bob = mot.bob;
    var src = worldFrames[yawI];
    ctx.clearRect(0, 0, cv.width, cv.height);
    // fishing-float: bob + precessing tilt + slight circular drift + pulse, tip stays put
    var sq = frozen ? 1 : (1 + bob * 0.045);
    var tw = cv.width, th = cv.height, px = tw / W_CSS;
    ctx.save();
    ctx.translate(tw * 0.5, th - 1);
    ctx.transform(1, mot.leanY, mot.leanX, 1, mot.driftX * px, 0);
    ctx.scale(mot.pulse, mot.pulse * sq);
    ctx.translate(-tw * 0.5, -(th - 1));
    ctx.drawImage(src, 0, 0);
    ctx.restore();
  }
  function drawHomeTo(ctx, cv, phase, t, frozen) {
    var src = frozen ? homeFrames[0] : frameAt(homeFrames, t, HOME_BOB_MS, phase);
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.drawImage(src, 0, 0);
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
      if (frozen) fr = uaFrames[0];
      else fr = frameAt(uaFrames, t, UA_BOB_MS, i / PHASES);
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
    for (i = 0; i < worldPins.length; i++) {
      p = worldPins[i];
      if (!p.cv.isConnected) continue;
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
    var ctx = bindCanvas(cv, W_CSS, W_H);
    var rec = { cv: cv, ctx: ctx, phase: phase || Math.random(), last: -1 };
    worldPins.push(rec);
    drawWorldTo(ctx, cv, rec.phase, 0, reduced);
    startLoop();
    return rec;
  }
  function bindHome(cv) {
    if (!homeFrames.length) prerender();
    var ctx = bindCanvas(cv, H_CSS, H_H);
    homePin = { cv: cv, ctx: ctx, phase: Math.random() * 0.8 };
    drawHomeTo(ctx, cv, homePin.phase, 0, reduced);
    startLoop();
    return homePin;
  }

  function addUaImages(map) {
    var i, fr, name;
    if (!uaFrames.length) prerender();
    for (i = 0; i < PHASES; i++) {
      name = "ew-ua-" + i;
      fr = uaFrames[0];
      try {
        if (map.hasImage && map.hasImage(name)) map.updateImage(name, fr);
        else map.addImage(name, fr, { pixelRatio: dpr });
      } catch (e) {
        try { map.addImage(name, fr, { pixelRatio: dpr }); } catch (e2) {}
      }
    }
    uaReady = true;
  }

  function installLayer(map) {
    if (!map) return;
    mapRef = map;
    addUaImages(map);
    try { if (map.getLayer && map.getLayer("uav-dot")) map.setLayoutProperty("uav-dot", "visibility", "none"); } catch (e) {}
    if (map.getLayer && map.getLayer("uav-pin")) {
      /* already */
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
            "icon-anchor": "bottom",
            "icon-size": ["interpolate", ["linear"], ["zoom"], 3, 0.55, 5, 0.78, 8, 1, 12, 1.05],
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
    // restyle selection halo to teal (UA pins)
    try {
      if (map.getLayer("uav-sel")) {
        map.setPaintProperty("uav-sel", "circle-color", "rgba(13,148,136,0.18)");
        map.setPaintProperty("uav-sel", "circle-stroke-color", "#2dd4bf");
      }
    } catch (e) {}
    startLoop();
    installed = true;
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
  var SIZES = { world: { w: W_CSS, h: W_H }, ua: { w: U_CSS, h: U_H }, home: { w: H_CSS, h: H_H } };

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
    drawWorld: drawWorld,
    drawUa: drawUa,
    drawHome: drawHome,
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
