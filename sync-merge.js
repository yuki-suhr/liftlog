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
    var map = {}, order = [], other = {};
    a.workouts.concat(b.workouts || []).forEach(function (w) {
      if (!map[w.id]) order.push(w.id);
      if (!map[w.id] || ver(w) > ver(map[w.id])) { if (map[w.id]) other[w.id] = map[w.id]; map[w.id] = w; }
      else other[w.id] = w;
    });
    // A name you set by hand on one phone survives an older copy of that
    // workout edited on the other (same entry id, newest rename wins).
    order.forEach(function (id) { if (other[id]) keepNames(map[id], other[id]); });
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
    if (s.keep) out.keep = s.keep;
    if (s.queued) out.queued = s.queued;
    // Deleted gyms stay in the list (gone), so one added on either phone stays.
    if (a.gyms || b.gyms) {
      out.gyms = (s.gyms || []).slice();
      (a.gyms || []).concat(b.gyms || []).forEach(function (g) {
        if (!out.gyms.some(function (x) { return x.id === g.id; })) out.gyms.push(g);
      });
    }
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

  function keepNames(win, lose) {
    var byId = {};
    (lose.exercises || []).forEach(function (e) { if (e && e.id && e.named) byId[e.id] = e; });
    (win.exercises || []).forEach(function (e) {
      var o = e && e.id && byId[e.id];
      if (o && o.named > (e.named || 0)) { e.name = o.name; e.eid = o.eid; e.named = o.named; }
    });
  }

  // Repair saved data so one broken entry (from a sync, import or old
  // version) can't crash the app. Keeps everything that is usable.
  function obj(x) { return x && typeof x === 'object' && !Array.isArray(x); }
  function arr(x) { return Array.isArray(x) ? x : []; }
  var DAY = /^\d{4}-\d\d-\d\d$/;
  function clean(d) {
    d = obj(d) ? d : {};
    var seen = {};
    d.workouts = arr(d.workouts).filter(obj).map(function (w, i) {
      // Same new id on every phone, so a repair never makes copies on sync.
      if (typeof w.id !== 'string' || !w.id) w.id = 'fix-' + (w.created || w.date || i);
      while (seen[w.id]) w.id += '-2';
      seen[w.id] = 1;
      if (typeof w.date !== 'string' || !DAY.test(w.date)) w.date = new Date(w.created || w.updated || Date.now()).toISOString().slice(0, 10);
      if (typeof w.type !== 'string') w.type = 'upper';
      if ('gym' in w && typeof w.gym !== 'string') delete w.gym;
      w.exercises = arr(w.exercises).filter(obj).map(function (e) {
        e.name = typeof e.name === 'string' ? e.name : String(e.name == null ? '' : e.name);
        e.sets = arr(e.sets).filter(obj);
        ['id', 'eid'].forEach(function (k) { if (k in e && typeof e[k] !== 'string') delete e[k]; });
        return e;
      });
      return w;
    });
    ['deleted', 'aims', 'queued', 'colors', 'same'].forEach(function (k) { if (k in d && !obj(d[k])) delete d[k]; });
    if (d.queued) for (var t in d.queued) d.queued[t] = arr(d.queued[t]).filter(function (n) { return typeof n === 'string'; });
    ['goals', 'looks', 'keep'].forEach(function (k) { if (k in d) d[k] = arr(d[k]).filter(function (n) { return typeof n === 'string'; }); });
    if ('gyms' in d) {
      d.gyms = arr(d.gyms).filter(function (g) { return obj(g) && typeof g.id === 'string' && g.id; });
      d.gyms.forEach(function (g) { if (typeof g.name !== 'string') g.name = ''; });
      if (!d.gyms.length) delete d.gyms;
    }
    if (d.unit !== 'kg') d.unit = 'lb';
    return d;
  }
  function cleanCycle(c) {
    c = obj(c) ? c : {};
    var s = {};
    arr(c.starts).forEach(function (x) { if (typeof x === 'string' && DAY.test(x) && !isNaN(Date.parse(x))) s[x] = 1; });
    c.starts = Object.keys(s).sort();
    c.ends = obj(c.ends) ? c.ends : {};
    for (var k in c.ends) if (typeof c.ends[k] !== 'string' || !DAY.test(c.ends[k])) delete c.ends[k];
    c.log = obj(c.log) ? c.log : {};
    for (k in c.log) if (!obj(c.log[k])) delete c.log[k];
    c.cond = arr(c.cond);
    c.days = +c.days > 0 ? +c.days : 5;
    return c;
  }

  var api = { merge: merge, ver: ver, clean: clean, cleanCycle: cleanCycle };
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.LIFTLOG_MERGE = api;
})();
