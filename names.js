// Exercise renaming. Kept in its own file so it can be unit-tested in Node.
// Rules: a rename only touches exercises with exactly that name (any case),
// so your own names for similar exercises ("Machine hip thrust" next to
// "Hip thrust") stay separate. If the workout already has the new name,
// the sets join it instead of making a duplicate. Nothing is dropped.
(function () {
  'use strict';

  function low(n) { return String(n || '').trim().toLowerCase(); }

  // match(name) says which exercises to rename; default: exactly `old`.
  function renameIn(w, old, nu, match) {
    match = match || function (n) { return low(n) === low(old); };
    var keep = null;
    w.exercises.forEach(function (e) { if (!keep && low(e.name) === low(nu)) keep = e; });
    w.exercises = w.exercises.filter(function (e) {
      if (e === keep || !match(e.name)) return true;
      if (!keep) { e.name = nu; keep = e; return true; }
      keep.sets = keep.sets.concat(e.sets); return false;
    });
  }

  // Short names (RDL, pulldown…) in past workouts become the full name, once.
  // Only exact shorthands from `alias`, never names you chose to keep, and
  // never in a workout that already has the full name (no merging).
  // Returns true if anything changed.
  function fixShortNames(workouts, alias, keep) {
    var changed = false;
    workouts.forEach(function (w) {
      w.exercises.forEach(function (e) {
        var l = low(e.name), f = alias[l];
        if (!f || low(f) === l || (keep || []).indexOf(l) >= 0) return;
        if (w.exercises.some(function (x) { return low(x.name) === low(f); })) return;
        e.name = f; changed = true;
      });
    });
    return changed;
  }

  var api = { renameIn: renameIn, fixShortNames: fixShortNames };
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.LIFTLOG_NAMES = api;
})();
