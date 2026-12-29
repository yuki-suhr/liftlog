// Gyms: which gym a workout was at, and whose numbers count there.
// db.gyms = [{ id, name }]; the first one is your usual gym. An empty name
// shows as "My gym" / "Other gym". A workout with no gym was at g1.
// Deleting a gym only marks it gone: you can't pick it any more, but its
// workouts keep it. Adding the same name again brings it back.
(function () {
  'use strict';
  var FIRST = 'g1';
  function num(v) { var n = parseFloat(v); return isNaN(n) ? 0 : n; }
  function defaults() { return [{ id: FIRST, name: '' }, { id: 'g2', name: '' }]; }
  function list(db) { return db.gyms && db.gyms.length ? db.gyms : defaults(); }
  function active(db) {
    var on = list(db).filter(function (g) { return !g.gone; });
    return on.length ? on : list(db).slice(0, 1);
  }
  // Your usual gym: new workouts start here.
  function home(db) { return active(db)[0].id; }
  function of(w) { return w.gym || FIRST; }

  function weighted(ex) { return ex.sets.some(function (s) { return num(s.weight) > 0; }); }
  function dumbbell(ex) { return /dumbbell|\bdb\b/i.test((ex.name || '') + ' ' + (ex.variation || '')); }
  // Do an earlier entry's numbers count for this exercise at this gym? Same
  // gym: yes. Another gym: only when the weight feels the same everywhere
  // (dumbbells) or there is no weight (plank, crunches).
  function counts(then, thenEx, now, nowEx) {
    return of(then) === of(now) || !weighted(thenEx) || (dumbbell(thenEx) && dumbbell(nowEx));
  }

  // Put this gym's last numbers into the grey hints. Numbers you ticked or
  // typed never change. last = this gym's last sets, or null the first time
  // there: then the weights go blank.
  function rehint(ex, last) {
    ex.sets.forEach(function (s, j) {
      if (s.done !== false) return;
      var t = s.typed || {}, from = last && (last[j] || last[last.length - 1]);
      if (!last) { if (!t.weight && num(s.weight) > 0) s.weight = ''; return; }
      if (!last[j] && String(s.weight) === '0') return; // "+ Reps with no weight"
      if (!t.reps) s.reps = from.reps;
      if (!t.weight) s.weight = from.weight;
    });
  }

  var api = { FIRST: FIRST, list: list, active: active, home: home, of: of, counts: counts, rehint: rehint };
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.LIFTLOG_GYMS = api;
})();
