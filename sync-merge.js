// Cloud sync merge: combines the phone's copy and the cloud copy of the data.
// Kept in its own file so it can be unit-tested in Node (see tests/).
(function () {
  'use strict';

  function ver(w) { return w.updated || w.created || 0; }
  // Combine two copies of the data. Nothing is dropped unless it was deleted
  // after its last edit. Local objects are kept when they are as new or newer.
  function merge(a, b) {
    var out = { workouts: [], deleted: {} };
    [a.deleted || {}, b.deleted || {}].forEach(function (d) {
      for (var k in d) out.deleted[k] = Math.max(out.deleted[k] || 0, d[k]);
    });
    var map = {}, order = [];
    a.workouts.concat(b.workouts || []).forEach(function (w) {
      if (!map[w.id]) order.push(w.id);
      if (!map[w.id] || ver(w) > ver(map[w.id])) map[w.id] = w;
    });
    order.forEach(function (id) {
      if (!(out.deleted[id] >= ver(map[id]))) out.workouts.push(map[id]);
    });
    var s = (a.settingsUpdated || 0) >= (b.settingsUpdated || 0) ? a : b;
    out.unit = s.unit || a.unit || 'lb';
    if (s.goals) out.goals = s.goals;
    if (s.aims) out.aims = s.aims;
    if (s.looks) out.looks = s.looks;
    if (s.lookText != null) out.lookText = s.lookText;
    if (s.same) out.same = s.same;
    if (s.queued) out.queued = s.queued;
    if (s.colors) out.colors = s.colors;
    if (s.theme) out.theme = s.theme;
    if (s.style) out.style = s.style;
    if (s.lang) out.lang = s.lang;
    out.settingsUpdated = s.settingsUpdated || 0;
    // Period & About me: one bundle, the newest copy wins (local on a tie).
    var ha = a.health, hb = b.health;
    if (ha || hb) out.health = !hb || (ha && (ha.updated || 0) >= (hb.updated || 0)) ? ha : hb;
    return out;
  }

  var api = { merge: merge, ver: ver };
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.LIFTLOG_MERGE = api;
})();
