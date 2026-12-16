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
  function ensureLayers(mp, c) {
    var isNP = c.id === "np", img = isNP ? "ewpoi-np-logo" : "ewpoi-pin-" + c.id;
    try { if (!mp.hasImage(img)) mp.addImage(img, isNP ? npLogoImage() : pinImage(c), { pixelRatio: isNP ? 3 : 2 }); } catch (e) {}
    if (!mp.getSource(SRC)) mp.addSource(SRC, { type: "geojson", data: { type: "FeatureCollection", features: [] } });
    if (!mp.getSource(SRCP)) mp.addSource(SRCP, { type: "geojson", data: { type: "FeatureCollection", features: [] } });
    if (!mp.getLayer("ewpoi-fill")) mp.addLayer({ id: "ewpoi-fill", type: "fill", source: SRCP, paint: { "fill-color": c.c, "fill-opacity": ["interpolate", ["linear"], ["zoom"], 9, 0.10, 15, 0.22] } });
    if (!mp.getLayer("ewpoi-line")) mp.addLayer({ id: "ewpoi-line", type: "line", source: SRCP, layout: { "line-join": "round" }, paint: { "line-color": c.g, "line-width": ["interpolate", ["linear"], ["zoom"], 9, 0.8, 15, 2.2], "line-opacity": 0.9 } });
    if (!mp.getLayer("ewpoi-shadow")) mp.addLayer({ id: "ewpoi-shadow", type: "circle", source: SRC, paint: { "circle-color": "#000", "circle-opacity": 0.38, "circle-blur": 0.9, "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, 1.6, 12, 3.4, 16, 5.5], "circle-pitch-alignment": "map", "circle-pitch-scale": "viewport" } });
    if (!mp.getLayer("ewpoi-pin")) mp.addLayer({ id: "ewpoi-pin", type: "symbol", source: SRC, layout: { "icon-image": img, "icon-anchor": "bottom", "icon-allow-overlap": true, "icon-ignore-placement": true, "icon-pitch-alignment": "viewport", "icon-rotation-alignment": "viewport", "icon-size": ["interpolate", ["linear"], ["zoom"], 6, 0.5, 10, 0.68, 13, 0.86, 16, 1.0], "symbol-sort-key": ["-", 0, ["get", "y"]], "symbol-z-order": "source" } });
    if (!mp.getLayer("ewpoi-label")) mp.addLayer({ id: "ewpoi-label", type: "symbol", source: SRC, minzoom: 11.2, layout: { "text-field": ["get", "l"], "text-font": ["Noto Sans Regular"], "text-size": ["interpolate", ["linear"], ["zoom"], 11, 11, 16, 13], "text-anchor": "left", "text-offset": [0.95, -1.35], "text-max-width": 11, "text-optional": true, "text-padding": 2, "text-allow-overlap": false }, paint: { "text-color": "#f4f7fb", "text-halo-color": "rgba(4,9,22,.92)", "text-halo-width": 1.4, "text-halo-blur": 0.4 } });
    try {
      mp.setLayoutProperty("ewpoi-pin", "icon-image", img);
      mp.setLayoutProperty("ewpoi-pin", "icon-anchor", isNP ? "center" : "bottom");
      mp.setLayoutProperty("ewpoi-pin", "icon-size", isNP ? ["interpolate", ["linear"], ["zoom"], 6, 0.46, 10, 0.62, 13, 0.82, 16, 1.0] : ["interpolate", ["linear"], ["zoom"], 6, 0.5, 10, 0.68, 13, 0.86, 16, 1.0]);
      mp.setLayoutProperty("ewpoi-label", "text-field", isNP ? ["get", "n"] : ["get", "l"]);
      mp.setLayoutProperty("ewpoi-label", "text-font", isNP ? ["Noto Sans Bold"] : ["Noto Sans Regular"]);
      mp.setLayoutProperty("ewpoi-label", "text-anchor", isNP ? "bottom" : "left");
      mp.setLayoutProperty("ewpoi-label", "text-offset", isNP ? [0, -1.55] : [0.95, -1.35]);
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
      ensureLayers(mp, CM[cat]); setData(mp, cat, items); fit(mp, items, el);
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
