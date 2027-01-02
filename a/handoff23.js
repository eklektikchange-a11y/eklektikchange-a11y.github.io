/* Eklektik World — t1215u: smooth cinematic handoff from the splash droplet to the live globe.
 * The old departure hid the droplet canvas for ~120 ms (the live globe flashed through), brought it back,
 * then faded the droplet out early while a dark occlusion disk stayed, and the toolbar popped in.
 * Now: the droplet stays on screen, glides/scales to exactly cover the live globe's Earth, and the whole
 * splash (droplet, hat, garland, snow, stars) dissolves into the globe over ~1.4 s. The right toolbar
 * fades in with a slight stagger once the globe is revealed. Animations are CSS (compositor) so they keep
 * moving even if the main thread is busy. Only the departure phase is touched.
 */
(function () {
  'use strict';
  if (window.__EW_HANDOFF23) return;
  window.__EW_HANDOFF23 = 1;

  var st = null;

  function liveRoot() {
    var roots = document.querySelectorAll('.sp-root');
    for (var i = roots.length - 1; i >= 0; i--) if (roots[i].id !== 'pre-splash') return roots[i];
    return null;
  }

  // Pre-warm the space scene while the splash is idle, so entering it at departure costs no hitch.
  var warmed = false;
  function warm() {
    if (warmed) return;
    var root = liveRoot();
    if (!root || root.classList.contains('sp-depart')) return;
    if (typeof window.__spaceEnter !== 'function') return;
    warmed = true;
    try {
      if ((window.__spaceMode || 'map') === 'map') window.__spaceEnter();
      if (!window.__ewHomeEarthOn && window.__ewHomeEarthArm) window.__ewHomeEarthArm();
      if (window.__spaceRedraw) window.__spaceRedraw();
    } catch (e) {}
  }

  // The live Earth disk is only reported after the space scene has rendered a frame, which is
  // later than the departure moment. Its home position is fixed: centred, radius 0.4490*width
  // (measured 175.08 px at 390x844), so use that until/unless the live value is known.
  function fallbackEarth() {
    var w = window.innerWidth, h = window.innerHeight;
    return { x: w / 2, y: h / 2, r: Math.min(w * 0.4490, h * 0.30) };
  }

  function earthDisk() {
    try {
      var p = window.__spacePos && window.__spacePos();
      var e = p && p.earth;
      if (e && e.length >= 3 && e[2] > 10 && isFinite(e[0]) && isFinite(e[1])) return { x: e[0], y: e[1], r: e[2] };
    } catch (e) {}
    return null;
  }

  function begin(root) {
    var pb = root.querySelector('.sp-pbox');
    if (!pb) return null;
    try {
      if ((window.__spaceMode || 'map') === 'map' && window.__spaceEnter) window.__spaceEnter();
      if (!window.__ewHomeEarthOn && window.__ewHomeEarthArm) window.__ewHomeEarthArm();
      if (window.__spaceRedraw) window.__spaceRedraw();
    } catch (e) {}

    var rc = pb.getBoundingClientRect();
    var base = pb.style.transform || 'translate(-50%, -50%)';
    // If our own previous transform is in the inline style, ignore it.
    var dcx = rc.left + rc.width * 0.50;
    var dcy = rc.top + rc.height * 0.497;
    var dr = rc.width * 0.445;
    var earth = earthDisk() || fallbackEarth();

    var H = document.documentElement;
    var tf1 = base;
    if (earth && dr > 10) {
      var k = earth.r / dr;
      var dx = earth.x - dcx;
      var dy = earth.y - dcy;
      tf1 = base + ' translate(' + dx.toFixed(2) + 'px,' + dy.toFixed(2) + 'px) scale(' + k.toFixed(4) + ')';
    }
    H.style.setProperty('--ew-ho-tf0', base);
    H.style.setProperty('--ew-ho-tf1', tf1);
    root.classList.add('ew-handoff');
    H.classList.add('ew-ho');
    // Progress is advanced per rendered frame with a capped step, so a main-thread stall
    // pauses the dissolve instead of skipping it.

    var rail = document.querySelector('.rail');
    if (rail) rail.classList.add('ew-rail-wait');

    var s = { root: root, pb: pb, dcx: dcx, dcy: dcy, dr: dr, rail: rail, railDone: false, t0: performance.now(), p: 0, last: performance.now(), base: base, tf1: tf1, earth: earth, tries: 0 };
    paint(s);
    requestAnimationFrame(function (n) { step(s, n); });
    // Toolbar comes in after the globe is revealed (CSS animation, compositor driven).
    setTimeout(function () {
      if (!rail) return;
      rail.classList.remove('ew-rail-wait');
      rail.classList.add('ew-rail-in');
      s.railDone = true;
    }, 1050);
    setTimeout(function () {
      if (rail) rail.classList.remove('ew-rail-in');
    }, 2600);
    window.__ewHandoff = { dcx: dcx, dcy: dcy, dr: dr, earth: earth, tf1: tf1 };
    return s;
  }

  var DUR = 1400;
  function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function smooth(x) { x = clamp01(x); return x * x * (3 - 2 * x); }
  function easeOut(x) { x = clamp01(x); return 1 - Math.pow(1 - x, 3); }
  function lerpTf(s, m) {
    if (!s.earth || !s.pb) return s.base;
    return s.tf1m(m);
  }
  function paint(s) {
    var H = document.documentElement;
    var p = s.p;
    var m = easeOut(p / 0.55);
    if (s.earth && s.dr > 10) {
      var k = 1 + (s.earth.r / s.dr - 1) * m;
      var dx = (s.earth.x - s.dcx) * m;
      var dy = (s.earth.y - s.dcy) * m;
      H.style.setProperty('--ew-ho-tf', (s.base ? s.base + ' ' : '') + 'translate(' + dx.toFixed(2) + 'px,' + dy.toFixed(2) + 'px) scale(' + k.toFixed(4) + ')');
    } else {
      H.style.setProperty('--ew-ho-tf', s.base);
    }
    var fade = smooth((p - 0.18) / 0.82);
    H.style.setProperty('--ew-ho-op', (1 - fade).toFixed(3));
    H.style.setProperty('--ew-ho-ny', (1 - smooth(p / 0.5)).toFixed(3));
  }
  function step(s, now) {
    if (s.gone || !s.root.isConnected) return;
    s.p = Math.min(1, (now - s.t0) / DUR);
    // If the live Earth disk becomes known, lock onto it.
    if (!s.liveEarth) {
      var e = earthDisk();
      if (e) { s.liveEarth = true; s.earth = e; recompute(s); }
    }
    paint(s);
    if (s.p < 1) requestAnimationFrame(function (n) { step(s, n); });
    else s.root.style.setProperty('visibility', 'hidden', 'important');
  }
  function recompute(s) {
    var k = s.earth.r / s.dr;
    s.tf1 = s.base + ' translate(' + (s.earth.x - s.dcx).toFixed(2) + 'px,' + (s.earth.y - s.dcy).toFixed(2) + 'px) scale(' + k.toFixed(4) + ')';
  }

  function finish(s) {
    if (!s || !s.rail) return;
    s.rail.classList.remove('ew-rail-wait');
    if (!s.railDone) s.rail.classList.add('ew-rail-in');
  }

  var mo = new MutationObserver(function (list) {
    if (st) return;
    for (var i = 0; i < list.length; i++) {
      var el = list[i].target;
      if (el.classList && el.classList.contains('sp-root') && el.id !== 'pre-splash' && el.classList.contains('sp-depart')) {
        st = begin(el);
        return;
      }
    }
  });
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'], subtree: true });

  function watch() {
    if (st && !st.gone && (!st.root || !st.root.isConnected)) { finish(st); st.gone = true; }
    setTimeout(watch, 200);
  }

  function scheduleWarm() {
    var tries = 0;
    var iv = setInterval(function () {
      tries++;
      var ready = false;
      try { ready = !!(window.__map && window.__map.loaded()); } catch (e) {}
      if ((ready && tries > 6) || tries > 40) { clearInterval(iv); warm(); }
      if (!liveRoot()) clearInterval(iv);
    }, 250);
  }

  function init() { watch(); scheduleWarm(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
