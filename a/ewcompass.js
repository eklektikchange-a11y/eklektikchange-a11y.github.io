/* t540u: richer gold ticks/letters and a red caret; black outlines from t527u kept.
   t459u–t479u: heading tape — Earth map, Moon/Mars geographic poles, sat ground-track. No plate. */
(function () {
  var CARD = {
    ru: { 0: "С", 90: "В", 180: "Ю", 270: "З" },
    uk: { 0: "Пн", 90: "Сх", 180: "Пд", 270: "Зх" },
    en: { 0: "N", 90: "E", 180: "S", 270: "W" }
  };
  var wrap, canvas, ctx, heading = 0, raf = 0, loop = 0, lastTick = null, lastHap = 0, started = false;
  var hapLabel = null, src = "map", smooth = 0, hasSmooth = false, visible = false, wantVisible = false, twoFinger = false, twoUntil = 0, hideTimer = 0, resetLock = 0;
  var opts = { getMap: function () { return null; }, muted: function () { return false; }, lang: function () { return "ru"; }, wrap: null };

  function lang() {
    var l = (opts.lang && opts.lang()) || document.documentElement.getAttribute("data-lg") || "ru";
    return l === "en" || l === "uk" ? l : "ru";
  }
  function titleOf() {
    if (src === "sat") return { ru: "Направление полёта", uk: "Напрямок польоту", en: "Flight direction" }[lang()];
    return { ru: "Север вверх", uk: "Північ угору", en: "North up" }[lang()];
  }
  function norm180(a) { return ((a + 180) % 360 + 360) % 360 - 180; }
  function wrap360(a) { return ((+a || 0) % 360 + 360) % 360; }
  function isIOS() {
    var ua = navigator.userAgent || "";
    return /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  }
  function qrot(q, v) {
    var qx = q[0], qy = q[1], qz = q[2], qw = q[3];
    var ix = qw * v[0] + qy * v[2] - qz * v[1];
    var iy = qw * v[1] + qz * v[0] - qx * v[2];
    var iz = qw * v[2] + qx * v[1] - qy * v[0];
    var iw = -qx * v[0] - qy * v[1] - qz * v[2];
    return [
      ix * qw + iw * -qx + iy * -qz - iz * -qy,
      iy * qw + iw * -qy + iz * -qx - ix * -qz,
      iz * qw + iw * -qz + ix * -qy - iy * -qx
    ];
  }

  function draw() {
    raf = 0;
    if (!canvas || !ctx) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = canvas.clientWidth || (wrap && wrap.clientWidth) || 0;
    var h = canvas.clientHeight || 34;
    if (!w) return;
    var pw = Math.round(w * dpr), ph = Math.round(h * dpr);
    if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    var px = w / 180, mid = w / 2, tickTop = 8, cards = CARD[lang()], hdg = heading;
    var start = Math.floor((hdg - 96) / 5) * 5, end = hdg + 96;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.miterLimit = 2;
    ctx.shadowColor = "rgba(0,0,0,0)";
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    for (var d = start; d <= end; d += 5) {
      var ang = ((d % 360) + 360) % 360;
      var x = mid + norm180(d - hdg) * px;
      if (x < -10 || x > w + 10) continue;
      var major = ang % 90 === 0, ten = ang % 10 === 0;
      var len = major ? 11 : ten ? 8 : 5;
      var lw = major ? 1.8 : ten ? 1.35 : 1.1;
      var tickCol = major ? "#FFD400" : ten ? "#FFDF3A" : "#FFE566";
      ctx.beginPath();
      ctx.moveTo(x, tickTop);
      ctx.lineTo(x, tickTop + len);
      ctx.strokeStyle = "#000";
      ctx.lineWidth = lw + 2.5;
      ctx.stroke();
      ctx.strokeStyle = tickCol;
      ctx.lineWidth = lw;
      ctx.stroke();
      if (major && cards[ang] != null) {
        ctx.font = "700 12px -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif";
        ctx.strokeStyle = "#000";
        ctx.lineWidth = 3.4;
        ctx.strokeText(cards[ang], x, tickTop + len + 2);
        ctx.fillStyle = "#FFD400";
        ctx.fillText(cards[ang], x, tickTop + len + 2);
      }
    }
    ctx.beginPath();
    ctx.moveTo(mid, tickTop + 7);
    ctx.lineTo(mid - 5.6, 1);
    ctx.lineTo(mid + 5.6, 1);
    ctx.closePath();
    ctx.strokeStyle = "#000";
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.fillStyle = "#FF2A1F";
    ctx.fill();
  }
  function requestDraw() { if (!raf) raf = requestAnimationFrame(draw); }

  function iosHap() {
    try {
      if (!isIOS()) return false;
      if (!hapLabel) {
        var input = document.createElement("input");
        input.type = "checkbox";
        input.setAttribute("switch", "");
        input.setAttribute("aria-hidden", "true");
        input.tabIndex = -1;
        var lab = document.createElement("label");
        lab.setAttribute("aria-hidden", "true");
        lab.style.cssText = "position:fixed;left:-140vw;top:0;width:1px;height:1px;margin:0;padding:0;opacity:0;pointer-events:none;overflow:hidden;border:0;";
        lab.appendChild(input);
        document.body.appendChild(lab);
        hapLabel = lab;
      }
      hapLabel.click();
      return true;
    } catch (e) { return false; }
  }
  function quietClick() {
    try {
      var ac = (opts.ctx && opts.ctx()) || window.__ewAC;
      if (!ac) return;
      var t = ac.currentTime;
      var o = ac.createOscillator();
      var g = ac.createGain();
      o.type = "triangle";
      o.frequency.value = 1320;
      g.gain.setValueAtTime(0.008, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.016);
      var dest = (opts.master && opts.master()) || ac.destination;
      o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.018);
    } catch (e) {}
  }
  function hap() {
    var now = performance.now();
    if (now - lastHap < 50) return;
    lastHap = now;
    if (!isIOS() && typeof navigator.vibrate === "function") {
      try { navigator.vibrate(5); } catch (e) {}
      return;
    }
    if (iosHap()) return;
    quietClick();
  }

  function applyHeading(b) {
    var br = wrap360(b);
    heading = br;
    var tick = Math.floor((br + 3600) / 5);
    if (visible && started && lastTick != null && tick !== lastTick) hap();
    lastTick = tick;
    started = true;
    requestDraw();
  }

  function bodyHeading(k) {
    var cam = window.__spaceCam;
    var world = window.__spaceWorld && window.__spaceWorld();
    var rot = window.__spaceRot && window.__spaceRot(k);
    if (!cam || !cam.eye || !world || !world[k] || !world[k].p || !rot) return null;
    var eye = cam.eye, c = world[k].p;
    var rx = eye[0] - c[0], ry = eye[1] - c[1], rz = eye[2] - c[2];
    var rl = Math.hypot(rx, ry, rz);
    if (rl < 1e-9) return null;
    var ux = rx / rl, uy = ry / rl, uz = rz / rl;
    var pole = qrot(rot, [0, 1, 0]);
    var pd = pole[0] * ux + pole[1] * uy + pole[2] * uz;
    var nx = pole[0] - pd * ux, ny = pole[1] - pd * uy, nz = pole[2] - pd * uz;
    var nl = Math.hypot(nx, ny, nz);
    if (nl < 1e-8) return null;
    nx /= nl; ny /= nl; nz /= nl;
    var ex = ny * uz - nz * uy, ey = nz * ux - nx * uz, ez = nx * uy - ny * ux;
    var xx = uz, xy = 0, xz = -ux;
    var xl = Math.hypot(xx, xy, xz);
    if (xl < 1e-8) return null;
    xx /= xl; xy /= xl; xz /= xl;
    /* y = z × x */
    var yx = uy * xz - uz * xy, yy = uz * xx - ux * xz, yz = ux * xy - uy * xx;
    var cN = yx * nx + yy * ny + yz * nz;
    var cE = yx * ex + yy * ey + yz * ez;
    return wrap360(Math.atan2(cE, cN) * 180 / Math.PI);
  }

  function context() {
    var w = window;
    var mode = w.__spaceMode || "map";
    var api = w.__sats23;
    var satOn = !!(api && ((api.following && api.following()) || (api.selected && api.selected()) || w.__satFollow));
    var hdg = api && api.groundHeading && api.groundHeading();
    if (mode !== "map" && satOn && hdg != null && isFinite(hdg)) return { src: "sat", heading: hdg };
    var fk = w.__spaceFocusK && w.__spaceFocusK();
    if (mode === "focus" && (fk === "moon" || fk === "mars")) {
      var bh = bodyHeading(fk);
      if (bh != null && isFinite(bh)) return { src: "body", heading: bh, body: fk };
      return { src: "pending" };
    }
    if (mode === "map" || !mode) return { src: "map" };
    return { src: "none" };
  }

  function setVisible(on) {
    if (!wrap) return;
    visible = !!on;
    wrap.classList.toggle("ew-compass-on", visible);
    wrap.style.opacity = visible ? "1" : "0";
    wrap.style.pointerEvents = visible ? "auto" : "none";
    wrap.setAttribute("aria-hidden", visible ? "false" : "true");
  }
  function showCompass() {
    wantVisible = true;
    if (hideTimer) { clearTimeout(hideTimer); hideTimer = 0; }
    setVisible(true);
  }
  function hideCompass() {
    wantVisible = false;
    if (hideTimer) { clearTimeout(hideTimer); hideTimer = 0; }
    setVisible(false);
  }
  function hideAfterReset() {
    if (hideTimer) clearTimeout(hideTimer);
    hideTimer = setTimeout(function () { hideTimer = 0; hideCompass(); }, 560);
  }
  function isSatFollow() {
    return src === "sat";
  }
  function isChromeTarget(t, x, y) {
    if (!t) return false;
    if (t.closest && t.closest("button,a,input,textarea,select,.rail,.sheet23,.sh-head,.gm,.gm-pin,.gm-cluster,.gm-cnum,.sats23-cnt,.sats23-pwr,.sats23-llist,.ew-compass,.lang-pick,.sp23-nav,.srch-in")) return true;
    try {
      if (window.__spaceMode === "focus" && typeof window.__spaceHit === "function") {
        if (window.__spaceHit(x, y)) return true;
      }
    } catch (e) {}
    return false;
  }
  function noteRotate() {
    var now = performance.now();
    if (now < resetLock) return;
    if (twoFinger || now < twoUntil) showCompass();
  }
  function bindGestures(el) {
    if (!el || el.__ewCompGest) return;
    el.__ewCompGest = 1;
    var lastTap = 0, lastX = 0, lastY = 0;
    function onStart(e) {
      if (e.touches && e.touches.length >= 2) {
        twoFinger = true;
        twoUntil = performance.now() + 400;
      }
    }
    function onEnd(e) {
      var map = opts.getMap && opts.getMap();
      var mapMode = (!window.__spaceMode || window.__spaceMode === "map") && !window.__astroOn && !document.body.classList.contains("astro-on");
      if (map && mapMode && e.target === map.getCanvas()) {
        lastTap = 0;
        if (e.touches && e.touches.length >= 2) {
          twoFinger = true;
          twoUntil = performance.now() + 400;
        } else {
          if (twoFinger) twoUntil = performance.now() + 280;
          twoFinger = false;
        }
        return;
      }
      if (e.touches && e.touches.length >= 2) {
        twoFinger = true;
        twoUntil = performance.now() + 400;
        return;
      }
      var wasTwo = twoFinger || performance.now() < twoUntil;
      twoFinger = false;
      if (wasTwo) {
        twoUntil = performance.now() + 280;
        lastTap = 0;
        return;
      }
      if (!e.changedTouches || e.changedTouches.length !== 1) return;
      var tch = e.changedTouches[0];
      var now = performance.now();
      var dt = now - lastTap;
      var dx = tch.clientX - lastX, dy = tch.clientY - lastY;
      if (dt > 40 && dt < 320 && dx * dx + dy * dy < 900) {
        if (!isChromeTarget(e.target, tch.clientX, tch.clientY)) {
          if (e.cancelable) e.preventDefault();
          e.stopPropagation();
          lastTap = 0;
          resetNorth();
          return;
        }
      }
      lastTap = now;
      lastX = tch.clientX;
      lastY = tch.clientY;
    }
    el.addEventListener("touchstart", onStart, { capture: true, passive: true });
    el.addEventListener("touchend", onEnd, { capture: true, passive: false });
    el.addEventListener("touchcancel", function () { twoFinger = false; }, { capture: true, passive: true });
    el.addEventListener("dblclick", function (e) {
      var map = opts.getMap && opts.getMap();
      if (map && e.target === map.getCanvas() && (!window.__spaceMode || window.__spaceMode === "map") && !window.__astroOn && !document.body.classList.contains("astro-on")) return;
      if (isChromeTarget(e.target, e.clientX, e.clientY)) return;
      e.preventDefault();
      e.stopPropagation();
      resetNorth();
    }, true);
  }

  function syncLabel() {
    if (!wrap) return;
    var t = titleOf();
    wrap.setAttribute("aria-label", t);
    wrap.title = t;
  }

  function tick() {
    loop = requestAnimationFrame(tick);
    var ctx = context();
    if (ctx.src === "none") {
      src = "none";
      hideCompass();
      return;
    }
    if (ctx.src === "pending") { src = "pending"; return; }
    var prev = src;
    src = ctx.src;
    if (prev !== src) { hasSmooth = false; syncLabel(); }
    /* sat follow: heading is derived, two-finger rotate does not apply — keep tape visible */
    if (src === "sat") {
      setVisible(true);
      wantVisible = true;
      var tgt = ctx.heading;
      if (!hasSmooth) { smooth = tgt; hasSmooth = true; }
      else {
        var d = norm180(tgt - smooth);
        smooth = wrap360(smooth + d * 0.28);
      }
      applyHeading(smooth);
      return;
    }
    if (src === "body") {
      var prevH = heading;
      applyHeading(ctx.heading);
      if (twoFinger || performance.now() < twoUntil) {
        if (Math.abs(norm180(heading - prevH)) > 0.12) showCompass();
      } else if (!wantVisible) {
        setVisible(false);
      }
      return;
    }
    /* map: visibility only via two-finger rotate / reset */
    if (!wantVisible && visible) setVisible(false);
    if (wantVisible && !visible) setVisible(true);
  }

  function setHeading(b, from) {
    if (from && from !== "map") { applyHeading(b); return; }
    if (src !== "map" && src !== "pending") return;
    applyHeading(b);
  }

  function resetNorth(ev) {
    if (ev) { ev.preventDefault(); ev.stopPropagation(); }
    if (src === "sat") return;
    wantVisible = false;
    resetLock = performance.now() + 1200;
    if (src === "body") {
      var fk = window.__spaceFocusK && window.__spaceFocusK();
      if (!fk || !window.__spaceSpin) return;
      var h = bodyHeading(fk);
      var cam = window.__spaceCam;
      var world = window.__spaceWorld && window.__spaceWorld();
      if (h == null || !cam || !world || !world[fk] || !world[fk].p) return;
      var eye = cam.eye, c = world[fk].p;
      var ax = [eye[0] - c[0], eye[1] - c[1], eye[2] - c[2]];
      window.__spaceSpin(fk, ax, -h * Math.PI / 180);
      hideAfterReset();
      return;
    }
    var m = opts.getMap && opts.getMap();
    if (m && m.easeTo) m.easeTo({ bearing: 0, duration: 500 });
    hideAfterReset();
  }

  function mount(o) {
    opts = Object.assign(opts, o || {});
    var parent = opts.wrap;
    if (!parent) return;
    if (wrap && wrap.parentNode) wrap.parentNode.removeChild(wrap);
    wrap = document.createElement("button");
    wrap.type = "button";
    wrap.className = "ew-compass";
    syncLabel();
    canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    wrap.appendChild(canvas);
    wrap.addEventListener("click", resetNorth);
    parent.appendChild(wrap);
    setVisible(false);
    bindGestures(parent);
    ctx = canvas.getContext("2d");
    if (!mount._on) {
      mount._on = 1;
      window.addEventListener("ew-lang", function () { syncLabel(); requestDraw(); });
      window.addEventListener("resize", requestDraw);
    }
    if (loop) cancelAnimationFrame(loop);
    loop = requestAnimationFrame(tick);
    requestDraw();
  }

  window.__ewCompass = {
    mount: mount,
    setHeading: setHeading,
    noteRotate: noteRotate,
    hide: hideCompass,
    show: showCompass,
    resetNorth: resetNorth,
    context: function () { return src; },
    heading: function () { return heading; }
  };
})();
