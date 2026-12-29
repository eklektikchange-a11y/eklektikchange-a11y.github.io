/* World coverage chip. The percent is the same country coverage as the existing visited-places panel. */
(function () {
  var KEY = "ew_visit_v1";

  function lang() {
    var l = "ru";
    try { l = (window.__ewLang && window.__ewLang()) || document.documentElement.getAttribute("data-lg") || localStorage.getItem("ew_lang") || "ru"; } catch (e) {}
    return l === "uk" || l === "en" ? l : "ru";
  }

  function label() {
    var L = lang();
    return L === "en" ? "Visited share of the world" : L === "uk" ? "Відвідана частка світу" : "Посещённая доля мира";
  }

  function dropEmptyStore() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw == null) return;
      var data = JSON.parse(raw);
      var saved = data && ["countries", "cities", "seas", "oceans", "extraCities"].some(function (k) {
        return Array.isArray(data[k]) && data[k].length;
      });
      if (!saved) localStorage.removeItem(KEY);
    } catch (e) {
      try { localStorage.removeItem(KEY); } catch (e2) {}
    }
  }

  function coverage() {
    try {
      if (typeof window.__ewCoverage === "function") return window.__ewCoverage();
    } catch (e) {}
    return null;
  }

  function ensureChip() {
    if (document.querySelector(".sp-root")) {
      var old = document.getElementById("ew-visit-chip");
      if (old) old.remove();
      return;
    }
    var chip = document.getElementById("ew-visit-chip");
    if (!chip) {
      chip = document.createElement("button");
      chip.id = "ew-visit-chip";
      chip.type = "button";
      chip.className = "ew-visit-chip notr";
      chip.addEventListener("click", function () {
        try { window.__choose && window.__choose({ kind: "visited", id: "WORLD" }); } catch (e) {}
      });
      document.body.appendChild(chip);
    }
    var c = coverage();
    var text = c ? c.world + "%" : "·";
    if (chip.textContent !== text) chip.textContent = text;
    chip.setAttribute("aria-label", label());
    chip.setAttribute("title", label());
  }

  var css = document.createElement("style");
  css.id = "ew-visit-css";
  css.textContent =
    ".ew-visit-chip{position:fixed;z-index:40;left:calc(56px + env(safe-area-inset-left,0px));bottom:calc(46px + env(safe-area-inset-bottom,0px));min-width:52px;height:38px;padding:0 10px;border-radius:12px;border:1px solid rgba(255,255,255,.16);color:#ecfeff;background:rgba(12,18,30,.72);box-shadow:inset 0 1px 0 rgba(255,255,255,.16),0 2px 6px rgba(0,0,0,.32);font:700 13px/38px -apple-system,BlinkMacSystemFont,sans-serif;letter-spacing:.02em}" +
    ".ew-visit-chip:active{transform:scale(.96)}";
  document.head.appendChild(css);

  dropEmptyStore();
  ensureChip();
  var mo = new MutationObserver(ensureChip);
  mo.observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener("ew-lang", ensureChip);
  setInterval(ensureChip, 800);
})();
