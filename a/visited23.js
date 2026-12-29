/* Drop the unused visit store when it holds no saved marks. */
(function () {
  var KEY = "ew_visit_v1";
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
})();
