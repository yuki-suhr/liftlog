// LiftLog: a tiny gym tracker. All data stays on this phone (localStorage).
(function () {
  'use strict';

  var KEY = 'liftlog.v1';
  var SUGGEST = {
    upper: ['Bench press', 'Incline dumbbell press', 'Shoulder press', 'Lat pulldown',
      'Seated row', 'Pull-up', 'Bicep curl', 'Tricep pushdown', 'Lateral raise'],
    lower: ['Glute bridge', 'Squat', 'Leg press', 'Romanian deadlift', 'Deadlift', 'Lunge',
      'Leg curl', 'Leg extension', 'Hip thrust', 'Calf raise']
  };
  var LABEL = { upper: 'Upper body', lower: 'Lower body' };

  // ---------- data ----------
  function load() {
    try {
      var d = JSON.parse(localStorage.getItem(KEY));
      if (d && Array.isArray(d.workouts)) return d;
    } catch (e) { /* ignore */ }
    return { unit: 'lb', workouts: [] };
  }
  var db = load();
  function save() { localStorage.setItem(KEY, JSON.stringify(db)); }

  function today() {
    var d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 10);
  }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function byId(id) { return db.workouts.filter(function (w) { return w.id === id; })[0]; }
  function sorted() {
    return db.workouts.slice().sort(function (a, b) {
      return a.date < b.date ? 1 : a.date > b.date ? -1 : (b.created || 0) - (a.created || 0);
    });
  }
  function niceDate(iso) {
    var p = iso.split('-');
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
  }
  function num(v) { var n = parseFloat(v); return isNaN(n) ? null : n; }

  // The most recent earlier workout that has this exercise (for "Last time").
  function lastTime(name, current) {
    var key = name.trim().toLowerCase();
    var list = sorted();
    for (var i = 0; i < list.length; i++) {
      var w = list[i];
      if (w.id === current.id) continue;
      if (w.date > current.date) continue;
      if (w.date === current.date && (w.created || 0) > (current.created || 0)) continue;
      for (var j = 0; j < w.exercises.length; j++) {
        var ex = w.exercises[j];
        if (ex.name.trim().toLowerCase() === key && ex.sets.some(function (s) { return num(s.reps) || num(s.weight); })) {
          return { date: w.date, ex: ex };
        }
      }
    }
    return null;
  }
  function maxWeight(ex) {
    return ex.sets.reduce(function (m, s) { var n = num(s.weight); return n !== null && n > m ? n : m; }, 0);
  }
  function setsText(ex) {
    return ex.sets.filter(function (s) { return num(s.reps) || num(s.weight); })
      .map(function (s) { return (s.reps || '?') + '×' + (s.weight || 0); }).join(', ');
  }

  // ---------- tiny DOM helper ----------
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    for (var k in attrs || {}) {
      if (k === 'on') { for (var ev in attrs.on) n.addEventListener(ev, attrs.on[ev]); }
      else if (k === 'text') n.textContent = attrs[k];
      else if (k === 'class') n.className = attrs[k];
      else if (attrs[k] !== undefined && attrs[k] !== false) n.setAttribute(k, attrs[k]);
    }
    (kids || []).forEach(function (c) { if (c) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return n;
  }

  var app = document.getElementById('app');
  var titleEl = document.getElementById('title');
  var backBtn = document.getElementById('backBtn');
  var unitBtn = document.getElementById('unitBtn');

  unitBtn.textContent = db.unit;
  unitBtn.addEventListener('click', function () {
    db.unit = db.unit === 'kg' ? 'lb' : 'kg';
    unitBtn.textContent = db.unit;
    save(); route();
  });
  backBtn.addEventListener('click', function () { location.hash = ''; });
  window.addEventListener('hashchange', route);

  // ---------- home ----------
  // First-time routines. After that, each day copies your last day of the same type.
  var ROUTINE = {
    upper: { cardio: null, exercises: ['Lat pulldown', 'Seated row', 'Shoulder press', 'Bicep curl'] },
    lower: { cardio: 'Stairmaster', exercises: ['Glute bridge', 'Leg press', 'Romanian deadlift', 'Leg curl'] }
  };
  function blankSets() { return [{ reps: '', weight: '' }, { reps: '', weight: '' }, { reps: '', weight: '' }]; }

  function startWorkout(type) {
    var w = { id: uid(), date: today(), type: type, created: Date.now(), exercises: [] };
    var prev = sorted().filter(function (x) { return x.type === type && x.exercises.length; })[0];
    if (prev) {
      // Same exercises, same order, last time's reps + weights filled in.
      w.exercises = prev.exercises.map(function (e) {
        return { name: e.name, sets: e.sets.map(function (s) { return { reps: s.reps, weight: s.weight }; }) };
      });
      if (prev.cardio) w.cardio = { name: prev.cardio.name, minutes: prev.cardio.minutes };
    } else {
      w.exercises = ROUTINE[type].exercises.map(function (n) { return { name: n, sets: blankSets() }; });
      if (ROUTINE[type].cardio) w.cardio = { name: ROUTINE[type].cardio, minutes: '' };
    }
    db.workouts.push(w); save();
    location.hash = '#w/' + w.id;
  }

  function renderHome() {
    titleEl.textContent = 'LiftLog';
    backBtn.hidden = true;
    app.innerHTML = '';
    app.appendChild(el('div', { class: 'start' }, [
      el('button', { class: 'big upper', on: { click: function () { startWorkout('upper'); } } },
        ['Upper body']),
      el('button', { class: 'big lower', on: { click: function () { startWorkout('lower'); } } },
        ['Lower body'])
    ]));

    app.appendChild(el('h2', { text: 'History' }));
    var list = el('div', { class: 'list' });
    var ws = sorted();
    if (!ws.length) list.appendChild(el('p', { class: 'empty', text: 'No workouts yet. Tap a button above to start.' }));
    ws.forEach(function (w) {
      var parts = w.exercises.map(function (e) { return e.name; });
      if (w.cardio && w.cardio.minutes) parts.unshift((w.cardio.name || 'Cardio') + ' ' + w.cardio.minutes + ' min');
      var names = parts.join(' · ') || 'Nothing logged yet';
      list.appendChild(el('button', { class: 'row', on: { click: function () { location.hash = '#w/' + w.id; } } }, [
        el('div', { class: 'grow' }, [
          el('div', { text: niceDate(w.date) }),
          el('div', { class: 'sub', text: names })
        ]),
        el('span', { class: 'tag ' + w.type, text: w.type === 'upper' ? 'Upper' : 'Lower' })
      ]));
    });
    app.appendChild(list);

    // Backup / restore so data isn't lost if the phone is reset.
    var file = el('input', { type: 'file', accept: 'application/json,.json', hidden: true, on: { change: restore } });
    app.appendChild(el('div', { class: 'tools' }, [
      el('button', { text: 'Save backup', on: { click: backup } }),
      el('button', { text: 'Load backup', on: { click: function () { file.click(); } } }),
      file
    ]));
    app.appendChild(el('p', { class: 'hint', text: 'Your data is saved on this phone only.' }));
  }

  function backup() {
    var blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
    var a = el('a', { href: URL.createObjectURL(blob), download: 'liftlog-backup-' + today() + '.json' });
    document.body.appendChild(a); a.click(); a.remove();
  }
  function restore(e) {
    var f = e.target.files[0]; if (!f) return;
    var r = new FileReader();
    r.onload = function () {
      try {
        var d = JSON.parse(r.result);
        if (!d || !Array.isArray(d.workouts)) throw new Error('bad');
        if (!confirm('Replace everything on this phone with this backup?')) return;
        db = d; db.unit = db.unit || 'kg'; save();
        unitBtn.textContent = db.unit; route();
      } catch (err) { alert('That file is not a LiftLog backup.'); }
    };
    r.readAsText(f);
  }

  // ---------- workout ----------
  function renderWorkout(w) {
    titleEl.textContent = LABEL[w.type];
    backBtn.hidden = false;
    app.innerHTML = '';

    var typeToggle = el('div', { class: 'toggle' }, ['upper', 'lower'].map(function (t) {
      return el('button', {
        class: (w.type === t ? 'on ' : '') + t, text: t === 'upper' ? 'Upper' : 'Lower',
        on: { click: function () { w.type = t; save(); renderWorkout(w); } }
      });
    }));
    app.appendChild(el('div', { class: 'meta' }, [
      el('input', { type: 'date', value: w.date, 'aria-label': 'Date',
        on: { change: function (e) { if (e.target.value) { w.date = e.target.value; save(); renderWorkout(w); } } } }),
      typeToggle
    ]));

    app.appendChild(cardioSection(w));
    w.exercises.forEach(function (ex, i) { app.appendChild(exerciseCard(w, ex, i)); });

    // Add exercise
    var listId = 'sugg';
    var used = {};
    db.workouts.forEach(function (x) { if (x.type === w.type) x.exercises.forEach(function (e) { used[e.name] = 1; }); });
    SUGGEST[w.type].forEach(function (n) { used[n] = 1; });
    var dl = el('datalist', { id: listId }, Object.keys(used).map(function (n) { return el('option', { value: n }); }));
    var input = el('input', { placeholder: 'Add exercise', list: listId, enterkeyhint: 'done' });
    function add() {
      var name = input.value.trim(); if (!name) { input.focus(); return; }
      var prev = lastTime(name, w);
      var sets = prev ? prev.ex.sets.map(function (s) { return { reps: s.reps, weight: s.weight }; })
                      : blankSets();
      w.exercises.push({ name: name, sets: sets }); save(); renderWorkout(w);
    }
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') add(); });
    app.appendChild(el('div', { class: 'add-ex' }, [input, el('button', { text: 'Add', on: { click: add } }), dl]));

    app.appendChild(el('button', { class: 'danger', text: 'Delete this workout', on: { click: function () {
      if (!confirm('Delete this workout?')) return;
      db.workouts = db.workouts.filter(function (x) { return x.id !== w.id; }); save();
      location.hash = '';
    } } }));
  }

  // Optional cardio warm-up, e.g. Stairmaster for 10 minutes.
  function cardioSection(w) {
    var box = el('div', { class: 'section' });
    if (!w.cardio) {
      box.appendChild(el('button', { class: 'ghost', style: 'padding-top:0', text: '+ Add cardio warm-up', on: { click: function () {
        var prev = sorted().filter(function (x) { return x.cardio && x.id !== w.id; })[0];
        w.cardio = { name: prev ? prev.cardio.name : 'Stairmaster', minutes: '' };
        save(); renderWorkout(w);
      } } }));
      return box;
    }
    function upd(key) { return function (e) { w.cardio[key] = e.target.value; save(); }; }
    box.appendChild(el('div', { class: 'card-head' }, [
      el('h3', { text: 'Cardio warm-up' }),
      el('button', { class: 'x', 'aria-label': 'Remove cardio', text: '×', on: { click: function () {
        delete w.cardio; save(); renderWorkout(w);
      } } })
    ]));
    box.appendChild(el('div', { class: 'cardio' }, [
      el('input', { value: w.cardio.name, 'aria-label': 'Cardio machine', placeholder: 'Stairmaster', on: { input: upd('name') } }),
      el('input', { type: 'number', inputmode: 'numeric', min: '0', value: w.cardio.minutes, 'aria-label': 'Minutes',
        placeholder: '0', on: { input: upd('minutes') } }),
      el('span', { text: 'min' })
    ]));
    return box;
  }

  function move(w, i, d) {
    var a = w.exercises; var t = a[i]; a[i] = a[i + d]; a[i + d] = t;
    save(); renderWorkout(w);
  }

  function exerciseCard(w, ex, i) {
    var prev = lastTime(ex.name, w);
    var prevMax = prev ? maxWeight(prev.ex) : 0;
    var body = el('tbody');

    function warnText(s) {
      var n = num(s.weight);
      if (!prevMax || n === null || n <= prevMax * 1.1) return '';
      var pct = Math.round((n / prevMax - 1) * 100);
      return '+' + pct + '% over last time (' + prevMax + ' ' + db.unit + '). Go up slowly.';
    }

    ex.sets.forEach(function (s, j) {
      var warn = el('div', { class: 'warn', text: warnText(s) });
      var wRow = el('tr', {}, [el('td', { colspan: 4 }, [warn])]);
      wRow.hidden = !warn.textContent;
      function field(key, label) {
        return el('input', { type: 'number', inputmode: key === 'reps' ? 'numeric' : 'decimal', min: '0',
          step: key === 'reps' ? '1' : 'any', value: s[key], 'aria-label': label + ' set ' + (j + 1),
          on: { input: function (e) {
            s[key] = e.target.value; save();
            if (key === 'weight') { warn.textContent = warnText(s); wRow.hidden = !warn.textContent; }
          } } });
      }
      body.appendChild(el('tr', {}, [
        el('td', { class: 'n', text: String(j + 1) }),
        el('td', {}, [field('reps', 'Reps')]),
        el('td', {}, [field('weight', 'Weight')]),
        el('td', { class: 'd' }, [el('button', { class: 'x', 'aria-label': 'Remove set', text: '×', on: { click: function () {
          ex.sets.splice(j, 1); save(); renderWorkout(w);
        } } })])
      ]));
      body.appendChild(wRow);
    });

    return el('div', { class: 'section' }, [
      el('div', { class: 'card-head' }, [
        el('h3', { text: ex.name }),
        i > 0 && el('button', { class: 'x', 'aria-label': 'Move up', text: '↑', on: { click: function () { move(w, i, -1); } } }),
        i < w.exercises.length - 1 && el('button', { class: 'x', 'aria-label': 'Move down', text: '↓', on: { click: function () { move(w, i, 1); } } }),
        el('button', { class: 'x', 'aria-label': 'Remove exercise', text: '×', on: { click: function () {
          if (!confirm('Remove ' + ex.name + '?')) return;
          w.exercises.splice(i, 1); save(); renderWorkout(w);
        } } })
      ]),
      el('div', { class: 'last', text: prev ? 'Last time (' + niceDate(prev.date) + '): ' + setsText(prev.ex) + ' ' + db.unit
                                           : 'First time. Fill in each set.' }),
      el('table', { class: 'sets' }, [
        el('thead', {}, [el('tr', {}, [el('th'), el('th', { text: 'Reps' }), el('th', { text: 'Weight (' + db.unit + ')' }), el('th')])]),
        body
      ]),
      el('button', { class: 'ghost', text: '+ Add set', on: { click: function () {
        var last = ex.sets[ex.sets.length - 1];
        ex.sets.push(last ? { reps: last.reps, weight: last.weight } : { reps: '', weight: '' });
        save(); renderWorkout(w);
      } } })
    ]);
  }

  // ---------- router ----------
  function route() {
    var m = location.hash.match(/^#w\/(.+)$/);
    var w = m && byId(m[1]);
    if (w) renderWorkout(w); else renderHome();
    window.scrollTo(0, 0);
  }
  route();

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js'); });
  }
})();
