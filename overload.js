// Next session's target weight (heaviest set) from your recent sessions.
// Slow on purpose: weight only goes up after 2 sessions in a row at the
// same weight with every set at the top of the rep range.
(function () {
  var TOP = 12;
  function n(v) { var x = parseFloat(v); return isNaN(x) ? 0 : x; }
  function work(sets) { return sets.filter(function (s) { return n(s.weight) > 0 && n(s.reps) > 0; }); }
  function top(sets) { return Math.max.apply(null, sets.map(function (s) { return n(s.weight); })); }
  function avg(sets) { return sets.reduce(function (a, s) { return a + n(s.reps); }, 0) / sets.length; }
  function down(x, step) { return Math.floor(x / step + 1e-9) * step; }

  // sessions: newest first (up to 6), each { sets: [{ reps, weight }] }.
  // lower: lower-body day. unit: 'lb' | 'kg'.
  // Returns null, or { weight, why: 'up' | 'hold' | 'deload', add }.
  function target(sessions, lower, unit) {
    var all = sessions.map(function (x) { return work(x.sets); }).filter(function (x) { return x.length; });
    var s = all.slice(0, 3);
    if (!s.length) return null;
    var kg = unit === 'kg', small = kg ? 1 : 2.5;
    var w0 = top(s[0]);
    // Same weight for 4+ sessions = your steady weight: reps going up and
    // down there is normal, so no deload.
    var steady = all.length >= 4 && all.slice(0, 4).every(function (x) { return top(x) === w0; });
    // Reps dropped two sessions in a row without the weight going up.
    if (s.length === 3 && !steady && avg(s[0]) < avg(s[1]) && avg(s[1]) < avg(s[2]) && w0 <= top(s[1]) && top(s[1]) <= top(s[2]))
      return { weight: down(w0 * 0.9, small), why: 'deload' };
    var hit = function (x) { return x.every(function (st) { return n(st.reps) >= TOP; }); };
    if (s.length >= 2 && top(s[1]) === w0 && hit(s[0]) && hit(s[1])) {
      var step = lower ? (kg ? 5 : 10) : (kg ? 2.5 : 5);
      // Never more than 10% at once (smallest plate for light weights).
      var add = Math.min(step, Math.max(small, down(w0 * 0.1, small)));
      return { weight: w0 + add, why: 'up', add: add };
    }
    return { weight: w0, why: 'hold' };
  }

  var api = { target: target, TOP: TOP };
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.LIFTLOG_OVERLOAD = api;
})();
