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
        if (e.named || !f || low(f) === l || (keep || []).indexOf(l) >= 0) return;
        if (w.exercises.some(function (x) { return low(x.name) === low(f); })) return;
        e.name = f; changed = true;
      });
    });
    return changed;
  }

  // Rename one entry by hand (tap its name in a workout). Your name is kept
  // for good: named = when, so sync and auto-fixes never undo it. eid says
  // which exercise it now is. If the workout already has that exercise, the
  // sets join it (nothing dropped).
  function renameEntry(w, ex, nu, eid, now) {
    var keep = w.exercises.filter(function (e) { return e !== ex && ((eid !== ex.eid && e.eid === eid) || low(e.name) === low(nu)); })[0];
    if (keep) {
      keep.sets = keep.sets.concat(ex.sets);
      w.exercises = w.exercises.filter(function (e) { return e !== ex; });
      return keep;
    }
    ex.name = nu; ex.eid = eid; ex.named = now;
    return ex;
  }
  // Rename everywhere: every entry of that exercise (same eid), any name it
  // had. intoEid joins it to another exercise you chose (same name).
  function renameEid(workouts, eid, nu, intoEid, now) {
    workouts.forEach(function (w) {
      w.exercises.filter(function (e) { return e.eid === eid; }).forEach(function (e) {
        // Cable and Machine in one workout stay two entries, each with its own sets.
        var both = intoEid && w.exercises.some(function (x) { return x.eid === intoEid && equipDiff(x, e); });
        if (both) { e.name = nu; e.eid = intoEid; e.named = now; }
        else if (intoEid && intoEid !== eid) renameEntry(w, e, nu, intoEid, now);
        else { e.name = nu; e.named = now; }
      });
    });
  }

  // Equipment in a name ("Lat pulldown cable" -> "Cable"), or null.
  function equip(n) {
    var m = /\b(cable|machine|dumbbell|db|barbell|bb|smith|band)s?\b/i.exec(n || '');
    if (!m) return null;
    var k = low(m[1]); k = k === 'db' ? 'dumbbell' : k === 'bb' ? 'barbell' : k;
    return k.charAt(0).toUpperCase() + k.slice(1);
  }
  // Same exercise, but on different equipment (its variation says so): the
  // weights don't compare.
  function equipDiff(a, b) {
    var x = equip(a.variation), y = equip(b.variation);
    return !!x && !!y && x !== y;
  }

  var api = { equip: equip, equipDiff: equipDiff, renameIn: renameIn, fixShortNames: fixShortNames, renameEntry: renameEntry, renameEid: renameEid };
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.LIFTLOG_NAMES = api;
})();
