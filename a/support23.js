/* Support link and optional GoatCounter. The GoatCounter site code lives in index.html as window.__EW_GOATCOUNTER. */
(function () {
  var JAR = "https://send.monobank.ua/jar/59KzVyJkrK";
  var CODE = String(window.__EW_GOATCOUNTER || "").trim().toLowerCase();
  if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(CODE)) CODE = "";
  var pending = [];

  function lang() {
    var l = "ru";
    try { l = (window.__ewLang && window.__ewLang()) || localStorage.getItem("ew_lang") || "ru"; } catch (e) {}
    return l === "uk" || l === "en" ? l : "ru";
  }

  var T = {
    ru: { btn: "Поддержать проект", heart: "Поддержать проект", jar: "Банка monobank «на мрію»", goal: "Цель: 321 600 ₴", open: "Открыть банку" },
    uk: { btn: "Підтримати проєкт", heart: "Підтримати проєкт", jar: "Банка monobank «на мрію»", goal: "Ціль: 321 600 ₴", open: "Відкрити банку" },
    en: { btn: "Support the project", heart: "Support the project", jar: "monobank jar “на мрію”", goal: "Goal: 321,600 ₴", open: "Open the jar" }
  };
  var THANKS = "Дякую, що підтримуєте проект! Кожен внесок - це крок до омріяного.";

  function trackDonate() {
    try {
      if (window.goatcounter && typeof window.goatcounter.count === "function") {
        window.goatcounter.count({ path: "donate-click", title: "Donate click", event: true });
      } else if (CODE) {
        pending.push(1);
      }
    } catch (e) {}
  }

  function flushPending() {
    if (!window.goatcounter || typeof window.goatcounter.count !== "function") return;
    while (pending.length) {
      pending.pop();
      try { window.goatcounter.count({ path: "donate-click", title: "Donate click", event: true }); } catch (e) {}
    }
  }

  function loadAnalytics() {
    if (!CODE || window.__ewGoatLoaded) return;
    window.__ewGoatLoaded = 1;
    window.goatcounter = window.goatcounter || {};
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://gc.zgo.at/count.js";
    s.setAttribute("data-goatcounter", "https://" + CODE + ".goatcounter.com/count");
    s.onload = function () { setTimeout(flushPending, 0); };
    document.head.appendChild(s);
  }

  function openJar(e) {
    trackDonate();
    /* Let the browser follow the link. iOS standalone PWAs hand target=_blank to Safari. */
    if (e && e.metaKey) return;
  }

  function heartSvg() {
    return '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M12 20.4S3.6 15.2 3.6 9.6A4.4 4.4 0 0 1 12 7.2a4.4 4.4 0 0 1 8.4 2.4c0 5.6-8.4 10.8-8.4 10.8z"/></svg>';
  }

  function dockHeart() {
    var heart = document.getElementById("ew-support-heart");
    var rail = document.querySelector(".rail");
    var src = document.querySelector(".rail-src");
    if (!heart || !rail || !src) return;
    var hidden = getComputedStyle(rail).opacity === "0" || getComputedStyle(rail).pointerEvents === "none";
    heart.style.visibility = hidden ? "hidden" : "visible";
    if (hidden) {
      document.documentElement.style.setProperty("--ew-heart-lift", "0px");
      return;
    }
    var gap = parseFloat(getComputedStyle(rail).getPropertyValue("--ew-rail-gap")) || 5;
    var size = Math.round(src.getBoundingClientRect().width) || 38;
    var lift = size + gap;
    var prev = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--ew-heart-lift")) || 0;
    if (Math.abs(prev - lift) > 0.5) {
      document.documentElement.style.setProperty("--ew-heart-lift", lift + "px");
      window.clearTimeout(dockHeart.tm);
      dockHeart.tm = window.setTimeout(dockHeart, 420);
    }
    var box = src.getBoundingClientRect();
    heart.style.boxSizing = "border-box";
    heart.style.left = Math.round(box.left) + "px";
    heart.style.top = Math.round(box.bottom + gap) + "px";
    heart.style.width = size + "px";
    heart.style.height = size + "px";
    heart.style.right = "auto";
    heart.style.bottom = "auto";
  }

  function ensureHeart() {
    if (document.querySelector(".sp-root")) return;
    var a = document.getElementById("ew-support-heart");
    if (!a) {
      a = document.createElement("a");
      a.id = "ew-support-heart";
      a.className = "ew-support-heart notr";
      a.href = JAR;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.innerHTML = heartSvg();
      a.addEventListener("click", openJar);
      document.body.appendChild(a);
      paint();
    }
    dockHeart();
  }

  function paint() {
    var t = T[lang()];
    var heart = document.getElementById("ew-support-heart");
    if (heart && heart.getAttribute("aria-label") !== t.heart) {
      heart.setAttribute("aria-label", t.heart);
      heart.setAttribute("title", t.heart);
    }
    var card = document.getElementById("ew-support-card");
    if (card) {
      var title = card.querySelector(".ew-support-title");
      var jar = card.querySelector(".ew-support-jar");
      var goal = card.querySelector(".ew-support-goal");
      var open = card.querySelector(".ew-support-open");
      if (title.textContent !== t.btn) title.textContent = t.btn;
      if (jar.textContent !== t.jar) jar.textContent = t.jar;
      if (goal.textContent !== t.goal) goal.textContent = t.goal;
      if (open.textContent !== t.open) open.textContent = t.open;
    }
  }

  function ensureCard(view) {
    if (!view || view.querySelector("#ew-support-card")) return;
    var body = view.querySelector(".src-body") || view;
    var card = document.createElement("div");
    card.id = "ew-support-card";
    card.className = "ew-support-card notr";
    card.innerHTML =
      '<div class="ew-support-title"></div>' +
      '<div class="ew-support-jar"></div>' +
      '<p class="ew-support-thanks"></p>' +
      '<div class="ew-support-goal"></div>' +
      '<a class="ew-support-open" target="_blank" rel="noopener noreferrer"></a>';
    card.querySelector(".ew-support-thanks").textContent = THANKS;
    var link = card.querySelector(".ew-support-open");
    link.href = JAR;
    link.addEventListener("click", openJar);
    if (body.firstChild) body.insertBefore(card, body.firstChild);
    else body.appendChild(card);
    paint();
  }

  function scan() {
    if (!document.querySelector(".sp-root")) ensureHeart();
    var view = document.querySelector(".src-view");
    if (view) ensureCard(view);
    paint();
  }

  var css = document.createElement("style");
  css.id = "ew-support-css";
  css.textContent =
    ".ew-support-heart{position:fixed;z-index:40;left:0;top:0;width:var(--ew-rail-size,38px);height:var(--ew-rail-size,38px);border-radius:12px;display:flex;align-items:center;justify-content:center;color:#ff2d2d;background:rgba(8,12,20,.26);border:1px solid rgba(255,255,255,.16);box-shadow:0 6px 18px rgba(0,0,0,.22),inset 0 1px 0 rgba(255,255,255,.10);text-decoration:none;-webkit-tap-highlight-color:transparent}" +
    ".ew-support-heart:active{transform:scale(.96)}" +
    ".ew-support-card{margin:0 0 14px;padding:12px 14px;border-radius:12px;border:1px solid rgba(251,113,133,.28);background:rgba(251,113,133,.08)}" +
    ".ew-support-title{font-size:15px;font-weight:700;color:#ffe4e6;margin:0 0 4px}" +
    ".ew-support-jar{font-size:13px;color:#fecdd3;margin:0 0 6px}" +
    ".ew-support-thanks{margin:0 0 8px;font-size:13px;line-height:1.4;color:#e8f0ff}" +
    ".ew-support-goal{font-size:12px;color:#a3b3cf;margin:0 0 10px}" +
    ".ew-support-open{display:inline-flex;align-items:center;justify-content:center;min-height:40px;padding:0 14px;border-radius:10px;background:#9f1239;color:#fff;text-decoration:none;font-size:14px;font-weight:650}";
  document.head.appendChild(css);

  loadAnalytics();
  scan();
  var mo = new MutationObserver(scan);
  mo.observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener("ew-lang", paint);
  window.addEventListener("resize", dockHeart);
  window.addEventListener("scroll", dockHeart, true);
  setInterval(function () {
    var heart = document.getElementById("ew-support-heart");
    if (heart && document.querySelector(".sp-root")) {
      heart.remove();
      document.documentElement.style.setProperty("--ew-heart-lift", "0px");
    } else scan();
  }, 800);
})();
