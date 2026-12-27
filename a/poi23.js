/* t690w — Odesa Oblast networks & services: counts on the Odesa / raion cards, lazy per-category 3D pins on the map, tap → info card. */
(function () {
  "use strict";
  var V = "t698u";
  var BASE = "a/data/poi/";
  var INK = "#e8eef9", SUB = "#a3b3cf", MUTED = "#7a8bab", LINE = "rgba(140,175,230,0.16)";
  var FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif";
  var IDX = null, IDXP = null, DATA = {}, DATAP = {};
  var active = null; // {cat, scope}
  var mounts = [];
  var cardEl = null, cssDone = false, hooked = false;

  var CATS = [
    { id: "np", c: "#e2261c", g: "#ff6b5e", n: ["Нова пошта", "Нова пошта", "Nova Poshta"], u: "br" },
    { id: "ukrposhta", c: "#f5b700", g: "#ffd75e", n: ["Укрпочта", "Укрпошта", "Ukrposhta"], u: "br" },
    { id: "meest", c: "#1f6fd1", g: "#6aa8ff", n: ["Meest", "Meest", "Meest"], u: "br" },
    { id: "silpo", c: "#ff7a00", g: "#ffb15e", n: ["Сильпо", "Сільпо", "Silpo"], u: "st" },
    { id: "atb", c: "#d81e2c", g: "#ff6f78", n: ["АТБ", "АТБ", "ATB"], u: "st" },
    { id: "tavria", c: "#c0262d", g: "#f06a6f", n: ["Таврия В", "Таврія В", "Tavria V"], u: "st" },
    { id: "metro", c: "#0b3a82", g: "#ffe34a", n: ["METRO", "METRO", "METRO"], u: "st" },
    { id: "ukrtelecom", c: "#0a8fd6", g: "#6cc9ff", n: ["Укртелеком", "Укртелеком", "Ukrtelecom"], u: "ob" },
    { id: "tenet", c: "#1aa36f", g: "#6ee7b7", n: ["Tenet", "Tenet", "Tenet"], u: "of" },
    { id: "privat", c: "#3f9b2a", g: "#9be37c", n: ["ПриватБанк · отделения", "ПриватБанк · відділення", "PrivatBank · branches"], u: "br" },
    { id: "privatatm", c: "#2f7d22", g: "#b5f29a", n: ["ПриватБанк · банкоматы и терминалы", "ПриватБанк · банкомати й термінали", "PrivatBank · ATMs & terminals"], u: "at" },
    { id: "ukrnafta", c: "#c8102e", g: "#ff6b7d", n: ["УКРНАФТА", "УКРНАФТА", "UKRNAFTA"], u: "fs" },
    { id: "okko", c: "#0f8a43", g: "#ffd23f", n: ["OKKO", "OKKO", "OKKO"], u: "fs" },
    { id: "wog", c: "#00a651", g: "#8ef0b6", n: ["WOG", "WOG", "WOG"], u: "fs" },
    { id: "market", c: "#f08a24", g: "#ffc078", n: ["Базары и рынки", "Базари та ринки", "Bazaars & markets"], u: "mk", poly: 1 },
    { id: "pharmacy", c: "#16a34a", g: "#5ee08d", n: ["Аптеки", "Аптеки", "Pharmacies"], u: "ph" },
    { id: "pet", c: "#d97706", g: "#fbbf5a", n: ["Зоомагазины", "Зоомагазини", "Pet shops"], u: "st" },
    { id: "hotel", c: "#7c5cf0", g: "#b7a4ff", n: ["Гостиницы", "Готелі", "Hotels"], u: "ht" },
    { id: "museum", c: "#b8892b", g: "#f3d27a", n: ["Музеи", "Музеї", "Museums"], u: "mu" },
    { id: "park", c: "#1f9d55", g: "#86efac", n: ["Парки", "Парки", "Parks"], u: "pa", poly: 1 },
    { id: "parking", c: "#2b5fd9", g: "#8fb2ff", n: ["Автостоянки", "Автостоянки", "Car parks"], u: "pk" },
    { id: "carwash", c: "#0891b2", g: "#7ee3f7", n: ["Автомойки", "Автомийки", "Car washes"], u: "cw" },
    { id: "carrepair", c: "#5b6b82", g: "#b8c4d6", n: ["СТО", "СТО", "Car repair (STO)"], u: "sr" },
    { id: "cemetery", c: "#7d8ba3", g: "#c3cede", n: ["Кладбища Одессы", "Кладовища Одеси", "Odesa cemeteries"], u: "cm", poly: 1 },
    { id: "wwtp", c: "#0ea5c6", g: "#67e0f5", n: ["Очистные сооружения", "Очисні споруди", "Sewage treatment plants"], u: "ww", poly: 1 }
  ];
  var CM = {}; CATS.forEach(function (c) { CM[c.id] = c; });

  function L() { try { if (window.__ewOdL) return window.__ewOdL(); } catch (e) {} var v = "ru"; try { v = localStorage.getItem("ew_lang") || "ru"; } catch (e) {} return v === "uk" || v === "en" ? v : "ru"; }
  function li() { var l = L(); return l === "uk" ? 1 : l === "en" ? 2 : 0; }
  function tr(a) { return a[li()]; }
  function loc(o) { if (!o) return ""; if (typeof o === "string") return o; var l = L(); return o[l] || o.uk || o.ru || o.en || ""; }
  function slav(n, a) { var m10 = n % 10, m100 = n % 100; return m10 === 1 && m100 !== 11 ? a[0] : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? a[1] : a[2]; }
  function fmtN(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\u202f"); }
  var UNITS = {
    br: { ru: ["отделение", "отделения", "отделений"], uk: ["відділення", "відділення", "відділень"], en: ["branch", "branches"] },
    st: { ru: ["магазин", "магазина", "магазинов"], uk: ["магазин", "магазини", "магазинів"], en: ["store", "stores"] },
    ob: { ru: ["объект", "объекта", "объектов"], uk: ["об’єкт", "об’єкти", "об’єктів"], en: ["site", "sites"] },
    of: { ru: ["офис", "офиса", "офисов"], uk: ["офіс", "офіси", "офісів"], en: ["office", "offices"] },
    mk: { ru: ["рынок", "рынка", "рынков"], uk: ["ринок", "ринки", "ринків"], en: ["market", "markets"] },
    ph: { ru: ["аптека", "аптеки", "аптек"], uk: ["аптека", "аптеки", "аптек"], en: ["pharmacy", "pharmacies"] },
    ht: { ru: ["гостиница", "гостиницы", "гостиниц"], uk: ["готель", "готелі", "готелів"], en: ["hotel", "hotels"] },
    cm: { ru: ["кладбище", "кладбища", "кладбищ"], uk: ["кладовище", "кладовища", "кладовищ"], en: ["cemetery", "cemeteries"] },
    at: { ru: ["устройство", "устройства", "устройств"], uk: ["пристрій", "пристрої", "пристроїв"], en: ["device", "devices"] },
    fs: { ru: ["АЗС", "АЗС", "АЗС"], uk: ["АЗС", "АЗС", "АЗС"], en: ["station", "stations"] },
    mu: { ru: ["музей", "музея", "музеев"], uk: ["музей", "музеї", "музеїв"], en: ["museum", "museums"] },
    pa: { ru: ["парк", "парка", "парков"], uk: ["парк", "парки", "парків"], en: ["park", "parks"] },
    pk: { ru: ["стоянка", "стоянки", "стоянок"], uk: ["стоянка", "стоянки", "стоянок"], en: ["car park", "car parks"] },
    cw: { ru: ["мойка", "мойки", "моек"], uk: ["мийка", "мийки", "мийок"], en: ["car wash", "car washes"] },
    sr: { ru: ["СТО", "СТО", "СТО"], uk: ["СТО", "СТО", "СТО"], en: ["shop", "shops"] },
    ww: { ru: ["сооружение", "сооружения", "сооружений"], uk: ["споруда", "споруди", "споруд"], en: ["plant", "plants"] }
  };
  function unit(u, n) { var l = L(), a = UNITS[u][l]; return l === "en" ? (n === 1 ? a[0] : a[1]) : slav(n, a); }
  var T = {
    sec: ["Сети и сервисы", "Мережі та сервіси", "Networks & services"],
    obl: ["Одесская область", "Одеська область", "Odesa Oblast"],
    hide: ["Скрыть", "Сховати", "Hide"],
    back: ["Назад", "Назад", "Back"],
    addr: ["Адрес", "Адреса", "Address"],
    place: ["Населённый пункт", "Населений пункт", "Locality"],
    status: ["Сейчас", "Зараз", "Now"],
    open: ["Открыто", "Відчинено", "Open"],
    closed: ["Закрыто", "Зачинено", "Closed"],
    until: ["до", "до", "until"],
    opensAt: ["откроется", "відчиниться", "opens"],
    allday: ["круглосуточно", "цілодобово", "24 hours"],
    today: ["Сегодня", "Сьогодні", "Today"],
    hours: ["Часы работы", "Час роботи", "Opening hours"],
    dayoff: ["Выходной", "Вихідний", "Day off"],
    type: ["Тип", "Тип", "Type"],
    num: ["Номер", "Номер", "Number"],
    maxW: ["Макс. вес отправления", "Макс. вага відправлення", "Max shipment weight"],
    maxP: ["Макс. вес одного места", "Макс. вага одного місця", "Max weight per piece"],
    maxUP: ["Макс. вес посылки", "Макс. вага посилки", "Max parcel weight"],
    dims: ["Макс. габариты", "Макс. габарити", "Max dimensions"],
    priceCity: ["Цена в пределах города", "Ціна в межах міста", "Price within the city"],
    priceUa: ["Цена по Украине", "Ціна по Україні", "Price across Ukraine"],
    priceSub: ["отделение → отделение, ориентировочно", "відділення → відділення, орієнтовно", "branch → branch, approximate"],
    phone: ["Телефон", "Телефон", "Phone"],
    web: ["Сайт", "Сайт", "Website"],
    landmark: ["Ориентир", "Орієнтир", "Landmark"],
    zip: ["Индекс", "Індекс", "Postcode"],
    pos: ["Оплата картой", "Оплата карткою", "Card payment"],
    yes: ["есть", "є", "yes"],
    intl: ["Международные отправки", "Міжнародні відправлення", "International shipping"],
    store: ["Магазин №", "Магазин №", "Store #"],
    mode: ["Режим", "Режим", "Mode"],
    area: ["Площадь", "Площа", "Area"],
    ha: ["га", "га", "ha"],
    sell: ["Что купить", "Що купити", "What to buy"],
    stars: ["Звёзды", "Зірки", "Stars"],
    rooms: ["Номеров", "Номерів", "Rooms"],
    rel: ["Конфессия", "Конфесія", "Denomination"],
    since: ["Основано", "Засновано", "Established"],
    oper: ["Оператор", "Оператор", "Operator"],
    cap: ["Мощность", "Потужність", "Capacity"],
    raion: ["Район", "Район", "Raion"],
    services: ["Услуги", "Послуги", "Services"],
    fuels: ["Топливо", "Пальне", "Fuel"],
    allday2: ["Круглосуточно", "Цілодобово", "Open 24/7"],
    netPrice: ["Цены сети", "Ціни мережі", "Network prices"],
    netPriceSub: ["средние по сети, на АЗС могут отличаться", "середні по мережі, на АЗС можуть відрізнятися", "network average, may differ by station"],
    entry: ["Вход", "Вхід", "Admission"],
    free: ["бесплатно", "безкоштовно", "free"],
    ticket: ["Цена билета", "Ціна квитка", "Ticket price"],
    tariff: ["Тариф", "Тариф", "Rate"],
    paid: ["Оплата", "Оплата", "Payment"],
    paidY: ["платная", "платна", "paid"],
    paidN: ["бесплатная", "безкоштовна", "free"],
    capP: ["Вместимость", "Місткість", "Capacity"],
    places: ["мест", "місць", "spaces"],
    guard: ["Охрана", "Охорона", "Guarded"],
    selfS: ["Самообслуживание", "Самообслуговування", "Self-service"],
    kg: ["кг", "кг", "kg"], cm: ["см", "см", "cm"], t: ["т", "т", "t"]
  };
  function t(k) { return T[k][li()]; }
  var PROF = {
    auto: ["автомобили, запчасти", "автомобілі, запчастини", "cars and car parts"],
    build: ["стройматериалы", "будматеріали", "building materials"],
    fish: ["рыба и морепродукты", "риба й морепродукти", "fish and seafood"],
    radio: ["электроника, радиодетали", "електроніка, радіодеталі", "electronics and components"],
    books: ["книги", "книги", "books"],
    clothes: ["одежда и вещи", "одяг і речі", "clothes and goods"],
    food: ["продукты", "продукти", "groceries"],
    second: ["вещи б/у", "речі б/в", "second-hand goods"]
  };
  var SVC = { cashin: ["пополнение наличными", "поповнення готівкою", "cash deposit"], fx: ["валюта", "валюта", "foreign currency"] };
  var RELI = { christian: ["христианское", "християнське", "Christian"], jewish: ["иудейское", "юдейське", "Jewish"], muslim: ["мусульманское", "мусульманське", "Muslim"], multifaith: ["межконфессиональное", "міжконфесійне", "multi-faith"] };
  var DN = [["Пн", "Пн", "Mon"], ["Вт", "Вт", "Tue"], ["Ср", "Ср", "Wed"], ["Чт", "Чт", "Thu"], ["Пт", "Пт", "Fri"], ["Сб", "Сб", "Sat"], ["Вс", "Нд", "Sun"]];

  function css() {
    if (cssDone) return; cssDone = true;
    var s = document.createElement("style");
    s.textContent =
      ".ewpoi-sec{margin-top:18px}" +
      ".ewpoi-h{font-size:12.5px;letter-spacing:1.4px;text-transform:uppercase;color:#6ee7b7;font-weight:800;margin-bottom:2px;padding-left:8px;border-left:3px solid #34d399;line-height:1.3}" +
      ".ewpoi-hs{color:" + MUTED + ";font-size:11.5px;margin:0 0 6px 11px}" +
      ".ewpoi-row{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:9px 0;border-top:1px solid " + LINE + "}" +
      ".ewpoi-k{display:flex;align-items:center;gap:8px;color:" + SUB + ";font-size:13px;min-width:0}" +
      ".ewpoi-dot{width:9px;height:9px;border-radius:50%;flex-shrink:0;box-shadow:0 0 0 1.5px rgba(255,255,255,.55),0 1px 3px rgba(0,0,0,.6)}" +
      ".ewpoi-v{padding:4px 0;border:none;background:transparent;cursor:pointer;font-family:inherit;color:#a7f3d0;font-size:14px;font-weight:600;text-decoration:underline;text-decoration-color:rgba(167,243,208,.4);text-underline-offset:3px;touch-action:manipulation;text-align:right;white-space:nowrap}" +
      ".ewpoi-v.on{color:#06281b;background:#6ee7b7;text-decoration:none;border-radius:999px;padding:4px 11px}" +
      ".ewpoi-card{position:fixed;left:0;right:0;bottom:0;z-index:62;pointer-events:none;display:flex;justify-content:center;padding:0 calc(12px + env(safe-area-inset-right,0px)) calc(12px + env(safe-area-inset-bottom,0px)) calc(12px + env(safe-area-inset-left,0px));font-family:" + FONT + ";-webkit-text-size-adjust:100%}" +
      ".ewpoi-in{pointer-events:auto;width:100%;max-width:720px;background:rgba(5,10,24,.95);color:" + INK + ";border:1px solid " + LINE + ";border-radius:16px;box-shadow:0 -10px 40px rgba(0,0,0,.45);overflow:hidden;animation:ewpoiUp .28s cubic-bezier(.2,.8,.2,1)}" +
      "@keyframes ewpoiUp{from{transform:translateY(24px);opacity:0}to{transform:none;opacity:1}}" +
      ".ewpoi-top{position:sticky;top:0;display:flex;align-items:center;gap:10px;padding:10px 12px;border-bottom:1px solid " + LINE + ";background:rgba(5,10,24,.98)}" +
      ".ewpoi-back{display:inline-flex;align-items:center;gap:6px;padding:7px 12px;border-radius:999px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06);color:" + INK + ";font-family:inherit;font-size:14px;font-weight:600;cursor:pointer;touch-action:manipulation}" +
      ".ewpoi-body{padding:12px 16px 16px;max-height:46svh;overflow-y:auto;-webkit-overflow-scrolling:touch}" +
      ".ewpoi-kick{font-size:13px;font-weight:700;margin-bottom:2px;letter-spacing:.2px}" +
      ".ewpoi-title{font-size:17px;font-weight:700;line-height:1.3}" +
      ".ewpoi-r{display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid " + LINE + "}" +
      ".ewpoi-r:first-of-type{border-top:1px solid " + LINE + ";margin-top:10px}" +
      ".ewpoi-rk{color:" + SUB + ";font-size:13px}" +
      ".ewpoi-rv{color:" + INK + ";font-size:14px;font-weight:600;text-align:right;max-width:64%;white-space:pre-line;overflow-wrap:anywhere}" +
      ".ewpoi-rs{color:" + MUTED + ";font-size:11px;font-weight:500;margin-top:2px}" +
      ".ewpoi-rv a{color:#9fd8ff}";
    document.head.appendChild(s);
  }

  function getJSON(u) { return fetch(u, { cache: "force-cache" }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  function loadIdx() { if (IDX) return Promise.resolve(IDX); if (!IDXP) IDXP = getJSON(BASE + "index.json?v=" + V).then(function (j) { IDX = j; return j; }).catch(function (e) { IDXP = null; throw e; }); return IDXP; }
  function loadCat(id) { if (DATA[id]) return Promise.resolve(DATA[id]); if (!DATAP[id]) DATAP[id] = getJSON(BASE + id + ".json?v=" + V).then(function (j) { DATA[id] = j; return j; }).catch(function (e) { DATAP[id] = null; throw e; }); return DATAP[id]; }

  function scopeIdx(scope) { if (!IDX || scope === "obl") return -1; return IDX.raions.indexOf(scope); }
  function countFor(cat, scope) { var c = IDX.cats[cat]; if (!c) return 0; var i = scopeIdx(scope); return i < 0 ? c.n : (c.r[i] || 0); }

  /* ---------- card section ---------- */
  function render(m) {
    var el = m.el; if (!el || !el.isConnected) return;
    el.innerHTML = "";
    if (!IDX) return;
    var sec = document.createElement("div"); sec.className = "ewpoi-sec notr";
    var h = document.createElement("div"); h.className = "ewpoi-h"; h.textContent = t("sec"); sec.appendChild(h);
    var raionName = "";
    try { if (m.scope !== "obl" && window.__EW_OD_RAIONS && window.__EW_OD_RAIONS[m.scope]) raionName = window.__EW_OD_RAIONS[m.scope][L()] || ""; } catch (e) {}
    var hs = document.createElement("div"); hs.className = "ewpoi-hs"; hs.textContent = raionName || t("obl"); sec.appendChild(hs);
    var any = 0;
    CATS.forEach(function (c) {
      var n = countFor(c.id, m.scope); if (!n) return; any++;
      var row = document.createElement("div"); row.className = "ewpoi-row";
      var k = document.createElement("div"); k.className = "ewpoi-k";
      var dot = document.createElement("span"); dot.className = "ewpoi-dot"; dot.style.background = "radial-gradient(circle at 35% 30%," + c.g + "," + c.c + " 70%)";
      var nm = document.createElement("span"); nm.textContent = tr(c.n);
      k.appendChild(dot); k.appendChild(nm);
      var on = active && active.cat === c.id && active.scope === m.scope;
      var b = document.createElement("button"); b.type = "button"; b.className = "ewpoi-v" + (on ? " on" : "");
      b.textContent = on ? fmtN(n) + " · " + t("hide") : fmtN(n) + " " + unit(c.u, n);
      b.onclick = function (ev) { ev.stopPropagation(); toggle(c.id, m.scope, el); };
      row.appendChild(k); row.appendChild(b); sec.appendChild(row);
    });
    if (any) el.appendChild(sec);
  }
  function renderAll() { mounts = mounts.filter(function (m) { return m.el && m.el.isConnected; }); mounts.forEach(render); }

  function mount(el, scope) {
    if (!el) return;
    css();
    var m = null;
    for (var i = 0; i < mounts.length; i++) if (mounts[i].el === el) m = mounts[i];
    if (!m) { m = { el: el, scope: scope }; mounts.push(m); } else m.scope = scope;
    if (!hooked) { hooked = true; window.addEventListener("ew-lang", function () { renderAll(); if (active) refreshLabels(); if (cardEl && cardEl._it) openCard(cardEl._cat, cardEl._it); }); }
    loadIdx().then(function () { render(m); }).catch(function () {});
  }
  function unmount(el) {
    mounts = mounts.filter(function (m) { return m.el !== el; });
    // Card closed (Back / another selection): hide the layer that card opened. Debounced so a React re-mount does not flicker it off.
    setTimeout(function () {
      mounts = mounts.filter(function (m) { return m.el && m.el.isConnected; });
      if (active && !mounts.some(function (m) { return m.scope === active.scope; })) hide();
    }, 400);
  }

  /* ---------- map layers ---------- */
  function map() { return window.__map; }
  var SRC = "ewpoi", SRCP = "ewpoi-poly";
  var LAYERS = ["ewpoi-fill", "ewpoi-line", "ewpoi-shadow", "ewpoi-pin", "ewpoi-label"];
  function pinImage(c) {
    var dpr = 2, W = 30, H = 42, cv = document.createElement("canvas");
    cv.width = W * dpr; cv.height = H * dpr;
    var x = cv.getContext("2d"); x.scale(dpr, dpr);
    var cx = W / 2, cy = 14, r = 11.5;
    // needle
    var ng = x.createLinearGradient(cx - 2, 0, cx + 2, 0); ng.addColorStop(0, "#c9d3e2"); ng.addColorStop(.5, "#ffffff"); ng.addColorStop(1, "#7d8796");
    x.fillStyle = ng; x.beginPath(); x.moveTo(cx - 1.6, cy + 6); x.lineTo(cx + 1.6, cy + 6); x.lineTo(cx + .35, H - 1.5); x.lineTo(cx - .35, H - 1.5); x.closePath(); x.fill();
    // head shadow
    x.save(); x.shadowColor = "rgba(0,0,0,.55)"; x.shadowBlur = 4; x.shadowOffsetY = 1.5;
    x.fillStyle = c.c; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill(); x.restore();
    // sphere shading
    var g = x.createRadialGradient(cx - 4, cy - 5, 1, cx, cy, r);
    g.addColorStop(0, c.g); g.addColorStop(.45, c.c); g.addColorStop(1, shade(c.c, -0.45));
    x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill();
    // rim
    x.lineWidth = 1.4; x.strokeStyle = "rgba(255,255,255,.85)"; x.beginPath(); x.arc(cx, cy, r - .2, 0, Math.PI * 2); x.stroke();
    // inner core
    x.fillStyle = "rgba(255,255,255,.95)"; x.beginPath(); x.arc(cx, cy, 3.6, 0, Math.PI * 2); x.fill();
    // specular
    var sg = x.createRadialGradient(cx - 4.5, cy - 5.5, 0, cx - 4.5, cy - 5.5, 5.5);
    sg.addColorStop(0, "rgba(255,255,255,.75)"); sg.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = sg; x.beginPath(); x.arc(cx - 4.5, cy - 5.5, 5.5, 0, Math.PI * 2); x.fill();
    var d = x.getImageData(0, 0, cv.width, cv.height);
    return { width: cv.width, height: cv.height, data: new Uint8Array(d.data.buffer) };
  }
  function shade(hex, p) {
    var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    var f = function (v) { return Math.max(0, Math.min(255, Math.round(p < 0 ? v * (1 + p) : v + (255 - v) * p))); };
    return "rgb(" + f(r) + "," + f(g) + "," + f(b) + ")";
  }
  /* t701u — Nova Poshta: realistic premium 3D of the official red emblem (official favicon.svg path from novaposhta.ua, #DA291C). */
  var NP_PATH = "M28.0711 38.7957V29.2681H20.0583V38.7957H13.9472L21.3858 46.3158C21.7409 46.6754 22.1626 46.9606 22.6269 47.1552C23.0911 47.3499 23.5887 47.4501 24.0913 47.4501C24.5939 47.4501 25.0915 47.3499 25.5557 47.1552C26.02 46.9606 26.4417 46.6754 26.7968 46.3158L34.2354 38.7957H28.0711ZM9.92264 34.7383V14.242L2.48403 21.7621C2.12769 22.1207 1.84494 22.5469 1.652 23.0163C1.45906 23.4856 1.35974 23.9889 1.35974 24.4972C1.35974 25.0055 1.45906 25.5088 1.652 25.9782C1.84494 26.4475 2.12769 26.8737 2.48403 27.2323L9.92264 34.7383ZM20.0583 10.1988V19.7263H28.0711V10.1988H34.1934L26.7548 2.68429C26.3997 2.32473 25.978 2.03948 25.5137 1.84485C25.0495 1.65022 24.5519 1.55005 24.0493 1.55005C23.5467 1.55005 23.0491 1.65022 22.5849 1.84485C22.1206 2.03948 21.6989 2.32473 21.3438 2.68429L13.9052 10.2044L20.0583 10.1988ZM45.6314 21.7621L38.1927 14.242V34.7383L45.6314 27.2323C45.987 26.8734 46.2692 26.447 46.4617 25.9777C46.6542 25.5084 46.7533 25.0053 46.7533 24.4972C46.7533 23.9891 46.6542 23.4861 46.4617 23.0167C46.2692 22.5474 45.987 22.1211 45.6314 21.7621V21.7621Z";
  function npLogoImage() {
    var dpr = 3, S = 40, DEP = 9, cv = document.createElement("canvas");
    cv.width = S * dpr; cv.height = (S + DEP + 2) * dpr;
    var x = cv.getContext("2d"); x.scale(dpr, dpr);
    var k = (S - 6) / 48, ox = (S - 48 * k) / 2, oy = 2;
    var path = new Path2D(NP_PATH);
    function at(dx, dy, fill) { x.save(); x.translate(ox + dx, oy + dy); x.scale(k, k); x.fillStyle = fill; x.fill(path); x.restore(); }
    // cast shadow under the emblem
    x.save(); x.shadowColor = "rgba(0,0,0,.5)"; x.shadowBlur = 5; x.shadowOffsetY = 2; at(0, DEP * 0.55, "rgba(0,0,0,.35)"); x.restore();
    // extrusion: stacked slices from back (dark) to front
    var steps = DEP * dpr;
    for (var i = steps; i >= 1; i--) {
      var f = i / steps; // 1 = back
      at(i / dpr * 0.42, i / dpr, "rgb(" + Math.round(120 - 40 * f) + "," + Math.round(18 - 6 * f) + "," + Math.round(12 - 4 * f) + ")");
    }
    // front face with glossy gradient
    x.save(); x.translate(ox, oy); x.scale(k, k);
    var g = x.createLinearGradient(0, 0, 30, 48);
    g.addColorStop(0, "#ff5a48"); g.addColorStop(.35, "#e8331f"); g.addColorStop(.7, "#d4231a"); g.addColorStop(1, "#a8170f");
    x.fillStyle = g; x.fill(path);
    // rim light on the upper-left edges
    x.lineWidth = 0.9 / k; x.strokeStyle = "rgba(255,255,255,.55)"; x.clip(path);
    x.translate(-0.7 / k, -0.7 / k); x.stroke(path);
    x.restore();
    // soft specular sweep across the top
    x.save(); x.translate(ox, oy); x.scale(k, k); x.clip(path);
    var sg = x.createLinearGradient(0, 0, 20, 26);
    sg.addColorStop(0, "rgba(255,255,255,.42)"); sg.addColorStop(.45, "rgba(255,255,255,.06)"); sg.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = sg; x.fillRect(0, 0, 48, 48); x.restore();
    var d = x.getImageData(0, 0, cv.width, cv.height);
    return { width: cv.width, height: cv.height, data: new Uint8Array(d.data.buffer) };
  }
  /* t706u/t707u/t708u — Silpo, ATB, Tavria V: premium 3D of the user's logo artwork (cut out, 3x upscaled, drawn once). */
  var BRAND_LOGO = {
    silpo: { side: "#5a2a02", dep: 6, w: 56, src: "data:image/webp;base64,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" },
    atb: { side: "#021f3d", dep: 6, w: 40, src: "data:image/webp;base64,UklGRrIaAABXRUJQVlA4WAoAAAAQAAAAdwAAdwAAQUxQSDMDAAABDjm2bauNJKmauSNmjj2DZmYeA1PWPYOqqJmjwqE0MzMzhwatZbb0b0d0n57+V0RAtG0lbsWFYgglfaMD8AOMDH5bP5J0M9Yc7LxwPx/WQZpIp1szo/pTWZ9mQawl6XLbe2/9DJuEld7tOUeyzSSDOJJDl566F1ZQKrii1Cehc6IV3Du1NPHIfoYMAkvqgpPPqn6WDXwbuqZahj25ICi7qwlxyNF7roSqxTy1NdT5aNme0eWBxB9nSvurUEu1ligMovqqfUrMYSw5ueNbqIWiRgo61W/JZI82NmvAEQc+h5ovaeSQVPVzkjHw47JuflA7imfwgLEYfcvx3bWj+AZufPTPDMhtb5r6fYr8cZn1GERK/TjsbKgFjR1O1absF6nMvRYWSmoAxOm1uewXYYzVX8O8GoJUs4RWopIddd2M8LJljkaONPG02B92pMxRyFFNS2oUJFWWuXU5pqkah1SlVZZ+lbGqicwW5yfHwxUxkw/TtSQ7KmIq2xbYcZUWSqaSOF3VNAec/b3I0FiQSdbkHOHrkBthQQ2G0xsMpDnb+Vonc33YlKmNmytiOtOzjZ1kzPsiTSfSOgka675aJ7N9+mgbyvpqm/kmoW0QccTTUhGBKGlWP2A/HqhoDJXQ1X3PhK/FEgYJM+sH9e53VDSKSmjr6Ik/SoJCIqmrVZbtFY2jpEb5MvJdbRSMIO9G+lIdZXdYUCA4TaqDiLuBRjf6SdX9eVpUKFDTym3H09XeSM4JHYVDX+C9SOL5lksqgsaZZx1PVa7RLuk5DniA+PIg8ZgrlkI4CHMet1eu8S63k72YJExu491Rpd5Opv8KEc2aTV9bEUR2h7SASE6zTlRKLigRiSoPUOlBGoIi1T+ukMIK7nyEO//irjdw11e460nc9TPufgF2f4S7HwTe/+Lu93HPN3DPc3DPr2DP63DPJ1HPY4HPn3HP22HzC7j5FNj8EW6+DDY/iJsPhc3/wua7cfP7sPUMsPUbuPUqsPU5sPVIsPVXsPVmuPV1sPWEsPWTsPWisPWxsPXAqPXPsPXesPXtsPX8qP0LsP0aqP0psP04qP1HqP1WqP1lv7V+Otj+QQIAVlA4IFgXAABQTwCdASp4AHgAPikOhkIhhk5voQYAoS2AGd08P8l6tibnafNAp/8/+7/7tf6f4zd78Xfr1/Tf4D94f6r7+v7R/O/ww+jf5+/1vuAfpR/o/7X/g/+H/gPiA/YD3lfuB+AHwA/qH9k/5n+Z95D+5f7v+X+5D/M/3v2AP7P/j+sA/cj2AP4//hPS+/cD4Ov2j/bj/vfIv+xH/c9gD0AOFO/mfaT/Sfx0/cX2N/Fvo/6z+M/7l+6w+X/GfsB9X/t37F/vP/ufaU8Lfjh/AflL8AX4p/Ev6x+O/9x/9P+3+dD2D7ZvLgzv6QPgI9j/kn9w/wH7Pf3P91PZM/kPQf7DewB+oP94/Jj+2f/D6q/u/9S8W+gB/Lf59/e/8X+0n+o/+n2t/u/+t/x37uf6z2xflP9s/1H+L/dj/M/YJ/F/5V/Zv7n/lf8b/cv/T9U/st/ar2Q/1F+ed3tapLYiHMhCEX0SRPIkum2G8DAY/Ndc1BPUJqnkGXtaE/5jdCvMM6FEeIifC1H4OmeZSZBJ0C+gQz//Xo0fblIbbp530jINe8g6YXAZ7JinpqyLfejLOFoN+TuzD3KGzub54dnLqXnEi8TYq2SVPvZqtz1Anjil5rcNrdfrCrbsZO3huq1KAAL9xawjjxKmVASj0iov2UWzaikcJPpnRt8+T8t//Mo+tuaYSAZT389mR3SCYfi1Zm0i1hQ/QdqKt9IDo8KwVs7JRbBspqc3yugIYJsGLE+Fx9HxNmrk/4A6yFxpQCM/aNWzH2+YEmRHmxJ9EKFgO1ZLoJbEZ3tE3Rj8zS3TDh/01IyollpvsXo6sHjOQTVn0D0caL2Ip7VxF7ZIvjuos1tBvwpQXyagAP7/q1D4ivzNlqm9Q7TewR+Y7cjnC8FtPqzOvPMvfL6o9lhz20qalybtjIsHt05fFhSmI9qSPcGrfmG0NuYGFEyf9cOW3amQVxSVlURf7ra6Ouwjuqgzij7AILvTSX6UrUHzqzOjykflSFxyvZP5g4NBDtwYJ9DXG8TprW+Cxp7EtB30Ev36MkyE063Bjwdi8qTt5OB9pTVAnel2l/yefKlBdPzyMyo6IGIbE8+ieS/tbXgJ+nJOtiLMGrStF6IPOPAuAHBl7sdUp7v3qff4CT1QAdJS3m5ZpHFVTktnuzHW9Y2lxNJqbAjkk8C9roIQI4lYouDMr5axVdzeb0OA4CTMYZ4fBQNagmVjvyW8/m8NW42kjGlaFz8gCPsG1fPmVWVkJNp1s3XhhUVYAhuaMvriwRnx4B+KIdkolr6ON0AxIYqrxduQPnpitWKcol+DIlFX+ka/R9/5E2s5Cr0xszvgXaxZ0LJjt5TBiRi0H4ulSE2Q5uwfsj/Oo/LfRkph4LifSVRqtuod93ySug0mQeE/MXmL4Mzlpq3J5O4lpBnbNIqGLlTSDdi7RFESIq26gCiI6cIxFWxrpDVy7mBtA30mm/hK2Lmw3VmnpQiPtUwdAQDVIP6fF8uzHdXJu61orjaAJWl93qa4A30fvHCNEjjlx5e5gAHcesBVKCrDu05VoS2oCjHVlUL7RjE8yy9Ulpg9CYWviTypm63PmB+nQT4JcqUnAWtqDfTFywq8gQWnmFfJs9rn9I60WV1Tn/ioD4tG+OMRNVeZL9L39fScGGRo6TZXFUVSHKWvatNvYlNzoRYdTg53MJesHK83dOc+hzQmwGsPMn4DyPlm93lVk+R2a5tI2hwOy2OfEMy+xFF+pj2QkNZKEx73yqVmquMEBZPI3RzS307Rvwi1llsfpVrNNapAv7t28fVLxRRSUwbgPYHNz4Ep/TsgIyJ+9VwGSShHH6zFkFPRrgeLIF+f3pG8MuIAys1aaBoWS2NP/HeJvo9+tbh2YkZahpqXu0pr/E+EbL5b6XVehIeMuLgoFozM4a9aqe1Jm6tf4t1J+ozKIe9tg9OPQ1CyPS1H0MV9zVGRSYpcmVLXV+ItBKiNzYyOYoxtBaFBETXxUbbU3ddv4uQfSc2v+BTLrqeYVcd4pWRDdy+XmMx1vlO/sxerqKEBjaNAtaO9aZoaAPnCnT2oJV0dgi0hSYAK6z3T4qZCrELDVvQy3h6McGSDxqMIBeUCC7Po+iXnB8kaB84b3cZjbhbcbCONlMdO8Hdfn3tcXfVXLts/PHrn4T/HMvRTqsFFodakkAPTXLNJn5U+P8icpjB6sRMQGbOyZ4Vc1U2s424xP6Mjo/4y5+QTrkW8EUiLqR+Vs8ECir7cEnXBdywwHRSU7KNJtszOKF3W5Qk59e7AZL53WGrjI25+Mbw4QtmBqornQr3Lf1w9QuefuNuvd43MZGRYQLfSumka4E/LldTd8E5i9iS9vN+vQbeL7blxcjy+tTKdPW/ityhjNLCH6YuoXp0qAcr3XZJ0m00g2nq9MnQrfgiVbNs7cW/rIljf8t5uAzFx3XdjD3Wd9whQrCpJIfRRR4qNS/bvnvGb3kCTTvgIEpw5KMLLdFu3GJUc9vivHalkIlyVPe3b4GXUEQhv+rNhIaAIRoE2UNSJ+w04qvjaJgIQGkiiwUdEZylZGc3jPczdgwgxiI2xpwoAYYTLV+ZfyhDOn//XwYcSHqmQk/VXWklC+RWGMuSq0RcfJ0GFYLW9iiynDjq6DGD1LnxKSxFvQBhyuLn76b4cQC7EsPv30wEMhQaE4txleBiRmpcA//5+V8TU5Da3YGvSZVo6viltPXPlMBP15EWWvXyE1ua9/ERAqC4g7SvFlhpvBzMARlsSLC9KK6uTMre7uTV6sIQ4t94ZapubRMq7Fx0TeSyKZc4BXrftYve/EGhy1t2W4t+vxRkuaMfXgnCDfMFIB8bk6PWkz7+VZ0jUI23uFhEUxlMxZkuEjoovgB4nPaBxzIzxAuAIbq8EngkcY6m5Bz7QHEad23Wn+gW6TZbhwc7g6wZpg/qHHet+H5RAdBNad9JUaYpOnL5EVDBjRrtPxDGdDD7V6DNgw8hlZMXZzlujjxhbxJfO2KtPK8LsHLlFaSCrI5+/SL+uw7cM7cfNNFvjomn9WN3jOmjswrIHUrFN10haaR/TmrB6kV+LHUb/14KhSF1UdPO9xKFz4btqdLqVjL0+7ZbRHcetohNngtzhul7CEOcQaT5/OLu7kquJB99CNC2NTqBC84ahXR5rRO7fLafjJ13YqZ5sQad8PQ6G0YzymzHMLdEWkfzPDrfFwE8fTCDZyKXg2lDDwmOdCjLkWCEqKO/w6N/DWfu2icWrKTW0cakDcfx2NaLgz8yIK0a1HwqpKFo2XAGj2xen2+Go6/vivPTdtFZZ+5wC5QQlPOBKS54hZkHysAnIQ9mJtD29p32KJg29EznhWwNEvmcHr3VrtOv5iUA/tcU4bzbHY3Dd/26X8jLT+/gDeJglx1yy0ZMx/lQivFpUp3xo+vkBbuXKEqYhOFs/c8qVjzQJvP55ptbGZTlo+bILLg2IhbttJoW54Bjb3IrSGIycZcaDs8vnZJQwbUGJTEuafEos+forCdDIhfk5eA7nouQWuO7gV0c8EprL3vX2zKJAvnvsf1nfSa8ONt6ptMjRwO2uf4w3BPlRYhpirYA7cEkgd9V2upNT969UYrH9GKn5tUGPIm7UAawBi7VbZOdp53W8fkh7ZXhNJqYfG1kZfk55tREVkwX1AgF+4lmnGuCqZW/teAcPRBEbRkOrGjYrjmsNfDty58MLcbJWUHPZ7+PuD0KQAQEJshYKVOUK1fQkmaT4RpP79T8C/mFoQa7rFhaXmo4ifJOKeRADpToVgtD0lra3jSOyj84xMO7fKq8EBXz0K2vto92h1StBU2+5gydP3OV6rqLM58aOp6hFYfxsPup+TkY9ERacw9vnZDeB6zZWgWF7MKaRSrxHLkosdr15Bx/Lt4Tkob//opqvnBF2zLGOx89YbdvyRNwq4WDTg21eSRFWb4pKSw25yaN9Zm76N+cFbpAz+y5DUkBcNDCN/LfkLMs5pQ+zWLi+lNMUy7a/Efk0MaeShwXHiFIIuXQ5VSllpJXTOusZwaWnB3jXG/QDe76BF2qOdO2BxmJzmlIdlFnoQGZhA9lgJc5/8VNyq6o2Rs+Fzvtqip1CmbXQqLe6nkzIoEcvLRNyi6ytK8hJnWyTtH0+PaO94SnqQz43rCueVMGeojU+/JLDVvo1bRbvpoybLJ+ZC9WTciEQgQiR2JiOo/DDPMlbPX4Vy1OlFwPmMz53fk2LD7k2eKaF6dkGrqSWemFxP9z1LugC2wh9gs5/qPAnHJO0jaGTnUbb/y8qHXkEyEaaHoCQvvzfaQ94gh11wNyukXiK8OYevaol9KfXGD06cGzNQ3aKViPkTh/on0jQ7kjTCMeRBjeQanXhuo2anZfUZIkUcjfXbtRtQMjrQEGVDan3dTSp+ikZcwHrmTdYZRKFR8J/FcMMdDVF49xdaHgHmasvCnqAMAzHQVFquJ2n+DKtJXwMIjD3e7/BQB464f1+eiJyn1d66criyE4OrUVAV2PViFcPa0vWrFEIOMKqRgX6ziuqSRkjzj2xdXbbAOSChcmcBO2BkeoAzYSbr31mnfGv3aX2DXPVEMHiyv1p2OaHoPG/ll/hxCmOCqKbblM75gyLprybAzM4PC9sSIIew1EVmw+pW5gTW0XDRmZ+QbBvl3VAfjq/JUuz6MEwRDUSuyU5owmKZGg/vEJsTJ6I7/3K6VydPKMm4ADI45hk8nH/+eSrqvmxLYfk8ltheQ+6zGaXDirNBBb28n5E/OlMCWG3dCvB+1S+tmBtQrh0c1BCQtu9Bba0GdtNzr6quBT4uAJoT+xMLHoLKu5dJsZ4d0tHLiGtawv5PSh1Ur9+MMJeiLzu90PxZzGDNSl4THHwbdXQbcvDa0dwe6l6huNAWZSbkJspCPSLuEsslF183XDIjkISO/Lalz+ab9diyggbZQBR//xY1iRGdnpXtiGw3hb2zxtISefKjmAVN31ttIBogqPw/z9eewNy8QOj+rb7gCreygsTVaOUppOr9/zTWs8L+xeZke1D5vSfhqitm2r98zZLYRAsQzxOqfRL1akVmAZxa+tTPnEPiD28cN2KB3okqaegb/EYFL3/frN62FScvPbl2ciMznfmmBjKEf4Q6Lkf4CrlcMbmGYcH/KxAFMs0POhfy2K3q/MojhTATyCe7adF/7TOdPNkOP8Gv9Zs+rYYEsPTy2QILkBjBNeHkUM2lmwKSnIJBxbHMoZZ+aRxpokABnCHZX253g+I/7y9ONugTxFLwTjK3/tted//5esHPkrK+SLCA+iAkOgZVKY+ikXlmiPA4DxcZAsn1lpO+vOGPJAXkrCGq0b4dTiMbX0HPV7AaNPv1ndteKGIkbG3kBfktr7/Z7rRNCW6dxwKO8oW//4oabY+0vBh3+K4KAkKKgVPzsPs7ylmRtL71I7kB7lWeoOgfYF7ouZ7HlvpsbbsOF0ElaBZ67MHM3OeWVyNpPwg/s0iNApLcgjk3tcnFUAvMj0XPLu6+xtXqihLkjTzmDFfMhLq+eTQO55cyGyh88XjIGmIs9US908ke6x6ght3cWp90xGsy31baDu34bl+IbFZQftH5Uhvz00jTA2Edo3Rk9rU6FOJ+e5yry1X/wFu6Of6XXO20H2MllQk5noZhftKv9SUY0N92fHFK6rZOZcTWM3YVH+8T1/FXJzJTjBizA3NLr/Ubwg9rix/yZh9mAbGRacsTgZOBYP5uje8dOT9dKuG955Vuwe0IlhvDNSv2yTzLNtxltoMhT/gPHxNYJhDsePvWBQ+R7wWybJePlBTK477TB9U3eGotOcCmrl2E2yYo5py+L3L3v+Seqj2ARdvhINcCwZ5di4she4YfOHZh0CVYaHaVZbiDffz3paHs6rTT9ctXdfmOPPA3HWoIR/a1EnEEBLNLZqOLNk7RttQsa42kBQAM9sShA8s9isDxeOKVKTPfq2+AnCUG3hRXnVNLNM6ThLZfhKsvAU6ULC5x4FCwxVlzNFhxKy31SSTpKnINbVAVMoAdV3EYJLeplQCPzp7QWlUSy0WcEMOtqT1Ix1/pEns/PMsbApU8QZ/ZmE4aN/+Vf20p7lSkYIxswDvQ1Gp9z32v64mOg1/Km5LU46h8wblf77Q3cw96UPlflj39dajGPKgDQDg6DlnjNQHSkPbH9GLrAAhcqeaL7ehMC/bi9rvmKjB4iZy8zKDz9H7qfqTejGqJsISneg9r5jIvPsmHOoRUuMrXAiW7qOPgehlI1sc/DajHacMLBIuB+yb1DVKKKxYxNYbNAz8MuQihOsyQ9impV33lkZciQKKR+cYHLNvEuTq5r2QGseI+BipJ7wYa6/g+y6qblrX70NwQzz7qSBpw5gu7ahSapyDrzoInkxz4XqEDEeJzTwYVGG5B/PLE8vLG4Nw7G8oFcwUL3PS3wUBcSf9cVe7t4kdR1Dl6AYNF7eGNIxww4or0X38/P23WW9RUIxXPAN7tXgyZuDAfi2zyqg6Le++Vo451vbHK0z60Fq1iXLkO01Y0N55xvbnoNhtMgWH3GZm/Vlb0QQn91Oqj4rewjZh8130OkW3amhjia3a1vlh93o6SbJzU2OaGxLOjRMx7ZxBZpUKvuOQvf6IMQQJriefC9hLoQGHmkbsvu+c9dQrd6aich3V1TuX0myaNkYAqCgF4vBqOPwg5f42gmc8QBxrso1KAAIcZLG1fnYLV/eAS+QU/df0LYz5MH25ygbEP36Vf/6+gn8y3fiNhcksln5F+QUQ6KhzU1D6LazFTpisAtwqhlnVGU3mTHchGPQJpRFRbtAsWTvW3gIrOg8fRQc0VYN4UBWYe4O3tSUyQC0BehJRK6LRSnY+eZKPgBWaDpGuFEbRziwHsjIpPBHe97P3ffXEkvr9KTSXBtX7lslGmg/iKSYPGJOIH6Ssd4kM+9ntU3ZrH29Fs/4WphfT17fSAkKeucG7xYEYoT75Sz4iqmXWRs/dK3pi3TV/S5UgwNm0YpagYCa4KoNTPvFqi83NZBMCIW7CiPvJX2EDvuW8fk/7kAPsGjZ9OyJRm7WobmlzvmKJLSXSg/YeO9E6/6Dg7qD+n4XNXUN4vVObivh5twKVugmom5fSel0f7jnJwYBsjptet6ofEE4mJUQwEbwB2BZa7htd9ZE4qmUG95FtX+T8QHpc+nigVHPIu2UVa5MkyZVPpw7JszXigftK4E45vk4UPa2+1eX6LHSXjxd6MSf8+EJekJVKcNlCbh9bvsELnqDFsYLxkltvPs+mrfi0bwYOVzHkJQmviXo+7zB4dmIs7oaq41KrIFrtB4BRLoPsJ7z5HMNIK34+tKGrWw7BkmkB6wKxBRBP8aTKE1U/ZH4bdJ7kV5BpxyO8EuQqUemX0257fHh9Aj/TzJQHm130qr49oPnLeIxmzD8ieoZsmkpQy89vcw659jAImAkEJKYWcBerPqk+VYBjhsMrEOKPcXOMNRLkxxhu6SvTnxQMBH27M1BjzAPNqYXv+48G75KAD5tyl5kuXi6g9t2pTfFPeP5864gkAOqm+g2A3NnxHOTWzpuiyZ9dA6N3RZRvW8xRok1ImmXtR5OKhBX5kMtZ6OZVwAIHpRBr4Zrw6Ggk09JBcJz1VmnltMdYIwSSjx6dBDVelyLJHLEByvoWavr8B1n1VdgNMlMl1l6+r1WThEg93MMuIeHYG4Tv1XClXRTgwxooNztFpwWyBGlx7cWY8ZWRZemWE2mUI8+Jjow7NT9EC77s8wTOr5GvK5PMHITPCkARQi96MmYFxFXDoYV8EcAWwoCOJZTIk7HlSwLodnxTODxw3Vfol3mygYt6XHVvzRWMSmfCeC5Q/2nz4hf37sDVEK2L8y8QzFTZZzl02seZ4kwTy4w/kmqAklAr4fUZIsLbWDbwFDO/NOZHRoSb7SC0uktehUX6A3kd+cfZF2RBIiExfevKhix/MjgHz5p7QcrX1EidzipI6BX1DZuCSQykAme3DRaWkOSwRX6EAAAAAAA=" },
    tavria: { side: "#5e0f0c", dep: 6, w: 60, src: "data:image/webp;base64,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" },
    metro: { side: "#07183f", dep: 6, w: 60, src: "data:image/webp;base64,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" }, /* t714u: METRO 3D logo, blue rectangle only */
    ukrnafta: { side: "#001226", dep: 6, w: 32, src: "data:image/webp;base64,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" }, /* t722u: Ukrnafta 3D logo from the user image, white background removed, UKRNAFTA word kept */
    okko: { side: "#2f6b10", dep: 6, w: 32, src: "data:image/webp;base64,UklGRiQ3AABXRUJQVlA4WAoAAAAQAAAAigAAswAAQUxQSA0WAAAB90c2aZPk/9NL54hIXMrDAQmObddtc+4HgQSm+18wKYoKuoCI/k8AhxO+T8YXKZC/4nOJTb5JYrLgi8dz2eUvxD7Gk07dWeuLXKxmDjdrSeFw++/eGEeitn3SieRN8i6T9jil4lmSDrRMXh8Ckj3OJdnqF3p4n2m3f0GAPjPv7xe3pAPscd+SDnQBRGNch5KEpW1azd+guVvivjcSHuwt3VkpCY8aO5K0kqQd6ZjO/CelhQRIIAHSRtBc0IAsxkgWktQmU4vtzNh2kpBIahvDgSQBg4Rn8DrX009i24Df/Ty4L5incLVTaHutsGklJdiGq61td3YlyawU/DuAocsabiVgSuCN2ra1kaNt28/zkl1VXQ1VzRDsDjPTTBh7ODTMzMzMzMwzyeAd7jBzhjppCk8a09zTTFVl6zrPH5IlVdn5ea8VERNABxSnehH7xpsveSBEniNFpo2VykDNvkbguVK59w2EipTAUJwr8lyRcIndJlqNo0hqO2ehzw2ifYvTxsmEKoQmiKSjTiJ5bgh80wbsskqcJvmnP0cEOXhn2ozb9hEtJQyQq5xY47mBa61pTfsaoUzCbiRHOOAg9DkgcIFDMF39HZES7KClWNdFhM4nWp8XDMXlqyQldngrjO+SdL7AO8wBTJ8aLcW2peKthLuRjqcyYVW0DMjLCK0SNu8Sp7WybgLS6QJftia5Uf4PbaFs3yVC4YkzOp7KvpvSmOdh7QQkR5m8FaOomE7ueIHfW8PywE4nZER67qWsMZ4OHzhmMI2tor2dBJAQ/m6loI50uhvUaO1MIZvEtZQXnM6unJkKhUOmxnIq3Y13MlG5z2Kx7UCNl5l4KVfW09EDL7KUosJSPHDcVnXKy67VeCfT2+ZqLOKaHkLCmk1Chc7jdaSDBb6JUNTkX3XVzSvxKswvJ9DBtf6IWhGXXcdRYyVOlSKv62iB1+IUTfXDdPEJqrXwv0lIB9PuhSEWUU7CeTQVr4YrSejcCa8wvAjHjXWe3BScKl0Hf0boYNr9SHRaa9z/gGZ9zdM4VYqFPzwZ6NyBV1laQLz7VHToEbwiXfs1FQmdSuSquWIU4Pk4/8KFKiXaS0kSOnbCV0VoLX7i9FQXbU6MKsX5JrXA9DclHUr1AY2tNE4/ISbLnhCn4j1CF7x6xRNIRwqc7UJr4TxoPIRTpSv1euDoG80e6lDKDRpbCc8fBw94Na6sibHvojNpWEJHDnJSQ2gp8cDDm8mC1cGp0KX5ZIMzL+whBKVDcZmlLcRrs7225t9iVLpzOTMvPIRUg9CZVQ7YmXoL5fyeyO1U6mxfyfnnYSqo4x0p8F1rkC/NgeORB7aqV+Ds+t+sF07GRMh2JJFJ62LME+yL1JY8rkZ5YXM87VTSIOQPIp0n4YPWtFaPdNW5A6O8sGXSOWMQId95tgOJdD0eW8XDToGTGhLLCRx1ElEp+ngHClwyCSWrXruQ+uNPJkJpl97T98aFgoF5eMdRuR2jxUvG2Y47iJR2lp+grk5Bl/WPYJ1GmPI/JVdt/zNSbmyql8OGMBGKpty8JfHOM32z4Bl4FbWHnwpGpUpJ4/c4HUe6FrkDOJv2CdzGyIzhdlU6b+BD2syYfhieH/GR4OYn0olE6zeQQtSF3TpqQXBGYrP2VQKdWJLum0hxXg9fNWckNms3vzTRjkRIpYeob4Q5DUaE2H393UKHVc2B0D2G2fvowkeCMfxRuWkijJuCdBKBkEccHd9ujSsYge7KPDj080suInQQ5eMXkuQJf58qt24VH7YYePAKzrtyp9mhaOdQnbYjfTMuGWwxfLHHZJjMw8bLll345RMgrupHOobU+YU17At4DoGxbxSG2ZTLf/iyL52AG+EehI5Z55LYTJs2Hs8Rpj1Ph4vFv9j1vsOIriHlV4ROIXUu2BFTiw1Gi2TAT2B4Pc7/zylHk4qSfR9JhwgwUUUEcFKXjPCT/jgs7N64F1GUrHI+oSNIYOIvenByhW2Ig/rBZ5vKcICh5Lru2hftBAoXLjYTCq4mq/68PhcfDhdami4IQgcMdP/QrCG0dnwFDrhexEh1uYKkAyRMPYqoFPawYwmAxv1PNRsR6p+YINJ+CRP3xJWSLstXqIHwut50JEicPtsDRaU9avT2UaUzd7s4YuPf6DYC4DiKagi0ZcJ5garvBFB/k8Zhs0CvuuRpIsD4MW0gbAepxsKGf4ojNnEjPjxuEp8BIRsUOOCtf3vmMHSkKVt3YVTscu+zaqj/XNJhiYF5N/LCt4qCAId98t4dZmt6kREmumotyjD+DQh2QWLD4BaGrnh29kfsbSQEaq+5dcDMBpq/RRnhyqM41Vt44k41iRM3YJWZcvu3Zn/5DNaNRxJm3GxmjaHBdPBQGWmBt+DDgfErEnTzPLwiF9b9dfVrj2Yo+TMh4awlNjDQMDP7IIERrpxPjHnuVcTw1CiRhAVYVfGphYceRYRwMTVeO2jZ3Y/+7kUERnzCJ0Oa40L0cqicSUhYilaUrk5nYajpqj7ljGa0ZTf89NUH1iAw8iXoH2gCTjooVJjKF0gCa5GKTARTSJOfUZcbzH42lmwSaEch1BAz7jx61q83uJcSDscgUr0L4GbHIeOWxgU1khBUaFezrST6zTqwQKwUTMMhGYbcRv3bn0wYt8Ie1iC0tfiitd98Vz/8gFhOGBdcmIT5MFis3Tu7qSr3R/sWibQVcMPFn7zqRX80USpsGnAsSFVuotz0hi2QcKEN2jchtFdC7R4zG2DBAqyEs9HVR52FUq1ZAv/9maCA8nVr2mVjSdqKGhfEoQHb+tL5WsqXUo/nHRKrMQ9su+nv9+wSIRt4126zhcej0k5oeMjsmrW/xCkp8hCx/lkqjaI8ddkVyyAIuRI49SmznR8EbafA+elPwpVr1EqYbr4jNL9wTAzlogoP/vK63QTMaV1j8l8s2v/1EdoIDcfV+LE4xTWO/3BkORVGAjf/4iZIolM8wEcbKfv2o20kQpi0Tq2E8Jrp1BAvF7juR/dRl2heBg28aIszNkXbB2p8Rpzi5pMPYSYV+vbLj7uIlgHzQpBwSjS2jw7SPiKTVqsVc4EJB2Neyn1d8sV7bdO2dStWLF5ukGgxaowea3yX0D6Bz5hT2H1b44DDQSktSsHdS/59yz1bCVKIGp+3webZhHYRGb86mhcyfewFe1CxW8YRUWDZ/80ELSRJ94Joi3pV2qTGB6wpFHcBraiou6my+YujULQVNV5sDXsLoT1Exz0TU8p6KoxIM7N/zqSXIC3QcL/Fh4K0R+Cb4rSvNJgy4/AXQNIi8GaLA/ujbSG1+RrbiAB3hXt/OQ7VHGXm9mizCe0QmC1CW7va88+0xy6GJAgIXU9ZvLRd5mhsL2L8P542u/5UQEON7pVmZ7eFctiAepu57Zz4uXTI4pwL+wE+bnHzZKQNAt+ySLs37V1TGs2BaLbymhUc+/wh+zGBkS/0LjNru9Tm802zODBoBgzZfyeptEHgZZbS9pbG58tFNw9aVuGZIwm0xVWx0X6YvA444uM3Ldmyc/PCr0xBaUNh+iaLHUC5cFIIQPeMWVMDKO2Y8GZrWieIE99C0KBkg9CWytWx0Q6OlADuQgERFaFNhe2BEe3ujqhQ3oeOQGlvZSE2UtxNVMj1tFYq2rcIbZbwQx0Zbh4E2LxqxYoVq7as670RL2G2pFekvURe86TasLkRoLFk3sPzlq8kfw6xBKm9jNBeKOfGpg9P9AT+d/89/3y8AYyZtsfe+3xvkr4+mJWI4dqLtc1I+LKlw+CmwpZb59y7AZh5/PGH7z+lB7b30b8mlHF2HoG2mSR6HWlVbgH+dfnNz4LMfNW5R40B8FSe6hV+o2VIk0+QtBkq/Y8RK/GYMHDdr+93Eon73rk3mImImP53NLx5SLyE6YKatBvKuDFIBTGw8xdHAEEIXEojipCvTtjUX7MSmJwRatJm1OhJ3csY2rj8EAgBQDkgVVoKPV0Iiw/CS6TJLwFCErSNgLccmBZzC1z3tUcISn7CVZK2gJ4ejA21WizhsuHFB04gK0HbJeHUgQ96oRh44jNzSJTWgbMTc2kxajTAYwfgxcBscPXcv3z2hfsC0h6iC1erU9Ddhr4+BlUKS/Jva5IrXp+CkPCpcS4lHCG789G7bwztEXgQp6jyyKkQKBl4SyuMvQDR3ldT3t1xVUiPEW2DwEUUNuWB0SRCWaFvpVmeszcCymmHplIm373Z9R2SkSc6ablaAWfzv3cSqDDwtVZwAA4kXATqZo6DgIjkgOnyPpERl/BTi7R0WLaQIFSp7L8r8RzhQDFApO+/1qhTOJqoCIC9ijDSAs8fTL0VLF+HONUGuYKYo+w3yQUInGUMbNuyeVvDpLt3/MS+bgADYrwRHWkaHrQmLYVnN+NU3cVZLp4RH38QAUB5mT2xcVeT3DBmwqzDjzz6gBrgtvsgdGQFXmtNayGsRZ2KRTnqLlfJEONReQhZEQR3J9s169M4NOyzJCNKdPShQsEBxKlYhTdtNfJ10G5Bcwi44+QKIuJuBzfUEV7RJSMq8MGJLi18N8GpOND1c7Nmjnvd/nOpSF6VEvxeMYIdeiZhRIhmkjDxWSHfRXAqFFXVGlNvt2a0jAWeeEMXwylJvBzAeD06EgItv2IuOcZYRMppIHfmPGuYGRhs/+vVaKhOQgpXPBOMwAUz0OETeo7sduh58fuCAAiMx53SAfYfh8SZveR74KZDIVC9wIR9Ak1AYt+7SYZNePtjzUCu58AemFA6cPSc7aOB/dEcZ+AuSITqhVGffv0MAVeAh4IOl/I9M3MBt0BW2LeLCgPP22oG4LRc9g+CMowivbefgwsIEDw9CR2ewAXWaEaEojMnRykn2rPIBiMImiMsXYwyrAmftUYiCLkxfppkuP52cUwo6kzZF6F8YPaNzUDR8PPNGMMrPY8PobRO7b3DJfLkgZQ9EaHChE9+neJf+5w4w6vsE43CS6aJDA/yi4OaUsTri8QqCVzy3iFtZV3X/TA4wyxMueEuKyCL90MYLsq7U6lQVpzhF8oKw67lhIq1hERGgmohUf5fUBEZDkFBcFQ6nIYkqAASkqBSTkKiFJUkSDFNcswKSdLC8yTJ8VgsSAtpoUHITbqFXA1SSAJAz7QZU/rr6baNB40GCFJAqFIYkULpAOxz3nu+e9WDi56ed/ufv/z6EycAoYAKY8889YiZU3rJHVrz7OMP3LMBbRHk0m80Ba89crW0EsZ+utcAT6wPQeXor6eC17b8sNFKhDcc3BDA+o5FQQJ7ff6f28ZQeN3Df+9GWgijPr5kXwDzjArAusu/Q8uE64zsVS9vpchZnyL/E6oQeIOR3bIX4i3Y9+Pk39mvgqIf3Whm5i4COC4B+MgpeI5z6L/NoouIkOvuLoFnjipweSMG0mQrLQJJoClA2v3x7yqZVzRiwGWT0dKpEx1Iu2+6CEF0zNVmjWYUijrmHH4g+WG1DaVKaY/JnmNb/cVylPzA5C4kAdLkG5+pS86rLCchX4Q6BIE0+dcFOwISkuttsGlmlLekCYiu3Y4ogGM5IgIgWLoKpdpaFy37iOQLJZ0uEEAYM9qBhIchkHX3HBHJUR+aD+F/D+KARwm09hjI6tLHRCpJaoBn+nCqTdAu3Mn29gCoHDKQGOCpKq0tOoCFf87T9MfN4CBAXL1qwy6tT5g0ow884/yQpIpaHRCAcXWhWnXtwQGE7i4ECPxUDSBRBlau3zhgoyZPndarIYPyBef7GsFp/PKBxUt2kk2mzTznnWRjcr9qBbWElmO7rKLgoU7L7j6ywqjFSc76zz769Iohsj0z9r8s5qT6gwfCv0PGXwkgGsAcOGBpxsPgLKSEkNSQjDC624VqPdQRyXhXD5IJnBhdsbj+SABRcHfg7HXRQDgpzNoenKi3UUtUyBUkadh+LuBcSiiWkCgtR/dSqbtICOSK1/pxsgkfsAhmn6Q7qJAraI3XmINy6KwjyL1aEoon/KjfhFS/RVJIB5ManhF6e6hW6h66MM940ouQW+MyEwjNI1QpLNq7IjjiY488QSKoP46WiV+enQZiMgctUrfTBCG3awwVh8H+OioAykScfJX/GJisGIMUQ7gdA+OQgxFcti7DS+BPISDsKSYFthw3h1z35mikEmf35DnkWzqa1mJjp6A4K3aIlwg8jQPsOyPDpq2UddZnoH8UrQOn3ThOckw/jVCpMPb650uO88EZUVsxrp/sKpTSqzPCnhPIbhsSL7UFBaG3p4Bw5GQnV7G3klQ07Sgj31Zea0kLGNUNOFupcAsCMKYrx6jQnaxIAXCXPPjptv3QKgDTFrzQ3kJoJeQ2q4h5CbkJXk4lx72QCHjMiOncHwapRoFoGZddD6Et3HOSKgK56UBObx0pIYzGwBkYLJQN5Jv+wZNqAFFwB9NH60HyhpqA0FdFP57ZtQlHmNBP+ak4wOZdJYyh7w+4A46dRKjGnd/NxwUwvuwh42zbSnYGVsbZA8DZ8CwO3r8PUkLkwIyz3NWLRG0+2PvtWhTAw2O9QapwZ+OxZ0T3jDZOIcnZugZH2Hu0S6n9EYAV/0UQ08MlKaHcYM3M0yiFd59KvadXyTr3badK4eN08cJgAB4WPxocCPYkhjBjb9ViIr0rMsqieQjAy5FEJU9E60zdaCkI8/ACwo4dJAlzx1set5CUE9tI0DDqPEQA5/6tCggLAInJK00TlRYSuphtUXHZNf/hbeIEO+e7NYCQJCGQ/aM1DQ8DjxQxb2wngbB6Zc0EcF05V7SE2+B2EgjxkIMsAAi3moAx1wOoffQNTUBCVoC+uRFwnnh6+ZNuoGb/fPPh/eTKxJNeM8dSM8wfWy5W4OBPooDov2uaweXflpRg1DcxIXtulwlgumYn4CxYiSHS9YdrLzpwFLlhz9PfP99iAPN/pvZVawTAOfGX69ds2NEMfVNmTCU3xOM/TELRRA0gcPA2BMC5BS+B9hqAkJxHBpe5qxSUr4sBODRWr12/02vjp+/RD6aA2qlw4ECaQSJFY476x6aKFDIjN/CebpeMbvknXgIjV+L+R5uQewviaocPiQNiBFp7VAWi3hU08H2LAqCKOy6ICFlpTnyJB6oNouoAposWJ16ideDUsVEBl+33Yah/J6TkujuOICJkTRrHEiyMmUfVyvEIFSv/6CPXuSPFqxHkxWQwXbg0uNhXbqo1PVM6ou8j4MqsPrBS7pYgibVwz3gBAq+zRo6lpxtZ9xgwNW+BpPuc6AiQJl8kQWTsNWaNNEoxN1dGIwCKPUNN0xgFybh7ENjwpdRpmUhwEuoFpMZfrZE4EsOCTZ4RIdstrRB/3sSmAlg8joCKfnKjmbm7COCAAgufRHJQll8xz0kCRbc8ft0Vq4R8Z/OGRiDt2oS3QHTq4pnkH08Adq9vBixZXQQ4/zXkr5gugsBen/vXtjEUXvvwlfdiTkvxyz75qa//auLkCX1Jc8f6xY8/+fRySLxFlE8dkRghDEhsReCks5uKq9sVd0citx0VBVcbFG8lNvnNuAD2pSMRkARk/wMOOXKvKaO1sXX10gVPP7OOlgBWUDgg8CAAADBlAJ0BKosAtAA+KRCGQiGhCuWnKAwBQlsANJty37J+OncCVR5z+Pv5X/LbUn6F92v3s/yfyH7rervMS8i/RP89/avx9+h39x9Sf6C/3PuAfpn/rf7D/huwB/TP9/+M3wC/ln9e/7/+e90T+3f7n+1e4X9qv93/bP6N8gX8o/tH/c9p3/VewZ/b/9t/8/cC/jv9n9WD/X/+3/Kf8/5E/2a/+f+g/f////YP/Lv7P/7Pz///H0AegB/xf//7j38A/fLuP/5N2mf1n8df3d9jfF/3p9Wf3P/vnTI3D+hv8h+tH0j+pftF/ZP28++n83/kvyA84fjb+x/kX8Av4r/Gv6l+RH9Y/bn3C/4btr85/u3+V/Jz4AvR35D/Xv7f+3P+J/d32lP3T8h/cb60f6/8VfoA/if8g/vH9j/cf/If/j3Wf7x43n0z+mf2b+yfmL9gH8N/kn+D/sX7P/3n/0fbD/I/4X+7/47/Ef2v/y+/H81/r/9+/uH7Xf3r/6/gF/D/4v/XP6f/h/9T/Z//3/uftL9gH7AewZ+mP9M+v9y6ZpNdLy+OkYITKKFJh72cGWkfKk/ZDmr6qPyv5tlxUge+hboChMJFU23LVAv92KHpx/qHvJoVMt7lJrGpvfzuGdVcrZ+nekn0n31j/TGAC7RNYZ7URiZwdrLvMgW0HfpWc3sUtqxHsiVBtAg/LiglQUGSVzAxX9bRTLiu9AjFqTyuHMa4qMHmtDX+VvRdkn0F32pwJ5WwGlNT+/aWl4pE/qOipmqg609R0IF9zfFaUddEK1s0WM6NSAI3xIX7eb8uOvdZmNMblzmQzjVIYvDrWp/FvJ/aaYJWQaalB6+SuyO4sTKFJX9zT+EoXG3NHwAVEjE2GWxM/fFZKkf2ZJtka69e7WEVbKUbnjldtTpRdopKBfZWysbe3U1C6IA76FMtTwmLatq2qWvO32th3JRfvP99miyvhxPG0+SrAOlQIxSF8Yn80Wf4203tvz4IwUxlx8W0UVpFDNUcNnagVc6lU3vJUghHlm2a/8LvW0PtgKd72jNwYLYL4rbmWNs7ONd6RCWgAf6nLsvcv/gcGIRwM4EnuuqAAP7/q1CFVuDRvaavp4K2v8uoo3Ln9HZOOmEkCL7vmq6vXCYdKQWlhMj2fFXsMf6H+3t3XkwOr8BGsnnHFwdWlDlYWWtZLlrD01WPvWLeAWU6sX5sush/VfroarPRs00KNdO1goRfOotuiFnfXfoMLc9YAzVJsiz3Ca96spIda8HPML2/PodbNbKq2mUWFsoNK2QF72CKlU9kiyeZqIhEWOjvy4+On415r/aNDqzOY2u5rH2FT24RAork0TotKCmXgus24hsa1WEjblgVnXCu+LRbL+Gq0gYWxNrXmC5mSetjE7Md8DkKNZy10+YRDk58TjIp0NwzdD1HMbxrvksvZen8rF0fYZiBRC70AfK1uKI2VhF7jD+wIb8tAxLw0HDT7z9VNxMw2pPo1tjTBgQPt/kfYXf1O8lViR1Za1krcXqaUdRPT8ivXhwWR2TPnmd9yIvS/aVcZyIYQIfNQmNxdBriHbOPC6mhurNqi9MwxddC8eUrBiT+ZKxeN+WdqNNmpv6yrQyp9D0ed3au4X4WW2Vs9eBll6yBxcEb+zLKptdUPnsYt90TKqtuU2UmR39el9gPwABYyLQ0aywUHGLxhqHYJbOVhAD437IURXzqQ/BOARqwed9hUDUGtXvI/I/El3o088aoK3RGLMnQVSYSBnApNWDD6d5krZluQwlvyiZ/ztvIAG5uvOsoFSWlfTjXxw6rcTwpZzOYmIC16t40E8o3bx7OhIW6bWruvVa7AxwG6/zfNTTL0SHbvNdF8R6W5dA6gtfrkoUcwHK+K73i4mJvPvAz7W4BE2BUqKa3mH0EqMry15/qVmjPGkTyNB814/kHEQ8NiZmbfqydzOnjblXt1W/oBwyAzxre60T+L5AtHVl7kiQZt9TBwJS9FWokZqf+mCujkJHHfke7MdGMcJPL4zIP1nHMwdk8sl82sMRfWCwBxU+6KVJNeukV+qHVZxwZ3m00FG0GFjhtQ/o8DHg5GxppqwmAmWZzdbgqyc8xLnWFG6DRFXcM4jJnQItLtLYEMjgB6C+hnZEVSggIFLyvOcBa+LUoKvH0/2vzLmMw8eFMfdZGHk8tw9JOF7/3NhRXPPV//8qeSJJIQpJ9TY3e1Hi1hk+owBj9A39ffiPJudH004GYhYAIjjoIaqLUdydHMRWccHD9C19o7RqSEp6Tyc50cvKxI28kItI0dthzHqeiMhbtExdE7AQ31paA+5hmNbgz2zZ6e5c4geTSB3g1cpwWFVhgGb2Inv/II4o62o/Agi1UNUIxMQKMf2BZOUHvmTBBkEhY3/QR1uykB35uE9XCjfBLxURZJNJacjUwagykzDFuREFzBPDOeUr6aQM1XyjTbyIc4x3h4+L0gBoHP8uRcM/QEcQ0Q5UAlUbgACOzjXjW4zeP3LrWO9M1tiEOjuMnNt5a+MrukmdPYpphsEs/E/x/+CHoLry+cmJkfClBgIy34cQu2UTJb+G7xMLcY6Xi4hof/mpGeBu4U4WWmVTIxLtRe+fXUvxEJ/jo0WDuK6iWgAVE1FbNmENpn7MtOMDHcAo/PadSbLc6/IqGhpXwMoZyLfNtxRw50CS41NzE7yBp0uo2GKSGvOHhskGgK9TFol5f8Bf4lM01d4mN1wllU55dL2/ee6O5tocbscriLfbZN6NVCSnbinu3VerxP8LAOeK3+dJrKCCRvqVOVhYSC1X1i2sn05VaOJkFerFhsHxOCMNUXctcTIPhwBle2zG3vhflgTRUM4gNeIvfqxH4+3e9OrFR/6GynZcb4uj6WY7iTYAHUrZ9yc6lqIIgT96D1LMqMdhTfIwpKrj9B9ZWyH6xYL9UrOYBXecSd7sGGpW7f5UImUwdEOckK4viWx5ezbls5aMkBClkvpVgjKJfWYFeb3PJspQ4fFy3C9gHJQcXoC7y5ADfi+wwfA+pk/+37+Po5DcSCOIEJQ/kCO5ob87ETng+fx2rJc5sAAxyXkZgnq4UlrupgaiPgIarzdfJZIFy/7iRGhAm4rtkH2XyUsyI9di0uQFB1SFTmkYr3nPVRaYHy+7XhmE2dMEQprTp4+5C/bGEvxV9ulYRUVkNtoVeKH5A7ewLNFbVsYNUxo5MltMRRWi8iASJZtLpFeEvMccd1G51UvbaNS8rUZekUKP47u12QrdlXoKeQy3M7HLFIYEyJFCbFqwHfzOvdfU70CgjSei98eJGeCIPRzEIQiz1u/cizBvHZCEfEhsmxHyhlsmIPtQnhsB9OUn6UBfNAXdeGpmBBXqiq6Q3V23d14/5LB9daCcis0Moa0KevQYYJT+FlLrakMcZq+Kqvst17st7hworp72JJ0NrUoge6VsQPAFQLEvUrIu54GejftTxDqtwwyeGJOOAtUPelxSOJBnlBTvnu5mWJ0QuKxghsnttgE/YEFioqgelGzRq5fSCVAzGSSLlZ7aUTRtooreFSKgv5ApTjDeOKksWi1Q705YguXQz5T+7S89mT1yBVrMCPNOC9o/ogLazu3LOiwvU216f/gFu4waFPyGmZP/7ufI5CUZg3s0HG3MHqySkrXKABn1NIC4U4r5JE0KcoulrsAIjiU4bEFqSnoLUZayTn7dR6lc/AbPz89UnES1/dk35KXGF0HURJZ6DpHYEuMQXmZWOZUxsty8qcWmqhimDLaH/0HymNlMyQ28gYWy681mzS+yjoeWCx70e06b5FsD32TzObF3thU/5+xyskTGNTh+eFd4d8cvRc3CGN+uDSBNfrzBOhU4IcKWWKNYGHChLIyy6dqp3uC1/7WrzVEP6a6KMXZ53Osxb9Hak7cKQ7uz6d20s/Osk0ryQxBPL/YhPyWDQ0A/SiWpvU3bjNZy2Cr27HZrAhjvykm2V6EomLfz6BgzfwhFfypVBLq6vR9c08OQmXfYtiUdBWv3rOs0rma+rMh8qXBP3xJYT3C2jAQyk5+eKMITN5PLK/lvgh+UgvyzySi1Gy0//PftyM6bPFNSYpk2ZvRV2qQRIzmbKiORAVsF3gYkGBO0rpqkQQHwbhbctZEqBLyCYA4nxSG+7ZFuYHPjXLW16NuxwgrF37+th34cBvlLz9EgDHf39LRZoDMaCMb4Kenk/e/fCh2Zft5wUBzrpg8e833Hnrm5vc1HU+h2MpXkqCv+RqV98hz/gtbs4L4Yeu+OWJjjRrUbZgdwbTNlcw0bcwH+q3QFe6ykS3czLPf/pERlQxbzrO+p2bhx/y/qsGPOan5YoJeJKTia2goML3v5KhBi4JYTkZuHu/XHKN5tH4HGXHUHTHqryZAt9pDhnE6AtqlrStSS+tSiS3FyN3vOXEg7392hH38pDZeVQQ7U4EFgpQXxpWKpH9G/O3K4wWlT0EHjZQgW8KEq8ppRIbaXreIec2QnphkZuu+xqLV+5PFQ3k4NoOSFFjqWIAc6Z2PDP6Yhf8lou05NUaJkdwkhu6Axb7wMUMXf9WNSk+9lfd3YDF9BM7bi+m+rm5dmH+nrntCn/LCsU8JfYPDd9V0P6nWuPuWBxiXarxxNYUb15m6LPN4fFjoXlxGKomarBHlDYybPtdAWudcIJoy/ZokQ5l451yFlMywVlhM4pIq2J0IgPruRtYhNe5c0nqlJmQKJ7yr9XNG5NHPzpk+/NQUWi3btAr1JM7AyXcf2Tr8BOAtThxfbNYinf4M+qagTZiBMM93nqSSQPt1nUqp7glDhWDIR1lbV3CPn6n/Tm9QDH3BHvjdzUdV6CjXgV42OLtv6sLQ6oOVAoJm+hPZgDJ86EeArfFdFKxTLXNmPtk/h19btV76rVHq7O0NS9mAqnl58Y2EYgiuHXsffJOSpg2K9qURogGtJsEDb9NVTO4fhM5Za5A+PGVkyYgkrp3RK7HRn/cbKmCVJraMemb6OGndyCQU+JZhYytueXcajY3+i1wYQT8V2NvhyCHQby+WPzJSdJtjfSesKvMBzyUQNHq6IqifBy3zWvkUHhFkVETCckAsALDYH4fH/V7A/smYJrRoDbutrFO1BjY8Qk8J2mvfb4us63aw35uZgZgC/4Z3o19R2ZHe8VLVTDBD1bHEnK5vzsqqrC22hrtvnGLX2XimPs8haovbiMPe+22KD6KTFHGo6pzMdBrTdejfx5V/zZsLjX12VylyP2AEHqbNiMtKJwXsschyqhy2mWyqm5hNQlthNkcNDikJZXz7cZz1VMt3gecdXYmv/TFcsjO/kXSAooHRPHPzCcqVDL0nrtnqoquMSEvx6udUAMfGgVOzlqEgdEtmg6PSJZjg8pN0UEiOBe6R0fPpKPoPhZHAzTRGCpme5g2jzLcxhPd8UfQpn7LTeQETYs66nXeduP7eaKcfCNkJ0ixk6/DVwOl4ho3A4u+BysZYvOlHQHa0HvJEG+q37Ze59P8KOBbMhFawCZRxic0Myy44kVzGKwuVkYivYUjBs+CS1G6l8s8BbOe0H4EMwa7Sieyq5Qh17mqmRQ23nbOqWsS/1tMQLoksWKwzVJReT6YO4DqPobSMA4hCpKbGlyLH+cAApNxZpkcY+KrMTMx721+aADES0XfZlhd0eWvyCADgaEjQKG+FwAu8VL7AVgy55Sl74VE/bloyLA/j4h4lsskAH6dArrARxrdg+rLZuBYQV7bWfl20V0NC/50xG4AqNdr3C57J9Zt3wj4PtrkkFBa5OsH8nntDsLXKkpcTCm0795+1eQfgxUepHBT22l6Y5lceIbtMF6rKOpVIp7lPM6RzjPCNItWOg/oO5VCC2u4PzsG5Eoefd01v0qmnRaKwTmt92ooGw26xF4im92DiFzt6pii+FYtNLGUzTTzvsLiSch4op+QZ1lwoPNIRzbu4C/PphTUwPQcKqf7YRYBtUmdltHRg4go45iFKr6zOR4ALdkqHHV+50Kxf/A5wtWPF+T5C9jJ1NW+vOQZwyVnmTAkF7adIzw1iWWn9Ig1wjRNjnDNQs5PFkiAu6of60ofI8OQKPwvBZuXbzVn3N9qM0KqQEl90unhK4t6z+qZMdLUrpZKd8TMFQEKKy54KF6//fPylTWOh2iHyctCNUflUG72SkjTC2r/+FfEtKKM4o3/QPyLDJkSPooDHhNVih5+xM3WllEGd2BvvTIGyYBCFiUcCoTqvXDZHPNS9kUhkNbJXr/laPH2wVMJqQFom+NUQHz2wcdR4x+47RcaZBrWOowNXcL+ZCkQokS7KxPBnLCMG21M96aGnBV97oYgtcnngcfW+s7QIIsNC9hRJszNbM9RKg0FQd3rxnuYERVtTjXwcveFnggcGMsuFB8yvQUvU0Opmd5yTBInAqgSrIqWrFvSK85CxspnkprM4jgvy0VEZGpaa3lf5LqeUD8CdsL+MTUaarrnjYapbfMgZ1odK7/c0i+6AT5KORq4xybNyPTnycASn+mKu3CjR0nqYIaDDl+MaVV7KeG9CUki8LcAhaVhviQ9Tr2p4G4ffN1hgYf+rd/1aVowdx7XC0R57MHqY+Ug5/hFQcZxVlc4Uk3fbmMMcvdWfoI3UXQkSp4BdzE3ahPlImiXCOjLGKnJ+EQ71caNWnlks0HFg5CW6O/xMkGdfshtr79vT0FB16aQXL2wsJRT+Y1t9Wos9GL9grL7xGuObU33+d4N3X6XY/fcNCzK9jOPE7IQ0tUMjBev6yVLfyCb1O4mjjH+k69M3vaQK+NpprjWXFRS6rR6O9YB9DOLLztfDJD4K7qqo8RO778CCW+XMr/Uv0seYNPZlVRrPOregYcIdv5pdVyNawkg0ITdXZ/cORyxdMW2fnvmw9mAskEAm8f4voZGDDhEuzHB8F26b/LPSEGwf1GTxh6xsQOcZ7uglVzwvNXzu671Z5QmeaOyzDFtJbmGn+bScmqq5oSpEIts9UE3mlpIZaC9Wv8NUGQUNcVIhT2PQdX2z2k+Nr0PZ2LT9ZtzMOIaAdEsc4EDaolxisbikGEoD/WzL5cYMNCRZjAMJRRT/6/+TwUItPz5JARXGgos0/EkJJ0yC3ZspTbtdjhoC/PUdZ4+CBJHm6zov983njejWba/rV3X8gd1w4H1aMmWkaMtxfhJL/8vmsCNjXUYlR13fygqUxlGrMPqMXg4R+3KnjoaVjbWS+MTcS9EUb54A9zkGlYOAjXRGVF6DZChM80AQa+JUCqpAEytCWekZhyeVEZ+HnkFGFTUSZRjOvnV+0h+1jVJQ0acQzS5QjMoA1+ACfMIMpxzfDC029Jzovx+qUX29Snx4Tpc0Vy+9zVJFskM3KUQxPG38tJMHmlHoINH0pbL7bj5dS9ouBZyULM1nJqryChYQzbDw5zlblfadwDuMTyPNjDIiYdcfYCBMMPfZvYcmCwvSzdzDvE6sH3ctKjTEIIwXkqpPT4NaaHqymm57fbR1NjIdFaKv4m3KRwM8fEnPu/tJzOKGCwJT4LAZSfdsW/vgQ4JZq1ETB599w+kSJ+Tttt+bANBs16+q231oBsC85fPSdJRtFDR84NsN2cPbHiaeKI20iWJBYJJM9MyCFiuHszrJYtKHrNNv2/pfOICgqs7HYYOBLo7yc+/rxHVXhcZ/K3fOkLAJxHAPoVtiCW8ZrXAvUQNjeQw3xX42xsiO2/a4P7MrShQA4AYxUG8yDFtPspHkSbpnLyFtM++/nj6DCe2QZ+ytFMvZpWTq0c26CTBlFLVb7yolK/Ixtw7Ar2wE/issRYSPCoQjH6F6ilA8KrawtS6mMpw3hbibqjzZjmUS4NXRFG5tK+bntPWKX+acZZrLYNTF+jl83x27klwUXUdbqoM9nU9v6fHO0tMt+hzOqJLadkEikRCT0e9KjQy6uaY/FOPAIrXMRCNQU8/1BAqyR93SmKQmD5lzcP0NoCbQkvmUBNKN8gWC3MT/uq08LSlhwqYOPaIn4twByPd4wGg0j+ssme3K/qef2IsYWhiCS5jBjJ0xvAo+yQG+MyNtoCcc7k4P1EMuVhx+ija/ddALpQ9JAfGVU0hPCuErcOZImJhDtB3XrrCluLoEi8UdnaEA/rXY0oKW3myIibsZ8bPdZocKjjD/lgQHShZndxZVzSxgocpglo8LRf19p/b65aR1caaW9bXKJr1x08x8At4gyP0AfSOMjkPHkmKcGkCbsXzeHbD/zSUSTAjXElE0iBfUtLlWOFdPBJAIBKb8uMp3iOEVCM+9M/b2xW8Y77TOMOCzLSG4rGk9k8BUr/BR4tHeEUryoKfuo10UZhjqEoEdA5UeUdqbJz6Nfu1ioWwPKU93h8mjboCO3plqMy/0T4sOnkV2rCuk20XipRZqDCW8pKxSD57e5zCkLB9orCTgqC0KEzfWKcRtwE9VoebW2396UCyDzi4Nom5jAyFQWbPIuP5Ld2edl16aF5R8elWwHbm5PGA0l3ykOdMjp/x/Cz04SL4oLG2L1Iym+o/3U8/pP73EOJzd2EW76W9HPutQl0mLJgeMcYf5hR4cB7SDr3GVMfrBiqLAwqMG6JMD0U6UJ44yiXrKDRMl5mBBSM3/FjSAYz7Sn3BNjRd2sIiA1ZX4Irv1QR55eXgbKsC9BE/rydRyC4THsZduxwXf31akA603dP5/LUPyLiR7M3mlMSmvsn46uP3GniTK6SG3KK4L0YePB1wMFhW6iaKfSNajBBS24UCpetRrcyxyVLbqy8SiZhJkb7k4s0gIdWhSbnWVXrSdgPgNfLmNJsT2oMFRuV4C5NPqDwJGBaBj/g/l5SMoP1tHsz2+f9rpVqnq82FaVv3U1QUmeu341uu3zRrcl99s5vsiIa0L2j5pc1OcSJaScxcVuUmyWE9JuaVclR+Q44SOOvAZVc+xZnzQP/HqEr//V0p8ckh2OsbxAhUJdYDHWQzAZD0B7nPd7e4DgUYq4pZCfGVbFuMfrhTbpYKNmyWprOG0sUuZNJhN5HjO2RCj8vyWp75mGMJYxSj8AgqaqZa/7PhLp/xwFOD8s70PcD9t4vf6pAHymdvIeu+GA4jLtWjkiAunUE9Gt8gOSybcjGRbYpcuEiKEO3TwQ80EaYfM7BiVbpvPeeoBGlpXRv7BbGavKGvnylirheoRmpXoAXsAfFcnZ6Ltt6gDOkvYtaMuHzexxW8GTl+qSHsk0GY/uhc3BEUSN/gHsxn5ArMNrAeYggdRnAAgA7TMKffVu/hcRiNX/YEnjnAhV5PfRaI5d53hcz+MNZzGR6TfPUoitWkLPXnAbv8CJ3EMUyIbY9nLPbBqCy4Yyp73cmk/Z7M9lTTm7tJ6ardWV0n1BDMi0M5/rOKJ3sME4Jq+ThF7mnN+Z6SkM9UCUDJGtScHqL2WPrgtKvRGVfG2iSDwiBOs6lunMxr7hdsBJc/4ovXMUc/3Ak6g4z3Pz1aB1PY2n8cm2DUlfjXOKrPipp+CDF46kCdOELkL9G0ynaoMHs5xttPEzhHCTsDIasQpFDn+juuPNRSgn8r4kLDfKnyDbRw6jM3NCp7v6wcbcnyubBEsXjZhqi+GC2SxxfFBqukcEAb7ynCm9CY7vuqamJDEW6iDSVM1I0RZ3lhwS7sGcNnoS3iP7EZ0KT/ZXzxlm4fXHAnF7cgJfUUgxs0mV8uVYtZx6dPty+QKZJWI8mwroi8UK4QVaW3zG/XRaO/Jstt9q/QrYz+KeEbFB6zwfjtu0LUoEGWy9I2ho47dHBM/RNeurwpXvTUIoGAp42SAYJkGLi+oG/7F+HvfgknxV9fF13au0o1Phkwwzz7eGTMgSldyLRYGxd3rpAe3Cd4H/ZSbKihFuuY8Chj+u/og6pF+DiIrysqN7SGHQ9ghHnuV87I3OfKFdstM8wobN4Epgrld5TZpBE8fPp5aFA8tLiD6Rc1ck4Rt9s1Oyqp2dd+kVtQ+lDH3QGf/dHvUWSgD7cT6LFnW9RSH4f9BfEbAd6xZ+cRjyxxQJYviJxM4YUQubmN1haB0s/l5jfPSvwzHAQOMdlBu0H0VoFFtTAisKIuvCl6S93uPPRp7c2PHgg0l4s+hUDkquORINOQ5A1r02Dht4liaiCJZSYHtDHtjf3pRXMnE2UBKlyhqHU2YiijEnBX6twgIFFajV+xro4CTwMo+UlqIy5YyK1awer65+JzuOyuWQ1p7eq/XAbQWK4ddmY2K6po13bjDbVVhWa8Vbl3i8rWbix4AbfnYqy+Ox8wWKSb7i1FjhWb0aHLSjPr6aK6CTgKWNsTuiqoQvFPBSmN4ec2J2Xw8n0AopEE3K/0BRIWKqLfqoo/5ZofAYLsxXi26Zk8XERC1kp/StFUIiCdmg9RTKxSBwnrHMn/+ZMYOqJzDvUv1RMFhnbGZV98E9VExg4sa/pC5yM5vKjUR6DI0wWH3+F5SarhXw1qB/cigpFlKQuS8PsKvi3a1ujMzU+IZT39BoTnuA5xbIBrQsz5DWOBZQV5NdyA6orMTydi5xL/srGAest6E6UUf5Ec2XWWUV667wNcYw20sbbWlQ6Q3yTrLEezLyCWTAIcp0o5AV9JhM1oWaAeUfu8qNq4ZbOodt9a4VclAjZ2TiIPzj8cW+g9ZB3CgIO9DWMfggDTqbw89/yVU9RNdzAb/A9pB8XA0gilrFlh4l3/FLAym1zo4qO/MQUjP16IPt+LLivR7gknHn+460ZTgwERJujggQRqQHdQfYi/ZbwDqUQ9wfOhtuiX4cC/MIXwSLTOq02FI+5Y/8ACsg7s7rl31K2bhsHwhj2fnxifovq66wlgW2XJt7BYiDoDxmQjficolkCI9RMdzsBIaI+Pb+obwKgvc7aTlUQ7M4tqrdN1HZxizxLqcfqv3HRmUDBFxlRYMVY/JOSyMjOme8oX9EayNKfZlfrCjp/u/P+60TnWgSvF8dnqVVS15SvI3zzubAk5qe2yL4hcxNPd/8eOB+Psd9pdnjbL1u83rHFI3c5JR5m13KAfW9T3SXyWaKJCG5ohpadbITgSk+QvUwmn68mZWrz0wVL9n+YrWrFsIH9wt8ZAKj9Xh2OCeRAX0BT3iIpSJ2DeRaDU3a+B6u1SHpR2Q/rkosknanyBFtXj1ws0ts40RatsUsFp9aM5MoLyNhWWUTjnRMSb5+E5Q7iLUr66A0+YeztmeHZV4vRAW2okOYZ2ry/HcRdYG9Ghngd7QHfG/TtXhY/5YZ7dp0vxSXkEYQmp7X8YUXKkN8Q9iOhuZf0M60YQOBIbyF5nXH1FPfXicb8LfAHFMGyiftq/OD12AAA" }, /* t723u: OKKO 3D logo from the user image, white background removed, OKKO word kept */
    wog: { side: "#013d1b", dep: 6, w: 60, src: "data:image/webp;base64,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" } /* t724u: WOG 3D logo, top-left of the user sheet, green rectangle only */
  };
  var brandImgs = {}, brandWait = {};
  function brandLoad(id) {
    if (brandImgs[id] || brandWait[id]) return;
    brandWait[id] = 1;
    var im = new Image();
    im.onload = function () {
      brandImgs[id] = im;
      var mp = map();
      if (!mp || !active || active.cat !== id) return;
      try { ensureLayers(mp, CM[id]); if (active.items) setData(mp, id, active.items); mp.triggerRepaint(); } catch (e) {}
    };
    im.src = BRAND_LOGO[id].src;
  }
  function brandLogoImage(id) {
    var B = BRAND_LOGO[id], im = brandImgs[id], dpr = 3;
    var lw = B.w, lh = lw * im.naturalHeight / im.naturalWidth, DEP = B.dep, P = 4;
    var W = lw + P * 2 + 2, H = lh + DEP + P * 2 + 2;
    var cv = document.createElement("canvas");
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    var x = cv.getContext("2d"); x.scale(dpr, dpr);
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high";
    // tinted silhouette of the logo (for the extruded sides)
    var sil = document.createElement("canvas");
    sil.width = Math.round(lw * dpr); sil.height = Math.round(lh * dpr);
    var sx = sil.getContext("2d");
    sx.drawImage(im, 0, 0, sil.width, sil.height);
    sx.globalCompositeOperation = "source-in"; sx.fillStyle = B.side; sx.fillRect(0, 0, sil.width, sil.height);
    var ox = P, oy = P;
    // cast shadow
    x.save(); x.shadowColor = "rgba(0,0,0,.5)"; x.shadowBlur = 5; x.shadowOffsetY = 2.5;
    x.drawImage(sil, ox + 0.6, oy + DEP * 0.7, lw, lh); x.restore();
    // extrusion
    var steps = DEP * dpr;
    for (var i = steps; i >= 1; i--) {
      x.globalAlpha = 1;
      x.drawImage(sil, ox + (i / dpr) * 0.35, oy + i / dpr, lw, lh);
    }
    // front face
    x.drawImage(im, ox, oy, lw, lh);
    // gloss: soft diagonal sheen clipped to the logo
    var gl = document.createElement("canvas");
    gl.width = sil.width; gl.height = sil.height;
    var gx = gl.getContext("2d");
    gx.drawImage(im, 0, 0, gl.width, gl.height);
    gx.globalCompositeOperation = "source-atop";
    var g = gx.createLinearGradient(0, 0, gl.width * 0.55, gl.height);
    g.addColorStop(0, "rgba(255,255,255,.38)"); g.addColorStop(.38, "rgba(255,255,255,.10)"); g.addColorStop(.55, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(0,0,0,.10)");
    gx.fillStyle = g; gx.fillRect(0, 0, gl.width, gl.height);
    x.drawImage(gl, ox, oy, lw, lh);
    var d = x.getImageData(0, 0, cv.width, cv.height);
    return { width: cv.width, height: cv.height, data: new Uint8Array(d.data.buffer) };
  }
  function ensureLayers(mp, c) {
    var isNP = c.id === "np", isBrand = !!BRAND_LOGO[c.id], img = isNP ? "ewpoi-np-logo" : isBrand ? "ewpoi-logo-" + c.id : "ewpoi-pin-" + c.id;
    try {
      if (!mp.hasImage(img)) {
        if (isNP) mp.addImage(img, npLogoImage(), { pixelRatio: 3 });
        else if (isBrand) { if (brandImgs[c.id]) mp.addImage(img, brandLogoImage(c.id), { pixelRatio: 3 }); else brandLoad(c.id); }
        else mp.addImage(img, pinImage(c), { pixelRatio: 2 });
      }
    } catch (e) {}
    var logo = isNP || (isBrand && mp.hasImage(img));
    if (!mp.getSource(SRC)) mp.addSource(SRC, { type: "geojson", data: { type: "FeatureCollection", features: [] } });
    if (!mp.getSource(SRCP)) mp.addSource(SRCP, { type: "geojson", data: { type: "FeatureCollection", features: [] } });
    if (!mp.getLayer("ewpoi-fill")) mp.addLayer({ id: "ewpoi-fill", type: "fill", source: SRCP, paint: { "fill-color": c.c, "fill-opacity": ["interpolate", ["linear"], ["zoom"], 9, 0.10, 15, 0.22] } });
    if (!mp.getLayer("ewpoi-line")) mp.addLayer({ id: "ewpoi-line", type: "line", source: SRCP, layout: { "line-join": "round" }, paint: { "line-color": c.g, "line-width": ["interpolate", ["linear"], ["zoom"], 9, 0.8, 15, 2.2], "line-opacity": 0.9 } });
    if (!mp.getLayer("ewpoi-shadow")) mp.addLayer({ id: "ewpoi-shadow", type: "circle", source: SRC, paint: { "circle-color": "#000", "circle-opacity": 0.38, "circle-blur": 0.9, "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, 1.6, 12, 3.4, 16, 5.5], "circle-pitch-alignment": "map", "circle-pitch-scale": "viewport" } });
    if (!mp.getLayer("ewpoi-pin")) mp.addLayer({ id: "ewpoi-pin", type: "symbol", source: SRC, layout: { "icon-image": img, "icon-anchor": "bottom", "icon-allow-overlap": true, "icon-ignore-placement": true, "icon-pitch-alignment": "viewport", "icon-rotation-alignment": "viewport", "icon-size": ["interpolate", ["linear"], ["zoom"], 6, 0.5, 10, 0.68, 13, 0.86, 16, 1.0], "symbol-sort-key": ["-", 0, ["get", "y"]], "symbol-z-order": "source" } });
    if (!mp.getLayer("ewpoi-label")) mp.addLayer({ id: "ewpoi-label", type: "symbol", source: SRC, minzoom: 11.2, layout: { "text-pitch-alignment": "viewport", "text-rotation-alignment": "viewport", "text-field": ["get", "l"], "text-font": ["Noto Sans Bold"], "text-size": ["interpolate", ["linear"], ["zoom"], 11, 11, 16, 13], "text-anchor": "left", "text-offset": [0.95, -1.35], "text-max-width": 11, "text-optional": true, "text-padding": 2, "text-allow-overlap": false }, paint: { "text-color": "#ffffff", "text-halo-color": "rgba(0,0,0,0.92)", "text-halo-width": 1.7, "text-halo-blur": 0 } });
    try {
      mp.setLayoutProperty("ewpoi-pin", "icon-image", img);
      mp.setLayoutProperty("ewpoi-pin", "icon-anchor", logo ? "center" : "bottom");
      mp.setLayoutProperty("ewpoi-pin", "icon-size", isNP ? ["interpolate", ["linear"], ["zoom"], 6, 0.46, 10, 0.62, 13, 0.82, 16, 1.0] : isBrand ? ["interpolate", ["linear"], ["zoom"], 6, 0.5, 10, 0.68, 13, 0.86, 16, 1.0] : ["interpolate", ["linear"], ["zoom"], 6, 0.5, 10, 0.68, 13, 0.86, 16, 1.0]);
      mp.setLayoutProperty("ewpoi-label", "text-field", isNP ? ["get", "n"] : isBrand ? "" : ["get", "l"]); /* t710u/t712u/t714u/t722u: no text above the Silpo, ATB, Tavria V, METRO, Ukrnafta, OKKO and WOG logos */
      mp.setLayoutProperty("ewpoi-label", "text-font", isNP ? ["Noto Sans Bold"] : ["Noto Sans Regular"]);
      mp.setLayoutProperty("ewpoi-label", "text-anchor", (isNP || (isBrand && logo)) ? "bottom" : "left");
      mp.setLayoutProperty("ewpoi-label", "text-offset", isNP ? [0, -1.55] : (isBrand && logo) ? [0, isBrand && c.id === "atb" ? -1.75 : -1.15] : [0.95, -1.35]);
      mp.setLayoutProperty("ewpoi-label", "text-size", isNP ? ["interpolate", ["linear"], ["zoom"], 11, 11.5, 16, 14] : ["interpolate", ["linear"], ["zoom"], 11, 11, 16, 13]);
      mp.setLayoutProperty("ewpoi-label", "text-allow-overlap", isNP);
      mp.setPaintProperty("ewpoi-label", "text-color", isNP ? "#ffffff" : "#f4f7fb");
      mp.setPaintProperty("ewpoi-label", "text-halo-color", isNP ? "rgba(120,16,10,.95)" : "rgba(4,9,22,.92)");
      mp.setPaintProperty("ewpoi-label", "text-halo-width", isNP ? 1.6 : 1.4);
    } catch (e) {}
    try { mp.setLayoutProperty("ewpoi-pin", "icon-image", img); mp.setPaintProperty("ewpoi-fill", "fill-color", c.c); mp.setPaintProperty("ewpoi-line", "line-color", c.g); } catch (e) {}
    LAYERS.forEach(function (id) { try { mp.setLayoutProperty(id, "visibility", "visible"); } catch (e) {} });
  }
  function labelOf(cat, it) {
    if (cat === "np") return (L() === "en" ? "Nova Poshta " : "Нова пошта ") + (it.t || "");
    if (cat === "meest") return "Meest " + (it.t || "");
    if (cat === "ukrposhta") return it.zip ? (tr(CM.ukrposhta.n) + " " + it.zip) : tr(CM.ukrposhta.n);
    if (cat === "privat" || cat === "privatatm") return ({ ru: "ПриватБанк", uk: "ПриватБанк", en: "PrivatBank" })[L()];
    if (cat === "ukrnafta" || cat === "okko" || cat === "wog") return tr(CM[cat].n);
    if (cat === "silpo" || cat === "atb" || cat === "tavria" || cat === "metro" || cat === "ukrtelecom" || cat === "tenet") return tr(CM[cat].n);
    var n = it.nm ? loc(it.nm) : it.t;
    return n || "";
  }
  function setData(mp, cat, items) {
    var pts = [], polys = [];
    items.forEach(function (it, i) {
      var l = labelOf(cat, it);
      pts.push({ type: "Feature", id: i, properties: cat === "np" ? { i: i, l: l, y: it.y, n: it.n || String(it.t || "").replace(/\D/g, "") } : { i: i, l: l, y: it.y }, geometry: { type: "Point", coordinates: [it.x, it.y] } });
      if (it.g && it.g.length) polys.push({ type: "Feature", properties: { i: i }, geometry: { type: "MultiPolygon", coordinates: it.g } });
    });
    try { mp.getSource(SRC).setData({ type: "FeatureCollection", features: pts }); } catch (e) {}
    try { mp.getSource(SRCP).setData({ type: "FeatureCollection", features: polys }); } catch (e) {}
  }
  function refreshLabels() { var mp = map(); if (!mp || !active || !active.items) return; setData(mp, active.cat, active.items); }
  function scopeItems(j, scope) { var i = scopeIdx(scope); return i < 0 ? j.items : j.items.filter(function (it) { return it.r === i; }); }

  function visiblePad(el) {
    var W = window.innerWidth, H = window.innerHeight, pad = { top: 70, left: 40, right: 60, bottom: 50 };
    try {
      var n = el, best = null;
      while (n && n !== document.body) { var cs = getComputedStyle(n); if (cs.position === "fixed" || cs.position === "absolute") best = n; n = n.parentElement; }
      if (best) {
        var r = best.getBoundingClientRect();
        if (r.width < W * 0.62 && r.left < W * 0.3) pad.left = Math.min(W * 0.62, r.right + 30);
        else if (r.width < W * 0.62) pad.right = Math.min(W * 0.62, W - r.left + 30);
        else if (r.top > H * 0.25) pad.bottom = Math.min(H * 0.7, H - r.top + 30);
      }
    } catch (e) {}
    return pad;
  }
  function fit(mp, items, el) {
    if (!items.length) return;
    var a = 1e9, b = 1e9, c = -1e9, d = -1e9;
    items.forEach(function (it) { a = Math.min(a, it.x); b = Math.min(b, it.y); c = Math.max(c, it.x); d = Math.max(d, it.y); });
    var red = false; try { red = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
    var pad = visiblePad(el);
    try {
      if (c - a < 0.004 && d - b < 0.004) mp.flyTo({ center: [(a + c) / 2, (b + d) / 2], zoom: 15, padding: pad, essential: true, duration: red ? 0 : 1600 });
      else mp.fitBounds([[a, b], [c, d]], { padding: pad, maxZoom: 15, duration: red ? 0 : 1600, essential: true });
    } catch (e) {}
  }

  function toggle(cat, scope, el) {
    if (active && active.cat === cat && active.scope === scope) { hide(); return; }
    var mp = map(); if (!mp) return;
    closeCard();
    active = { cat: cat, scope: scope, items: null };
    renderAll();
    loadCat(cat).then(function (j) {
      if (!active || active.cat !== cat || active.scope !== scope) return;
      var items = scopeItems(j, scope); active.items = items;
      ensureLayers(mp, CM[cat]); setData(mp, cat, items); /* t921u: keep camera still on category toggle */
      try { window.J && J.chime && J.chime("city"); } catch (e) {}
    }).catch(function () { active = null; renderAll(); });
  }
  function hide() {
    active = null; closeCard();
    var mp = map();
    if (mp) {
      LAYERS.forEach(function (id) { try { mp.getLayer(id) && mp.setLayoutProperty(id, "visibility", "none"); } catch (e) {} });
      try { mp.getSource(SRC) && mp.getSource(SRC).setData({ type: "FeatureCollection", features: [] }); mp.getSource(SRCP) && mp.getSource(SRCP).setData({ type: "FeatureCollection", features: [] }); } catch (e) {}
    }
    renderAll();
  }
  // style reloads drop custom layers: put them back
  function watchStyle() {
    var mp = map(); if (!mp || mp.__ewpoiW) return; mp.__ewpoiW = 1;
    mp.on("style.load", function () { if (active && active.items) { try { ensureLayers(mp, CM[active.cat]); setData(mp, active.cat, active.items); } catch (e) {} } });
  }

  /* ---------- hit-testing (called first by the app's map click) ---------- */
  function pick(mp, pt) {
    if (!active || !active.items || !mp || !mp.getLayer("ewpoi-pin")) return false;
    var feats = [];
    try { feats = mp.queryRenderedFeatures([[pt.x - 16, pt.y - 34], [pt.x + 16, pt.y + 8]], { layers: ["ewpoi-pin"] }) || []; } catch (e) {}
    var best = null, bd = 1e9;
    feats.forEach(function (f) { var p = mp.project(f.geometry.coordinates), dd = Math.hypot(p.x - pt.x, p.y - 12 - pt.y); if (dd < bd) { bd = dd; best = f; } });
    if (!best && CM[active.cat].poly) {
      try { var pf = mp.queryRenderedFeatures(pt, { layers: ["ewpoi-fill"] }) || []; if (pf.length) best = pf[0]; } catch (e) {}
    }
    if (!best) return false;
    var it = active.items[best.properties.i]; if (!it) return false;
    openCard(active.cat, it);
    try { window.J && J.chime && J.chime("city"); } catch (e) {}
    return true;
  }

  /* ---------- info card ---------- */
  function kyivNow() {
    try {
      var p = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Kyiv", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
      var o = {}; p.forEach(function (x) { o[x.type] = x.value; });
      var wd = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(o.weekday);
      return { d: wd < 0 ? (new Date().getDay() + 6) % 7 : wd, m: (+o.hour % 24) * 60 + (+o.minute) };
    } catch (e) { var n = new Date(); return { d: (n.getDay() + 6) % 7, m: n.getHours() * 60 + n.getMinutes() }; }
  }
  function hhmm(m) { if (m >= 1440) m = 1440; var h = Math.floor(m / 60), mm = m % 60; return (h < 10 ? "0" : "") + h + ":" + (mm < 10 ? "0" : "") + mm; }
  function ivText(iv) { if (!iv || !iv.length) return t("dayoff"); if (iv.length === 1 && iv[0][0] === 0 && iv[0][1] >= 1440) return t("allday"); return iv.map(function (x) { return hhmm(x[0]) + "–" + hhmm(x[1]); }).join(", "); }
  function status(h) {
    if (!h) return null;
    var n = kyivNow(), today = h[n.d] || [];
    for (var i = 0; i < today.length; i++) {
      var a = today[i][0], b = today[i][1];
      if (b <= a) b += 1440;
      if (n.m >= a && n.m < b) return { open: true, txt: (a === 0 && b >= 1440 ? t("allday") : t("until") + " " + hhmm(b > 1440 ? b - 1440 : b)) };
    }
    var yd = h[(n.d + 6) % 7] || [];
    for (var j = 0; j < yd.length; j++) { var a2 = yd[j][0], b2 = yd[j][1]; if (b2 < a2 && n.m < b2) return { open: true, txt: t("until") + " " + hhmm(b2) }; }
    for (var k = 0; k < 8; k++) {
      var dd = (n.d + k) % 7, iv = h[dd] || [];
      for (var q = 0; q < iv.length; q++) {
        if (k === 0 && iv[q][0] <= n.m) continue;
        return { open: false, txt: t("opensAt") + " " + (k === 0 ? "" : (k === 1 ? ({ ru: "завтра", uk: "завтра", en: "tomorrow" })[L()] : DN[dd][li()]) + " ") + hhmm(iv[q][0]) };
      }
    }
    return { open: false, txt: "" };
  }
  function weekText(h) {
    var groups = [], s = h.map(ivText);
    for (var i = 0; i < 7; i++) { if (groups.length && groups[groups.length - 1].v === s[i]) groups[groups.length - 1].b = i; else groups.push({ a: i, b: i, v: s[i] }); }
    if (groups.length === 1) return ({ ru: "ежедневно ", uk: "щодня ", en: "daily " })[L()] + groups[0].v;
    return groups.map(function (g) { return DN[g.a][li()] + (g.b > g.a ? "–" + DN[g.b][li()] : "") + " " + g.v; }).join("\n");
  }
  function osmHours(s) {
    var m = { Mo: 0, Tu: 1, We: 2, Th: 3, Fr: 4, Sa: 5, Su: 6 };
    return String(s).replace(/\b(Mo|Tu|We|Th|Fr|Sa|Su)\b/g, function (x) { return DN[m[x]][li()]; }).replace(/\boff\b|\bclosed\b/g, t("dayoff").toLowerCase()).replace(/\bPH\b/g, ({ ru: "праздники", uk: "свята", en: "holidays" })[L()]).replace(/\[(\d)\]/g, function (x, n) { return ({ ru: " (" + n + "-й в месяце)", uk: " (" + n + "-й у місяці)", en: " (" + n + (n === "1" ? "st" : n === "2" ? "nd" : n === "3" ? "rd" : "th") + " of month)" })[L()]; }).replace(/;\s*/g, "\n");
  }
  function money(v) { return fmtN(v) + " ₴"; }
  function rowsFor(cat, it) {
    var R = [];
    function add(k, v, sub) { if (v === null || v === undefined || v === "") return; R.push({ k: k, v: String(v), s: sub }); }
    var st = status(it.h);
    if (st) add(t("status"), (st.open ? "● " + t("open") : "● " + t("closed")) + (st.txt ? " · " + st.txt : ""), null, st.open);
    if (st) R[R.length - 1].c = st.open ? "#4ade80" : "#fb7185";
    if (it.h) { var nd = kyivNow().d; add(t("today"), ivText(it.h[nd])); add(t("hours"), weekText(it.h)); }
    else if (it.hr) add(t("hours"), osmHours(it.hr));
    if (it.ty) add(t("type"), loc(it.ty));
    if (cat === "atb" && it.n) add(t("store"), it.n);
    if (it.gs) add(t("mode"), it.gs);
    add(t("addr"), loc(it.a));
    if (it.c) add(t("place"), loc(it.c));
    if (it.lm) add(t("landmark"), it.lm);
    if (it.zip && cat !== "ukrposhta") add(t("zip"), it.zip);
    if (cat === "ukrposhta" && it.zip) add(t("zip"), it.zip);
    if (it.wt) {
      var w = +it.wt;
      if (cat === "ukrposhta") add(t("maxUP"), w + " " + t("kg"));
      else add(t("maxW"), w >= 1000 ? fmtN(w / 1000) + " " + t("t") : w + " " + t("kg"));
    }
    if (it.wp && it.wp !== it.wt) add(t("maxP"), (+it.wp >= 1000 ? fmtN(+it.wp / 1000) + " " + t("t") : it.wp + " " + t("kg")));
    if (it.dm && it.dm[0]) add(t("dims"), it.dm.join(" × ") + " " + t("cm"));
    if (cat === "np" && IDX && IDX.np_price) {
      var P = IDX.np_price, lim = Math.max(+it.wt || 0, +it.wp || 0) || 30;
      var ws = [2, 10, 30, 100, 500, 1000].filter(function (x) { return x <= lim; });
      var line = function (z) { return ws.filter(function (x) { return P[z + "_" + x] != null; }).map(function (x) { return x + " " + t("kg") + " — " + money(P[z + "_" + x]); }).join("\n"); };
      add(t("priceCity"), line("city"), t("priceSub"));
      add(t("priceUa"), line("ua"), t("priceSub"));
    }
    if (it.sv && it.sv.length) add(t("services"), it.sv.map(function (x) { return SVC[x] ? tr(SVC[x]) : x; }).join(", "));
    if (it.tf) add(t("allday2"), t("yes"));
    if (it.fl && it.fl.length) add(t("fuels"), it.fl.join(" · "));
    if (cat === "okko" && IDX && IDX.okko_price) add(t("netPrice"), IDX.okko_price.map(function (p) { return p[0] + " — " + p[1].toFixed(2).replace(".", L() === "en" ? "." : ",") + " ₴/" + (L() === "en" ? "L" : "л"); }).join("\n"), t("netPriceSub"));
    if (cat === "museum") { if (it.fee === "no") add(t("entry"), t("free")); if (it.chg) add(t("ticket"), it.chg); }
    if (cat === "parking") { if (it.fee) add(t("paid"), it.fee === "yes" ? t("paidY") : t("paidN")); if (it.chg) add(t("tariff"), it.chg); if (it.cap) add(t("capP"), fmtN(+it.cap) + " " + t("places")); if (it.sup) add(t("guard"), t("yes")); }
    if (it.ss) add(t("selfS"), t("yes"));
    if (it.pos) add(t("pos"), t("yes"));
    if (it.intl) add(t("intl"), t("yes"));
    if (it.pf && PROF[it.pf]) add(t("sell"), tr(PROF[it.pf]));
    if (it.st) add(t("stars"), "★".repeat(Math.max(0, Math.min(5, parseInt(it.st, 10) || 0))) || it.st);
    if (it.rm) add(t("rooms"), it.rm);
    if (it.rel) add(t("rel"), RELI[it.rel] ? tr(RELI[it.rel]) : it.rel);
    if (it.sd) add(t("since"), it.sd);
    if (it.op) add(t("oper"), it.op);
    if (it.cap && cat !== "parking") add(t("cap"), it.cap);
    if (it.ha) add(t("area"), (it.ha >= 10 ? fmtN(Math.round(it.ha)) : String(it.ha).replace(".", L() === "en" ? "." : ",")) + " " + t("ha"));
    if (it.ph) add(t("phone"), it.ph.replace(/^380(\d{2})(\d{3})(\d{2})(\d{2})$/, "+380 $1 $2 $3 $4"));
    if (it.web) R.push({ k: t("web"), v: it.web, link: 1 });
    try { if (IDX && it.r != null) { var rid = IDX.raions[it.r], rr = window.__EW_OD_RAIONS && window.__EW_OD_RAIONS[rid]; if (rr) add(t("raion"), rr[L()]); } } catch (e) {}
    return R;
  }
  function closeCard() { if (cardEl) { try { cardEl.remove(); } catch (e) {} cardEl = null; } document.removeEventListener("keydown", escKey); }
  function escKey(e) { if (e.key === "Escape") closeCard(); }
  function openCard(cat, it) {
    css(); closeCard();
    var c = CM[cat];
    var w = document.createElement("div"); w.className = "ewpoi-card notr"; w._cat = cat; w._it = it;
    w.addEventListener("click", function (e) { e.stopPropagation(); });
    var inn = document.createElement("div"); inn.className = "ewpoi-in";
    var top = document.createElement("div"); top.className = "ewpoi-top";
    var bk = document.createElement("button"); bk.type = "button"; bk.className = "ewpoi-back";
    bk.innerHTML = '<span style="font-size:18px;line-height:1">←</span>'; bk.appendChild(document.createTextNode(t("back")));
    bk.onclick = function (e) { e.stopPropagation(); closeCard(); };
    top.appendChild(bk);
    var body = document.createElement("div"); body.className = "ewpoi-body";
    var kick = document.createElement("div"); kick.className = "ewpoi-kick"; kick.style.color = c.g; kick.textContent = tr(c.n);
    var title = document.createElement("div"); title.className = "ewpoi-title";
    var ttl = labelOf(cat, it);
    if (it.nm && (cat === "ukrtelecom" || cat === "tenet")) ttl = loc(it.nm) || ttl;
    if (!ttl) ttl = tr(c.n);
    title.textContent = ttl;
    body.appendChild(kick); body.appendChild(title);
    var dsc = it.ds ? (it.ds[L()] || "") : "";
    if (dsc) { var dp = document.createElement("div"); dp.style.cssText = "color:" + SUB + ";font-size:13.5px;line-height:1.5;margin-top:8px"; dp.textContent = dsc; body.appendChild(dp); }
    rowsFor(cat, it).forEach(function (r) {
      var row = document.createElement("div"); row.className = "ewpoi-r";
      var k = document.createElement("div"); k.className = "ewpoi-rk"; k.textContent = r.k;
      var v = document.createElement("div"); v.className = "ewpoi-rv";
      if (r.link) { var a = document.createElement("a"); a.href = r.v; a.target = "_blank"; a.rel = "noopener"; a.textContent = r.v.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""); v.appendChild(a); }
      else { v.textContent = r.v; if (r.c) v.style.color = r.c; }
      if (r.s) { var s = document.createElement("div"); s.className = "ewpoi-rs"; s.textContent = r.s; v.appendChild(s); }
      row.appendChild(k); row.appendChild(v); body.appendChild(row);
    });
    inn.appendChild(top); inn.appendChild(body); w.appendChild(inn);
    document.body.appendChild(w); cardEl = w;
    document.addEventListener("keydown", escKey);
    try { var mp = map(); if (mp && mp.getZoom() < 13.5) mp.easeTo({ center: [it.x, it.y], zoom: Math.max(mp.getZoom(), it.g ? 14 : 15), duration: 900, essential: true, padding: { top: 60, left: 20, right: 20, bottom: Math.min(window.innerHeight * 0.55, 380) } }); } catch (e) {}
  }

  window.__ewPoi = {
    mount: function (el, scope) { watchStyle(); mount(el, scope); },
    unmount: unmount,
    pick: pick,
    hide: hide,
    active: function () { return active; }
  };
})();
