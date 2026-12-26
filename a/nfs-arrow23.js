/* t776u: Need for Speed Underground 2 inspired floating 3D neon-blue directional navigation arrow.
 * Pure HiDPI Canvas2D 3D projected mesh (beveled extruded geometry, face normals, painter's sort,
 * layered electric-cyan neon bloom, subtle bob & sheen). Zero external dependencies, 60fps, zero RAF when idle. */
(function () {
  'use strict';
  if (window.__ewNfsArrow) return;

  var D2R = Math.PI / 180;
  var R2D = 180 / Math.PI;

  /* ---- geo & angle helpers ---- */
  function bearingDeg(a, b) {
    var la1 = a.lat * D2R, la2 = b.lat * D2R, dl = (b.lon - a.lon) * D2R;
    var y = Math.sin(dl) * Math.cos(la2);
    var x = Math.cos(la1) * Math.sin(la2) - Math.sin(la1) * Math.cos(la2) * Math.cos(dl);
    return (Math.atan2(y, x) * R2D + 360) % 360;
  }

  function havM(a, b) {
    var R = 6371000, dLa = (b.lat - a.lat) * D2R, dLo = (b.lon - a.lon) * D2R;
    var la1 = a.lat * D2R, la2 = b.lat * D2R;
    var s1 = Math.sin(dLa * 0.5), s2 = Math.sin(dLo * 0.5);
    var h = s1 * s1 + Math.cos(la1) * Math.cos(la2) * s2 * s2;
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
  }

  function shortestDelta(fromDeg, toDeg) {
    return ((toDeg - fromDeg) % 360 + 540) % 360 - 180;
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  /* ---- 3D NFS Underground 2 chunky stepped/beveled arrow mesh ----
   * Model coordinates (before yaw/pitch/roll):
   *   X: right (+), left (-)
   *   Y: up (+), down (-)        [extrusion thickness]
   *   Z: forward (+) toward tip, backward (-) toward tail
   *
   * Iconic NFSU2 proportions: wide, chunky stepped wings, bold rear shaft block,
   * thick extruded cobalt depth, beveled top deck, glowing electric-cyan rim & inner chevron.
   */
  /* t777u: elongated along the forward axis — shaft ~40% longer, sleeker extended tip (overall length +34%) */
  var OUTER_2D = [
    [ 0.00,  1.74], // 0: nose tip (extended, sleeker)
    [ 1.08,  0.14], // 1: right wingtip front
    [ 1.02, -0.14], // 2: right wingtip rear chamfer
    [ 0.50, -0.14], // 3: right wing inner notch
    [ 0.50, -1.35], // 4: right tail corner (shaft extended)
    [ 0.40, -1.45], // 5: right tail chamfer
    [-0.40, -1.45], // 6: left tail chamfer
    [-0.50, -1.35], // 7: left tail corner
    [-0.50, -0.14], // 8: left wing inner notch
    [-1.02, -0.14], // 9: left wingtip rear chamfer
    [-1.08,  0.14]  // 10: left wingtip front
  ];

  var INNER_2D = [
    [ 0.00,  1.44], // 0
    [ 0.86,  0.12], // 1
    [ 0.82, -0.04], // 2
    [ 0.38, -0.04], // 3
    [ 0.38, -1.24], // 4
    [ 0.30, -1.32], // 5
    [-0.30, -1.32], // 6
    [-0.38, -1.24], // 7
    [-0.38, -0.04], // 8
    [-0.82, -0.04], // 9
    [-0.86,  0.12]  // 10
  ];

  // Iconic NFSU2 top-deck glowing seams: shaft-to-head step + inner V-chevron
  var SEAM_LINES = [
    [[-0.39, 0.255, -0.05], [0.39, 0.255, -0.05]],
    [[-0.44, 0.258, 0.04], [0.00, 0.258, 1.14], [0.44, 0.258, 0.04]]
  ];

  var Y_TOP = 0.24;    // raised inner deck
  var Y_MID = 0.12;    // outer bevel shoulder
  var Y_BOT = -0.24;   // thick 3D extruded bottom

  function buildMesh() {
    var verts = [];
    var faces = [];
    var n = OUTER_2D.length;

    for (var i = 0; i < n; i++) verts.push([INNER_2D[i][0], Y_TOP, INNER_2D[i][1]]);
    for (var i = 0; i < n; i++) verts.push([OUTER_2D[i][0], Y_MID, OUTER_2D[i][1]]);
    for (var i = 0; i < n; i++) verts.push([OUTER_2D[i][0], Y_BOT, OUTER_2D[i][1]]);

    // Top deck (head + shaft) — CCW looking from +Y so normal points +Y
    faces.push({ idx: [0, 10, 9, 8, 3, 2, 1], kind: 'top-head' });
    faces.push({ idx: [3, 8, 7, 6, 5, 4], kind: 'top-shaft' });

    // Bottom face — normal points -Y
    faces.push({ idx: [2*n+0, 2*n+1, 2*n+2, 2*n+3, 2*n+8, 2*n+9, 2*n+10], kind: 'bottom' });
    faces.push({ idx: [2*n+3, 2*n+4, 2*n+5, 2*n+6, 2*n+7, 2*n+8], kind: 'bottom' });

    // Bevel quads (inner top -> outer mid) & extruded side walls (outer mid -> outer bottom)
    // Winding chosen so outward face normals point OUTWARD from the arrow body
    for (var i = 0; i < n; i++) {
      var j = (i + 1) % n;
      faces.push({ idx: [i, n + i, n + j, j], kind: 'bevel' });
      faces.push({ idx: [n + i, 2 * n + i, 2 * n + j, n + j], kind: 'side' });
    }

    return { verts: verts, faces: faces, n: n };
  }

  var MESH = buildMesh();

  /* ---- 3D transforms & lighting ----
   * Camera looks from above and behind at pitch elevation:
   *   +Z (nose tip at yaw=0) projects UPWARD on screen (forward into the road ahead)
   *   +X (yaw=+90) projects RIGHT on screen
   *   -X (yaw=-90) projects LEFT on screen
   *   -Z (yaw=180) projects DOWNWARD on screen (U-turn)
   */
  function rotatePt(p, sy, cy, sp, cp, sr, cr) {
    // 1) Yaw around Y: 0° = +Z (forward/up), +90° = +X (right), -90° = -X (left), 180° = -Z (down)
    var x1 = p[0] * cy + p[2] * sy;
    var y1 = p[1];
    var z1 = -p[0] * sy + p[2] * cy;

    // 2) Subtle banking roll around Z
    var x2 = x1 * cr - y1 * sr;
    var y2 = x1 * sr + y1 * cr;
    var z2 = z1;

    // 3) Elevated camera pitch: +Z maps to +Y (higher on screen) & +Z (deeper into screen)
    var x3 = x2;
    var y3 = y2 * cp + z2 * sp;
    var z3 = -y2 * sp + z2 * cp;

    return [x3, y3, z3];
  }

  function faceNormal(pts) {
    var a = pts[0], b = pts[1], c = pts[2];
    var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    var vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    var nx = uy * vz - uz * vy;
    var ny = uz * vx - ux * vz;
    var nz = ux * vy - uy * vx;
    var len = Math.hypot(nx, ny, nz) || 1;
    return [nx / len, ny / len, nz / len];
  }

  /* ---- DOM & Canvas ---- */
  var CW = 170, CH = 136; /* t777u: taller canvas for the elongated arrow */
  var hostEl = null, canvas = null, ctx = null, dpr = 1;
  var visible = false;
  var rafId = null;
  var lastTs = 0;

  var curYaw = 0;
  var targetYaw = 0;
  var curRoll = 0;
  var curZoomScale = 1;
  var curPitchDeg = 44;
  var mapBound = false;
  var turnDist = 9999;
  var overrideYaw = null;
  var overrideTurnDist = null;
  var layoutTick = 0;
  var cachedRect = { left: 0, top: 0, width: CW, height: CH };

  function ensureDom() {
    if (hostEl) return;
    var st = document.createElement('style');
    st.textContent =
      '.ew-nfs-arrow{position:fixed;z-index:54;pointer-events:none;display:none;will-change:transform,top,left;' +
      'transition:top 180ms ease-out,left 180ms ease-out,opacity 200ms ease-out;opacity:0}' +
      '.ew-nfs-arrow.on{display:block;opacity:1}' +
      '.ew-nfs-arrow canvas{display:block;width:' + CW + 'px;height:' + CH + 'px}' +
      'body:has(.sp-root) .ew-nfs-arrow{display:none!important}';
    document.head.appendChild(st);

    hostEl = document.createElement('div');
    hostEl.className = 'ew-nfs-arrow notr';
    hostEl.setAttribute('aria-hidden', 'true');

    canvas = document.createElement('canvas');
    hostEl.appendChild(canvas);
    document.body.appendChild(hostEl);
    resizeCanvas();
  }

  function resizeCanvas() {
    if (!canvas) return;
    dpr = Math.min(3, Math.max(1, window.devicePixelRatio || 1));
    canvas.width = Math.round(CW * dpr);
    canvas.height = Math.round(CH * dpr);
    ctx = canvas.getContext('2d');
  }

  /* ---- layout: cleanly below .ewnav-panel (including .ewnav-lanes) and never overlapping speedo/rail/bottom ---- */
  function positionHost() {
    if (!hostEl) return;
    var vw = window.innerWidth || 390;

    var topY = 120;
    var panel = document.querySelector('.ewnav-panel');
    if (panel && panel.style.display !== 'none') {
      var pr = panel.getBoundingClientRect();
      if (pr.height > 0) topY = Math.round(pr.bottom + 6);
    }

    var leftX = Math.round((vw - CW) / 2);
    var al = document.querySelector('.ewnav-alert');
    if (al && al.style.display !== 'none') {
      var alr = al.getBoundingClientRect();
      if (alr.width > 0 && alr.height > 0 && alr.right > leftX + 18 && alr.top < topY + CH - 12) {
        topY = Math.max(topY, Math.round(alr.bottom + 4));
      }
    }
    var maxRight = vw - 8;
    var speedo = document.querySelector('.ewnav-speedo');
    if (speedo && speedo.style.display !== 'none') {
      var sr = speedo.getBoundingClientRect();
      if (sr.width > 0 && sr.height > 0 && topY < sr.bottom + 4 && (topY + CH) > sr.top - 4) {
        maxRight = Math.min(maxRight, Math.floor(sr.left - 4));
      }
    }
    var rail = document.querySelector('.rail');
    if (rail) {
      var rr = rail.getBoundingClientRect();
      if (rr.width > 0 && rr.left > vw * 0.5 && topY < rr.bottom && (topY + CH) > rr.top) {
        maxRight = Math.min(maxRight, Math.floor(rr.left - 6));
      }
    }
    var padRight = 14;
    if (leftX + CW - padRight > maxRight) {
      leftX = Math.max(6, maxRight - (CW - padRight));
    }

    var bottomCard = document.querySelector('.ewnav-time');
    if (bottomCard && bottomCard.style.display !== 'none') {
      var br = bottomCard.getBoundingClientRect();
      if (br.height > 0 && topY + CH > br.top - 8) {
        topY = Math.max(12, Math.floor(br.top - CH - 8));
      }
    }

    hostEl.style.left = leftX + 'px';
    hostEl.style.top = topY + 'px';
    cachedRect = { left: leftX, top: topY, width: CW, height: CH };
  }

  /* ---- navigation state & smart lookahead bearing ---- */
  function isActiveAndAllowed() {
    if (document.hidden) return false;
    try { if (document.querySelector('.sp-root')) return false; } catch (e) {}
    if ((window.__spaceMode || 'map') !== 'map') return false;
    var navApi = window.__ewNav;
    if (!navApi) return false;
    var st = null;
    try { st = navApi.state(); } catch (e) {}
    if (!st || !st.routeOn) return false;
    var ad = null;
    try { if (navApi.arrowData) ad = navApi.arrowData(); } catch (e) {}
    if (!ad || !ad.navStarted) return false;
    var m = window.__map;
    if (m && m.getZoom) {
      try { if (m.getZoom() < 4.5) return false; } catch (e) {}
    }
    return true;
  }

  function computeTarget() {
    if (overrideYaw != null) {
      targetYaw = overrideYaw;
      turnDist = overrideTurnDist != null ? overrideTurnDist : 9999;
      return;
    }

    var navApi = window.__ewNav;
    var m = window.__map;
    if (!navApi) return;

    var d = null;
    try { if (navApi.arrowData) d = navApi.arrowData(); } catch (e) {}

    var curPos = null;
    var targetPos = null;
    var tDist = 9999;

    if (d && d.routeOn) {
      curPos = (!d.preview && d.pos) ? d.pos : (d.origin || null);
      var progM = d.progM || 0;
      var total = d.total || 0;
      var spdKmh = (d.pos && d.pos.speed != null && isFinite(d.pos.speed)) ? d.pos.speed * 3.6 : 0;
      var lookM = clamp(50 + spdKmh * 1.05, 45, 115);

      if (d.nextStep && d.nextStep.along != null) {
        tDist = Math.max(0, d.nextStep.along - progM);
      }

      if (d.pointAt && total > 5) {
        if (!curPos) curPos = d.pointAt(progM);
        var aheadAlong = Math.min(total, progM + lookM);

        if (d.nextStep && tDist < 95 && tDist > 2 && d.nextStep.type !== 'arrive') {
          var pastCorner = Math.min(total, d.nextStep.along + 26);
          var blend = clamp((95 - tDist) / 75, 0, 1);
          aheadAlong = aheadAlong + (pastCorner - aheadAlong) * blend;
        }
        targetPos = d.pointAt(aheadAlong);
      }
    }

    if ((!curPos || !targetPos) && navApi.routeCoords) {
      var rc = navApi.routeCoords();
      if (rc && rc.length >= 2) {
        var pv = navApi.preview ? navApi.preview() : null;
        curPos = curPos || (pv && pv.origin) || { lon: rc[0][0], lat: rc[0][1] };
        var acc = 0;
        targetPos = { lon: rc[rc.length - 1][0], lat: rc[rc.length - 1][1] };
        for (var i = 1; i < rc.length; i++) {
          var p0 = { lon: rc[i - 1][0], lat: rc[i - 1][1] };
          var p1 = { lon: rc[i][0], lat: rc[i][1] };
          acc += havM(p0, p1);
          if (acc >= 65) { targetPos = p1; break; }
        }
      }
    }

    turnDist = tDist;
    if (!curPos || !targetPos) return;
    if (havM(curPos, targetPos) < 1.5) return;

    /* t784u: sync with manual map pan — if user panned >350m away to inspect another part of the route,
       point along the route at the viewed area so the arrow stays harmonized with the map view */
    if (m && m.getCenter && navApi.routeCoords) {
      try {
        var mc = m.getCenter();
        if (mc && isFinite(mc.lng) && isFinite(mc.lat) && havM(curPos, { lon: mc.lng, lat: mc.lat }) > 350) {
          var rcs = navApi.routeCoords();
          if (rcs && rcs.length >= 2) {
            var bestI = 0, bestD = 1e12, cObj = { lon: mc.lng, lat: mc.lat };
            for (var ri = 0; ri < rcs.length; ri++) {
              var dd = havM(cObj, { lon: rcs[ri][0], lat: rcs[ri][1] });
              if (dd < bestD) { bestD = dd; bestI = ri; }
            }
            if (bestD < 2500) {
              var vp0 = { lon: rcs[bestI][0], lat: rcs[bestI][1] };
              var vp1 = { lon: rcs[Math.min(rcs.length - 1, bestI + 1)][0], lat: rcs[Math.min(rcs.length - 1, bestI + 1)][1] };
              var accP = 0;
              for (var rj = bestI + 1; rj < rcs.length; rj++) {
                var aP = { lon: rcs[rj - 1][0], lat: rcs[rj - 1][1] };
                var bP = { lon: rcs[rj][0], lat: rcs[rj][1] };
                accP += havM(aP, bP);
                vp1 = bP;
                if (accP >= 80) break;
              }
              if (havM(vp0, vp1) >= 2) { curPos = vp0; targetPos = vp1; }
            }
          }
        }
      } catch (e) {}
    }

    // t797u: 1-to-1 heading sync with the car icon — rear of arrow = rear of car, tip of arrow = hood of car
    var brgToTarget = (d && d.carHeading != null && isFinite(d.carHeading)) ? d.carHeading : bearingDeg(curPos, targetPos);
    var mapBrg = 0;
    try { if (m && m.getBearing) mapBrg = m.getBearing() || 0; } catch (e) {}
    targetYaw = shortestDelta(mapBrg, brgToTarget);
  }

  /* ---- 3D rendering ---- */
  function renderFrame(ts) {
    if (!ctx) return;
    var dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;

    if (!isActiveAndAllowed()) {
      stopLoop();
      return;
    }

    if ((++layoutTick % 15) === 1) positionHost();

    computeTarget();

    var delta = shortestDelta(curYaw, targetYaw);
    var alpha = 1 - Math.exp(-dt * 8.5);
    curYaw = ((curYaw + delta * alpha) % 360 + 540) % 360 - 180;

    var desiredRoll = clamp(-delta * 0.22, -13, 13);
    curRoll += (desiredRoll - curRoll) * (1 - Math.exp(-dt * 7.0));

    var tSec = ts * 0.001;
    var nearTurn = turnDist < 150 ? clamp(1 - turnDist / 150, 0, 1) : 0;
    var pulse = 0.5 + 0.5 * Math.sin(tSec * (2.6 + nearTurn * 3.4));
    var bobY = Math.sin(tSec * 2.4) * 2.8;

    // t784u: smoothly sync 3D arrow scale & tilt with live map zoom and pitch
    var mZoom = 16, mPitch = 0;
    try {
      var mm = window.__map;
      if (mm) {
        if (mm.getZoom) mZoom = mm.getZoom();
        if (mm.getPitch) mPitch = mm.getPitch();
      }
    } catch (e) {}
    var targetScale = clamp(0.56 + (mZoom - 9.5) * 0.073, 0.54, 1.0);
    var targetPitch = clamp(54 - mPitch * 0.36, 34, 54);
    var camAlpha = 1 - Math.exp(-dt * 10.0);
    curZoomScale += (targetScale - curZoomScale) * camAlpha;
    curPitchDeg += (targetPitch - curPitchDeg) * camAlpha;

    var pitchRad = curPitchDeg * D2R;
    var yawRad = curYaw * D2R;
    var rollRad = curRoll * D2R;

    var sy = Math.sin(yawRad), cy = Math.cos(yawRad);
    var sp = Math.sin(pitchRad), cp = Math.cos(pitchRad);
    var sr = Math.sin(rollRad), cr = Math.cos(rollRad);

    var camDist = 5.1;
    var focal = 172 * curZoomScale;
    var cx = CW * 0.5;
    var cyScreen = CH * 0.50 + bobY;

    var tVerts = new Array(MESH.verts.length);
    var pVerts = new Array(MESH.verts.length);
    for (var i = 0; i < MESH.verts.length; i++) {
      var v = rotatePt(MESH.verts[i], sy, cy, sp, cp, sr, cr);
      tVerts[i] = v;
      var zCam = camDist + v[2];
      var s = focal / Math.max(1.2, zCam);
      pVerts[i] = [cx + v[0] * s, cyScreen - v[1] * s, zCam];
    }

    var Lx = -0.32, Ly = 0.78, Lz = -0.54;

    var drawList = [];
    for (var f = 0; f < MESH.faces.length; f++) {
      var face = MESH.faces[f];
      var idx = face.idx;
      var pts3 = [];
      var zSum = 0;
      for (var k = 0; k < idx.length; k++) {
        pts3.push(tVerts[idx[k]]);
        zSum += pVerts[idx[k]][2];
      }
      var nrm = faceNormal(pts3);
      // View vector from face toward camera at (0, 0, -camDist)
      var fx = pts3[0][0], fy = pts3[0][1], fz = pts3[0][2] + camDist;
      var facing = nrm[0] * (-fx) + nrm[1] * (-fy) + nrm[2] * (-fz);
      if (facing < -0.02 && face.kind !== 'top-head' && face.kind !== 'top-shaft') continue;

      var ndl = Math.max(0, nrm[0] * Lx + nrm[1] * Ly + nrm[2] * Lz);
      drawList.push({ face: face, zAvg: zSum / idx.length, ndl: ndl });
    }
    drawList.sort(function (a, b) { return b.zAvg - a.zAvg; });

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, CW, CH);

    // 1) Soft ambient royal-blue / cyan aura behind the floating arrow
    var auraAlpha = 0.28 + nearTurn * 0.16 + pulse * 0.05;
    var aura = ctx.createRadialGradient(cx, cyScreen + 1, 6, cx, cyScreen + 1, 58);
    aura.addColorStop(0, 'rgba(36, 188, 255, ' + auraAlpha.toFixed(3) + ')');
    aura.addColorStop(0.52, 'rgba(0, 92, 235, ' + (auraAlpha * 0.48).toFixed(3) + ')');
    aura.addColorStop(1, 'rgba(0, 50, 175, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cx, cyScreen + 1, 58, 0, Math.PI * 2);
    ctx.fill();

    // 2) Outer neon bloom halo underneath 3D body
    var n = MESH.n;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (var i = 0; i < n; i++) {
      var p = pVerts[n + i];
      if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]);
    }
    ctx.closePath();
    ctx.shadowColor = '#00d0ff';
    ctx.shadowBlur = 18 + nearTurn * 8 + pulse * 4;
    ctx.strokeStyle = 'rgba(28, 205, 255, ' + (0.68 + nearTurn * 0.22).toFixed(2) + ')';
    ctx.lineWidth = 8.2;
    ctx.stroke();
    ctx.restore();

    // 3) Sorted 3D faces with rich glossy royal-blue / deep-cobalt shading
    var sheenPos = ((tSec * 0.55) % 2.4) - 0.7;
    for (var d = 0; d < drawList.length; d++) {
      var item = drawList[d];
      var idx = item.face.idx;
      var kind = item.face.kind;

      ctx.beginPath();
      for (var k = 0; k < idx.length; k++) {
        var pv = pVerts[idx[k]];
        if (k === 0) ctx.moveTo(pv[0], pv[1]); else ctx.lineTo(pv[0], pv[1]);
      }
      ctx.closePath();

      if (kind === 'side') {
        var lSide = 0.24 + item.ndl * 0.76;
        var rS = Math.round(4 + lSide * 18);
        var gS = Math.round(30 + lSide * 86);
        var bS = Math.round(135 + lSide * 115);
        ctx.fillStyle = 'rgba(' + rS + ',' + gS + ',' + bS + ',0.95)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(72, 232, 255, 0.52)';
        ctx.lineWidth = 1.0;
        ctx.stroke();
      } else if (kind === 'bevel') {
        var lBev = 0.38 + item.ndl * 0.62;
        var rB = Math.round(18 + lBev * 60);
        var gB = Math.round(108 + lBev * 115);
        var bB = Math.round(225 + lBev * 30);
        ctx.fillStyle = 'rgba(' + rB + ',' + gB + ',' + bB + ',0.92)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(130, 246, 255, 0.62)';
        ctx.lineWidth = 0.95;
        ctx.stroke();
      } else if (kind === 'bottom') {
        ctx.fillStyle = 'rgba(3, 18, 86, 0.90)';
        ctx.fill();
      } else {
        var gTop = ctx.createLinearGradient(cx - 40, cyScreen - 36, cx + 40, cyScreen + 36);
        if (kind === 'top-head') {
          gTop.addColorStop(0, 'rgba(48, 166, 255, 0.92)');
          gTop.addColorStop(0.45, 'rgba(10, 88, 240, 0.91)');
          gTop.addColorStop(1, 'rgba(3, 44, 178, 0.93)');
        } else {
          gTop.addColorStop(0, 'rgba(26, 130, 252, 0.91)');
          gTop.addColorStop(0.55, 'rgba(6, 66, 214, 0.92)');
          gTop.addColorStop(1, 'rgba(2, 34, 155, 0.94)');
        }
        ctx.fillStyle = gTop;
        ctx.fill();

        ctx.save();
        ctx.clip();
        var sx0 = cx + sheenPos * 92 - 24;
        var shG = ctx.createLinearGradient(sx0, cyScreen - 45, sx0 + 36, cyScreen + 45);
        shG.addColorStop(0, 'rgba(165, 242, 255, 0)');
        shG.addColorStop(0.5, 'rgba(190, 248, 255, ' + (0.22 + nearTurn * 0.08).toFixed(2) + ')');
        shG.addColorStop(1, 'rgba(165, 242, 255, 0)');
        ctx.fillStyle = shG;
        ctx.fillRect(0, 0, CW, CH);
        ctx.restore();
      }
    }

    // 4) Iconic NFSU2 inner glowing cyan seams on top deck
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = '#38e8ff';
    ctx.shadowBlur = 7 + nearTurn * 4;
    for (var sIdx = 0; sIdx < SEAM_LINES.length; sIdx++) {
      var poly = SEAM_LINES[sIdx];
      ctx.beginPath();
      for (var pIdx = 0; pIdx < poly.length; pIdx++) {
        var rp = rotatePt(poly[pIdx], sy, cy, sp, cp, sr, cr);
        var zc = camDist + rp[2];
        var sc = focal / Math.max(1.2, zc);
        var px = cx + rp[0] * sc;
        var py = cyScreen - rp[1] * sc;
        if (pIdx === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = 'rgba(72, 238, 255, 0.92)';
      ctx.lineWidth = sIdx === 0 ? 2.5 : 2.0;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(232, 253, 255, 0.88)';
      ctx.lineWidth = 0.95;
      ctx.stroke();
    }
    ctx.restore();

    // 5) Crisp electric-cyan neon rim outline around outer shoulder & inner raised bevel
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    ctx.beginPath();
    for (var i = 0; i < n; i++) {
      var p = pVerts[n + i];
      if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]);
    }
    ctx.closePath();
    ctx.shadowColor = '#38e8ff';
    ctx.shadowBlur = 11 + nearTurn * 6 + pulse * 3;
    ctx.strokeStyle = '#38e8ff';
    ctx.lineWidth = 3.2;
    ctx.stroke();

    ctx.shadowBlur = 3;
    ctx.strokeStyle = '#e0fdff';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    ctx.beginPath();
    for (var i = 0; i < n; i++) {
      var p2 = pVerts[i];
      if (i === 0) ctx.moveTo(p2[0], p2[1]); else ctx.lineTo(p2[0], p2[1]);
    }
    ctx.closePath();
    ctx.shadowBlur = 5;
    ctx.strokeStyle = 'rgba(135, 246, 255, 0.82)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.restore();
    ctx.restore();

    rafId = requestAnimationFrame(renderFrame);
  }

  function startLoop() {
    ensureDom();
    positionHost();
    if (!visible) {
      visible = true;
      hostEl.classList.add('on');
    }
    if (!mapBound && window.__map && window.__map.on) {
      mapBound = true;
      var syncNow = function () { if (visible) computeTarget(); };
      try {
        window.__map.on('move', syncNow);
        window.__map.on('zoom', syncNow);
        window.__map.on('rotate', syncNow);
        window.__map.on('pitch', syncNow);
      } catch (e) {}
    }
    if (!rafId) {
      lastTs = 0;
      computeTarget();
      curYaw = targetYaw;
      rafId = requestAnimationFrame(renderFrame);
    }
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (visible && hostEl) {
      visible = false;
      hostEl.classList.remove('on');
    }
  }

  function checkState() {
    if (isActiveAndAllowed()) startLoop();
    else stopLoop();
  }

  window.addEventListener('resize', function () {
    resizeCanvas();
    if (visible) positionHost();
  });
  document.addEventListener('visibilitychange', checkState);
  setInterval(checkState, 500);

  window.__ewNfsArrow = {
    refresh: function () { checkState(); if (visible) positionHost(); },
    setOverride: function (deg, opts) {
      overrideYaw = (deg == null) ? null : +deg;
      overrideTurnDist = (opts && opts.turnDist != null) ? +opts.turnDist : null;
      if (overrideYaw != null) curYaw = overrideYaw;
      checkState();
    },
    state: function () {
      return {
        visible: visible,
        rafActive: !!rafId,
        yaw: Math.round(curYaw * 10) / 10,
        targetYaw: Math.round(targetYaw * 10) / 10,
        turnDist: Math.round(turnDist),
        rect: cachedRect
      };
    }
  };
})();
