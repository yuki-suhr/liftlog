// Yearly Wrapped: the numbers behind the cards shown Dec 25-31. Plain math
// (no screen code) so it can be unit tested. Only sets you ticked count.
(function () {
  'use strict';
  var node = typeof module === 'object' && module.exports;
  var WK = node ? require('./workout.js') : window.LIFTLOG_WORKOUT;
  var GY = node ? require('./gyms.js') : window.LIFTLOG_GYMS;
  var NM = node ? require('./names.js') : window.LIFTLOG_NAMES;

  function num(v) { var n = parseFloat(v); return isNaN(n) ? 0 : n; }
  function done(s) { return s.done !== false && (num(s.reps) > 0 || num(s.weight) > 0); }
  // "8-8-8" = 24 reps.
  function reps(r) { return String(r || '').split('-').reduce(function (n, p) { return n + num(p); }, 0); }
  function round(n) { return Math.round(n * 10) / 10; }

  // The year to show on this day ('2026-12-29' -> 2026), or null out of season.
  function season(iso) { return /-12-(2[5-9]|3[01])$/.test(iso) ? +iso.slice(0, 4) : null; }

  // Weights only compare on the same kind of machine at the same gym
  // (dumbbells weigh the same everywhere).
  function series(w, e, id) {
    var t = e.name + ' ' + (e.variation || '');
    return [id, /dumbbell|\bdb\b/i.test(t) ? 'db' : GY.of(w), NM.equip(t) || ''].join('|');
  }

  // Every number here must match what the rest of the app shows: days (not
  // workouts) like the calendar's "This year", first and best weights like
  // the Progress page, total pounds like the share cards.
  // o = { eidOf(ex) }. Counts are for that year; pounds gained compare your
  // first log ever with your best one after it.
  function stats(workouts, year, o) {
    var out = { year: year, days: 0, any: false, minutes: 0, types: [], favorite: null, gains: [], gained: 0, volume: 0 };
    var types = {}, dates = {}, days = {}, names = {}, runs = {};
    workouts.filter(function (w) { return +w.date.slice(0, 4) <= year; })
      .sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : (a.created || 0) - (b.created || 0); })
      .forEach(function (w) {
        var now = +w.date.slice(0, 4) === year, mins = num(w.cardio && w.cardio.minutes), any = mins > 0;
        w.exercises.forEach(function (e) {
          var sets = e.sets.filter(done), id = o.eidOf(e);
          if (!sets.length) return;
          any = true;
          if (WK.isMins(e)) { sets.forEach(function (s) { mins += num(WK.minsText(s)); }); return; }
          names[id] = e.name;
          if (now) {
            (days[id] = days[id] || {})[w.date] = 1;
            sets.forEach(function (s) { out.volume += reps(s.reps) * num(s.weight); });
          }
          var top = Math.max.apply(null, sets.map(function (s) { return num(s.weight); }));
          if (!top) return;
          var k = series(w, e, id), r = runs[k];
          if (!r) runs[k] = { id: id, gym: GY.of(w), variation: '', date: w.date, from: top, to: top };
          else if (w.date === r.date) r.from = r.to = Math.max(r.from, top);
          else if (top > r.to) { r.to = top; r.gym = GY.of(w); r.variation = e.variation || ''; }
        });
        if (!now) return;
        dates[w.date] = 1; // same as the calendar: any workout that day
        if (!any) return;
        out.any = true; out.minutes += mins;
        if (w.type !== 'cardio') (types[w.type] = types[w.type] || {})[w.date] = 1;
      });
    out.days = Object.keys(dates).length;
    out.types = Object.keys(types).map(function (t) { return { type: t, n: Object.keys(types[t]).length }; }).sort(function (a, b) { return b.n - a.n; });
    Object.keys(days).forEach(function (id) {
      var n = Object.keys(days[id]).length;
      if (!out.favorite || n > out.favorite.days) out.favorite = { name: names[id], days: n };
    });
    var best = {};
    Object.keys(runs).forEach(function (k) {
      var r = runs[k], add = round(r.to - r.from);
      if (add > 0 && (!best[r.id] || add > best[r.id].add)) best[r.id] = { name: names[r.id], gym: r.gym, variation: r.variation, from: r.from, to: r.to, add: add };
    });
    out.gains = Object.keys(best).map(function (id) { return best[id]; }).sort(function (a, b) { return b.add - a.add; });
    out.gained = round(out.gains.reduce(function (n, g) { return n + g.add; }, 0));
    out.minutes = Math.round(out.minutes); out.volume = Math.round(out.volume);
    return out;
  }

  var api = { season: season, stats: stats };
  if (node) module.exports = api;
  if (typeof window !== 'undefined') window.LIFTLOG_WRAPPED = api;
})();
