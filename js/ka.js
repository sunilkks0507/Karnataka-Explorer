/* Karnataka Explorer data registry. Load this before any data/districts/*.js file.
   KA.add({...}) can be called many times for one district: district fields come from
   whichever call has them, and places are concatenated in load order. */
(function () {
  "use strict";
  var byId = {}, order = [];
  function add(obj) {
    if (!obj || typeof obj !== "object" || !obj.id) return;
    var d = byId[obj.id];
    if (!d) { d = byId[obj.id] = { id: obj.id, places: [] }; order.push(obj.id); }
    Object.keys(obj).forEach(function (k) {
      if (k === "id") return;
      if (k === "places") {
        if (Array.isArray(obj.places)) obj.places.forEach(function (p) { if (p && p.id) d.places.push(p); });
        return;
      }
      if (d[k] == null || d[k] === "") d[k] = obj[k];
    });
  }
  window.KA = {
    add: add,
    get: function (id) { return byId[id] || null; },
    all: function () { return order.map(function (id) { return byId[id]; }); }
  };
})();
