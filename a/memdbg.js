/*! Eklektik World t628u — ?debug=mem overlay: live WebGL contexts, GL textures/buffers, three.js renderer.info, JS heap. */
(function () {
  if (window.__ewMem) return;
  var S = window.__ewMem = { ctx: [], glb: 0 };
  var og = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (t, o) {
    var c = og.call(this, t, o);
    if (c && /webgl/.test(t)) {
      var f = false;
      for (var i = 0; i < S.ctx.length; i++) if (S.ctx[i].gl === c) { f = true; break; }
      if (!f) S.ctx.push({ gl: c, cv: this, tex: 0, buf: 0 });
    }
    return c;
  };
  function find(gl) { for (var i = 0; i < S.ctx.length; i++) if (S.ctx[i].gl === gl) return S.ctx[i]; return null; }
  [window.WebGLRenderingContext, window.WebGL2RenderingContext].forEach(function (P) {
    if (!P) return;
    var p = P.prototype, ct = p.createTexture, dt = p.deleteTexture, cb = p.createBuffer, db = p.deleteBuffer;
    p.createTexture = function () { var e = find(this); if (e) e.tex++; return ct.call(this); };
    p.deleteTexture = function (x) { var e = find(this); if (e && x) e.tex--; return dt.call(this, x); };
    p.createBuffer = function () { var e = find(this); if (e) e.buf++; return cb.call(this); };
    p.deleteBuffer = function (x) { var e = find(this); if (e && x) e.buf--; return db.call(this, x); };
  });
  var of = window.fetch;
  window.fetch = function (u) {
    try { if (/iss\.glb/.test(String(u && u.url || u))) S.glb++; } catch (e) {}
    return of.apply(this, arguments);
  };
  function name(cv) {
    return cv.id || (typeof cv.className === "string" && cv.className.split(" ")[0]) || "canvas";
  }
  window.__ewMemSnap = function () {
    var live = S.ctx.filter(function (x) { return !x.gl.isContextLost(); });
    var o = {
      created: S.ctx.length, live: live.length,
      list: live.map(function (x) { return name(x.cv) + " " + x.cv.width + "×" + x.cv.height + (x.cv.isConnected ? "" : " (detached)") + " t" + x.tex + " b" + x.buf; }),
      tex: live.reduce(function (a, x) { return a + x.tex; }, 0),
      buf: live.reduce(function (a, x) { return a + x.buf; }, 0),
      glbFetches: S.glb
    };
    var r = window.__ewSatR;
    if (r && r.info) o.three = { geometries: r.info.memory.geometries, textures: r.info.memory.textures, programs: (r.info.programs || []).length };
    if (performance.memory) o.heapMB = Math.round(performance.memory.usedJSHeapSize / 1048576);
    return o;
  };
  function boot() {
    var d = document.createElement("div");
    d.id = "ew-memdbg";
    d.style.cssText = "position:fixed;left:4px;bottom:calc(4px + env(safe-area-inset-bottom,0px));z-index:2147483647;max-width:96vw;" +
      "font:10px/1.3 ui-monospace,Menlo,monospace;color:#9ff;background:rgba(0,0,0,.72);padding:4px 6px;border-radius:6px;pointer-events:none;white-space:pre";
    document.body.appendChild(d);
    setInterval(function () {
      var s = window.__ewMemSnap();
      var t = "GL live " + s.live + "/" + s.created + "  tex " + s.tex + "  buf " + s.buf + "  glb " + s.glbFetches +
        (s.heapMB != null ? "  heap " + s.heapMB + "MB" : "") +
        (s.three ? "\nEVA three: geo " + s.three.geometries + " tex " + s.three.textures + " prog " + s.three.programs : "") +
        "\n" + s.list.join("\n");
      d.textContent = t;
    }, 1000);
  }
  if (document.body) boot(); else document.addEventListener("DOMContentLoaded", boot);
})();
