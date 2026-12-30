// Workout editor rules: exercise ids, sets, what counts as real data, what is
// kept when you finish, and which exercises to suggest. Kept in its own file
// so it can be unit-tested in Node (see tests/workout.test.js).
//
// Each exercise in a workout has:
//   id   - this entry's own id (stays the same through renames and syncs)
//   eid  - which exercise it is, shared by every workout that has it.
//          The name is only what you see; renaming never changes history.
//   named - when you renamed it by hand, so sync keeps your name.
// A set's numbers are real when you ticked it (done) or typed them (typed).
// Untouched sets only hold last time's numbers as grey hints.
(function () {
  'use strict';

  function num(v) { var n = parseFloat(v); return isNaN(n) ? null : n; }
  function isDone(s) { return s.done !== false; }
  function has(v) { return num(v) !== null; }

  // Exact name key. Only real aliases (RDL = Romanian deadlift, or ones you
  // confirmed) join; "Machine hip thrust" and "Hip thrust" stay apart.
  function nameKey(n, alias, same) {
    var l = String(n || '').trim().toLowerCase().replace(/\s+/g, ' ');
    if (same && same[l]) l = String(same[l]).trim().toLowerCase();
    if (alias && alias[l]) l = String(alias[l]).trim().toLowerCase();
    return l;
  }

  // Give every exercise an id and an eid. Adds fields only; never changes a
  // name, a set or a date. legacy = old data: ids are made from the workout
  // id and name, so two phones give the same old data the same ids.
  function ensureIds(workouts, key, legacy, newId) {
    var byKey = {}, keyOf = {}, changed = false;
    workouts.forEach(function (w) {
      w.exercises.forEach(function (e) {
        if (!e.eid) return;
        var k = key(e.name);
        if (!(k in byKey)) byKey[k] = e.eid;
        if (!(e.eid in keyOf)) keyOf[e.eid] = k;
      });
    });
    workouts.forEach(function (w) {
      var ids = {}, taken = {};
      w.exercises.forEach(function (e) { if (e.id && !taken[e.id]) taken[e.id] = e; });
      w.exercises.forEach(function (e, i) {
        if (!e.eid) {
          var k = key(e.name), eid = byKey[k] || 'n:' + k;
          // That id now belongs to a renamed exercise: this one is new.
          if (!byKey[k] && eid in keyOf && keyOf[eid] !== k) eid = 'n:' + k + '~' + newId();
          e.eid = eid; byKey[k] = eid; keyOf[eid] = k; changed = true;
        }
        // Missing, or a second entry with the same id: give it its own.
        if (!e.id || ids[e.id] || taken[e.id] !== e) {
          var id = legacy ? w.id + '.' + i : newId();
          while (ids[id] || taken[id]) id += 'x';
          e.id = id; changed = true;
        }
        ids[e.id] = 1;
      });
    });
    return changed;
  }

  // Real numbers in this set (ticked, or typed by you).
  function setHasData(s) {
    if (isDone(s)) return has(s.reps) || has(s.weight);
    var t = s.typed || {};
    return (t.reps && has(s.reps)) || (t.weight && has(s.weight)) || false;
  }
  function exHasData(e) { return e.sets.some(function (s) { return isDone(s) || setHasData(s); }); }
  function hasData(w) {
    if (w.note || w.pain) return true;
    if (w.cardio && has(w.cardio.minutes)) return true;
    return w.exercises.some(function (e) { return e.sets.some(setHasData); });
  }

  // + Add set: one new, separate set. Last set's numbers show as hints.
  function addSet(ex) {
    var last = ex.sets[ex.sets.length - 1] || { reps: '', weight: '' };
    var s = { reps: last.reps, weight: last.weight, done: false };
    ex.sets.push(s);
    return s;
  }
  // Copy: a new set right after this one with the same numbers. The other
  // sets keep their own numbers.
  function copySet(ex, j) {
    var src = ex.sets[j], s = { reps: src.reps, weight: src.weight, done: false };
    var real = isDone(src) ? { reps: 1, weight: 1 } : src.typed || {};
    var t = {};
    if (real.reps && has(src.reps)) t.reps = 1;
    if (real.weight && has(src.weight)) t.weight = 1;
    if (t.reps || t.weight) s.typed = t;
    if (src.keepReps) s.keepReps = true;
    ex.sets.splice(j + 1, 0, s);
    return s;
  }

  // Finished: drop exercises you skipped (nothing typed, nothing ticked)
  // from this workout only. Partly done ones keep every set.
  function skipEmpty(w) {
    var before = w.exercises.length;
    w.exercises = w.exercises.filter(exHasData);
    return before - w.exercises.length;
  }

  // "Same as last time": every set you haven't ticked or typed, that has
  // last time's numbers as hints, becomes done with them. check = only ask
  // whether there is any such set. skip(ex) = leave that exercise alone.
  function sameAsLast(w, check, skip) {
    var n = 0;
    w.exercises.forEach(function (e) {
      if (skip && skip(e)) return;
      e.sets.forEach(function (s) {
        if (isDone(s) || s.typed || !(has(s.reps) || has(s.weight))) return;
        n++;
        if (!check) delete s.done;
      });
    });
    return n;
  }

  // Your usual exercises for a day type, newest order first. Counts only
  // exercises you actually logged, in your last few non-easy days of that
  // type: in the latest one, or in 2 of the last 5. Skipping one once
  // doesn't drop it from next time.
  function usual(workouts, type, eidOf) {
    var days = workouts.filter(function (w) { return w.type === type && !w.easy; }).slice(0, 5);
    var count = {}, first = {}, order = [];
    days.forEach(function (w, d) {
      var seen = {};
      w.exercises.forEach(function (e) {
        var id = eidOf(e);
        if (!exHasData(e)) return;
        if (seen[id]) {
          // Done twice that day, e.g. Cable and Machine: both come back.
          var f = first[id];
          if (f.day === d && !f.exs.some(function (x) { return (x.variation || '') === (e.variation || ''); })) f.exs.push(e);
          return;
        }
        seen[id] = 1;
        count[id] = (count[id] || 0) + 1;
        if (!first[id]) { first[id] = { exs: [e], day: d }; order.push(id); }
      });
    });
    return order.filter(function (id) { return first[id].day === 0 || count[id] >= 2; })
      .reduce(function (out, id) { return out.concat(first[id].exs); }, []);
  }

  // How often you did each exercise on this day type (logged only, other
  // day types never count). Most often first; ties: the more recent one.
  function freq(workouts, type, eidOf) {
    var count = {}, first = {}, order = [];
    workouts.forEach(function (w) {
      if (w.type !== type) return;
      var seen = {};
      w.exercises.forEach(function (e) {
        var id = eidOf(e);
        if (seen[id] || !exHasData(e)) return;
        seen[id] = 1;
        count[id] = (count[id] || 0) + 1;
        if (!first[id]) { first[id] = e; order.push(id); }
      });
    });
    return order.map(function (id, i) { return { ex: first[id], n: count[id], i: i }; })
      .sort(function (a, b) { return b.n - a.n || a.i - b.i; })
      .map(function (r) { return { ex: r.ex, n: r.n }; });
  }

  // Cardio is logged in minutes, not reps. ex.mins = your choice in Progress;
  // else cardio names are minutes on their own (old entries too).
  var CARDIO = /stair\s*master|stair\s*mill|step\s*mill|\bstairs?\b|treadmill|incline walk|elliptical|\bbike\b|cycling|\bspin\b|rower|rowing machine|\bwalk(ing)?$|\brun(ning)?\b|\bjog(ging)?\b|jump rope|\bswim(ming)?\b/i;
  function isMins(e) {
    if (e.mins != null) return !!e.mins;
    return !e.timed && CARDIO.test(e.name || '');
  }
  // A set's minutes as text. The reps box used to turn "6.5" into "6-5".
  // Nothing in reps: the number was put under weight.
  function minsText(s) {
    var r = String(s.reps == null ? '' : s.reps).trim().replace(/^(\d+)-(\d+)$/, '$1.$2');
    return num(r) ? r : num(s.weight) > 0 ? String(s.weight) : r;
  }

  var api = { isMins: isMins, minsText: minsText, freq: freq, nameKey: nameKey, ensureIds: ensureIds, setHasData: setHasData, exHasData: exHasData, hasData: hasData,
    sameAsLast: sameAsLast, addSet: addSet, copySet: copySet, skipEmpty: skipEmpty, usual: usual };
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.LIFTLOG_WORKOUT = api;
})();
