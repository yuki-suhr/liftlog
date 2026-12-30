// LiftLog: a tiny gym tracker. Data lives on this phone (localStorage) and,
// if you sign in, is also saved to your own cloud account (see cloud section).
(function () {
  'use strict';

  var KEY = 'liftlog.v1';
  var SUGGEST = {
    upper: ['Bench press', 'Incline dumbbell press', 'Shoulder press', 'Lat pulldown',
      'Seated row', 'Pull-up', 'Bicep curl', 'Tricep pushdown', 'Lateral raise'],
    lower: ['Glute bridge', 'Squat', 'Leg press', 'Romanian deadlift', 'Deadlift', 'Lunge',
      'Leg curl', 'Leg extension', 'Hip thrust', 'Calf raise'],
    core: ['Plank', 'Dead bug', 'Cable crunch', 'Hanging knee raise', 'Russian twist'],
    cardio: []
  };
  var CARDIO = ['Stairmaster', 'Treadmill', 'Incline walk', 'Bike', 'Elliptical', 'Rowing machine'];
  var TYPES = ['upper', 'lower', 'core', 'cardio'];
  var LABEL = { upper: 'Upper body', lower: 'Lower body', core: 'Core', cardio: 'Cardio' };
  var SHORT = { upper: 'Upper', lower: 'Lower', core: 'Core', cardio: 'Cardio' };
  var COLOR = { upper: 'var(--blue)', lower: 'var(--purple)', core: 'var(--pink)', cardio: 'var(--teal)' };
  var CSSVAR = { upper: '--blue', lower: '--purple', core: '--pink', cardio: '--teal' };
  var DEFAULT_COLORS = { upper: '#4f7cff', lower: '#a259ff', core: '#ff4f9a', cardio: '#22c7c7' };
  var SWATCHES = ['#4f7cff', '#4fc3ff', '#22c7c7', '#3ecf8e', '#f5c542', '#ff8a3d',
    '#ff5a5f', '#ff4f9a', '#e05cff', '#a259ff', '#b9a6ff', '#c8c8d0'];
  var THEMES = {
    black: { name: 'Black', bg: '#000000', soft: '#121218', line: '#1c1c24' },
    charcoal: { name: 'Charcoal', bg: '#141418', soft: '#202028', line: '#2c2c36' },
    midnight: { name: 'Midnight', bg: '#060a18', soft: '#111830', line: '#1c2542' }
  };
  // Whole-app looks. Classic uses the Background picks above; the others bring
  // their own background, text colors, fonts and little decorations (style.css).
  var STYLES = {
    classic: { name: 'Classic', note: 'Black with blue and purple.', colors: DEFAULT_COLORS },
    coquette: { name: 'Coquette', note: 'Soft pink with little bows.',
      bg: '#fff5f8', soft: '#ffe4ee', line: '#f7cadb', text: '#4a2335', muted: '#9b6680',
      colors: { upper: '#f0609e', lower: '#d6458f', core: '#b55ce8', cardio: '#ff7b6b' } },
    galaxy: { name: 'Galaxy', note: 'Deep space with twinkling stars.',
      bg: '#070a1f', soft: '#121838', line: '#222b55', text: '#eef0ff', muted: '#9aa3cc',
      colors: { upper: '#5b8cff', lower: '#9b6bff', core: '#e05cff', cardio: '#4fc3ff' } },
    fairy: { name: 'Fairy', note: 'Enchanted forest, pastel sparkles.',
      bg: '#0f1c19', soft: '#1a2c28', line: '#2a413b', text: '#f2f7ee', muted: '#a7bfb3',
      colors: { upper: '#7fd8a8', lower: '#c3a6ff', core: '#f7a8d8', cardio: '#f5d76e' } }
  };
  function styleId() { return STYLES[db.style] ? db.style : 'classic'; }
  function dayColor(t) { return (db.colors && db.colors[t]) || STYLES[styleId()].colors[t]; }
  function short(t) { return tr(SHORT[t] || 'Upper'); }
  function label(t) { return tr(LABEL[t] || LABEL.upper); }

  // ---------- language ----------
  // English, Korean, Spanish. Saved names stay in English; only what you see changes.
  var I18N = window.LIFTLOG_I18N;
  var LIDX = { ko: 0, es: 1 };
  var lang = 'en';
  function tr(s) {
    var d = I18N.ui[lang], out = (d && d[s]) || s, args = arguments;
    return out.replace(/\{(\d)\}/g, function (m, i) { return args[+i + 1]; });
  }
  function phoneLang() {
    var list = navigator.languages || [navigator.language || 'en'];
    for (var i = 0; i < list.length; i++) {
      var c = String(list[i]).slice(0, 2).toLowerCase();
      if (c === 'en' || c === 'ko' || c === 'es') return c;
    }
    return 'en';
  }
  function setLang() {
    lang = ['en', 'ko', 'es'].indexOf(db.lang) >= 0 ? db.lang : phoneLang();
    document.documentElement.lang = lang;
    backBtn.setAttribute('aria-label', tr('Back'));
    unitBtn.setAttribute('aria-label', tr('Change weight unit'));
  }
  function locale() { return lang === 'en' && !/^en/i.test(navigator.language || '') ? 'en-US' : lang === 'en' ? undefined : lang; }
  // Exercise name as shown on screen. Names you typed yourself stay as typed.
  function exName(n) {
    var m = lang !== 'en' && I18N.ex[n];
    return m ? m[LIDX[lang]] : n;
  }
  // Turn a shown name (any language) back into the saved English name.
  var REV = {};
  Object.keys(I18N.ex).forEach(function (en) {
    REV[en.toLowerCase()] = en;
    I18N.ex[en].forEach(function (x) { REV[x.toLowerCase()] = en; });
  });
  function canon(n) { return REV[n.trim().toLowerCase()] || n.trim(); }

  // Goals: pick an area, then a muscle. Each muscle lists well-known
  // exercises that train it. EXI = exercise -> [day type, one-line hint].
  var EXI = {
    'Shrug': ['upper', 'Shoulders straight up to your ears, pause.'],
    'Face pull': ['upper', 'Rope to your face, elbows high. Great for posture.'],
    'Rear delt fly': ['upper', 'Machine or bent over, lead with elbows.'],
    'Band pull-apart': ['upper', 'Light band, pull apart to your chest.'],
    'Seated row': ['upper', 'Squeeze your shoulder blades together.'],
    'Chest-supported row': ['upper', 'Chest on an incline bench, elbows back.'],
    'Single-arm dumbbell row': ['upper', 'One knee on a bench, pull to your hip.'],
    'Lat pulldown': ['upper', 'Pull the bar to your upper chest, elbows down.'],
    'Assisted pull-up': ['upper', 'Use the machine or a band, slow on the way down.'],
    'Straight-arm pulldown': ['upper', 'Arms straight, sweep the bar to your thighs.'],
    'Back extension': ['lower', 'Hinge at the hips, squeeze glutes at the top.'],
    'Romanian deadlift': ['lower', 'Soft knees, push hips back, feel the stretch.'],
    'Bird dog': ['core', 'Opposite arm and leg, back flat.'],
    'Superman': ['core', 'Face down, lift arms and legs, hold 2–3 s.'],
    'Hip thrust': ['lower', 'Back on a bench, push through heels, pause at top.'],
    'Glute bridge': ['lower', 'Like a hip thrust but from the floor.'],
    'Bulgarian split squat': ['lower', 'Back foot on a bench, lean forward a little.'],
    'Cable kickback': ['lower', 'Kick back and up, squeeze at the top.'],
    'Step-up': ['lower', 'Drive through the front heel.'],
    'Hip abduction machine': ['lower', 'Lean forward slightly to hit the upper glutes.'],
    'Cable hip abduction': ['lower', 'Stand side-on, lift the leg out slowly.'],
    'Banded lateral walk': ['lower', 'Band above knees, stay low, small steps.'],
    'Side-lying leg raise': ['lower', 'Toes slightly down, lift and lower slowly.'],
    'Clamshell': ['lower', 'Band above knees, open without rolling back.'],
    'Curtsy lunge': ['lower', 'Step back and across, keep chest up.'],
    'Squat': ['lower', 'Sit back and down, chest up.'],
    'Leg press': ['lower', 'Feet lower on the plate works quads more.'],
    'Leg extension': ['lower', 'Straighten fully, lower slowly.'],
    'Lunge': ['lower', 'Back knee straight down, front knee over toes.'],
    'Leg curl': ['lower', 'Slow on the way back.'],
    'Good morning': ['lower', 'Bar on your back, bow forward with a flat back.'],
    'Single-leg Romanian deadlift': ['lower', 'One leg, tip forward from the hips.'],
    'Calf raise': ['lower', 'Pause at the top and bottom.'],
    'Seated calf raise': ['lower', 'Bent knees work the lower calf.'],
    'Single-leg calf raise': ['lower', 'One foot on a step, full stretch.'],
    'Hip adduction machine': ['lower', 'Squeeze knees together, open slowly.'],
    'Sumo squat': ['lower', 'Wide stance, toes out, knees out.'],
    'Copenhagen plank': ['lower', 'Side plank with top leg on a bench. Log seconds.'],
    'Bicep curl': ['upper', 'Elbows still at your sides.'],
    'Hammer curl': ['upper', 'Palms facing in, elbows still.'],
    'Incline dumbbell curl': ['upper', 'Lean back on a bench, arms hang behind.'],
    'Cable curl': ['upper', 'Low cable, tension the whole way.'],
    'Tricep pushdown': ['upper', 'Elbows tucked, straighten fully.'],
    'Overhead tricep extension': ['upper', 'Lower behind your head slowly.'],
    'Skull crusher': ['upper', 'Lying down, bend only at the elbows.'],
    'Bench dip': ['upper', 'Hands on a bench behind you, elbows to 90°.'],
    "Farmer's carry": ['upper', 'Heavy weights, walk tall. Log seconds.'],
    'Dead hang': ['upper', 'Hang from a bar as long as you can. Log seconds.'],
    'Reverse curl': ['upper', 'Palms down, wrists straight.'],
    'Bench press': ['upper', 'Lower to mid-chest, press up. Use a spotter.'],
    'Incline dumbbell press': ['upper', 'Bench at 30°, press over your upper chest.'],
    'Push-up': ['upper', 'Body straight, chest to just above the floor.'],
    'Cable chest fly': ['upper', 'Arms wide to together, like hugging a tree.'],
    'Shoulder press': ['upper', 'Press up without arching your back.'],
    'Arnold press': ['upper', 'Palms in at the bottom, turn as you press.'],
    'Front raise': ['upper', 'Lift in front to shoulder height.'],
    'Lateral raise': ['upper', 'Light weight, lift to shoulder height.'],
    'Cable lateral raise': ['upper', 'Low cable across your body, lift out to the side.'],
    'Plank': ['core', 'Log seconds as reps, weight 0.'],
    'Dead bug': ['core', 'Lower back pressed into the floor.'],
    'Cable crunch': ['core', 'Curl down, round your back.'],
    'Reverse crunch': ['core', 'Curl hips up toward your chest.'],
    'Hanging knee raise': ['core', 'Lift knees without swinging.'],
    'Side plank': ['core', 'Hips high, body straight. Log seconds.'],
    'Cable woodchop': ['core', 'High to low across your body, turn from your middle.'],
    'Russian twist': ['core', 'Lean back, turn side to side slowly.'],
    'Bicycle crunch': ['core', 'Elbow to opposite knee, slow.']
  };
  var AREAS = [
    { id: 'upper', name: 'Upper body', m: ['traps', 'midback', 'lowback', 'lats', 'chest', 'frontdelt', 'sidedelt', 'reardelt'] },
    { id: 'arms', name: 'Arms', m: ['biceps', 'triceps', 'forearms'] },
    { id: 'lower', name: 'Lower body', m: ['quads', 'hams', 'calves', 'adductors'] },
    { id: 'glutes', name: 'Glutes', m: ['glutemax', 'glutemed', 'glutemin', 'upperglute'] },
    { id: 'core', name: 'Core', m: ['abs', 'obliques', 'lowback'] }
  ];
  // name, which muscle, what it does / looks like, exercises
  var MUSCLES = {
    traps: ['Upper back', 'Traps', 'Between your neck and shoulders. Gives a lifted, confident posture.',
      ['Shrug', 'Face pull', 'Rear delt fly', 'Band pull-apart']],
    midback: ['Mid back', 'Rhomboids and middle traps', 'Between your shoulder blades. Adds thickness and pulls your shoulders back.',
      ['Seated row', 'Chest-supported row', 'Single-arm dumbbell row', 'Face pull']],
    lats: ['Lats', 'Back width', 'The big wing-shaped muscles at your sides. They make the V shape and a smaller-looking waist.',
      ['Lat pulldown', 'Assisted pull-up', 'Straight-arm pulldown', 'Single-arm dumbbell row']],
    lowback: ['Lower back', 'Spinal erectors', 'The muscles along your spine. Strong ones protect your back when you lift.',
      ['Back extension', 'Romanian deadlift', 'Bird dog', 'Superman']],
    glutemax: ['Glute max', 'Size and shape', 'The biggest glute muscle. It gives your butt its size and roundness.',
      ['Hip thrust', 'Glute bridge', 'Romanian deadlift', 'Bulgarian split squat', 'Cable kickback', 'Step-up']],
    glutemed: ['Glute medius', 'Side glutes, hip dips', 'Upper side of your hip. Fills out the side and keeps your knees from caving in. Hip shape is partly bone, so focus on getting stronger.',
      ['Hip abduction machine', 'Cable hip abduction', 'Banded lateral walk', 'Side-lying leg raise', 'Curtsy lunge']],
    glutemin: ['Glute minimus', 'Deep upper side', 'A small muscle under the medius that steadies your hip. The same side moves train it, especially with toes turned slightly in.',
      ['Clamshell', 'Side-lying leg raise', 'Hip abduction machine', 'Banded lateral walk']],
    upperglute: ['Upper glutes', 'The “shelf”', 'Top of the glutes, just under your waist. Gives a lifted look. Lean forward a little and push out or back to aim here.',
      ['Hip abduction machine', 'Cable kickback', 'Back extension', 'Hip thrust']],
    quads: ['Quads', 'Front of thigh', 'The biggest muscles in your legs. They straighten your knee.',
      ['Squat', 'Leg press', 'Leg extension', 'Lunge', 'Bulgarian split squat']],
    hams: ['Hamstrings', 'Back of thigh', 'Shape the back of your legs and help protect your knees.',
      ['Romanian deadlift', 'Leg curl', 'Good morning', 'Single-leg Romanian deadlift']],
    calves: ['Calves', 'Lower leg', 'Straight legs train the top of the calf, bent knees the lower part.',
      ['Calf raise', 'Seated calf raise', 'Single-leg calf raise']],
    adductors: ['Inner thighs', 'Adductors', 'Pull your legs together and keep your hips and knees stable.',
      ['Hip adduction machine', 'Sumo squat', 'Copenhagen plank']],
    biceps: ['Biceps', 'Front of arm', 'Bend your elbow. Give the front of your arm its curve.',
      ['Bicep curl', 'Hammer curl', 'Incline dumbbell curl', 'Cable curl']],
    triceps: ['Triceps', 'Back of arm', 'About two thirds of your upper arm. Firming the back of the arm is mostly this.',
      ['Tricep pushdown', 'Overhead tricep extension', 'Skull crusher', 'Bench dip']],
    forearms: ['Forearms', 'Grip', 'A stronger grip helps you hold heavier weights in every pulling move.',
      ["Farmer's carry", 'Dead hang', 'Reverse curl', 'Hammer curl']],
    chest: ['Chest', 'Pecs', 'The pushing muscles at the front. Lift and firm the chest and balance a strong back.',
      ['Bench press', 'Incline dumbbell press', 'Push-up', 'Cable chest fly']],
    frontdelt: ['Front shoulders', 'Front delts', 'Lift your arms forward. Already busy in pressing moves.',
      ['Shoulder press', 'Arnold press', 'Front raise']],
    sidedelt: ['Side shoulders', 'Side delts', 'Make your shoulders look rounder and wider, which makes the waist look smaller.',
      ['Lateral raise', 'Cable lateral raise', 'Shoulder press']],
    reardelt: ['Rear shoulders', 'Rear delts', 'Back of the shoulder. Balances the front and helps posture.',
      ['Rear delt fly', 'Face pull', 'Band pull-apart']],
    abs: ['Abs', 'Front of stomach', 'Your six-pack muscle plus the deep core that braces your spine.',
      ['Plank', 'Dead bug', 'Cable crunch', 'Reverse crunch', 'Hanging knee raise']],
    obliques: ['Obliques', 'Sides of waist', 'Turn and bend your body. Help keep your waist tight and stable.',
      ['Side plank', 'Cable woodchop', 'Russian twist', 'Bicycle crunch']]
  };
  // How to train for each aim.
  var AIMS = [
    ['grow', 'Grow size', '3–4 sets of 8–12 reps. Pick a weight where the last 2 reps are hard. When you hit 12, add a little weight.'],
    ['tone', 'Tone & strength', '2–3 sets of 10–15 reps, slow and controlled, rest about 1 minute. “Toned” shows as muscle grows and body fat drops, so still add weight over time.']
  ];
  // Older saved goals -> the new muscles.
  var OLD_GOALS = { back: ['midback', 'lats'], glutes: ['glutemax'], side: ['glutemed'], shoulders: ['sidedelt'], arms: ['biceps', 'triceps'], legs: ['quads'], core: ['abs'] };
  function areaName(a) { var m = lang !== 'en' && I18N.areas[a.id]; return m ? m[LIDX[lang]] : a.name; }
  function muscleText(id, i) { var m = lang !== 'en' && I18N.muscles[id]; return m ? m[lang][i] : MUSCLES[id][i]; }
  function hintText(name) { var m = lang !== 'en' && I18N.hint[name]; return m ? m[LIDX[lang]] : EXI[name][1]; }
  Object.keys(EXI).forEach(function (n) { var t = EXI[n][0]; if (SUGGEST[t].indexOf(n) < 0) SUGGEST[t].push(n); });

  // ---------- data ----------
  function load() {
    try {
      var d = JSON.parse(localStorage.getItem(KEY));
      if (d && Array.isArray(d.workouts)) return fixDb(d);
    } catch (e) { /* ignore */ }
    return { unit: 'lb', workouts: [] };
  }
  // Repair, then give every exercise its ids (workout.js). Only adds fields.
  var WK = window.LIFTLOG_WORKOUT;
  var GY = window.LIFTLOG_GYMS;
  var NM = window.LIFTLOG_NAMES;
  function fixDb(d) {
    d = window.LIFTLOG_MERGE.clean(d);
    WK.ensureIds(d.workouts, function (n) { return WK.nameKey(n, (window.LIFTLOG_NOTES || {}).ALIAS, d.same); }, true, uid);
    return d;
  }
  var db = load();
  function save() { WK.ensureIds(db.workouts, idKey, false, uid); stamp(); store(); queueSync(); }
  function store() { eidCache = null; localStorage.setItem(KEY, JSON.stringify(db)); }

  // Remember when each workout (and the settings) last changed, so two
  // devices can be merged without losing anything: the newest edit wins.
  var snap = {}, snapSettings = '';
  function bare(w) { return JSON.stringify(w, function (k, v) { return k === 'updated' ? undefined : v; }); }
  function settingsJSON() { return JSON.stringify([db.unit, db.goals || [], db.aims || {}, db.queued || {}, db.colors || {}, db.theme || '', db.lang || '', db.style || '', db.looks || [], db.lookText || '', db.same || {}, db.keep || [], db.gyms || []]); }
  function resetSnap() {
    snap = {};
    db.workouts.forEach(function (w) { snap[w.id] = bare(w); });
    snapSettings = settingsJSON();
  }
  function stamp() {
    var now = Date.now();
    db.workouts.forEach(function (w) {
      var c = bare(w);
      if (snap[w.id] !== c) { w.updated = now; snap[w.id] = c; }
    });
    var st = settingsJSON();
    if (st !== snapSettings) { db.settingsUpdated = now; snapSettings = st; }
  }
  resetSnap();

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
    return d.toLocaleDateString(locale(), { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
  }
  function num(v) { var n = parseFloat(v); return isNaN(n) ? null : n; }
  // Reps can be split, e.g. "8-8-8" = 8 full + 8 half + 8 hold. On the number
  // keypad, tap "." to get "-".
  function cleanWeight(v) { return String(v).replace(',', '.').replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1'); }
  function cleanReps(v) { return String(v).replace(/[.,·\s]/g, '-').replace(/[^\d-]/g, '').replace(/-{2,}/g, '-').replace(/^-/, ''); }

  // Sets you tapped ✓ on. Old and imported sets have no flag, so they count.
  function isDone(s) { return s.done !== false; }
  function logged(ex) {
    var sets = ex.sets.filter(isDone);
    if (sets.length === ex.sets.length) return ex;
    var o = { name: ex.name, sets: sets }; if (ex.variation) o.variation = ex.variation; if (ex.timed != null) o.timed = ex.timed; if (ex.mins != null) o.mins = ex.mins; return o;
  }
  // Up to 6 earlier non-easy sessions of this exercise, newest first.
  function recent(name, current) {
    var out = [];
    sorted().forEach(function (w) {
      if (out.length >= 6 || w.id === current.id || w.easy || w.date > current.date) return;
      if (w.date === current.date && (w.created || 0) > (current.created || 0)) return;
      var e = w.exercises.filter(function (x) { return sameEx(x, name) && !NM.equipDiff(x, asEx(name)); })[0];
      if (e && countsAt(w, logged(e), current, asEx(name))) out.push(logged(e));
    });
    return out;
  }
  // A planned set for a new workout: same numbers, not done yet.
  function todo(s) { var o = { reps: s.reps, weight: s.weight, done: false }; if (s.keepReps) o.keepReps = true; return o; }

  // Minutes of cardio are the same at every gym; weights may not be (gyms.js).
  function countsAt(then, thenEx, now, nowEx) { return WK.isMins(thenEx) || GY.counts(then, thenEx, now, nowEx); }
  function asEx(x) { return typeof x === 'string' ? { name: x, sets: [] } : x; }
  // The most recent earlier workout that has this exercise (for "Last time"),
  // at the same gym. anyGym = look at every gym.
  function lastTime(name, current, anyGym) {
    var list = sorted();
    for (var i = 0; i < list.length; i++) {
      var w = list[i];
      if (w.id === current.id || w.easy) continue; // easy days don't set the bar
      if (w.date > current.date) continue;
      if (w.date === current.date && (w.created || 0) > (current.created || 0)) continue;
      for (var j = 0; j < w.exercises.length; j++) {
        var ex = logged(w.exercises[j]);
        if (sameEx(w.exercises[j], name) && !NM.equipDiff(ex, asEx(name)) && ex.sets.some(function (s) { return num(s.reps) || num(s.weight); }) &&
            (anyGym || countsAt(w, ex, current, asEx(name)))) {
          return { date: w.date, ex: ex, gym: GY.of(w) };
        }
      }
    }
    return null;
  }
  function maxWeight(ex) {
    return ex.sets.reduce(function (m, s) { var n = num(s.weight); return n !== null && n > m ? n : m; }, 0);
  }
  // Timed exercises (plank, holds): the Reps box holds seconds instead.
  // You can switch any exercise (ex.timed); else these names start timed.
  var TIMED = /plank|hold|wall sit|dead hang|l-sit|hollow|superman/i;
  function isTimed(ex) { return WK.isMins(ex) ? false : ex.timed != null ? !!ex.timed : TIMED.test(ex.name || ''); }
  // "+10" = extra reps with no weight after weighted sets. No weight at
  // all (core): just the reps or seconds. Adds the unit when weighted.
  function setsText(ex) {
    if (WK.isMins(ex)) { // cardio: "10 min"
      var m = ex.sets.map(WK.minsText).filter(num).join(' + ');
      return m && tr('{0} min', m);
    }
    var weighted = ex.sets.some(function (s) { return num(s.weight) > 0; }), sec = isTimed(ex) ? 's' : '';
    var txt = ex.sets.filter(function (s) { return num(s.reps) || num(s.weight); })
      .map(function (s) {
        var r = (s.reps || '?') + sec;
        return !weighted ? r : !num(s.weight) ? '+' + r : r + '×' + s.weight;
      }).join(', ');
    return txt && weighted ? txt + ' ' + db.unit : txt;
  }
  // 888 or 666 reps with a weight is surely the 8-8-8 / 6-6-6 method.
  function repScheme(st) {
    var r = String(st.reps || '').trim();
    if (st.keepReps || !/^([3-9])\1{1,2}$/.test(r) || !(num(st.weight) > 0)) return null;
    return r.split('').join('-');
  }
  function schemeSets(workouts) {
    var out = [];
    workouts.forEach(function (w) { w.exercises.forEach(function (e) { if (!WK.isMins(e)) e.sets.forEach(function (st) { if (repScheme(st)) out.push(st); }); }); });
    return out;
  }
  function schemeBox(found, onDone) {
    var ex = found[0].reps, to = repScheme(found[0]);
    return el('div', { class: 'imp-q ask' }, [
      el('p', { text: found.length === 1 ? tr('“{0}” reps? Did you mean {1}?', ex, to) : tr('{0} sets have reps like “{1}”. Did you mean {2}?', found.length, ex, to) }),
      el('div', { class: 'imp-q-btns' }, [
        el('button', { class: 'pick', text: found.length === 1 ? tr('Yes, {0}', to) : tr('Yes, fix all'), on: { click: function () {
          found.forEach(function (st) { st.reps = repScheme(st); }); onDone(); } } }),
        el('button', { text: tr('No, keep it'), on: { click: function () { found.forEach(function (st) { st.keepReps = true; }); onDone(); } } })
      ])
    ]);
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

  var GUIDES = window.LIFTLOG_GUIDES;
  var openGuide = {};
  var app = document.getElementById('app');
  var titleEl = document.getElementById('title');
  var backBtn = document.getElementById('backBtn');
  var unitBtn = document.getElementById('unitBtn');

  // Left menu: LiftLog (workouts) and Period (when period tracking is on).
  var menuBtn = document.getElementById('menuBtn'), drawer = null;
  function closeMenu() { if (drawer) { drawer.remove(); drawer = null; menuBtn.setAttribute('aria-expanded', 'false'); } }
  function openMenu() {
    closeMenu();
    function item(text, sub, hash, on, cls) {
      return el('button', { class: 'drawer-item' + (on ? ' on' : '') + (cls ? ' ' + cls : ''), on: { click: function () {
        closeMenu(); if (hash === '#cycle') cycleFrom = 'home'; if (location.hash !== hash) location.hash = hash; else route();
      } } }, [el('div', { text: text }), sub ? el('div', { class: 'sub', text: sub }) : null]);
    }
    var h = location.hash;
    drawer = el('div', { class: 'drawer-wrap', on: { click: function (ev) { if (ev.target === drawer) closeMenu(); } } }, [
      el('nav', { class: 'drawer', 'aria-label': tr('Menu') }, [
        el('div', { class: 'drawer-brand', text: 'LiftLog' }),
        item(tr('Workouts'), tr('Log, history & calendar'), '', !h || h === '#', 'wk'),
        cycOn() ? item(tr('Period'), tr('Cycle, calendar & how you feel'), '#cycle', h === '#cycle', 'per') : null,
        item(tr('Progress'), null, '#progress', h === '#progress'),
        item(tr('Goals'), null, '#goals', h === '#goals'),
        item(tr('Account & settings'), null, '#settings', h === '#settings')
      ])]);
    document.body.appendChild(drawer);
    menuBtn.setAttribute('aria-expanded', 'true');
  }
  menuBtn.addEventListener('click', function () { if (drawer) closeMenu(); else openMenu(); });
  window.addEventListener('hashchange', closeMenu);

  setLang();
  unitBtn.textContent = db.unit;
  unitBtn.addEventListener('click', function () {
    db.unit = db.unit === 'kg' ? 'lb' : 'kg';
    unitBtn.textContent = db.unit;
    save(); route();
  });
  backBtn.addEventListener('click', function () {
    if (location.hash === '#import' && imp.list) { imp.list = null; renderImport(); return; }
    var h = location.hash;
    if (/^#day\//.test(h)) { location.hash = dayFrom === 'cycle' ? '#cycle' : ''; dayFrom = 'home'; return; }
    if (h === '#cycle') { location.hash = cycleFrom === 'home' ? '' : cycleFrom === 'about' ? '#about' : '#settings'; cycleFrom = 'settings'; return; }
    location.hash = /^#progress\/./.test(h) ? '#progress'
      : /^#(account|about|colors|language|import|delete-all)$/.test(h) ? '#settings' : '';
  });
  window.addEventListener('hashchange', route);
  // Lets iPhone show the red "pressed" look on delete buttons.
  document.addEventListener('touchstart', function () {}, { passive: true });

  // ---------- home ----------
  // First-time routines. After that, each day copies your last day of the same type.
  var ROUTINE = {
    upper: { cardio: null, exercises: ['Lat pulldown', 'Seated row', 'Shoulder press', 'Bicep curl'] },
    lower: { cardio: 'Stairmaster', exercises: ['Glute bridge', 'Leg press', 'Romanian deadlift', 'Leg curl'] },
    core: { cardio: null, exercises: ['Plank', 'Dead bug', 'Cable crunch', 'Hanging knee raise'] },
    cardio: { cardio: 'Stairmaster', exercises: [] }
  };
  // New exercise: 3 sets, or 1 on core days (one set each, e.g. 20 crunches).
  function blankSets(type) {
    var out = [];
    for (var i = type === 'core' ? 1 : 3; i > 0; i--) out.push(todo({ reps: '', weight: '' }));
    return out;
  }

  function startWorkout(type, date) {
    var w = { id: uid(), date: date || today(), type: type, created: Date.now(), exercises: [] };
    if (GY.home(db) !== GY.FIRST) w.gym = GY.home(db);
    var same = sorted().filter(function (x) { return x.type === type && (x.exercises.length || (type === 'cardio' && x.cardio)); });
    // Copy your last normal day, not an easy day.
    var prev = same.filter(function (x) { return !x.easy; })[0] || same[0];
    if (prev) {
      // Your usual exercises for this day (workout.js usual()), in your
      // order, last time's reps + weights as grey hints. Only suggestions:
      // nothing counts until you tick or type it. One you skipped last time
      // still comes back.
      var pick = WK.usual(sorted(), type, eidOf);
      if (!pick.length) pick = prev.exercises;
      w.exercises = pick.map(function (e) {
        // Sets you skipped (no ✓) take the numbers you last finished, else what was planned.
        var older = null;
        // Core: only the sets you actually did come back (1 set stays 1 set).
        var src = (type === 'core' || WK.isMins(e)) && logged(e).sets.length ? logged(e).sets : e.sets;
        var c = { name: e.name, eid: eidOf(e), sets: src.map(function (s, j) {
          if (isDone(s)) return todo(s);
          if (older === null) older = lastTime(e, w) || false;
          return todo(older && older.ex.sets[j] || s);
        }) };
        if (e.variation) c.variation = e.variation;
        if (e.timed != null) c.timed = e.timed;
        if (e.mins != null) c.mins = e.mins;
        // Last done at another gym: use this gym's numbers instead.
        var at = db.workouts.filter(function (x) { return x.exercises.indexOf(e) >= 0; })[0];
        if (at && !countsAt(at, e, w, e)) gymHints(w, c);
        return c;
      });
      if (prev.cardio) w.cardio = { name: prev.cardio.name, minutes: prev.cardio.minutes };
    } else {
      // First time: no preset exercises. You add your own.
      w.exercises = [];
      if (ROUTINE[type].cardio) w.cardio = { name: ROUTINE[type].cardio, minutes: '' };
    }
    // Exercises added from Goals join this day.
    var q = (db.queued && db.queued[type]) || [];
    q.forEach(function (n) { if (!hasEx(w, n)) w.exercises.push({ name: n, sets: blankSets(WK.isMins({ name: n }) ? 'core' : type) }); });
    if (db.queued) db.queued[type] = [];
    db.workouts.push(w); save();
    setFresh(w.id);
    location.hash = '#w/' + w.id;
  }
  // A day you started on this phone and left without typing or ticking
  // anything is deleted once you leave it. Only that one: never a day from
  // another phone, never one with numbers you typed (even without ✓).
  var FRESH = 'liftlog.fresh';
  function setFresh(id) { try { if (id) localStorage.setItem(FRESH, id); else localStorage.removeItem(FRESH); } catch (e) { /* ignore */ } }
  function dropEmpty(openId) {
    var id = null;
    try { id = localStorage.getItem(FRESH); } catch (e) { /* ignore */ }
    if (!id || id === openId) return;
    setFresh(null);
    var w = byId(id);
    if (!w || WK.hasData(w)) return;
    db.workouts.splice(db.workouts.indexOf(w), 1);
    db.deleted = db.deleted || {}; db.deleted[w.id] = Date.now();
    save();
  }
  // Main words of a name, for Goals' "Is it this one?" question only. Never
  // used to decide two exercises are the same (see eidOf).
  var FILLER = ['seated', 'machine', 'cable', 'dumbbell', 'db', 'barbell', 'bb', 'smith', 'standing', 'lying', 'weighted', 'the'];
  function words(n) {
    var w = n.trim().toLowerCase().replace(/[-_/]/g, ' ').split(/\s+/).filter(Boolean);
    var out = w.filter(function (x) { return FILLER.indexOf(x) < 0; })
      .map(function (x) { return x.length > 3 && /[^s]s$/.test(x) ? x.slice(0, -1) : x; });
    return out.length ? out : w;
  }
  // Short names (RDL, OHP, BSS…) count as the full name.
  var ALIAS = (window.LIFTLOG_NOTES && window.LIFTLOG_NOTES.ALIAS) || {};
  // The standard name for what you typed, if it isn't already that.
  function fullName(n) {
    // Only spacing, dashes or plural differ ("Pull ups" -> "Pull-up"), never
    // a different exercise ("Barbell hip thrust" is not "Hip thrust").
    function plain(x) { return x.trim().toLowerCase().split(/[\s\-_/]+/).map(function (y) { return y.length > 3 ? y.replace(/([^s])s$/, '$1') : y; }).join(''); }
    var t = n.trim(), k = plain(t), a = ALIAS[t.toLowerCase()];
    if ((db.keep || []).indexOf(t.toLowerCase()) >= 0) return null; // you said keep this name
    if (a && a !== t) return a;
    var hit = Object.keys(EXI).concat(SUGGEST.upper, SUGGEST.lower, SUGGEST.core)
      .filter(function (x) { return x !== t && plain(x) === k; })[0];
    return hit && hit.toLowerCase() !== t.toLowerCase() ? hit : null;
  }
  // Past workouts: short names (RDL, pulldown…) become the full name. Runs on
  // open only, never on sync (that used to undo your renames mid-workout).
  function fixNames() {
    if (window.LIFTLOG_NAMES.fixShortNames(db.workouts, ALIAS, db.keep)) save();
  }
  function askFull(n) {
    var f = n && fullName(n);
    if (!f) return n;
    if (confirm(tr('Did you mean “{0}”? Tap OK to use that name.', exName(f)))) return f;
    // Keep your name, and don't change it back later.
    db.keep = (db.keep || []).concat(n.trim().toLowerCase());
    return n;
  }
  // Which exercise it is: its eid (workout.js). A name maps to the eid of
  // the newest exercise with exactly that name (or a real alias like RDL).
  // Similar names ("Machine hip thrust", "Hip thrust") are different.
  function idKey(n) { return WK.nameKey(n, ALIAS, db.same); }
  var eidCache = null;
  function eidOf(x) {
    if (x && typeof x === 'object') return x.eid || eidOf(x.name);
    if (!eidCache) {
      eidCache = { used: {} };
      sorted().forEach(function (w) { w.exercises.forEach(function (e) {
        var k = 'k:' + idKey(e.name); if (!e.eid) return;
        eidCache.used[e.eid] = 1; if (!(k in eidCache)) eidCache[k] = e.eid;
      }); });
    }
    var k = idKey(x);
    // Not used yet. If its old id now belongs to a renamed exercise, it's new.
    return eidCache['k:' + k] || (eidCache.used['n:' + k] ? 'new:' + k : 'n:' + k);
  }
  function sameEx(a, b) { return eidOf(a) === eidOf(b); }
  // Not sure: they share a main word, e.g. "Chest-supported row" and "Row".
  var LOOSE = ['arm', 'leg', 'single', 'press', 'raise', 'curl', 'extension', 'fly', 'up', 'kick', 'back', 'side', 'one'];
  function nearEx(a, b) {
    var wb = words(b);
    return words(a).some(function (x) { return x.length > 2 && LOOSE.indexOf(x) < 0 && wb.indexOf(x) >= 0; });
  }
  function hasEx(w, name) {
    return w.exercises.some(function (e) { return sameEx(e, name); });
  }

  function renderHome() {
    titleEl.textContent = 'LiftLog';
    backBtn.hidden = true;
    menuBtn.hidden = false;
    app.innerHTML = '';
    var wrap = wrapStats();
    if (wrap) app.appendChild(el('button', { class: 'wrap-open', on: { click: function () { wrapStep = 0; location.hash = '#wrapped'; } } }, [
      el('span', { text: '🎁 ' + tr('Your {0} Wrapped is here', wrap.year) }), el('span', { class: 'chev', text: '›' })]));
    app.appendChild(el('div', { class: 'start' }, TYPES.map(function (t) {
      return el('button', { class: 'big ' + t, text: label(t), on: { click: function () { startWorkout(t); } } });
    })));

    app.appendChild(el('div', { class: 'nav' }, [
      el('button', { on: { click: function () { location.hash = '#progress'; } } }, [
        el('span', { class: 'nav-t', text: tr('Progress') }), el('span', { class: 'sub', text: tr('Weights over time') })]),
      el('button', { on: { click: function () { location.hash = '#goals'; } } }, [
        el('span', { class: 'nav-t', text: tr('Goals') }), el('span', { class: 'sub', text: tr('Suggested exercises') })])
    ]));

    if (cycOn()) app.appendChild(cycleHome());
    if (db.workouts.length || cycOn()) app.appendChild(calendarBox());
    app.appendChild(el('h2', { text: tr('History') }));
    var ws = sorted();
    var sch = schemeSets(ws);
    if (sch.length) app.appendChild(schemeBox(sch, function () { save(); renderHome(); }));
    var list = el('div', { class: 'list' });
    if (!ws.length) list.appendChild(el('p', { class: 'empty', text: tr('No workouts yet. Tap a button above to start.') }));
    var dup = duplicates(ws);
    ws.forEach(function (w, wi) {
      if (wi >= SHOW && !showAll.home) return;
      var parts = w.exercises.filter(function (e) {
        return logged(e).sets.some(function (st) { return num(st.reps) || num(st.weight); });
      }).map(function (e) { return exName(e.name) + (e.variation ? ' (' + tr(e.variation) + ')' : ''); });
      if (w.cardio && w.cardio.minutes) parts.unshift((w.cardio.name ? exName(w.cardio.name) : tr('Cardio')) + ' ' + tr('{0} min', w.cardio.minutes));
      var names = parts.join(' · ') || tr('Nothing logged yet');
      var row = el('button', { class: 'row', on: { click: function () { location.hash = '#w/' + w.id; } } }, [
        el('div', { class: 'grow' }, [
          el('div', {}, [niceDate(w.date), GY.of(w) !== GY.home(db) ? el('span', { class: 'sub', text: ' · ' + gymName(GY.of(w)) }) : null, w.pain ? el('span', { class: 'pain-dot', title: tr('Pain or injury'), text: ' ⚠' }) : null]),
          el('div', { class: 'sub', text: names }),
          w.note ? el('div', { class: 'sub note-line', text: '📝 ' + w.note }) : null
        ]),
        el('span', { class: 'tag ' + w.type, text: short(w.type) })
      ]);
      list.appendChild(swipeRow(row, function () { removeWorkout(w); }));
      if (dup[w.id]) {
        list.appendChild(el('div', { class: 'dup' }, [
          el('span', { class: 'grow', text: tr('Looks like a duplicate') }),
          el('button', { class: 'dup-keep', text: tr('Keep'), on: { click: function () { w.keep = true; save(); renderHome(); } } }),
          el('button', { class: 'dup-del', text: tr('Delete'), on: { click: function () { removeWorkout(w); } } })
        ]));
      }
    });
    app.appendChild(list);
    app.appendChild(moreBtn('home', ws.length, renderHome));

    // Round account button: opens Account & Settings (backups, import, colors...).
    var signedIn = cloudOn() && user;
    app.appendChild(el('button', { class: 'acct-btn', 'aria-label': tr('Account & settings'), on: { click: function () { location.hash = '#settings'; } } }, [
      el('span', { class: 'acct-circle' }, [
        signedIn && user.email ? user.email.charAt(0).toUpperCase() : '⚙',
        el('span', { class: 'dot' + (signedIn ? ' on' : '') })
      ]),
      el('span', { class: 'acct-text' }, [
        el('span', { text: tr('Account & settings') }),
        el('span', { class: 'sub', text: !cloudOn() ? tr('Your data is saved on this phone only.') : signedIn ? tr('Cloud saving on') : tr('Cloud saving off') })
      ])
    ]));
    app.appendChild(el('p', { class: 'footer-quote', text: tr('One day or day one.') }));
  }

  // ---------- yearly Wrapped (Dec 25-31) ----------
  var WR = window.LIFTLOG_WRAPPED, wrapStep = 0;
  function wrapStats() {
    var y = WR.season(today()), s = y && WR.stats(db.workouts, y, { eidOf: eidOf, isTimed: isTimed });
    return s && s.workouts ? s : null;
  }
  function wrapCards(s) {
    var u = ' ' + db.unit, n = function (v) { return v.toLocaleString(locale()); }, g = s.gains[0], f = s.favorite;
    var ton = db.unit === 'kg' ? 5400 : 12000, cat = db.unit === 'kg' ? 4.5 : 10, big = Math.floor(s.volume / ton), cats = Math.floor(s.volume / cat);
    var gain = s.gained ? '+' + n(s.gained) + u : '';
    // [color, emoji, small line, huge line, two short lines]
    return [
      ['purple', '🎁', tr('Your year in lifting'), String(s.year), 'LiftLog Wrapped', ''],
      ['blue', '📅', tr('You showed up'), s.workouts === 1 ? tr('1 time') : tr('{0} times', n(s.workouts)), tr('workouts logged this year'), s.minutes ? tr('plus {0} minutes of cardio', n(s.minutes)) : ''],
      s.types.length ? ['pink', s.types[0].type === 'upper' ? '💪' : s.types[0].type === 'core' ? '🔥' : '🍑', tr('You hit this the most'), label(s.types[0].type), s.types.map(function (t) { return short(t.type) + ' ' + t.n; }).join(' · '), ''] : null,
      f ? ['purple', '💜', tr('Your favorite exercise'), exName(f.name), f.days === 1 ? tr('You did it on 1 day') : tr('You came back to it {0} times', f.days), f.days > 1 ? tr('It must be love') : ''] : null,
      g ? ['teal', '🚀', tr('Your biggest growth'), '+' + n(g.add) + u, exName(g.name) + ': ' + g.from + ' → ' + g.to + u, tr('since your first log')] : null,
      gain ? ['blue', '💪', tr('All your gains together'), gain, s.gains.length === 1 ? tr('on 1 exercise') : tr('across {0} exercises', s.gains.length), tr('since you started logging')] : null,
      big ? ['coral', '🐘', tr('Cute little fact'), big === 1 ? tr('1 elephant') : tr('{0} elephants', n(big)), tr('You lifted {0} in total', n(s.volume) + u), tr('An elephant is about {0}', n(ton) + u)]
        : cats ? ['coral', '🐈', tr('Cute little fact'), cats === 1 ? tr('1 cat') : tr('{0} cats', n(cats)), tr('You lifted {0} in total', n(s.volume) + u), tr('A cat is about {0}', cat + u)] : null,
      ['purple', '✨', tr('{0} in one look', s.year), tr('Stronger'), (s.workouts === 1 ? tr('1 workout') : tr('{0} workouts', n(s.workouts))) + (gain ? ' · ' + gain : ''), f ? tr('Favorite: {0}', exName(f.name)) : '']
    ].filter(Boolean);
  }
  function renderWrapped(s) {
    titleEl.textContent = 'Wrapped';
    backBtn.hidden = false;
    app.innerHTML = '';
    var cards = wrapCards(s), last = cards.length - 1, i = wrapStep = Math.min(wrapStep, last), c = cards[i];
    function go(to) { return { click: function () { wrapStep = to; renderWrapped(s); } }; }
    app.appendChild(el('div', { class: 'wrap-bar' }, [el('span', { style: 'width:' + (i + 1) / cards.length * 100 + '%' })]));
    app.appendChild(el('div', { class: 'wrap-card ' + c[0], 'aria-live': 'polite' }, [
      el('div', { class: 'wrap-emoji', 'aria-hidden': 'true', text: c[1] }),
      el('div', { class: 'wrap-small', text: c[2] }),
      el('div', { class: 'wrap-huge' + (c[3].length > 12 ? ' long' : ''), text: c[3] }),
      el('div', { text: c[4] }), c[5] ? el('div', { text: c[5] }) : null
    ]));
    app.appendChild(el('div', { class: 'wrap-btns' }, [
      el('button', { text: tr('Back'), disabled: i === 0, on: go(i - 1) }),
      el('button', { class: 'next', text: i === last ? tr('Replay') : tr('Next'), on: go(i === last ? 0 : i + 1) })
    ]));
  }

  // ---------- account & settings ----------
  function renderSettings() {
    titleEl.textContent = tr('Account & settings');
    backBtn.hidden = false;
    app.innerHTML = '';
    function item(label, sub, go, cls) {
      return el('button', { class: 'row' + (cls ? ' ' + cls : ''), on: { click: go } }, [
        el('div', { class: 'grow' }, [el('div', { text: label }), sub ? el('div', { class: 'sub', text: sub }) : null]),
        el('span', { class: 'chev', text: '›' })
      ]);
    }
    var file = el('input', { type: 'file', accept: 'application/json,.json', hidden: true, on: { change: restore } });
    var me = about();
    app.appendChild(el('h2', { text: tr('Account') }));
    app.appendChild(el('div', { class: 'list' }, [
      item(tr('About me'), aboutText(me) || tr('Age and gender (optional)'), function () { location.hash = '#about'; }),
      cloudOn() ? item(tr('Cloud saving'), user ? tr('On · {0}', user.email || '') : tr('Off · sign in to keep your data safe'), function () { location.hash = '#account'; }) : null
    ]));
    app.appendChild(el('h2', { class: 'grp', text: tr('Your data') }));
    app.appendChild(el('div', { class: 'list' }, [
      item(tr('Save backup'), tr('Download a file with all your workouts'), backup),
      item(tr('Load backup'), tr('Replace this phone\'s data with a backup file'), function () { file.click(); }),
      item(tr('Import from Notes'), null, function () { location.hash = '#import'; }),
      file
    ]));
    if (cycAllowed()) {
      app.appendChild(el('h2', { class: 'grp', text: tr('Health') }));
      app.appendChild(el('div', { class: 'list' }, [
        item(tr('Period & cycle'), cycOn() ? tr('On') : tr('Off · optional'), function () { cycleFrom = 'settings'; location.hash = '#cycle'; })
      ]));
    }
    app.appendChild(el('h2', { class: 'grp', text: tr('Look') }));
    app.appendChild(el('div', { class: 'list' }, [
      item(tr('Colors'), null, function () { location.hash = '#colors'; }),
      item(tr('Language'), langName(lang), function () { location.hash = '#language'; })
    ]));
    if (db.workouts.length) {
      app.appendChild(el('div', { class: 'danger-zone' }, [
        el('button', { class: 'danger', text: tr('Delete all workouts'), on: { click: function () { location.hash = '#delete-all'; } } }),
        el('div', { class: 'blackhole', 'aria-hidden': 'true' }, [el('i', { class: 'bh-disk' }), el('i', { class: 'bh-core' })])
      ]));
    }
  }

  // ---------- calendar + stats ----------
  // Which days you trained (colored by day type), counts, and your streak.
  var calMonth = null; // 'YYYY-MM' being shown
  var calSlide = null; // 'next' / 'prev': slide-in after a swipe
  function isoOf(d) { var x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 10); }
  function weekStart(iso) { // Sunday of that week
    var p = iso.split('-'), d = new Date(+p[0], +p[1] - 1, +p[2]);
    d.setDate(d.getDate() - d.getDay()); return isoOf(d);
  }
  function stats() {
    var byDay = {}, years = {}, weeks = {};
    db.workouts.forEach(function (w) {
      (byDay[w.date] = byDay[w.date] || []).push(w);
    });
    Object.keys(byDay).forEach(function (d) { years[d.slice(0, 4)] = (years[d.slice(0, 4)] || 0) + 1; weeks[weekStart(d)] = 1; });
    var t = today(), month = 0;
    Object.keys(byDay).forEach(function (d) { if (d.slice(0, 7) === t.slice(0, 7)) month++; });
    // Streak: weeks in a row with at least one workout (this week can still be empty).
    var streak = 0, wk = weekStart(t);
    if (!weeks[wk]) { var p = wk.split('-'); wk = isoOf(new Date(+p[0], +p[1] - 1, +p[2] - 7)); }
    while (weeks[wk]) { streak++; var q = wk.split('-'); wk = isoOf(new Date(+q[0], +q[1] - 1, +q[2] - 7)); }
    return { byDay: byDay, years: years, month: month, year: years[t.slice(0, 4)] || 0, streak: streak, thisWeek: !!weeks[weekStart(t)] };
  }
  function cheer(st) {
    if (st.streak >= 2) return tr('{0} weeks in a row. Keep it going.', st.streak);
    if (!st.thisWeek) return tr('A short session still counts.');
    var lines = [tr('Keep up the good work.'), tr('Every set adds up.'), tr('Showing up is the hard part. You did it.'), tr('Slow and steady builds strength.')];
    return lines[new Date().getDate() % lines.length];
  }
  var calYear = null; // a year number while the year view is open
  function dayBg(ws) {
    if (!ws) return '';
    var types = ws.map(function (w) { return w.type; }).filter(function (x, k, a) { return a.indexOf(x) === k; });
    return types.length === 1 ? COLOR[types[0]] : 'linear-gradient(135deg, ' + types.map(function (x) { return COLOR[x]; }).join(', ') + ')';
  }
  // opts.cycle: the copy at the top of Period & cycle (every past day opens its symptoms page).
  function calendarBox(opts) {
    opts = opts || {};
    var again = opts.redraw || renderHome;
    var st = stats(), t = today(), per = periodDays(), pre = predictedDays(), anyPer = false, anyPred = false, anyFert = false, anySym = false, anyMoon = false;
    var cOn = cycOn(), logs = cOn ? cyc().log : {};
    calMonth = calMonth || t.slice(0, 7);
    var y = +calMonth.slice(0, 4), m = +calMonth.slice(5, 7);
    function shift(n) { var d = new Date(y, m - 1 + n, 1), sy = window.scrollY; calMonth = isoOf(d).slice(0, 7); calSlide = n > 0 ? 'next' : 'prev'; again(); window.scrollTo(0, sy); }
    function redraw() { var sy = window.scrollY; again(); window.scrollTo(0, sy); }
    var title = new Date(y, m - 1, 1).toLocaleDateString(locale(), { month: 'long', year: 'numeric' });
    var head, grid;
    if (calYear) {
      // Year view: all 12 months, tap one to open it.
      var cy = calYear;
      var have = Object.keys(st.years).map(Number).concat([+t.slice(0, 4), cy]);
      var lo = Math.min.apply(null, have), hi = Math.max.apply(null, have), opts = [];
      for (var yy = hi; yy >= lo; yy--) opts.push(el('option', { value: String(yy), selected: yy === cy ? 'selected' : undefined, text: String(yy) }));
      head = el('div', { class: 'cal-head' }, [
        el('button', { class: 'x', 'aria-label': tr('Previous year'), text: '‹', on: { click: function () { calYear = cy - 1; redraw(); } } }),
        el('select', { class: 'cal-title cal-pick', 'aria-label': tr('Year'), on: { change: function (e) { calYear = +e.target.value; redraw(); } } }, opts),
        el('button', { class: 'x', 'aria-label': tr('Next year'), text: '›', on: { click: function () { calYear = cy + 1; redraw(); } } })
      ]);
      grid = el('div', { class: 'cal-year' });
      for (var mm = 1; mm <= 12; mm++) {
        var mk = cy + '-' + (mm < 10 ? '0' : '') + mm, mini = el('div', { class: 'cal-mini' }), cnt = 0;
        var f0 = new Date(cy, mm - 1, 1).getDay(), nd = new Date(cy, mm, 0).getDate();
        for (var k = 0; k < f0; k++) mini.appendChild(el('i', { class: 'pad' }));
        for (var dd = 1; dd <= nd; dd++) {
          var di = mk + '-' + (dd < 10 ? '0' : '') + dd, bgd = dayBg(st.byDay[di]);
          if (st.byDay[di]) cnt++;
          if (per[di]) anyPer = true;
          mini.appendChild(el('i', { class: (bgd ? 'on' : '') + (per[di] ? ' per' : pre[di] === 'pred' ? ' per pred' : '') + (di === t ? ' today' : ''), style: bgd ? 'background:' + bgd : undefined }));
        }
        grid.appendChild(el('button', { class: 'cal-m' + (mk === t.slice(0, 7) ? ' now' : ''), 'aria-label': new Date(cy, mm - 1, 1).toLocaleDateString(locale(), { month: 'long', year: 'numeric' }) + ': ' + cnt,
          on: { click: (function (key) { return function () { calMonth = key; calYear = null; redraw(); }; })(mk) } }, [
          el('div', { class: 'cal-m-head' }, [
            el('span', { text: new Date(cy, mm - 1, 1).toLocaleDateString(locale(), { month: 'short' }) }),
            el('span', { class: 'cal-m-n' + (cnt ? ' has' : ''), text: String(cnt) })
          ]), mini
        ]));
      }
    } else {
      head = el('div', { class: 'cal-head' }, [
        el('button', { class: 'x', 'aria-label': tr('Previous month'), text: '‹', on: { click: function () { shift(-1); } } }),
        el('button', { class: 'cal-title cal-zoom', 'aria-label': tr('Show the whole year'), on: { click: function () { calYear = y; redraw(); } } }, [title, el('span', { class: 'cal-caret', text: ' ▾' })]),
        el('button', { class: 'x', 'aria-label': tr('Next month'), text: '›', on: { click: function () { shift(1); } } })
      ]);
      grid = el('div', { class: 'cal' });
    for (var i = 0; i < 7; i++) { // Sun..Sat labels
      grid.appendChild(el('div', { class: 'cal-wd', text: new Date(2023, 11, 31 + i).toLocaleDateString(locale(), { weekday: 'narrow' }) }));
    }
    var first = new Date(y, m - 1, 1).getDay(), days = new Date(y, m, 0).getDate();
    for (i = 0; i < first; i++) grid.appendChild(el('div'));
    for (var d = 1; d <= days; d++) {
      var iso = y + '-' + (m < 10 ? '0' : '') + m + '-' + (d < 10 ? '0' : '') + d, ws = st.byDay[iso];
      var types = ws ? ws.map(function (w) { return w.type; }).filter(function (x, k, a) { return a.indexOf(x) === k; }) : [];
      var bg = types.length === 1 ? COLOR[types[0]] : types.length ? 'linear-gradient(135deg, ' + types.map(function (x) { return COLOR[x]; }).join(', ') + ')' : '';
      var pd = !per[iso] && pre[iso];
      if (per[iso]) anyPer = true;
      if (pd === 'pred') anyPred = true;
      if (pd === 'fert' || pd === 'ov') anyFert = true;
      var lab = per[iso] ? tr('Period') : pd === 'pred' ? tr('Predicted period') : pd === 'ov' ? tr('Possible ovulation') : pd === 'fert' ? tr('Possible fertile day') : '';
      var sym = hasLog(logs[iso]), mk = opts.cycle ? moonMark(iso) : '';
      if (mk) anyMoon = true;
      if (sym) anySym = true;
      // With period tracking on, every past day opens the day page
      // (check-in on top, then workouts).
      var toDay = cOn && iso <= t;
      var tap = toDay ? (function (d0) { return function () { dayFrom = opts.cycle ? 'cycle' : 'home'; location.hash = '#day/' + d0; }; })(iso)
        : ws ? (function (w) { return function () { location.hash = '#w/' + w.id; }; })(ws[0]) : null;
      grid.appendChild(el(tap ? 'button' : 'div', { class: 'cal-d' + (ws ? ' on' : '') + (iso === t ? ' today' : ''),
        style: bg ? 'background:' + bg : undefined, text: String(d),
        'aria-label': ws ? niceDate(iso) + ': ' + types.map(short).join(', ') + (lab ? ', ' + lab : '') : lab ? niceDate(iso) + ': ' + lab : tap ? niceDate(iso) : undefined,
        on: tap ? { click: tap } : undefined }, [
          per[iso] ? el('span', { class: 'drop', 'aria-hidden': 'true' }) : pd === 'pred' ? el('span', { class: 'drop pred', 'aria-hidden': 'true' }) : null,
          pd === 'fert' || pd === 'ov' ? el('span', { class: 'fert' + (pd === 'ov' ? ' ov' : ''), 'aria-hidden': 'true' }) : null,
          sym ? el('span', { class: 'sym', 'aria-hidden': 'true' }) : null,
          mk ? el('span', { class: 'moonmk ' + mk, 'aria-hidden': 'true' }) : null]));
    }
    }
    // Swipe left/right: next/previous month (or year in the year view).
    if (calSlide) { grid.classList.add('slide-' + calSlide); calSlide = null; }
    var sx = null, sy0 = 0;
    if (!opts.noSwipe) grid.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; sy0 = e.touches[0].clientY; }, { passive: true });
    if (!opts.noSwipe) grid.addEventListener('touchend', function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy0; sx = null;
      if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      if (calYear) { calYear += dx < 0 ? 1 : -1; calSlide = dx < 0 ? 'next' : 'prev'; redraw(); }
      else shift(dx < 0 ? 1 : -1);
    });
    var yrs = Object.keys(st.years).sort().reverse();
    var box = el('div', { class: 'cal-box' }, [
      opts.cycle ? null : el('h2', { text: tr('Calendar') }),
      head, grid,
      anyPer || anyPred || anyFert || anySym || anyMoon ? el('p', { class: 'cal-legend' }, [
        anyPer ? el('span', { class: 'lg' }, [el('span', { class: 'drop' }), ' ' + tr('Period')]) : null,
        anyPred ? el('span', { class: 'lg' }, [el('span', { class: 'drop pred' }), ' ' + tr('Predicted')]) : null,
        anyFert ? el('span', { class: 'lg' }, [el('span', { class: 'fert' }), ' ' + tr('Possible fertile days')]) : null,
        anySym ? el('span', { class: 'lg' }, [el('span', { class: 'sym' }), ' ' + tr('Symptoms logged')]) : null,
        anyMoon ? el('span', { class: 'lg' }, [el('span', { class: 'moonmk full' }), ' ' + tr('Full moon')]) : null,
        anyMoon ? el('span', { class: 'lg' }, [el('span', { class: 'moonmk new' }), ' ' + tr('New moon')]) : null
      ]) : null,
      cOn && !calYear ? el('p', { class: 'cal-tip', text: tr('Tap a day to log symptoms.') }) : null,
      opts.cycle ? null : el('div', { class: 'stats' }, [
        // Workouts in the month you're looking at, past months too.
        stat(calMonth === t.slice(0, 7) ? tr('This month') : new Date(y, m - 1, 1).toLocaleDateString(locale(), { month: 'long' }),
          String(Object.keys(st.byDay).reduce(function (n, k) { return n + (k.slice(0, 7) === calMonth ? 1 : 0); }, 0))),
        stat(tr('This year'), String(st.year)),
        stat(tr('Week streak'), String(st.streak))
      ]),
      !opts.cycle && yrs.length > 1 ? el('p', { class: 'cal-years', text: yrs.map(function (k) { return tr('{0}: {1} days', k, st.years[k]); }).join(' · ') }) : null,
      opts.cycle ? null : el('p', { class: 'cheer', text: cheer(st) })
    ]);
    return box;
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
        if (!confirm(tr('Replace everything on this phone with this backup?'))) return;
        db = fixDb(d); save(); setLang();
        unitBtn.textContent = db.unit; route();
      } catch (err) { alert(tr('That file is not a LiftLog backup.')); }
    };
    r.readAsText(f);
  }


  // Long lists show the 5 newest, with "See all" to open the rest.
  var SHOW = 3, showAll = {};
  function moreBtn(key, total, redraw) {
    if (total <= SHOW) return document.createTextNode('');
    return el('button', { class: 'ghost wide see-all', text: showAll[key] ? tr('Show less') : tr('See all ({0})', total), on: { click: function () {
      var y = window.scrollY; showAll[key] = !showAll[key]; redraw(); window.scrollTo(0, showAll[key] ? y : Math.min(y, document.body.scrollHeight));
    } } });
  }

  // ---------- deleting ----------
  // A delete is remembered in db.deleted so it also removes the cloud copy.
  var undoBox = null;
  function removeWorkout(w) {
    var idx = db.workouts.indexOf(w); if (idx < 0) return;
    db.workouts.splice(idx, 1);
    db.deleted = db.deleted || {}; db.deleted[w.id] = Date.now(); save();
    if (location.hash) location.hash = ''; else renderHome();
    showUndo(tr('Workout deleted'), function () {
      delete db.deleted[w.id];
      db.workouts.splice(Math.min(idx, db.workouts.length), 0, w);
      save(); w.updated = Date.now() + 1; store(); queueSync(); // newer than the delete, so it comes back in the cloud too
      if (!location.hash) renderHome();
    });
  }
  function showUndo(msg, undo) {
    if (undoBox) undoBox.remove();
    var box = el('div', { class: 'undo', role: 'status' }, [
      el('span', { text: msg }),
      undo ? el('button', { text: tr('Undo'), on: { click: function () { box.remove(); undoBox = null; undo(); } } }) : null
    ]);
    document.body.appendChild(box); undoBox = box;
    setTimeout(function () { if (undoBox === box) { box.remove(); undoBox = null; } }, 6000);
  }

  // Swipe a history row right-to-left to show a red Delete button.
  // Swipe all the way across to delete straight away (with Undo).
  var openSwipe = null;
  function swipeRow(row, onDelete) {
    var wrap = el('div', { class: 'swipe' });
    var del = el('button', { class: 'swipe-del', text: tr('Delete'), tabindex: '-1', on: { click: function () { onDelete(); } } });
    wrap.appendChild(del); wrap.appendChild(row);
    var OPEN = 88, x0 = 0, y0 = 0, base = 0, dx = 0, drag = false, moved = false, id = null;
    function set(x, anim) {
      // The row stays put so the date stays readable; the red button slides in over it.
      del.style.transition = anim ? 'width .2s ease' : 'none';
      del.style.width = Math.max(-x, 0) + 'px';
    }
    function close() { set(0, true); if (openSwipe === close) openSwipe = null; }
    row.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (openSwipe && openSwipe !== close) openSwipe();
      id = e.pointerId; x0 = e.clientX; y0 = e.clientY; dx = 0; drag = false; moved = false;
      base = openSwipe === close ? -OPEN : 0;
    });
    row.addEventListener('pointermove', function (e) {
      if (e.pointerId !== id) return;
      var mx = e.clientX - x0, my = e.clientY - y0;
      if (!drag) {
        if (Math.abs(mx) < 8) return;
        if (Math.abs(my) > Math.abs(mx)) { id = null; return; } // scrolling, not swiping
        drag = true; moved = true;
        try { row.setPointerCapture(id); } catch (err) { /* ignore */ }
      }
      dx = Math.min(0, base + mx); set(dx, false);
    });
    function end(e) {
      if (e.pointerId !== id) return; id = null;
      if (!drag) return; drag = false;
      var full = -dx > wrap.offsetWidth * 0.6;
      if (full) { set(-wrap.offsetWidth, true); setTimeout(onDelete, 180); }
      else if (-dx > OPEN / 2) { set(-OPEN, true); openSwipe = close; }
      else close();
    }
    row.addEventListener('pointerup', end);
    row.addEventListener('pointercancel', end);
    // Don't open the workout after a swipe; a tap on an open row just closes it.
    row.addEventListener('click', function (e) {
      if (moved || openSwipe === close) { e.stopImmediatePropagation(); e.preventDefault(); if (!moved) close(); moved = false; }
    }, true);
    return wrap;
  }

  // Two workouts on the same day that are the same type, or have the same
  // exercises, are probably a double tap or an import done twice.
  // Flags the one with less logged (or the newer one) unless you tapped Keep.
  function filled(w) {
    return w.exercises.reduce(function (n, e) { return n + e.sets.filter(function (s) { return isDone(s) && (num(s.reps) || num(s.weight)); }).length; }, 0)
      + (w.cardio && num(w.cardio.minutes) ? 1 : 0);
  }
  function exNames(w) { return w.exercises.map(function (e) { return e.name.trim().toLowerCase(); }).sort().join('|'); }
  function duplicates(ws) {
    var out = {}, byDate = {};
    ws.forEach(function (w) { (byDate[w.date] = byDate[w.date] || []).push(w); });
    Object.keys(byDate).forEach(function (d) {
      var g = byDate[d];
      for (var i = 0; i < g.length; i++) for (var j = i + 1; j < g.length; j++) {
        var a = g[i], b = g[j];
        if (a.type !== b.type && (exNames(a) !== exNames(b) || !a.exercises.length)) continue;
        var fa = filled(a), fb = filled(b);
        var extra = fa !== fb ? (fa < fb ? a : b) : ((a.created || 0) > (b.created || 0) ? a : b);
        if (!extra.keep && !out[a.id === extra.id ? b.id : a.id]) out[extra.id] = true;
      }
    });
    return out;
  }

  function renderDeleteAll() {
    titleEl.textContent = tr('Delete all workouts');
    backBtn.hidden = false;
    app.innerHTML = '';
    var n = db.workouts.length;
    var input = el('input', { autocapitalize: 'characters', autocomplete: 'off', spellcheck: 'false', placeholder: 'DELETE', 'aria-label': tr('Type DELETE to confirm') });
    var go = el('button', { class: 'big-del', text: tr('Delete all {0} workouts', n), disabled: true, on: { click: function () {
      if (input.value.trim().toUpperCase() !== 'DELETE') return;
      var now = Date.now();
      db.deleted = db.deleted || {};
      db.workouts.forEach(function (w) { db.deleted[w.id] = now; });
      db.workouts = []; save();
      location.hash = '';
      showUndo(tr('All workouts deleted'), null);
    } } });
    input.addEventListener('input', function () { go.disabled = input.value.trim().toUpperCase() !== 'DELETE'; });
    app.appendChild(el('div', { class: 'del-all' }, [
      el('p', { text: user ? tr('This removes all {0} workouts from this phone and your cloud account. It can\'t be undone.', n)
        : tr('This removes all {0} workouts from this phone. It can\'t be undone.', n) }),
      el('p', { class: 'sub', text: tr('Save a backup first so you can bring them back later.') }),
      el('button', { class: 'ghost wide', text: tr('Save backup'), on: { click: backup } }),
      el('label', { text: tr('Type DELETE to confirm') }),
      input, go
    ]));
  }

  // ---------- workout ----------
  function renderWorkout(w) {
    titleEl.textContent = label(w.type);
    backBtn.hidden = false;
    app.innerHTML = '';

    var typeToggle = el('div', { class: 'toggle' }, TYPES.map(function (t) {
      return el('button', {
        class: (w.type === t ? 'on ' : '') + t, text: short(t),
        on: { click: function () { w.type = t; save(); renderWorkout(w); } }
      });
    }));
    app.appendChild(el('div', { class: 'meta' }, [
      el('input', { type: 'date', value: w.date, 'aria-label': tr('Date'),
        on: { change: function (e) { if (e.target.value) { w.date = e.target.value; save(); renderWorkout(w); } } } }),
      typeToggle
    ]));
    app.appendChild(gymRow(w));

    var wRedraw = function () { var y = window.scrollY; renderWorkout(w); window.scrollTo(0, y); };
    var easy = easyBox(w, wRedraw);
    if (easy) app.appendChild(easy);
    app.appendChild(feelBox(w.date, wRedraw));
    app.appendChild(cardioSection(w));
    var skip = function (e) { return newHere(w, e); };
    // One tap: every set you haven't touched is done with last time's numbers.
    if (WK.sameAsLast(w, true, skip)) app.appendChild(el('button', { class: 'secondary wide same-last', text: '✓ ' + tr('Same as last time'), on: { click: function () {
      WK.sameAsLast(w, false, skip); save(); wRedraw();
    } } }));
    w.exercises.forEach(function (ex, i) { app.appendChild(exerciseCard(w, ex, i)); });

    // Add exercise
    // While you type, tap a guess instead of typing the whole name.
    var used = {};
    db.workouts.forEach(function (x) { x.exercises.forEach(function (e) { used[e.name] = 1; }); });
    Object.keys(SUGGEST).forEach(function (t) { SUGGEST[t].forEach(function (n) { used[n] = 1; }); });
    // Yours for this day type first, most often done first (workout.js freq);
    // other days' exercises never jump ahead of them.
    var mine = WK.freq(sorted(), w.type, eidOf).map(function (r) { return r.ex.name; });
    var names = mine.concat(SUGGEST[w.type] || [], Object.keys(used))
      .filter(function (n, i, a) { return a.indexOf(n) === i; });
    var guesses = el('div', { class: 'chips guesses' });
    var input = el('input', { placeholder: tr('Add exercise'), enterkeyhint: 'done', autocomplete: 'off' });
    function guess() {
      guesses.innerHTML = '';
      var q = input.value.trim().toLowerCase();
      // Empty box: your usual ones for this day that aren't in it yet.
      (q ? names.filter(function (n) { return n.toLowerCase().indexOf(q) >= 0 || exName(n).toLowerCase().indexOf(q) >= 0; }) : mine)
        .filter(function (n) { return !hasEx(w, n); })
        .slice(0, 6).forEach(function (n) {
          guesses.appendChild(el('button', { class: 'chip', text: exName(n), on: { click: function () { input.value = exName(n); add(); } } }));
        });
    }
    input.addEventListener('input', guess);
    function add() {
      var typed = canon(input.value), to = joined(typed), name = to !== typed ? to : askFull(typed); if (!name) { input.focus(); return; }
      var ex = { name: name, sets: [] };
      // An old name you merged, like "Lat pulldown cable": keep the Cable part.
      if (to !== typed && NM.equip(typed) && NM.equip(typed) !== NM.equip(to)) ex.variation = NM.equip(typed);
      var prev = lastTime(ex, w);
      var sets = prev ? prev.ex.sets.map(todo)
                      : null;
      if (sets) ex.sets = sets;
      // Cardio is minutes: what you chose before, or a new one on a cardio day.
      if (prev && prev.ex.mins != null) ex.mins = prev.ex.mins;
      else if (!prev && w.type === 'cardio' && !EXI[name] && !isTimed(ex)) ex.mins = true;
      if (!sets) ex.sets = blankSets(WK.isMins(ex) ? 'core' : w.type); // minutes: one box
      w.exercises.push(ex); save(); renderWorkout(w);
    }
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') add(); });
    app.appendChild(el('div', { class: 'add-ex' }, [input, el('button', { text: tr('Add'), on: { click: add } })]));
    app.appendChild(guesses); guess();

    // Notes for the day, e.g. "right side felt off". Pain flag shows ⚠ in History.
    app.appendChild(el('div', { class: 'section day-note' }, [
      el('div', { class: 'card-head' }, [
        el('h3', { text: tr('Notes') }),
        el('button', { class: 'chip' + (w.pain ? ' on pain' : ''), 'aria-pressed': w.pain ? 'true' : 'false', text: '⚠ ' + tr('Pain or injury'), on: { click: function () {
          if (w.pain) delete w.pain; else w.pain = true; save(); renderWorkout(w);
        } } })
      ]),
      el('textarea', { class: 'note-in', rows: '3', placeholder: tr('How did it feel? e.g. right side felt off'), 'aria-label': tr('Notes'),
        on: { input: function (e) { var v = e.target.value; if (v.trim()) w.note = v; else delete w.note; save(); } } }, [w.note || ''])
    ]));

    // Finished: exercises you skipped (nothing typed or ticked) leave this
    // workout only; your routine and next suggestions keep them. Partly done
    // ones keep every set. Nothing at all logged = the day is deleted (Undo).
    app.appendChild(el('button', { class: 'primary wide finish', text: tr('Finished with workout'), on: { click: function () {
      WK.skipEmpty(w);
      save(); setFresh(null);
      if (!WK.hasData(w)) { removeWorkout(w); return; }
      location.hash = '';
    } } }));
    // Share card (PNG) once something is logged.
    if (filled(w) && window.LIFTLOG_SHARE) app.appendChild(el('button', { class: 'secondary wide', text: tr('Share'), on: { click: function () { shareCard(w); } } }));
    // A cheer right under Finished. A different line each day.
    app.appendChild(el('p', { class: 'day-cheer', text: window.LIFTLOG_CHEERS ? window.LIFTLOG_CHEERS.pick(w.date, lang) : '' }));
    app.appendChild(el('button', { class: 'danger', text: tr('Delete this workout'), on: { click: function () {
      if (!confirm(tr('Delete this workout?'))) return;
      removeWorkout(w);
    } } }));
  }

  function shareCard(w) {
    var S = window.LIFTLOG_SHARE;
    var earlier = sorted().filter(function (o) { return o.id !== w.id && o.date <= w.date; });
    var st = S.stats(w, earlier, sameEx);
    var cv = S.draw({ title: tr(LABEL[w.type] || ''), date: niceDate(w.date), color: dayColor(w.type), unit: db.unit,
      rows: st.rows.map(function (r) { return { name: exName(r.name), text: setsText({ name: r.name, sets: r.sets, timed: (w.exercises.filter(function (e) { return e.name === r.name; })[0] || {}).timed, mins: (w.exercises.filter(function (e) { return e.name === r.name; })[0] || {}).mins }), pr: r.pr }; }),
      cardio: w.cardio && num(w.cardio.minutes) ? { name: exName(w.cardio.name || 'Cardio'), text: tr('{0} min', w.cardio.minutes) } : null,
      volume: st.volume, labels: { volume: tr('Total volume'), pr: 'PR', more: tr('+{0} more') } });
    S.share(cv, 'liftlog-' + w.date + '.png');
  }

  // Optional cardio warm-up, e.g. Stairmaster for 10 minutes.
  // ---------- gyms (gyms.js) ----------
  function gymName(id) {
    var i = GY.list(db).map(function (g) { return g.id; }).indexOf(id), g = GY.list(db)[i];
    return (g && g.name) || tr(id === GY.FIRST ? 'My gym' : 'Other gym');
  }
  // You have done this exercise with weight, but only at other gyms: returns that time.
  function newHere(w, ex) { return !lastTime(ex, w) && lastTime(ex, w, true); }
  function gymHints(w, ex) {
    var prev = lastTime(ex, w);
    if (prev || lastTime(ex, w, true)) GY.rehint(ex, prev && prev.ex.sets);
  }
  function setGym(w, id) {
    if (GY.of(w) === id) return;
    w.gym = id;
    w.exercises.forEach(function (ex) { gymHints(w, ex); });
    if (w.easy) {
      lighten(w.exercises, true);
      if (easyUndo[w.id]) {
        var old = JSON.parse(easyUndo[w.id]);
        old.forEach(function (ex) { gymHints(w, ex); });
        easyUndo[w.id] = JSON.stringify(old);
      }
    }
  }
  // Tap a gym to log there. Hold it to rename or delete it.
  function gymRow(w) {
    function named(list, v) { return list.filter(function (g) { return gymName(g.id).toLowerCase() === v.toLowerCase(); })[0]; }
    function ask(q, v) { return (prompt(q, v) || '').trim().slice(0, 30); }
    function edit(id, change) { db.gyms = GY.list(db).map(function (g) { return g.id === id ? Object.assign({}, g, change) : g; }); }
    var cur = GY.of(w), row = el('div', { class: 'chips' }), menu = el('div', { class: 'gym-menu', hidden: true });
    function openGymMenu(id) {
      var name = gymName(id);
      menu.innerHTML = ''; menu.hidden = false;
      menu.appendChild(el('span', { class: 'grow', text: name }));
      menu.appendChild(el('button', { text: tr('Rename'), on: { click: function () {
        var v = ask(tr('New name for {0}', name), name);
        if (v && v !== name) {
          var same = named(GY.active(db), v);
          if (same && same.id !== id) { alert(tr('You already have a gym with that name.')); return; }
          edit(id, { name: v }); save();
        }
        keepScroll(w);
      } } }));
      // The last gym can't be deleted: workouts need one.
      if (GY.active(db).length > 1) menu.appendChild(el('button', { class: 'del', text: tr('Delete'), on: { click: function () {
        if (!confirm(tr('Delete {0}? Workouts you did there stay in your history.', name))) return;
        edit(id, { gone: true });
        // Nothing logged here yet: move this workout to your usual gym.
        if (id === cur && !WK.hasData(w)) setGym(w, GY.home(db));
        save(); keepScroll(w);
      } } }));
      menu.appendChild(el('button', { class: 'x', 'aria-label': tr('Close'), text: '×', on: { click: function () { menu.hidden = true; } } }));
    }
    GY.list(db).forEach(function (g) {
      // A deleted gym only shows on workouts done there.
      if (g.gone && g.id !== cur) return;
      var timer = null, held = false, x = 0, y = 0;
      function stop() { clearTimeout(timer); }
      function hold() { stop(); if (g.gone) return; held = true; openGymMenu(g.id); }
      row.appendChild(el('button', { class: 'chip' + (g.id === cur ? ' on' : ''), 'aria-pressed': String(g.id === cur), text: gymName(g.id), on: {
        pointerdown: function (e) { held = false; x = e.clientX; y = e.clientY; stop(); if (!e.button) timer = setTimeout(hold, 500); },
        pointermove: function (e) { if (Math.hypot(e.clientX - x, e.clientY - y) > 10) stop(); },
        pointerup: stop, pointercancel: stop, pointerleave: stop,
        contextmenu: function (e) { e.preventDefault(); if (!held) hold(); }, // right click; Android's own long press
        click: function (e) {
          if (held && e.detail) { held = false; return; } // letting go after a hold
          setGym(w, g.id); save(); keepScroll(w);
        }
      } }));
    });
    row.appendChild(el('button', { class: 'chip add', text: tr('+ Add gym'), on: { click: function () {
      var v = ask(tr('Name of the gym'), ''); if (!v) return;
      var g = named(GY.active(db), v) || named(GY.list(db), v);
      if (!g) { g = { id: uid(), name: v }; db.gyms = GY.list(db).concat([g]); }
      else if (g.gone) edit(g.id, { gone: false });
      setGym(w, g.id); save(); keepScroll(w);
    } } }));
    return el('div', { class: 'gyms', role: 'group', 'aria-label': tr('Gym') }, [el('h3', { text: tr('Gym') }), row, menu]);
  }

  function cardioSection(w) {
    var box = el('div', { class: 'section' });
    if (!w.cardio) {
      box.appendChild(el('button', { class: 'ghost', style: 'padding-top:0', text: w.type === 'cardio' ? tr('+ Add cardio') : tr('+ Add cardio warm-up'), on: { click: function () {
        var prev = sorted().filter(function (x) { return x.cardio && x.id !== w.id; })[0];
        w.cardio = { name: prev ? prev.cardio.name : 'Stairmaster', minutes: '' };
        save(); renderWorkout(w);
      } } }));
      return box;
    }
    function upd(key) { return function (e) { w.cardio[key] = key === 'name' ? canon(e.target.value) : e.target.value; save(); }; }
    box.appendChild(el('div', { class: 'card-head' }, [
      el('h3', { text: w.type === 'cardio' ? tr('Cardio') : tr('Cardio warm-up') }),
      el('button', { class: 'x del', 'aria-label': tr('Remove cardio'), text: '×', on: { click: function () {
        delete w.cardio; save(); renderWorkout(w);
      } } })
    ]));
    box.appendChild(el('datalist', { id: 'cardio-list' }, CARDIO.map(function (n) { return el('option', { value: exName(n) }); })));
    box.appendChild(el('div', { class: 'cardio-in' }, [
      el('input', { value: exName(w.cardio.name), 'aria-label': tr('Cardio machine'), placeholder: exName('Stairmaster'), list: 'cardio-list', on: { input: upd('name') } }),
      el('input', { type: 'number', inputmode: 'numeric', min: '0', value: w.cardio.minutes, 'aria-label': tr('Minutes'),
        placeholder: '0', on: { input: upd('minutes') } }),
      el('span', { text: tr('min') })
    ]));
    return box;
  }

  // ---------- variations ----------
  // A way of doing an exercise, e.g. hip abductor leaning forward or back.
  // Past ones show as chips; tap to pick, tap again to clear.
  var VARIATIONS = {
    'Hip abduction machine': ['Leaning forward', 'Leaning back'],
    'Cable hip abduction': ['Leaning forward', 'Leaning back'],
    'Hip thrust': ['Pause at top', 'Banded'],
    'Glute bridge': ['Single leg', 'Banded']
  };
  function variationsOf(name) {
    var seen = {}, out = [];
    (VARIATIONS[name] || []).concat(db.workouts.map(function (w) {
      var e = w.exercises.filter(function (x) { return x.name.trim().toLowerCase() === name.trim().toLowerCase(); })[0];
      return e && e.variation;
    })).forEach(function (v) { if (v && !seen[v.toLowerCase()]) { seen[v.toLowerCase()] = 1; out.push(v); } });
    return out;
  }
  function variationRow(w, ex) {
    var row = el('div', { class: 'chips' });
    var list = variationsOf(ex.name);
    if (ex.variation && list.indexOf(ex.variation) < 0) list.push(ex.variation);
    list.forEach(function (v) {
      var on = ex.variation === v;
      row.appendChild(el('button', { class: 'chip' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', text: tr(v), on: { click: function () {
        if (on) delete ex.variation; else { ex.variation = v; if (NM.equip(v)) gymHints(w, ex); } save(); renderWorkout(w);
      } } }));
    });
    var add = el('button', { class: 'chip add', text: tr('+ Variation'), on: { click: function () {
      var inp = el('input', { class: 'chip-in', placeholder: tr('e.g. leaning forward'), 'aria-label': tr('Variation'), enterkeyhint: 'done' });
      var done = false;
      function fin() {
        if (done) return; done = true;
        var v = inp.value.trim();
        if (v) { ex.variation = v.charAt(0).toUpperCase() + v.slice(1); save(); }
        renderWorkout(w);
      }
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') inp.blur(); });
      inp.addEventListener('blur', fin);
      add.replaceWith(inp); inp.focus();
    } } });
    row.appendChild(add);
    return row;
  }

  // ---------- rename ----------
  // Tap a name to fix it, e.g. a typo. If the new name is already in that
  // workout, the sets are joined into one exercise.
  function nameEdit(text, label, done) {
    var b = el('h3', { class: 'ex-name', tabindex: '0', role: 'button', 'aria-label': label + ': ' + text, text: text });
    function open() {
      var inp = el('input', { class: 'ex-name-in', value: text, 'aria-label': label, enterkeyhint: 'done', autocapitalize: 'sentences' });
      var finished = false;
      function finish(ok) { if (finished) return; finished = true; if (ok && inp.value.trim() && inp.value.trim() !== text) done(inp.value.trim()); else inp.replaceWith(b); }
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') inp.blur(); if (e.key === 'Escape') finish(false); });
      inp.addEventListener('blur', function () { finish(true); });
      b.replaceWith(inp); inp.focus(); inp.select();
    }
    b.addEventListener('click', open);
    b.addEventListener('keydown', function (e) { if (e.key === 'Enter') open(); });
    return b;
  }
  // The eid of a different exercise already called `name`, if any.
  function otherEid(name, not) {
    var k = idKey(name), hit = null;
    sorted().some(function (w) { return w.exercises.some(function (e) { if (idKey(e.name) === k && eidOf(e) !== not) { hit = eidOf(e); return true; } }); });
    return hit;
  }
  // Rename everywhere: every entry of exercise `id`, whatever it was called.
  // A name another exercise already has joins them (you're asked first).
  // into = the eid of an exercise you picked to join (Merge in Progress).
  function renameAll(id, nu, into) {
    unjoin(nu);
    into = into || otherEid(nu, id);
    // Names you joined to the old name now mean the new one.
    var olds = {};
    db.workouts.forEach(function (w) { w.exercises.forEach(function (e) { if (eidOf(e) === id) olds[e.name.trim().toLowerCase()] = 1; }); });
    for (var s in db.same || {}) if (olds[db.same[s].trim().toLowerCase()]) db.same[s] = nu;
    Object.keys(db.queued || {}).forEach(function (t) {
      db.queued[t] = db.queued[t].map(function (n) { return eidOf(n) === id ? nu : n; })
        .filter(function (n, i, a) { return a.indexOf(n) === i; });
    });
    db.workouts.forEach(function (w) { w.exercises.forEach(function (e) { if (!e.eid) e.eid = eidOf(e); }); });
    window.LIFTLOG_NAMES.renameEid(db.workouts, id, nu, into, Date.now());
    return Object.keys(olds);
  }
  // The name you joined this one to (Merge, or "Is it this one?"), else itself.
  function joined(n) { return (db.same && db.same[n.trim().toLowerCase()]) || n; }
  // You picked this name yourself: it no longer stands for another one.
  function unjoin(n) { if (db.same) { delete db.same[n.trim().toLowerCase()]; eidCache = null; } }
  // Merge: exercise `from` becomes `to` in every workout, with Undo. Typing or
  // importing the old name later goes to `to` as well.
  function mergeEx(from, to) {
    var id = eidOf(from), into = eidOf(to);
    var q = JSON.stringify(db.queued || {}), same = JSON.stringify(db.same || {}), before = {};
    db.workouts.forEach(function (w) { if (hasEx(w, from) || hasEx(w, to)) before[w.id] = JSON.stringify(w.exercises); });
    // Cable and machine versions: each day keeps a label saying which it was.
    var a = NM.equip(from), b = NM.equip(to);
    if (a && b && a !== b) db.workouts.forEach(function (w) { w.exercises.forEach(function (e) {
      var k = eidOf(e); if (!e.variation && (k === id || k === into)) e.variation = k === id ? a : b;
    }); });
    var olds = renameAll(id, to, into);
    db.same = db.same || {};
    olds.forEach(function (n) { if (n !== to.trim().toLowerCase()) db.same[n] = to; });
    save(); route();
    showUndo(tr('Merged into {0}', exName(to)), function () {
      var now = Date.now();
      db.queued = JSON.parse(q); db.same = JSON.parse(same);
      db.workouts.forEach(function (w) {
        if (!before[w.id]) return;
        w.exercises = JSON.parse(before[w.id]);
        // Newer than the merge, so a sync doesn't bring the merged name back.
        w.exercises.forEach(function (e) { if (e.eid === id) e.named = now; });
      });
      save(); route();
    });
  }
  // Progress exercise page: pick the exercise that is really this same one.
  // Names that share the most words come first.
  var mergeOpen = false;
  function mergeBox(name) {
    var box = el('div', { class: 'merge' }, [
      el('button', { class: 'ghost', 'aria-expanded': String(mergeOpen), text: mergeOpen ? tr('Cancel') : tr('Merge with another exercise'), on: { click: function () {
        mergeOpen = !mergeOpen; showAll.merge = false; renderExercise(name);
      } } })
    ]);
    if (!mergeOpen) return box;
    var mine = words(name);
    var rows = progRows().filter(function (r) { return !sameEx(r.name, name); }).map(function (r, i) {
      return { r: r, i: i, n: words(r.name).filter(function (x) { return mine.indexOf(x) >= 0; }).length };
    }).sort(function (a, b) { return b.n - a.n || a.i - b.i; });
    box.appendChild(el('p', { class: 'sub', text: rows.length ? tr('Which one is the same as {0}?', exName(name)) : tr('No other exercises yet.') }));
    var list = el('div', { class: 'list' });
    rows.slice(0, showAll.merge ? rows.length : SHOW).forEach(function (o) {
      var r = o.r;
      list.appendChild(el('button', { class: 'row', on: { click: function () {
        if (!confirm(tr('Merge “{0}” into “{1}”? All its days move to “{1}”.', exName(r.name), exName(name)))) return;
        mergeOpen = false; mergeEx(r.name, name);
      } } }, [
        el('div', { class: 'grow' }, [el('div', { text: exName(r.name) }), el('div', { class: 'sub', text: r.h.length === 1 ? tr('1 day') : tr('{0} days', r.h.length) })]),
        el('span', { class: 'top-w', text: r.h[r.h.length - 1].top + U(r.h[0]) })
      ]));
    });
    box.appendChild(list);
    box.appendChild(moreBtn('merge', rows.length, function () { renderExercise(name); }));
    return box;
  }

  function move(w, i, d) {
    var a = w.exercises; var t = a[i]; a[i] = a[i + d]; a[i + d] = t;
    save(); renderWorkout(w);
  }

  // Next target (heaviest set) with a one-line reason. Tap to set your own;
  // it is saved on this workout (ex.goal) and synced.
  function targetLine(w, ex) {
    if (w.date < today() || isTimed(ex) || WK.isMins(ex)) return null; // past days: already done; timed: no weight target
    var t = window.LIFTLOG_OVERLOAD.target(recent(ex, w), w.type === 'lower', db.unit);
    if (!t && !ex.goal) return null;
    var u = ' ' + db.unit;
    var why = ex.goal ? tr('Your own target.')
      : t.why === 'up' ? tr('Every set hit {0} reps two sessions in a row: +{1}.', window.LIFTLOG_OVERLOAD.TOP, t.add + u)
      : t.why === 'deload' ? tr('Deload: reps dropped two sessions in a row, so 10% lighter.')
      : tr('Same weight until every set hits {0} reps two sessions in a row.', window.LIFTLOG_OVERLOAD.TOP);
    var box = el('div', { class: 'target' + (!ex.goal && t.why === 'deload' ? ' deload' : '') }, [
      el('button', { class: 'link', 'aria-label': tr('Change target'), text: tr('Target: {0}', (ex.goal || t.weight) + u), on: { click: function () {
        var v = prompt(tr('Your target weight ({0}). Leave empty to use the suggestion.', db.unit), ex.goal || t && t.weight || '');
        if (v === null) return;
        v = cleanWeight(v);
        if (v) ex.goal = v; else delete ex.goal;
        save(); renderWorkout(w);
      } } }),
      el('span', { text: ' · ' + why })
    ]);
    return box;
  }

  // Redraw the workout where you are (no jump to the top).
  function keepScroll(w) { var y = window.scrollY; renderWorkout(w); window.scrollTo(0, y); }

  function exerciseCard(w, ex, i) {
    var prev = lastTime(ex, w), away = !prev && lastTime(ex, w, true);
    var prevMax = prev ? maxWeight(prev.ex) : 0;
    var body = el('tbody'), mins = WK.isMins(ex); // mins = cardio: one box, minutes

    function warnText(s) {
      if (mins) return '';
      var n = num(s.weight);
      if (!prevMax || n === null || n <= prevMax * 1.1) return '';
      var pct = Math.round((n / prevMax - 1) * 100);
      return tr('+{0}% over last time ({1}). Go up slowly.', pct, prevMax + ' ' + db.unit);
    }

    ex.sets.forEach(function (s, j) {
      var warn = el('div', { class: 'warn', text: warnText(s) });
      var wRow = el('tr', {}, [el('td', { colspan: 5 }, [warn])]);
      wRow.hidden = !warn.textContent;
      var aRow = el('tr', {}, [el('td', { colspan: 5 })]);
      function askScheme() {
        var td = aRow.firstChild; td.innerHTML = '';
        aRow.hidden = mins || !repScheme(s);
        if (!aRow.hidden) td.appendChild(schemeBox([s], function () { save(); renderWorkout(w); }));
      }
      function shown(key) { return isDone(s) || !!(s.typed && s.typed[key]); }
      function field(key, lbl) {
        var reps = key === 'reps', val = mins ? WK.minsText(s) : s[key];
        // Text, not number: a number box changes when you scroll over it.
        // Not done yet: last time's number shows as a grey hint. ✓ saves it;
        // typing a number keeps it (s.typed), even before you tick.
        return el('input', { type: 'text', inputmode: 'decimal', value: shown(key) ? val : '', placeholder: shown(key) ? '' : val, 'aria-label': tr((mins ? 'Minutes' : reps && isTimed(ex) ? 'Seconds' : lbl) + ', set {0}', j + 1),
          autocomplete: 'off', on: { input: function (e) {
            var v = reps && !mins ? cleanReps(e.target.value) : cleanWeight(e.target.value);
            if (v !== e.target.value) e.target.value = v;
            if (mins && !num(s.reps)) s.weight = ''; // the minutes were under weight
            s[key] = e.target.value;
            if (v) { s.typed = s.typed || {}; s.typed[key] = 1; }
            else if (s.typed) { delete s.typed[key]; if (!s.typed.reps && !s.typed.weight) delete s.typed; }
            save();
            if (key === 'weight') { warn.textContent = warnText(s); wRow.hidden = !warn.textContent; }
          }, change: askScheme } });
      }
      // ✓ = you did it. Until then the set is faded and not logged.
      var tick = el('button', { class: 'tick', 'aria-pressed': String(isDone(s)), 'aria-label': tr('Done, set {0}', j + 1), text: isDone(s) ? '✓' : String(j + 1), on: { click: function () {
        if (isDone(s)) s.done = false; else delete s.done;
        tick.setAttribute('aria-pressed', String(isDone(s))); tick.textContent = isDone(s) ? '✓' : String(j + 1);
        row.classList.toggle('todo', !isDone(s)); save();
        [rIn, wIn].forEach(function (inp, k) { var key = k ? 'weight' : 'reps', v = mins ? WK.minsText(s) : s[key]; inp.value = shown(key) ? v : ''; inp.placeholder = shown(key) ? '' : v; });
      } } });
      var rIn = field('reps', 'Reps'), wIn = field('weight', 'Weight');
      var row = el('tr', { class: isDone(s) ? '' : 'todo' }, [
        el('td', { class: 'n' }, [tick]),
        el('td', {}, [rIn]),
        mins ? null : el('td', {}, [wIn]),
        el('td', { class: 'r' }, [el('button', { class: 'again', 'aria-label': tr('Copy set {0}', j + 1), title: tr('Copy set {0}', j + 1), on: { click: function () {
          WK.copySet(ex, j); save(); keepScroll(w);
        } } })]),
        el('td', { class: 'd' }, [el('button', { class: 'x del', 'aria-label': tr('Remove set'), text: '×', on: { click: function () {
          ex.sets.splice(j, 1); save(); keepScroll(w);
        } } })])
      ]);
      body.appendChild(row);
      body.appendChild(wRow);
      body.appendChild(aRow); askScheme();
    });

    return el('div', { class: 'section' }, [
      el('div', { class: 'card-head' }, [
        nameEdit(exName(ex.name), tr('Rename exercise'), function (v) {
          var old = ex.name, nu = askFull(canon(v));
          if (!nu || nu === old) return;
          unjoin(nu);
          var id = eidOf(ex), into = otherEid(nu, id);
          var others = db.workouts.filter(function (x) { return x !== w && x.exercises.some(function (e) { return eidOf(e) === id; }); }).length;
          if (others && confirm(tr('Also change “{0}” to “{1}” in {2} other workouts?', exName(old), exName(nu), others))) renameAll(id, nu);
          // Only here: if that name is another exercise, this becomes it;
          // else it's its own exercise from now on (history elsewhere stays).
          else window.LIFTLOG_NAMES.renameEntry(w, ex, nu, into || (others ? 'e:' + uid() : id), Date.now());
          save(); keepScroll(w);
        }),
        i > 0 && el('button', { class: 'x', 'aria-label': tr('Move up'), text: '↑', on: { click: function () { move(w, i, -1); } } }),
        i < w.exercises.length - 1 && el('button', { class: 'x', 'aria-label': tr('Move down'), text: '↓', on: { click: function () { move(w, i, 1); } } }),
        el('button', { class: 'x del', 'aria-label': tr('Remove exercise'), text: '×', on: { click: function () {
          if (!confirm(tr('Remove {0}?', exName(ex.name)))) return;
          w.exercises.splice(i, 1); save(); renderWorkout(w);
        } } })
      ]),
      variationRow(w, ex),
      el('div', { class: 'last', text: prev ? tr('Last time ({0}): {1}', niceDate(prev.date), (prev.ex.variation ? tr(prev.ex.variation) + ': ' : '') + setsText(prev.ex))
                                           : away ? tr('First time at this gym. At {0} you did up to {1}, so start lighter and see how it feels.', gymName(away.gym), maxWeight(away.ex) + ' ' + db.unit)
                                           : tr('First time. Fill in each set.') }),
      targetLine(w, ex),
      el('table', { class: 'sets', style: '--tc:' + dayColor(w.type) }, [
        el('thead', {}, [el('tr', {}, [el('th'), mins ? el('th', { text: tr('Minutes') }) : el('th', {}, [el('button', { class: 'th-mode', 'aria-label': tr('Switch between reps and time'), text: tr(isTimed(ex) ? 'Seconds' : 'Reps') + ' ⇄', on: { click: function () {
          ex.timed = !isTimed(ex); save(); keepScroll(w);
        } } })]), mins ? null : el('th', { text: tr('Weight ({0})', db.unit) }), el('th'), el('th')])]),
        body
      ]),
      isTimed(ex) ? timerLine(w, ex) : null,
      el('button', { class: 'ghost', text: tr('+ Add set'), on: { click: function () {
        WK.addSet(ex); save(); keepScroll(w);
      } } }),
      // "+10": extra reps with no weight after the weighted sets.
      mins ? null : el('button', { class: 'ghost plus-reps', text: tr('+ Reps with no weight'), on: { click: function () {
        ex.sets.push(todo({ reps: '', weight: '0' })); save(); keepScroll(w);
      } } })
    ]);
  }

  // Timer for a timed exercise (plank): counts down the next set's seconds
  // (default 60). At 0 it beeps, buzzes and ticks that set. Keeps running
  // through redraws and a locked screen (it counts to an end time).
  var timer = null;
  function timerLine(w, ex) {
    var j = ex.sets.findIndex(function (s) { return !isDone(s); });
    var on = timer && timer.ex === ex.id;
    if (j < 0 && !on) return null;
    var secs = on ? timer.secs : num(ex.sets[j].reps) || 60;
    var clock = el('span', { class: 'timer-clock' });
    function mmss(t) { t = Math.max(0, Math.ceil(t)); return Math.floor(t / 60) + ':' + ('0' + t % 60).slice(-2); }
    function paint() { clock.textContent = mmss(on ? (timer.end - Date.now()) / 1000 : secs); }
    paint();
    if (on) timer.paint = paint;
    return el('div', { class: 'timer' + (on ? ' on' : '') }, [
      clock,
      el('button', { class: 'chip', text: on ? tr('Stop') : '▶ ' + tr('Start timer'), on: { click: function () {
        if (on) { stopTimer(); keepScroll(w); return; }
        var ctx = null;
        try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { /* no sound */ }
        timer = { ex: ex.id, secs: secs, end: Date.now() + secs * 1000, ctx: ctx };
        timer.iv = setInterval(function () {
          if (timer.paint) timer.paint();
          if (Date.now() < timer.end) return;
          var s = ex.sets.filter(function (x) { return !isDone(x); })[0];
          if (s) { s.reps = String(timer.secs); delete s.done; save(); }
          beep(timer.ctx);
          if (navigator.vibrate) navigator.vibrate([300, 150, 300]);
          stopTimer();
          if (location.hash === '#w/' + w.id) keepScroll(w);
        }, 250);
        keepScroll(w);
      } } })
    ]);
  }
  function stopTimer() { if (timer) { clearInterval(timer.iv); timer = null; } }
  function beep(ctx) {
    if (!ctx) return;
    [0, 0.35, 0.7].forEach(function (t) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = 880; g.gain.value = 0.2;
      o.connect(g); g.connect(ctx.destination);
      o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.2);
    });
  }

  // ---------- progress ----------
  // Heaviest set per day for one exercise, oldest first.
  // Unit for a Progress number: lb/kg, or seconds/reps when no weight.
  function U(d) { return d.unit || ' ' + db.unit; }
  function historyOf(name, gym) {
    var days = {}, mins = false;
    db.workouts.forEach(function (w) {
      if (gym && GY.of(w) !== gym) return;
      w.exercises.forEach(function (ex) {
        if (!sameEx(ex, name)) return;
        ex = logged(ex);
        if (WK.isMins(ex)) { // cardio: that day's minutes
          var m = ex.sets.reduce(function (n, st) { return n + (num(WK.minsText(st)) || 0); }, 0), was = days[w.date];
          if (!m) return;
          mins = true;
          if (was) m += was.top;
          days[w.date] = { date: w.date, type: w.type, top: +fmt(m), sets: (was ? was.sets + ' + ' : '') + setsText(ex), all: [], unit: ' ' + tr('min') };
          return;
        }
        var top = maxWeight(ex), txt = setsText(ex);
        if (!txt) return;
        var d = days[w.date], all = ex.sets.map(function (st) { return num(st.weight); }).filter(function (v) { return v !== null && (v > 0 || !top); });
        if (ex.variation) txt = tr(ex.variation) + ': ' + txt;
        if (d) all = all.concat(d.all);
        var most = ex.sets.reduce(function (m, st) { return Math.max(m, num(st.reps) || 0); }, 0);
        var u = isTimed(ex) ? 's' : ' ' + tr('reps');
        if (d && ex.variation && d.sets.indexOf(txt) < 0) txt = d.sets + ' · ' + txt;
        if (!d || top > d.top) days[w.date] = { date: w.date, type: w.type, top: top, sets: txt, all: all, most: most, u: u };
        else { d.all = all; if (ex.variation) d.sets = txt; }
      });
    });
    var h = Object.keys(days).sort().map(function (k) { return days[k]; });
    // Never any weight (plank, crunches): show the best reps or seconds.
    if (h.length && !mins && !h.some(function (d) { return d.top > 0; })) h.forEach(function (d) { d.top = d.most; d.all = []; d.unit = d.u; });
    return h;
  }

  // Progress: one button per day type. Tap it to see that type's exercises.
  function progRows() {
    var names = {}; // one row per exercise (eid), newest name
    sorted().forEach(function (w) { w.exercises.forEach(function (e) {
      var n = e.name.trim(), k = n && eidOf(e); if (k && !names[k]) names[k] = n;
    }); });
    return Object.keys(names).map(function (k) { return { name: names[k], h: historyOf(names[k]) }; })
      .filter(function (r) { return r.h.length; });
  }
  function renderProgress() {
    titleEl.textContent = tr('Progress');
    backBtn.hidden = false;
    app.innerHTML = '';
    var rows = progRows(), cr = cardioRows();
    var list = el('div', { class: 'list' });
    TYPES.forEach(function (t) {
      var mine = rows.filter(function (r) { return r.h[r.h.length - 1].type === t; });
      if (t === 'cardio') mine = mine.concat(cr);
      var n = mine.length;
      if (!n) return;
      var first = mine.map(function (r) { return r.h[0].date; }).sort()[0];
      var open = !!progOpen[t];
      list.appendChild(el('button', { class: 'row prog-grp' + (open ? ' open' : ''), style: '--c:' + COLOR[t], 'aria-expanded': String(open), on: { click: function () {
        progOpen[t] = !open; var y = window.scrollY; renderProgress(); window.scrollTo(0, y);
      } } }, [
        el('span', { class: 'dot' }),
        el('div', { class: 'grow' }, [el('b', { text: label(t) }),
          el('div', { class: 'sub', text: (n === 1 ? tr('1 exercise') : tr('{0} exercises', n)) + ' · ' + tr('Since {0}', niceDate(first).replace(/^[^,]*, /, '')) })]),
        el('span', { class: 'chev', text: '›' })
      ]));
      if (open) progGroup(t, list);
    });
    if (!list.children.length) list.appendChild(el('p', { class: 'empty', text: tr('Log a workout and your progress shows up here.') }));
    app.appendChild(list);
  }
  // Tap a group to open it right there; tap again (arrow) to close it.
  var progOpen = {};
  function progGroup(t, list) {
    var mine = progRows().filter(function (r) { return r.h[r.h.length - 1].type === t; });
    mine.forEach(function (r) {
      var first = r.h[0].top, last = r.h[r.h.length - 1].top, diff = last - first;
      list.appendChild(swipeRow(el('button', { class: 'row prog', on: { click: function () {
        location.hash = '#progress/' + encodeURIComponent(r.name);
      } } }, [
        el('div', { class: 'prog-head' }, [
          el('div', { class: 'grow' }, [
            el('div', { text: exName(r.name) }),
            el('div', { class: 'sub', text: (r.h.length === 1 ? tr('1 day') : tr('{0} days', r.h.length)) +
              (r.h.length > 1 ? ' · ' + first + ' → ' + last + U(r.h[0]) : '') })
          ]),
          el('span', { class: 'top-w', text: last + U(r.h[0]) }),
          diff ? el('span', { class: 'delta ' + (diff > 0 ? 'up' : 'down'), text: (diff > 0 ? '+' : '') + fmt(diff) }) : null
        ]),
        mini(r.h, COLOR[t], U(r.h[0]))
      ]), function () {
        // Swipe left: delete this exercise from every workout (with Undo).
        var n = db.workouts.filter(function (w) { return hasEx(w, r.name); }).length;
        if (!confirm(tr('Delete {0} from all {1} workouts? Other exercises stay.', exName(r.name), n))) { var y = window.scrollY; route(); window.scrollTo(0, y); return; }
        dropExercise(r.name, function () { return true; }, tr('{0} deleted', exName(r.name)));
      }));
    });
    // Warm-up cardio: minutes each day, one row per machine. Tap the name to rename it.
    if (t === 'cardio') cardioRows().forEach(function (r) {
      var ch = r.h, shown = r.name ? exName(r.name) : tr('Cardio warm-up');
      var days = ch.length === 1 ? tr('1 day') : tr('{0} days', ch.length);
      list.appendChild(el('div', { class: 'row prog static' }, [
        el('div', { class: 'prog-head' }, [
          el('div', { class: 'grow' }, [nameEdit(shown, tr('Rename everywhere'), function (v) { renameCardio(r.name, canon(v), shown); }),
            el('div', { class: 'sub', text: (r.name ? tr('Cardio warm-up') + ' · ' : '') + days })]),
          el('span', { class: 'top-w', text: tr('{0} min', ch[ch.length - 1].top) })
        ]),
        mini(ch, 'var(--muted)', ' ' + tr('min'))
      ]));
    });
  }
  function fmt(n) { return String(Math.round(n * 10) / 10); }
  function cardioKey(n) { return canon(n || '').toLowerCase(); }
  function cardioRows() {
    var by = {};
    sorted().forEach(function (w) { // newest first, so the newest spelling is shown
      var m = w.cardio && num(w.cardio.minutes);
      if (!m) return;
      var k = cardioKey(w.cardio.name), r = by[k] = by[k] || { name: canon(w.cardio.name || ''), days: {} };
      var d = r.days[w.date] = r.days[w.date] || { date: w.date, type: 'cardio', top: 0, all: [] };
      d.top += m;
    });
    return Object.keys(by).map(function (k) {
      return { name: by[k].name, h: Object.keys(by[k].days).sort().map(function (d) { return by[k].days[d]; }) };
    });
  }
  // Rename a warm-up machine in every workout. A name you already use joins it.
  function renameCardio(from, to, shown) {
    var k = cardioKey(from), y = window.scrollY;
    var hit = db.workouts.filter(function (w) { return w.cardio && cardioKey(w.cardio.name) === k; });
    var join = cardioKey(to) !== k && cardioRows().some(function (r) { return cardioKey(r.name) === cardioKey(to); });
    if (confirm(tr(join ? 'Rename “{0}” to “{1}” in {2} workouts? It joins your existing “{1}”.' : 'Rename “{0}” to “{1}” in {2} workouts?', shown, exName(to), hit.length))) {
      hit.forEach(function (w) { w.cardio.name = to; });
      save();
    }
    renderProgress(); window.scrollTo(0, y);
  }

  // Small line graph for the Progress list: date across, heaviest weight up.
  // Faint dots = the other sets that day. Start and latest values labelled.
  // "Mar 3" this year, "Mar 3, 2025" for older days.
  function dayLabel(iso) {
    var p = iso.split('-'), o = { month: 'short', day: 'numeric' };
    if (+p[0] !== new Date().getFullYear()) o.year = 'numeric';
    return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString(locale(), o);
  }
  function fewDays() { return el('p', { class: 'sub few-days', text: tr('Log 2+ sessions to see your trend.') }); }
  function mini(h, color, unit) {
    if (h.length < 2) return fewDays();
    var NS = 'http://www.w3.org/2000/svg';
    function s(tag, a) { var n = document.createElementNS(NS, tag); for (var k in a) n.setAttribute(k, a[k]); return n; }
    var W = 340, H = 92, L = 8, R = 8, T = 18, B = 18;
    var vals = [];
    h.forEach(function (d) { vals.push(d.top); (d.all || []).forEach(function (v) { vals.push(v); }); });
    var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals);
    if (hi === lo) { lo = Math.max(0, lo - 5); hi += 5; }
    var t0 = Date.parse(h[0].date), t1 = Date.parse(h[h.length - 1].date);
    function x(d) { return h.length === 1 || t1 === t0 ? W / 2 : L + 14 + (Date.parse(d.date) - t0) / (t1 - t0) * (W - L - R - 28); }
    function y(v) { return T + (hi - v) / (hi - lo) * (H - T - B); }
    var svg = s('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'chart mini', 'aria-hidden': 'true' });
    svg.appendChild(s('line', { x1: L, x2: W - R, y1: H - B + 4, y2: H - B + 4, class: 'grid' }));
    h.forEach(function (d) {
      (d.all || []).forEach(function (v) {
        if (v !== d.top) svg.appendChild(s('circle', { cx: x(d), cy: y(v), r: 2.5, fill: color, opacity: 0.5 }));
      });
    });
    if (h.length > 1) svg.appendChild(s('polyline', { points: h.map(function (d) { return x(d) + ',' + y(d.top); }).join(' '),
      fill: 'none', stroke: color, 'stroke-width': 2.2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
    h.forEach(function (d) { svg.appendChild(s('circle', { cx: x(d), cy: y(d.top), r: 3.5, fill: color })); });
    function lbl(d, i) {
      var anchor = h.length === 1 ? 'middle' : i ? 'end' : 'start';
      var dx = h.length === 1 ? 0 : i ? 6 : -6;
      var v = s('text', { x: x(d) + dx, y: y(d.top) - 7, 'text-anchor': anchor, class: 'val' });
      v.textContent = d.top + (i || h.length === 1 ? unit : '');
      svg.appendChild(v);
      var p = d.date.split('-');
      var t = s('text', { x: x(d) + dx, y: H - 3, 'text-anchor': anchor, class: 'axis' });
      t.textContent = dayLabel(d.date);
      svg.appendChild(t);
    }
    lbl(h[0], 0);
    if (h.length > 1) lbl(h[h.length - 1], 1);
    return svg;
  }

  // Is this exercise logged in minutes? (its newest entry decides)
  function isMinsNamed(name) {
    var hit = null;
    sorted().some(function (w) { return w.exercises.some(function (e) { if (sameEx(e, name)) { hit = e; return true; } }); });
    return !!hit && WK.isMins(hit);
  }
  var lastEx = null;
  var exGym = ''; // gym picked on this page, '' = all
  function renderExercise(name) {
    if (lastEx !== name) { showAll.ex = false; mergeOpen = false; lastEx = name; exGym = ''; }
    var h = historyOf(name), at = GY.list(db).filter(function (g) { return historyOf(name, g.id).length; });
    if (at.length < 2 || !at.some(function (g) { return g.id === exGym; })) exGym = '';
    if (exGym) h = historyOf(name, exGym);
    titleEl.textContent = exName(name);
    backBtn.hidden = false;
    app.innerHTML = '';
    if (!h.length) { app.appendChild(el('p', { class: 'empty', text: tr('Nothing logged for this exercise yet.') })); return; }
    // Rename everywhere: fixes the name in every workout. Same name as another
    // exercise = they become one.
    var days = db.workouts.filter(function (w) { return hasEx(w, name); }).length;
    app.appendChild(el('div', { class: 'rename' }, [
      nameEdit(exName(name), tr('Rename everywhere'), function (v) {
        var nu = canon(v); if (!nu || nu === name) { renderExercise(name); return; }
        var merge = !sameEx(nu, name) && historyOf(nu).length;
        if (!confirm(merge ? tr('Rename “{0}” to “{1}” in {2} workouts? It joins your existing “{1}”.', exName(name), exName(nu), days)
                           : tr('Rename “{0}” to “{1}” in {2} workouts?', exName(name), exName(nu), days))) { renderExercise(name); return; }
        renameAll(eidOf(name), nu); save();
        location.replace('#progress/' + encodeURIComponent(nu));
      }),
      el('span', { class: 'sub', text: tr('Tap the name to rename it everywhere') })
    ]));
    app.appendChild(mergeBox(name));
    // Done at 2+ gyms: see all of them, or just one.
    if (at.length > 1) app.appendChild(el('div', { class: 'chips gym-filter', role: 'group', 'aria-label': tr('Gym') }, [{ id: '' }].concat(at).map(function (g) {
      return el('button', { class: 'chip' + (g.id === exGym ? ' on' : ''), 'aria-pressed': String(g.id === exGym), text: g.id ? gymName(g.id) : tr('All gyms'), on: { click: function () {
        exGym = g.id; renderExercise(name);
      } } });
    })));
    var type = h[h.length - 1].type;
    var best = h.reduce(function (m, d) { return d.top > m.top ? d : m; }, h[0]);
    var diff = h[h.length - 1].top - h[0].top;

    app.appendChild(el('div', { class: 'stats' }, [
      stat(tr('Now'), h[h.length - 1].top + U(h[0])),
      stat(tr('Best'), best.top + U(h[0])),
      stat(tr('Change'), (diff > 0 ? '+' : '') + fmt(diff) + U(h[0]))
    ]));
    function drop(d) {
      var g = exGym; // only that gym's entry while one is picked
      dropExercise(name, function (w) { return w.date === d.date && (!g || GY.of(w) === g); }, tr('Removed from {0}', niceDate(d.date)));
    }
    // Cardio: switch every day you logged between reps and minutes at once.
    // Your numbers stay as they are.
    var mins = isMinsNamed(name);
    if (mins || type === 'cardio') app.appendChild(el('div', { class: 'toggle unit-pick' }, [false, true].map(function (m) {
      return el('button', { class: m === mins ? 'on cardio' : '', 'aria-pressed': String(m === mins), text: tr(m ? 'Minutes' : 'Reps'), on: { click: function () {
        if (m === mins) return;
        db.workouts.forEach(function (w) { w.exercises.forEach(function (e) { if (sameEx(e, name)) e.mins = m; }); });
        save(); var y = window.scrollY; renderExercise(name); window.scrollTo(0, y);
      } } });
    })));
    app.appendChild(el('h2', { text: tr(mins ? 'Minutes each day' : h[0].unit ? 'Best set each day' : 'Heaviest set each day') }));
    app.appendChild(chart(h, type, drop));

    app.appendChild(el('h2', { class: 'grp', text: tr('By date') }));
    var list = el('div', { class: 'list' });
    h.slice().reverse().forEach(function (d, di) {
      if (di >= SHOW && !showAll.ex) return;
      var row = el('div', { class: 'row static' }, [
        el('div', { class: 'grow' }, [el('div', { text: niceDate(d.date) }), el('div', { class: 'sub', text: d.sets })]),
        el('span', { class: 'top-w', text: d.top + U(d) }),
        el('button', { class: 'x del', 'aria-label': tr('Remove from {0}', niceDate(d.date)), text: '×', on: { click: function () { drop(d); } } })
      ]);
      list.appendChild(swipeRow(row, function () { drop(d); }));
    });
    app.appendChild(list);
    app.appendChild(moreBtn('ex', h.length, function () { renderExercise(name); }));
    app.appendChild(el('button', { class: 'danger', text: tr('Delete {0} from all workouts', exName(name)), on: { click: function () {
      var n = db.workouts.filter(function (w) { return hasEx(w, name); }).length;
      if (!confirm(tr('Delete {0} from all {1} workouts? Other exercises stay.', exName(name), n))) return;
      dropExercise(name, function () { return true; }, tr('{0} deleted', exName(name)));
    } } }));
  }
  // Take an exercise out of some workouts (bad import etc.), with Undo.
  // A workout left with nothing in it is deleted too. Both sync to the cloud.
  function dropExercise(name, which, msg) {
    var k = name.trim().toLowerCase(), before = [], gone = [], now = Date.now();
    db.workouts.slice().forEach(function (w) {
      if (!which(w) || !hasEx(w, name)) return;
      before.push({ w: w, ex: w.exercises.slice(), idx: db.workouts.indexOf(w) });
      w.exercises = w.exercises.filter(function (e) { return !sameEx(e, name); });
      if (!w.exercises.length && !w.cardio && !w.note) {
        db.workouts.splice(db.workouts.indexOf(w), 1);
        db.deleted = db.deleted || {}; db.deleted[w.id] = now; gone.push(w);
      }
    });
    if (!before.length) return;
    var y = window.scrollY;
    save(); route(); window.scrollTo(0, y);
    showUndo(msg, function () {
      before.forEach(function (b) {
        b.w.exercises = b.ex;
        if (gone.indexOf(b.w) >= 0) { delete db.deleted[b.w.id]; db.workouts.splice(Math.min(b.idx, db.workouts.length), 0, b.w); }
      });
      save();
      gone.forEach(function (w) { w.updated = Date.now() + 1; }); // newer than the delete, so it comes back in the cloud too
      store(); queueSync(); var y2 = window.scrollY; route(); window.scrollTo(0, y2);
    });
  }
  function stat(label, value) {
    return el('div', {}, [el('div', { class: 'sub', text: label }), el('div', { class: 'stat-v', text: value })]);
  }

  // Simple line chart (SVG). Tap a dot to see that day and delete it.
  function chart(h, type, onDelete) {
    if (h.length < 2) return fewDays();
    var NS = 'http://www.w3.org/2000/svg';
    function s(tag, a) { var n = document.createElementNS(NS, tag); for (var k in a) n.setAttribute(k, a[k]); return n; }
    var W = 340, H = 180, L = 36, R = 12, T = 14, B = 26;
    var vals = h.map(function (d) { return d.top; });
    var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals);
    if (hi === lo) { lo = Math.max(0, lo - 10); hi = hi + 10; }
    var pad = (hi - lo) * 0.1; lo = Math.max(0, lo - pad); hi += pad;
    var t0 = Date.parse(h[0].date), t1 = Date.parse(h[h.length - 1].date);
    function x(d) { return h.length === 1 ? (L + W - R) / 2 : L + (Date.parse(d.date) - t0) / (t1 - t0) * (W - L - R); }
    function y(v) { return T + (hi - v) / (hi - lo) * (H - T - B); }
    var color = COLOR[type] || COLOR.upper;
    var svg = s('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'chart', role: 'img',
      'aria-label': tr('Heaviest set per day, from {0} to {1}', h[0].top, h[h.length - 1].top + U(h[0])) });

    [hi - pad, lo + pad].forEach(function (v) {
      v = Math.round(v);
      svg.appendChild(s('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), class: 'grid' }));
      var t = s('text', { x: L - 6, y: y(v) + 4, 'text-anchor': 'end', class: 'axis' }); t.textContent = v; svg.appendChild(t);
    });
    [h[0], h[h.length - 1]].forEach(function (d, i) {
      if (i && h.length === 1) return;
      var p = d.date.split('-');
      var t = s('text', { x: x(d), y: H - 6, 'text-anchor': h.length === 1 ? 'middle' : i ? 'end' : 'start', class: 'axis' });
      t.textContent = dayLabel(d.date);
      svg.appendChild(t);
    });
    if (h.length > 1) svg.appendChild(s('polyline', { points: h.map(function (d) { return x(d) + ',' + y(d.top); }).join(' '),
      fill: 'none', stroke: color, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));

    h.forEach(function (d) {
      (d.all || []).forEach(function (v) {
        if (v !== d.top && v >= lo && v <= hi) svg.appendChild(s('circle', { cx: x(d), cy: y(v), r: 3, fill: color, opacity: 0.5 }));
      });
    });
    var tip = el('div', { class: 'tip', hidden: true });
    var dots = h.map(function (d) {
      var c = s('circle', { cx: x(d), cy: y(d.top), r: 4, fill: color, stroke: '#000', 'stroke-width': 2 });
      svg.appendChild(c);
      return c;
    });
    // Picks the closest dot, so days that sit close together can each be tapped.
    svg.addEventListener('click', function (e) {
      var r = svg.getBoundingClientRect(), k = W / r.width, best = -1, min = 24;
      h.forEach(function (d, i) {
        var far = Math.hypot(x(d) - (e.clientX - r.left) * k, y(d.top) - (e.clientY - r.top) * k);
        if (far < min) { min = far; best = i; }
      });
      if (best < 0) return;
      var d = h[best];
      dots.forEach(function (c, i) { c.setAttribute('r', i === best ? 7 : 4); });
      tip.hidden = false;
      tip.innerHTML = '';
      tip.appendChild(el('span', { text: niceDate(d.date) + ' · ' + d.top + U(d) + ' (' + d.sets + ')' }));
      tip.appendChild(el('button', { class: 'danger', 'aria-label': tr('Remove from {0}', niceDate(d.date)), text: tr('Delete'), on: { click: function () { onDelete(d); } } }));
    });
    return el('div', { class: 'chart-box' }, [svg, tip]);
  }

  // ---------- goals ----------
  // Names you already do: any saved workout (newest first) + ones waiting.
  function routineNames() {
    var out = [];
    sorted().forEach(function (w) { w.exercises.forEach(function (e) { out.push({ name: e.name, type: w.type }); }); });
    TYPES.forEach(function (t) { ((db.queued && db.queued[t]) || []).forEach(function (n) { out.push({ name: n, type: t }); }); });
    return out;
  }
  // Already in your routine (any day, same meaning)? Returns that day type.
  function inRoutine(name) {
    var hit = routineNames().filter(function (r) { return sameEx(r.name, name); })[0];
    return hit ? hit.type : null;
  }
  // + in Goals. A close name already in your routine asks "Is it this one?".
  function addGoalEx(name, type) {
    var near = routineNames().filter(function (r) { return nearEx(r.name, name); });
    for (var i = 0; i < near.length; i++) {
      if (confirm(tr('Is it this one? “{0}” on your {1} day', exName(near[i].name), label(near[i].type)))) {
        db.same = db.same || {}; db.same[name.trim().toLowerCase()] = near[i].name; save(); return;
      }
    }
    addToRoutine(name, type);
  }
  function addToRoutine(name, type) {
    var t = sorted().filter(function (x) { return x.type === type && x.date === today(); })[0];
    if (t) {
      // Already training this type today: add it right in.
      if (!hasEx(t, name)) { var prev = lastTime(name, t);
        t.exercises.push({ name: name, sets: prev ? prev.ex.sets.map(todo) : blankSets(t.type) }); }
    } else {
      db.queued = db.queued || {};
      db.queued[type] = db.queued[type] || [];
      db.queued[type].push(name);
    }
    save();
  }

  var goalArea = null;
  function goalIds() {
    var out = [];
    (db.goals || []).forEach(function (g) {
      (OLD_GOALS[g] || [g]).forEach(function (m) { if (MUSCLES[m] && out.indexOf(m) < 0) out.push(m); });
    });
    return out;
  }
  // Look goals: describe what you want, the app picks goals and a plan.
  var LOOKS = window.LIFTLOG_LOOKS;
  var lookMsg = '', advOpen = false, browseOpen = false;
  function lt(o) { return o[lang] || o.en; }
  function lookIds() { return (db.looks || []).filter(function (id) { return LOOKS && LOOKS.get(id); }); }
  function renderGoals() {
    titleEl.textContent = tr('Goals');
    backBtn.hidden = false;
    app.innerHTML = '';
    var ids = goalIds();
    if (JSON.stringify(ids) !== JSON.stringify(db.goals || [])) { db.goals = ids; save(); }
    db.aims = db.aims || {};
    function redraw() { var y = window.scrollY; renderGoals(); window.scrollTo(0, y); }
    var looks = lookIds();

    // 1. Describe it
    var box = el('textarea', { class: 'look-in', rows: '3', placeholder: tr('e.g. toned back but not bulky, rounder glutes, lean arms'),
      'aria-label': tr('Describe the look you want') });
    box.value = db.lookText || '';
    function pick() {
      var text = box.value.trim();
      if (!text) { box.focus(); return; }
      var res = LOOKS.match(text);
      db.lookText = text;
      if (res.ids.length) { db.looks = res.ids; lookMsg = 'picked'; } else { lookMsg = 'none'; browseOpen = true; }
      save(); renderGoals();
      var at = document.querySelector('.look-picked, .look-none');
      if (at) at.scrollIntoView({ block: 'start' });
    }
    box.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); pick(); } });
    app.appendChild(el('div', { class: 'section look-ask' }, [
      el('h3', { class: 'deco', text: tr('What do you want?') }),
      el('div', { class: 'last', text: tr('Describe the look you want in your own words. I’ll pick the goals and a plan for you.') }),
      box,
      el('button', { class: 'primary look-go', text: tr('Pick for me'), on: { click: pick } })
    ]));

    // 2. What was picked
    if (lookMsg === 'none') {
      app.appendChild(el('p', { class: 'look-none', text: tr('I couldn’t match that. Try words like back, glutes, arms, waist or legs, or pick from the list below.') }));
    }
    if (looks.length) {
      app.appendChild(el('div', { class: 'look-picked' }, [
        el('h3', { class: 'deco', text: lookMsg === 'picked' ? tr('Here’s what I picked for you') : tr('Your goals') }),
        el('div', { class: 'chips look-chips' }, looks.map(function (id) {
          return el('span', { class: 'chip on' }, [lt(LOOKS.get(id).name),
            el('button', { class: 'chip-x', text: '×', 'aria-label': tr('Remove {0}', lt(LOOKS.get(id).name)), on: { click: function () {
              db.looks = looks.filter(function (x) { return x !== id; }); lookMsg = ''; save(); redraw();
            } } })]);
        }))
      ]));
      looks.forEach(function (id) { app.appendChild(lookSection(LOOKS.get(id), redraw)); });
      app.appendChild(el('p', { class: 'hint', text: tr('Added exercises show up in your next workout of that day. Remove any you don’t like with ×.') }));
    }

    // 3. Browse every look
    var browse = el('details', { class: 'section fold', open: browseOpen || !looks.length ? '' : undefined }, [
      el('summary', { text: tr('Browse all goals') }),
      el('div', { class: 'mus-list' }, LOOKS.list.map(function (L) {
        var on = looks.indexOf(L.id) >= 0;
        return el('button', { class: 'mus' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', on: { click: function () {
          db.looks = on ? looks.filter(function (x) { return x !== L.id; }) : looks.concat([L.id]);
          lookMsg = ''; browseOpen = true; save(); redraw();
        } } }, [el('span', { class: 'grow' }, [el('b', { text: lt(L.name) })]), el('span', { class: 'tick', text: on ? '✓' : '+' })]);
      }))
    ]);
    browse.addEventListener('toggle', function () { browseOpen = browse.open; });
    app.appendChild(browse);

    // 4. Advanced: pick muscles yourself
    var adv = el('details', { class: 'section fold', open: advOpen ? '' : undefined }, [el('summary', { text: tr('Advanced: pick muscles') })]);
    adv.addEventListener('toggle', function () { advOpen = adv.open; });
    function areaOf(m) { return AREAS.filter(function (a) { return a.m.indexOf(m) >= 0; })[0]; }
    if (goalArea === null && ids.length) goalArea = areaOf(ids[0]).id;
    adv.appendChild(el('p', { class: 'last', text: tr('Pick an area, then the muscles you want to work on.') }));
    adv.appendChild(el('div', { class: 'chips areas' }, AREAS.map(function (a) {
      var n = a.m.filter(function (m) { return ids.indexOf(m) >= 0; }).length;
      return el('button', { class: 'chip' + (goalArea === a.id ? ' on' : ''), 'aria-pressed': goalArea === a.id ? 'true' : 'false',
        on: { click: function () { goalArea = goalArea === a.id ? '' : a.id; advOpen = true; redraw(); } } },
        [areaName(a), n ? el('span', { class: 'cnt', text: String(n) }) : null]);
    })));
    var area = AREAS.filter(function (a) { return a.id === goalArea; })[0];
    if (!area) {
      adv.appendChild(el('p', { class: 'empty', text: ids.length ? tr('Tap an area to see your goals there.') : tr('Tap an area above to start.') }));
    } else {
      adv.appendChild(el('div', { class: 'mus-list' }, area.m.map(function (m) {
        var on = ids.indexOf(m) >= 0;
        return el('button', { class: 'mus' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', on: { click: function () {
          db.goals = on ? ids.filter(function (x) { return x !== m; }) : ids.concat([m]);
          advOpen = true; save(); redraw();
        } } }, [
          el('span', { class: 'grow' }, [el('b', { text: muscleText(m, 0) }), el('span', { class: 'sub', text: muscleText(m, 1) })]),
          el('span', { class: 'tick', text: on ? '✓' : '+' })
        ]);
      })));
      var picked = area.m.filter(function (m) { return ids.indexOf(m) >= 0; });
      if (!picked.length) adv.appendChild(el('p', { class: 'empty', text: tr('Tap a muscle to see the best exercises for it.') }));
      picked.forEach(function (m) { adv.appendChild(muscleSection(m, redraw)); });
    }
    app.appendChild(adv);
    app.appendChild(coachBox());
    app.appendChild(proteinBox());
  }

  // One exercise row: picture, name, a line under it, add button, how-to.
  function exRow(name, key, sub, redraw, into) {
    var type = EXI[name][0], has = inRoutine(name), open = !!openGuide[key];
    var guide = GUIDES && GUIDES.info(name);
    into.appendChild(el('div', { class: 'row static ex-row' }, [
      guide && el('div', { class: 'thumb' }, [GUIDES.draw(name, COLOR[type])]),
      el('div', { class: 'grow' }, [
        el('div', { text: exName(name) }),
        sub,
        guide && el('button', { class: 'more', 'aria-expanded': open ? 'true' : 'false', text: open ? tr('Less ▴') : tr('More info ▾'),
          on: { click: function () { openGuide[key] = !open; redraw(); } } })
      ]),
      has ? el('span', { class: 'added', text: '✓ ' + short(has) })
          : el('button', { class: 'add-btn ' + type, text: '+ ' + short(type),
              'aria-label': tr('Add {0} to {1} day', exName(name), label(type)),
              on: { click: function () { addGoalEx(name, type); redraw(); } } })
    ]));
    if (guide && open) into.appendChild(guideBox(name, guide, type));
  }

  function lookSection(L, redraw) {
    var sec = el('div', { class: 'section look' }, [
      el('h3', { class: 'deco', text: lt(L.name) }),
      el('p', { class: 'look-why', text: lt(L.why) }),
      el('div', { class: 'look-mus' }, [el('span', { class: 'gl', text: tr('Muscles it works') })].concat(L.m.map(function (m) {
        return el('span', { class: 'mchip', text: muscleText(m, 0) });
      }))),
      el('p', { class: 'aim-plan' }, [
        el('b', { text: (L.s === 'grow' ? tr('Grow size') : tr('Lean, not bulky')) + ' · ' + tr('{0}× a week', L.f) + '. ' }),
        L.s === 'grow' ? tr(AIMS[0][2]) : tr('Moderate weight for the reps shown, slow and controlled, about 1 minute rest. Add a little weight when the last reps feel easy. Getting bulky takes years of heavy lifting and eating a lot.')
      ])
    ]);
    L.plan.forEach(function (p) {
      var reps = p[1] + ' × ' + p[2] + (p[3] === 's' ? ' ' + tr('sec') : p[3] === 'side' ? ' ' + tr('each side') : '');
      exRow(p[0], 'look/' + L.id + '/' + p[0], el('div', { class: 'sub wrap' }, [el('b', { class: 'reps-plan', text: reps }), ' · ' + hintText(p[0])]), redraw, sec);
    });
    var missing = L.plan.filter(function (p) { return !inRoutine(p[0]); });
    if (missing.length > 1) sec.appendChild(el('button', { class: 'ghost add-all', text: tr('Add all {0} to my days', missing.length), on: { click: function () {
      missing.forEach(function (p) { addGoalEx(p[0], EXI[p[0]][0]); }); redraw();
    } } }));
    return sec;
  }

  function muscleSection(m, redraw) {
    var aim = db.aims[m] || 'grow';
    var sec = el('div', { class: 'section' }, [
      el('h3', { class: 'deco', text: muscleText(m, 0) }),
      el('div', { class: 'last', text: muscleText(m, 2) }),
      el('div', { class: 'seg', role: 'group', 'aria-label': tr('Aim') }, AIMS.map(function (a) {
        return el('button', { class: aim === a[0] ? 'on' : '', 'aria-pressed': aim === a[0] ? 'true' : 'false',
          text: tr(a[1]), on: { click: function () { db.aims[m] = a[0]; save(); redraw(); } } });
      })),
      el('p', { class: 'aim-plan', text: tr(AIMS.filter(function (a) { return a[0] === aim; })[0][2]) })
    ]);
    MUSCLES[m][3].forEach(function (name) {
      exRow(name, m + '/' + name, el('div', { class: 'sub wrap', text: hintText(name) }), redraw, sec);
    });
    return sec;
  }

  // ---------- coach (free Q&A, works offline) ----------
  var coachOpen = {};
  function coachBox() {
    var items = window.LIFTLOG_COACH || [];
    function pick(o) { return o[lang] || o.en; }
    var list = el('div', { class: 'coach-list' });
    var none = el('p', { class: 'empty', text: tr('No matching questions.'), hidden: true });
    var search = el('input', { type: 'search', class: 'coach-q', placeholder: tr('Search, e.g. glutes, rest, sore'), 'aria-label': tr('Search the coach'),
      on: { input: function () {
        var q = search.value.trim().toLowerCase(), shown = 0;
        rows.forEach(function (r) {
          var hit = !q || r.text.indexOf(q) >= 0;
          r.node.hidden = !hit; if (hit) shown++;
        });
        none.hidden = shown > 0;
      } } });
    var rows = items.map(function (it) {
      var lines = pick(it.a);
      var body = el('div', { class: 'coach-a', hidden: !coachOpen[it.id] }, [
        el('ul', {}, lines.map(function (l) { return el('li', { text: l }); }))
      ]);
      (it.m || []).forEach(function (m) {
        body.appendChild(el('button', { class: 'coach-link', text: tr('Open {0} in Goals ›', muscleText(m, 0)), on: { click: function () {
          var ids = goalIds(); if (ids.indexOf(m) < 0) { db.goals = ids.concat([m]); save(); }
          goalArea = AREAS.filter(function (a) { return a.m.indexOf(m) >= 0; })[0].id;
          renderGoals(); window.scrollTo(0, 0);
        } } }));
      });
      (it.ex || []).forEach(function (name) {
        var type = EXI[name][0];
        var slot = el('span');
        function draw() {
          slot.innerHTML = '';
          var has = inRoutine(name);
          slot.appendChild(has ? el('span', { class: 'added', text: '✓ ' + short(has) })
            : el('button', { class: 'add-btn ' + type, text: '+ ' + short(type), 'aria-label': tr('Add {0} to {1} day', exName(name), label(type)),
                on: { click: function () { addGoalEx(name, type); draw(); } } }));
        }
        draw();
        body.appendChild(el('div', { class: 'coach-ex' }, [el('span', { class: 'grow', text: exName(name) }), slot]));
      });
      var head = el('button', { class: 'coach-head', 'aria-expanded': coachOpen[it.id] ? 'true' : 'false', on: { click: function () {
        coachOpen[it.id] = !coachOpen[it.id];
        body.hidden = !coachOpen[it.id];
        head.setAttribute('aria-expanded', coachOpen[it.id] ? 'true' : 'false');
        head.lastChild.textContent = coachOpen[it.id] ? '−' : '+';
      } } }, [el('span', { class: 'grow', text: pick(it.q) }), el('span', { class: 'tick', text: coachOpen[it.id] ? '−' : '+' })]);
      var node = el('div', { class: 'coach-item' }, [head, body]);
      list.appendChild(node);
      return { node: node, text: (pick(it.q) + ' ' + lines.join(' ') + ' ' + (it.ex || []).map(exName).join(' ')).toLowerCase() };
    });
    return el('div', { class: 'section coach' }, [
      el('h3', { class: 'deco', text: tr('Coach') }),
      el('div', { class: 'last', text: tr('Quick answers to common training questions.') }),
      search, list, none,
      el('p', { class: 'hint', text: tr('General fitness info, not medical advice. If something hurts, stop and check with a professional.') })
    ]);
  }

  // ---------- protein ----------
  // Daily protein from body weight. Only the last number typed is kept,
  // on this phone, so nothing is tracked over time.
  var PKEY = 'liftlog.protein';
  var PLEVELS = [
    ['active', 'Stay active', 1.2, 1.6],
    ['build', 'Build muscle', 1.6, 2.2],
    ['cut', 'Lose fat, keep muscle', 1.8, 2.4]
  ];
  // name, serving (lb users), serving (kg users), grams of protein
  var FOODS = [
    ['Chicken breast', '4 oz', '113 g', '35'],
    ['Lean ground beef', '4 oz', '113 g', '28'],
    ['Salmon', '4 oz', '113 g', '25'],
    ['Shrimp', '4 oz', '113 g', '26'],
    ['Canned tuna', '1 can', '1 can', '25'],
    ['Egg whites', '1 cup', '240 ml', '26'],
    ['Eggs', '2 large', '2 large', '12'],
    ['Greek yogurt', '1 cup', '225 g', '23'],
    ['Cottage cheese', '1 cup', '225 g', '25'],
    ['Milk', '1 cup', '240 ml', '8'],
    ['Protein powder', '1 scoop', '1 scoop', '20–25'],
    ['Firm tofu', '½ cup', '125 g', '20'],
    ['Lentils', '1 cup', '200 g', '18'],
    ['Edamame', '1 cup', '155 g', '18']
  ];
  function proteinBox() {
    var p = {};
    try { p = JSON.parse(localStorage.getItem(PKEY)) || {}; } catch (e) { /* ignore */ }
    var unit = db.unit, w = p.w;
    if (w && p.u && p.u !== unit) w = Math.round(unit === 'kg' ? w * 0.4536 : w / 0.4536);
    var lvl = p.lvl || 'build';
    var out = el('div', { class: 'p-out' });
    var inp = el('input', { type: 'number', inputmode: 'decimal', min: '0', class: 'p-in', placeholder: unit === 'kg' ? '60' : '130',
      value: w || '', 'aria-label': tr('Body weight ({0})', unit), on: { input: calc } });
    var seg = el('div', { class: 'seg' });
    function drawSeg() {
      seg.innerHTML = '';
      PLEVELS.forEach(function (L) {
        seg.appendChild(el('button', { class: lvl === L[0] ? 'on' : '', 'aria-pressed': lvl === L[0] ? 'true' : 'false', text: tr(L[1]),
          on: { click: function () { lvl = L[0]; drawSeg(); calc(); } } }));
      });
    }
    function calc() {
      var v = parseFloat(inp.value);
      localStorage.setItem(PKEY, JSON.stringify(v > 0 ? { w: v, u: unit, lvl: lvl } : { lvl: lvl }));
      out.innerHTML = '';
      if (!(v > 0)) { out.appendChild(el('div', { class: 'sub', text: tr('Enter your weight to see how much protein to eat each day.') })); return; }
      var kg = unit === 'kg' ? v : v * 0.4536, L = PLEVELS.filter(function (x) { return x[0] === lvl; })[0];
      var lo = Math.round(kg * L[2] / 5) * 5, hi = Math.round(kg * L[3] / 5) * 5;
      out.appendChild(el('div', { class: 'p-big', text: tr('{0}–{1} g a day', lo, hi) }));
      out.appendChild(el('div', { class: 'sub', text: tr('About {0}–{1} g at each of 4 meals or snacks.', Math.round(lo / 4), Math.round(hi / 4)) }));
    }
    drawSeg(); calc();
    var foods = el('div', { class: 'foods' }, FOODS.map(function (f) {
      return el('div', { class: 'food' }, [
        el('span', { class: 'grow' }, [foodName(f[0]), el('span', { class: 'sub', text: ' · ' + tr(unit === 'kg' ? f[2] : f[1]) })]),
        el('b', { text: f[3] + ' g' })
      ]);
    }));
    return el('div', { class: 'section protein' }, [
      el('h3', { class: 'deco', text: tr('Daily protein') }),
      el('label', { class: 'p-row' }, [el('span', { text: tr('Your body weight') }), inp, el('span', { class: 'sub', text: unit })]),
      seg, out,
      el('div', { class: 'gl', text: tr('Protein-rich foods') }),
      el('div', { class: 'sub', text: tr('Meat, fish and lentils: cooked weight.') }),
      foods,
      el('p', { class: 'hint', text: tr('General guidance for healthy adults, not medical advice. If you have kidney problems, are pregnant, or have a health condition, check with your doctor.') })
    ]);
  }
  function foodName(n) { var m = lang !== 'en' && I18N.foods[n]; return m ? m[LIDX[lang]] : n; }

  // ---------- cycle & training (optional, off by default) ----------
  // Kept in their own keys, so they never go into backup files. When you're
  // signed in they sync to your account as one "health" bundle (newest wins).
  // Turning period tracking off erases it here and, on the next sync, there.
  var AKEY = 'liftlog.about', HKEY = 'liftlog.healthUpdated';
  function healthTouch() { localStorage.setItem(HKEY, String(Date.now())); queueSync(); }
  function healthLocal() {
    function raw(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
    return { cycle: raw(CKEY), about: raw(AKEY), updated: +localStorage.getItem(HKEY) || 0 };
  }
  function healthApply(h) {
    if (!h || (h.updated || 0) <= (+localStorage.getItem(HKEY) || 0)) return false;
    if (h.cycle) localStorage.setItem(CKEY, JSON.stringify(h.cycle)); else localStorage.removeItem(CKEY);
    if (h.about) localStorage.setItem(AKEY, JSON.stringify(h.about)); else localStorage.removeItem(AKEY);
    localStorage.setItem(HKEY, String(h.updated));
    return true;
  }
  function about() { try { return JSON.parse(localStorage.getItem(AKEY)) || {}; } catch (e) { return {}; } }
  // Data saved before syncing existed gets a time, so it can win over an empty account.
  if (!localStorage.getItem(HKEY) && (localStorage.getItem('liftlog.cycle') || localStorage.getItem(AKEY))) localStorage.setItem(HKEY, String(Date.now()));
  function aboutSave(a) { localStorage.setItem(AKEY, JSON.stringify(a)); healthTouch(); }
  function cycAllowed() { return about().sex !== 'male'; }
  var CKEY = 'liftlog.cycle';
  var CY = window.LIFTLOG_CYCLE;
  function cyc() {
    var c = null;
    try { c = JSON.parse(localStorage.getItem(CKEY)); } catch (e) { /* ignore */ }
    return window.LIFTLOG_MERGE.cleanCycle(c);
  }
  function cycSave(c) { localStorage.setItem(CKEY, JSON.stringify(c)); healthTouch(); }
  function cycOn() { return !!cyc().on && cycAllowed(); }
  // Period length: average of the periods you gave an end date, else your setting.
  function perLen(c) {
    var ls = c.starts.filter(function (s) { return c.ends[s]; }).map(function (s) { return dayNum(c.ends[s]) - dayNum(s) + 1; })
      .filter(function (n) { return n >= 1 && n <= 15; }).slice(-6);
    return { len: ls.length ? Math.round(ls.reduce(function (a, b) { return a + b; }, 0) / ls.length) : c.days, n: ls.length };
  }
  // Days to mark with a red drop: each period (start + usual length, stopping
  // at the next start) plus any day you logged flow.
  function periodDays() {
    var out = {};
    if (!cycOn()) return out;
    var c = cyc(), s = c.starts.slice().sort();
    s.forEach(function (st, i) {
      var n0 = dayNum(st), stop = s[i + 1] ? dayNum(s[i + 1]) : Infinity;
      var L = c.ends[st] ? dayNum(c.ends[st]) - n0 + 1 : perLen(c).len;
      for (var k = 0; k < L && n0 + k < stop; k++) out[isoOf(new Date((n0 + k) * 864e5 + 12 * 36e5)).slice(0, 10)] = 1;
    });
    Object.keys(c.log).forEach(function (d) { var f = c.log[d].f; if (f && f !== 'none') out[d] = 1; });
    return out;
  }
  function cl(o) { return (o && (o[lang] || o.en)) || ''; }
  function dayNum(iso) { var p = iso.split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]) / 864e5; }
  // Average gap between logged period starts (last 6 gaps), else 28.
  function cycLen(c) {
    var s = c.starts.slice().sort(), gaps = [];
    for (var i = 1; i < s.length; i++) { var g = dayNum(s[i]) - dayNum(s[i - 1]); if (g >= 15 && g <= 60) gaps.push(g); }
    gaps = gaps.slice(-6);
    return { len: gaps.length ? Math.round(gaps.reduce(function (a, b) { return a + b; }, 0) / gaps.length) : 28, n: gaps.length,
      min: gaps.length ? Math.min.apply(null, gaps) : 28, max: gaps.length ? Math.max.apply(null, gaps) : 28 };
  }
  function isoN(n) { return isoOf(new Date(n * 864e5 + 12 * 36e5)).slice(0, 10); }
  // Guess the next period from your own past cycles. Irregular (gaps differ by
  // more than 7 days) shows a range. Ovulation is usually about 14 days before
  // a period; the fertile window is the 5 days before it plus that day.
  function predict(c) {
    var s = c.starts.slice().sort();
    if (!s.length) return null;
    var st = cycLen(c), last = dayNum(s[s.length - 1]), tN = dayNum(today());
    var irr = st.n >= 2 && st.max - st.min > 7;
    var lo = last + (irr ? st.min : st.len), hi = last + (irr ? st.max : st.len), mid = last + st.len;
    return { n: st.n, len: st.len, irr: irr, next: mid, lo: lo, hi: hi, late: tN > hi,
      ov: mid - 14, fLo: lo - 19, fHi: hi - 13, last: last };
  }
  // Days to mark: 'pred' = predicted period (future only), 'fert' = possible fertile,
  // 'ov' = possible ovulation. Fertile and ovulation marks stay once the days have passed.
  function predictedDays() {
    var out = {};
    if (!cycOn()) return out;
    var c = cyc(), p = predict(c), tN = dayNum(today());
    if (!p || c.starts.length < 2) return out; // need 2+ periods
    var fert = phaseMode(c) !== 'none', i;
    if (fert) {
      // Finished cycles: count back from the period that really came.
      var s = c.starts.slice().sort().map(dayNum);
      for (var j = 1; j < s.length; j++) {
        if (s[j] - s[j - 1] < 15 || s[j] - s[j - 1] > 60) continue; // same limits as cycLen
        for (i = Math.max(s[j] - 19, s[j - 1] + 1); i <= s[j] - 13; i++) out[isoN(i)] = i === s[j] - 14 ? 'ov' : 'fert';
      }
      // This cycle, days already passed too.
      for (i = Math.max(p.fLo, p.last + 1); i <= p.fHi; i++) out[isoN(i)] = i === p.ov && !p.irr ? 'ov' : 'fert';
    }
    if (p.late) return out; // late: wait before guessing more
    for (var k = 1; k <= 3; k++) {
      var start = p.last + k * p.len;
      if (k > 1 && fert) for (i = start - 19; i <= start - 13; i++) if (i > tN) out[isoN(i)] = i === start - 14 ? 'ov' : 'fert';
      for (i = start; i < start + perLen(c).len; i++) if (i > tN) out[isoN(i)] = 'pred';
    }
    return out;
  }
  function phaseOf(d, L, P) {
    var ov = L - 14;
    if (d <= P) return 'period';
    if (d > L) return 'late';
    if (d < ov - 1) return 'follicular';
    if (d <= ov + 1) return 'ovulation';
    if (d <= L - 5) return 'luteal';
    return 'pre';
  }
  // Which cycle day a date falls on, from the last period start on or before it.
  function cycInfo(c, iso) {
    var s = c.starts.filter(function (x) { return x <= iso; }).sort().pop();
    if (!s) return null;
    var d = dayNum(iso) - dayNum(s) + 1, L = cycLen(c).len;
    if (d > 90) return null;
    var P = c.ends[s] ? dayNum(c.ends[s]) - dayNum(s) + 1 : perLen(c).len;
    return { day: d, len: L, phase: phaseOf(d, L, P), next: L - d + 1 };
  }
  // Conditions can turn phase guesses off ('none') or mark them as rough guesses.
  function phaseMode(c) {
    var m = 'show';
    (CY.conditions || []).forEach(function (k) {
      if (c.cond.indexOf(k.id) < 0) return;
      if (k.phase === 'none') m = 'none'; else if (k.phase === 'guess' && m === 'show') m = 'guess';
    });
    return m;
  }
  function rough(e) { return e && (e.e === 'low' || e.p === 'bad'); }
  function phaseLabel(c, info) {
    if (!info) return tr('Period & cycle');
    var mode = phaseMode(c);
    var day = tr('Cycle day {0}', info.day);
    if (mode === 'none') return day;
    return day + ' · ' + cl(CY.phases[info.phase].name) + (mode === 'guess' ? ' ' + tr('(guess)') : '');
  }
  function checkText(e) {
    var bits = [];
    if (e.e) bits.push(tr({ good: 'Good energy', ok: 'OK energy', low: 'Low energy' }[e.e]));
    if (e.p && e.p !== 'none') bits.push(tr({ some: 'Some pain', bad: 'Bad pain' }[e.p]));
    if (e.f && e.f !== 'none') bits.push(tr({ light: 'Light flow', med: 'Medium flow', heavy: 'Heavy flow' }[e.f]));
    moods(e).forEach(function (k) { var m = MOODS.filter(function (x) { return x[0] === k; })[0]; if (m) bits.push(tr(m[1])); });
    (e.s || []).forEach(function (k) { var m = SYMPTOMS.filter(function (x) { return x[0] === k; })[0]; if (m) bits.push(tr(m[1])); });
    return bits.join(' · ');
  }

  // Small card on Home (only when turned on).
  function cycleHome() {
    var c = cyc(), info = cycInfo(c, today()), e = c.log[today()];
    var sub = !c.starts.length ? tr('Log your period start')
      : e ? tr('Today: {0}', checkText(e) || tr('checked in')) : tr('How do you feel today? Tap to check in.');
    return el('button', { class: 'row cyc-home', on: { click: function () { cycleFrom = 'home'; location.hash = '#cycle'; } } }, [
      el('span', { class: 'cyc-dot ' + (info ? info.phase : '') }),
      el('div', { class: 'grow' }, [el('div', { text: phaseLabel(c, info) }), el('div', { class: 'sub', text: sub })]),
      el('span', { class: 'chev', text: '›' })
    ]);
  }

  // Easy day: about 20% lighter and one less set. For anyone, any day.
  var easyUndo = {};
  // 20% lighter. hints = only the grey numbers you haven't ticked or typed.
  function lighten(exercises, hints) {
    var step = db.unit === 'kg' ? 2.5 : 5;
    exercises.forEach(function (ex) {
      ex.sets.forEach(function (s) {
        var n = num(s.weight);
        if (n > 0 && !(hints && (isDone(s) || (s.typed && s.typed.weight)))) s.weight = String(Math.max(step, Math.round(n * 0.8 / step) * step));
      });
    });
  }
  function easyBox(w, redraw) {
    var weighted = w.exercises.some(function (e) { return e.sets.some(function (s) { return num(s.weight) > 0; }); });
    if (w.easy) {
      return el('div', { class: 'easy on' }, [
        el('span', { class: 'grow', text: tr('Easy day: lighter weight, one less set.') }),
        el('button', { text: tr('Undo'), on: { click: function () {
          if (easyUndo[w.id]) w.exercises = JSON.parse(easyUndo[w.id]);
          delete easyUndo[w.id]; delete w.easy; save(); redraw();
        } } })
      ]);
    }
    if (!weighted) return null;
    var c = cycOn() ? cyc() : null, info = c && cycInfo(c, w.date), e = c && c.log[w.date];
    var msg = rough(e) ? tr('Rough day? Make it lighter.')
      : info && phaseMode(c) !== 'none' && (info.phase === 'period' || info.phase === 'pre') ? tr('{0}. Go easier if you need to.', cl(CY.phases[info.phase].name))
      : tr('Low on energy?');
    return el('div', { class: 'easy' }, [
      el('span', { class: 'grow', text: msg }),
      el('button', { text: tr('Easy day'), on: { click: function () {
        easyUndo[w.id] = JSON.stringify(w.exercises);
        w.exercises.forEach(function (ex) { if (ex.sets.length > 1) ex.sets.pop(); });
        lighten(w.exercises);
        w.easy = true; save(); redraw();
      } } })
    ]);
  }

  var SEXES = [['female', 'Female'], ['male', 'Male'], ['other', 'Other'], ['skip', 'Prefer not to say']];
  function aboutText(a) {
    var bits = [];
    var sx = SEXES.filter(function (x) { return x[0] === a.sex; })[0];
    if (sx && a.sex !== 'skip') bits.push(tr(sx[1]));
    if (a.age) bits.push(tr('Age {0}', a.age));
    return bits.join(' · ');
  }
  function renderAbout() {
    titleEl.textContent = tr('About me');
    backBtn.hidden = false;
    app.innerHTML = '';
    var a = about();
    function redraw() { var y = window.scrollY; renderAbout(); window.scrollTo(0, y); }
    var age = el('input', { type: 'number', inputmode: 'numeric', min: '10', max: '100', class: 'p-in', value: a.age || '', placeholder: '25', 'aria-label': tr('Age'),
      on: { change: function (e) { var x = about(), v = Math.round(+e.target.value); if (v >= 10 && v <= 100) x.age = v; else delete x.age; aboutSave(x); redraw(); } } });
    var sec = el('div', { class: 'section' }, [
      el('p', { class: 'sub', text: tr('Optional. Helps LiftLog show the right options and tips for you.') }),
      el('label', { class: 'p-row' }, [el('span', { text: tr('Age') }), age]),
      el('div', { class: 'gl', text: tr('Gender') }),
      el('div', { class: 'chips' }, SEXES.map(function (x) {
        var on = a.sex === x[0];
        return el('button', { class: 'chip' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', text: tr(x[1]), on: { click: function () {
          var y = about(); if (on) delete y.sex; else y.sex = x[0]; aboutSave(y); redraw();
        } } });
      }))
    ]);
    app.appendChild(sec);
    if (cycAllowed()) {
      var c = cyc();
      app.appendChild(el('div', { class: 'section' }, [
        el('h3', { class: 'deco', text: tr('Period tracking') }),
        el('p', { class: 'sub', text: tr('See your period days on the calendar (red drop), how you may feel in each part of your cycle, and gentle tips for rough days.') }),
        el('div', { class: 'seg' }, [[true, 'On'], [false, 'Off']].map(function (o) {
          var on = !!c.on === o[0];
          return el('button', { class: on ? 'on' : '', 'aria-pressed': on ? 'true' : 'false', text: tr(o[1]), on: { click: function () {
            if (on) return;
            if (o[0]) { var x = cyc(); x.on = true; cycSave(x); redraw(); }
            else { cycleFrom = 'about'; location.hash = '#cycle'; } // turning off erases, so confirm there
          } } });
        })),
        c.on ? el('button', { class: 'ghost wide', text: tr('Open Period & cycle ›'), on: { click: function () { cycleFrom = 'about'; location.hash = '#cycle'; } } }) : null
      ]));
    }
    app.appendChild(el('p', { class: 'cyc-private', text: tr('Saved on this phone, and to your account when you’re signed in. Never put in backup files.') }));
  }

  var MOODS = [['happy', 'Happy'], ['calm', 'Calm'], ['low', 'Down'], ['irritable', 'Irritable'], ['anxious', 'Anxious']];
  var SYMPTOMS = [['cramps', 'Cramps'], ['bloating', 'Bloating'], ['headache', 'Headache'], ['fatigue', 'Tired'], ['cravings', 'Cravings'],
    ['acne', 'Acne'], ['back', 'Back pain'], ['breasts', 'Sore breasts'], ['nausea', 'Nausea'], ['sleep', 'Poor sleep'], ['diarrhea', 'Diarrhea'], ['constipation', 'Constipation']];
  // Moods: pick as many as you like (older check-ins saved just one).
  function moods(e) { return Array.isArray(e.m) ? e.m : e.m ? [e.m] : []; }
  function hasLog(e) { return !!e && Object.keys(e).length > 0; }
  // Check-in for one day. full = also mood, symptoms and a note.
  function checkin(d, full, redraw) {
    var e = cyc().log[d] || {};
    function edit(fn, quiet) {
      var x = cyc(), o = x.log[d] = x.log[d] || {};
      fn(o);
      Object.keys(o).forEach(function (k) { if (o[k] === '' || (Array.isArray(o[k]) && !o[k].length)) delete o[k]; });
      if (!Object.keys(o).length) delete x.log[d];
      cycSave(x); if (!quiet) redraw();
    }
    function seg(key, opts) {
      return el('div', { class: 'seg' }, opts.map(function (o) {
        var on = e[key] === o[0];
        return el('button', { class: on ? 'on' : '', 'aria-pressed': on ? 'true' : 'false', text: tr(o[1]), on: { click: function () {
          edit(function (x) { if (x[key] === o[0]) delete x[key]; else x[key] = o[0]; });
        } } });
      }));
    }
    var out = [
      el('div', { class: 'gl', text: tr('Energy') }), seg('e', [['good', 'Good'], ['ok', 'OK'], ['low', 'Low']]),
      el('div', { class: 'gl', text: tr('Pain or cramps') }), seg('p', [['none', 'None'], ['some', 'Some'], ['bad', 'Bad']]),
      cycOn() ? el('div', { class: 'gl', text: tr('Flow') }) : null, cycOn() ? seg('f', [['none', 'None'], ['light', 'Light'], ['med', 'Medium'], ['heavy', 'Heavy']]) : null,
      el('div', { class: 'gl', text: tr('Hours of sleep') }),
      el('input', { class: 'sleep-in', type: 'text', inputmode: 'decimal', placeholder: '0', value: e.sl != null ? String(e.sl) : '', 'aria-label': tr('Hours of sleep'), on: { input: function (ev) {
        var v = parseFloat(String(ev.target.value).replace(',', '.'));
        edit(function (x) { if (v >= 0 && v <= 24) x.sl = Math.round(v * 4) / 4; else delete x.sl; }, true);
      } } })
    ].filter(Boolean);
    if (!full) return out;
    var sy = e.s || [];
    out.push(el('div', { class: 'gl', text: tr('Mood') }));
    out.push(el('div', { class: 'chips' }, MOODS.map(function (m) {
      var on = moods(e).indexOf(m[0]) >= 0;
      return el('button', { class: 'chip' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', text: tr(m[1]), on: { click: function () {
        edit(function (x) { var l = moods(x); x.m = on ? l.filter(function (k) { return k !== m[0]; }) : l.concat(m[0]); });
      } } });
    })));
    out.push(el('div', { class: 'gl', text: tr('Symptoms') }));
    out.push(el('div', { class: 'chips' }, SYMPTOMS.map(function (m) {
      var on = sy.indexOf(m[0]) >= 0;
      return el('button', { class: 'chip' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', text: tr(m[1]), on: { click: function () {
        edit(function (x) { var l = x.s || []; x.s = on ? l.filter(function (k) { return k !== m[0]; }) : l.concat(m[0]); });
      } } });
    })));
    if (sy.length) {
      var tips = el('details', { class: 'horm-more sym-tips', open: sy.length <= 2 ? '' : undefined }, [el('summary', { text: tr('What may help') })]);
      SYMPTOMS.forEach(function (m) {
        var tp = CY.symTips[m[0]]; if (sy.indexOf(m[0]) < 0 || !tp) return;
        tips.appendChild(el('div', { class: 'gl', text: tr(m[1]) }));
        tips.appendChild(el('ul', { class: 'cyc-tips' }, (tp[lang] || tp.en).map(function (x) { return el('li', { text: x }); })));
      });
      tips.appendChild(el('p', { class: 'cyc-warn', text: cl(CY.symDoctor) }));
      out.push(tips);
    }
    out.push(el('div', { class: 'gl', text: tr('Note') }));
    out.push(el('textarea', { class: 'look-in', rows: '2', placeholder: tr('Anything else?'), on: { input: function (ev) {
      var v = ev.target.value.trim(); edit(function (x) { if (v) x.n = v; else delete x.n; }, true);
    } } }, [e.n || '']));
    return out;
  }

  // The period (its start date) that covers day d, or null.
  function periodOf(c, d) {
    var s = c.starts.slice().sort(), n = dayNum(d), P = perLen(c).len;
    for (var i = s.length - 1; i >= 0; i--) {
      var n0 = dayNum(s[i]); if (n0 > n) continue;
      var stop = s[i + 1] ? dayNum(s[i + 1]) : Infinity;
      var L = c.ends[s[i]] ? dayNum(c.ends[s[i]]) - n0 + 1 : P;
      return n < n0 + L && n < stop ? s[i] : null;
    }
    return null;
  }
  function isoDay(n) { return isoOf(new Date(n * 864e5 + 12 * 36e5)).slice(0, 10); }
  // Day page: see and edit the period this day belongs to.
  var perDelAsk = null;
  function periodEditor(c, d, redraw) {
    c.ends = c.ends || {};
    var t = today(), st = periodOf(c, d), box = el('div', { class: 'section per-edit' }, [el('h3', { class: 'deco', text: tr('Did you have your period?') })]);
    function put(fn) { var x = cyc(); x.ends = x.ends || {}; fn(x); cycSave(x); redraw(); }
    function clearFlow(x, day) { var o = x.log[day]; if (o && o.f && o.f !== 'none') { delete o.f; if (!Object.keys(o).length) delete x.log[day]; } }
    function notPeriod() {
      var n0 = dayNum(st), nEnd = c.ends[st] ? dayNum(c.ends[st]) : null, end = c.ends[st];
      put(function (x) {
        clearFlow(x, d);
        var last = nEnd || n0 + perLen(c).len - 1;
        if (d === st) { // move the start to the next day, or drop a 1-day period
          x.starts = x.starts.filter(function (y) { return y !== st; }); delete x.ends[st];
          if (last > n0) { var nx = isoDay(n0 + 1); x.starts.push(nx); if (end) x.ends[nx] = end; }
        } else x.ends[st] = isoDay(dayNum(d) - 1); // period ended the day before
      });
    }
    function yes() {
      // Right after a period ends → stretch it; otherwise a new period starts here.
      var prevS = periodOf(c, isoDay(dayNum(d) - 1));
      put(function (x) { if (prevS) x.ends[prevS] = d; else if (x.starts.indexOf(d) < 0) x.starts.push(d); });
    }
    box.appendChild(el('div', { class: 'seg' }, [
      el('button', { class: st ? 'on' : '', 'aria-pressed': st ? 'true' : 'false', text: tr('Yes'), on: { click: function () { if (!st) yes(); } } }),
      el('button', { class: st ? '' : 'on', 'aria-pressed': st ? 'false' : 'true', text: tr('No'), on: { click: function () { if (st) notPeriod(); } } })]));
    if (!st) {
      // Not on a period: maybe a recent period lasted until here.
      var prev = c.starts.filter(function (x) { return x < d && dayNum(d) - dayNum(x) < 15; }).sort().pop();
      if (prev) box.appendChild(el('button', { class: 'ghost wide', text: tr('My period from {0} lasted until this day', dayText(dayNum(prev))), on: { click: function () {
        put(function (x) { x.ends[prev] = d; });
      } } }));
      return box;
    }
    var end = c.ends[st], n0 = dayNum(st), nEnd = end ? dayNum(end) : null;
    box.appendChild(el('div', { class: 'pred-v per-day', text: tr('Day {0} of your period', dayNum(d) - n0 + 1) }));
    box.appendChild(el('div', { class: 'sub', text: end ? tr('{0} to {1}', dayText(n0), dayText(nEnd)) + ' · ' + tr('{0} days', nEnd - n0 + 1) : tr('No end date') }));
    var err = el('p', { class: 'cyc-warn', hidden: true });
    function bad(msg) { err.textContent = msg; err.hidden = false; }
    var sIn = el('input', { type: 'date', value: st, max: t, 'aria-label': tr('Started'), on: { change: function (ev) {
      var v = ev.target.value; if (!v || v === st) return;
      if (end && (v > end || dayNum(end) - dayNum(v) >= 15)) return bad(tr('End must be within 2 weeks after the start.'));
      if (c.starts.indexOf(v) >= 0) return bad(tr('A period already starts that day.'));
      put(function (x) { x.starts = x.starts.map(function (y) { return y === st ? v : y; }); if (end) { x.ends[v] = end; delete x.ends[st]; } });
    } } });
    var eIn = el('input', { type: 'date', value: end || '', min: st, max: t, 'aria-label': tr('Ended'), on: { change: function (ev) {
      var v = ev.target.value;
      if (v && (v < st || dayNum(v) - n0 >= 15)) return bad(tr('End must be within 2 weeks after the start.'));
      put(function (x) { if (v) x.ends[st] = v; else delete x.ends[st]; });
    } } });
    box.appendChild(el('div', { class: 'cyc-add2' }, [
      el('label', {}, [el('span', { class: 'gl', text: tr('Started') }), sIn]),
      el('label', {}, [el('span', { class: 'gl', text: tr('Ended') }), eIn])]));
    box.appendChild(err);
    var btns = el('div', { class: 'per-btns' });
    if (d !== st) btns.appendChild(el('button', { class: 'ghost', text: tr('Started this day'), on: { click: function () {
      if (c.starts.indexOf(d) >= 0) return;
      put(function (x) { x.starts = x.starts.map(function (y) { return y === st ? d : y; }); if (end) { x.ends[d] = end; delete x.ends[st]; } });
    } } }));
    if (d !== end) btns.appendChild(el('button', { class: 'ghost', text: tr('Ended this day'), on: { click: function () {
      put(function (x) { x.ends[st] = d; });
    } } }));
    box.appendChild(btns);
    var ask = perDelAsk === st;
    box.appendChild(el('button', { class: 'danger wide' + (ask ? ' ask' : ''), text: ask ? tr('Tap again to delete this period') : tr('Delete this period'), on: { click: function () {
      if (!ask) { perDelAsk = st; redraw(); setTimeout(function () { if (perDelAsk === st) { perDelAsk = null; if (/^#day\//.test(location.hash)) redraw(); } }, 4000); return; }
      perDelAsk = null;
      put(function (x) {
        x.starts = x.starts.filter(function (y) { return y !== st; }); delete x.ends[st];
        for (var k = n0; k <= (nEnd || n0 + perLen(c).len - 1); k++) clearFlow(x, isoDay(k));
      });
    } } }));
    box.appendChild(el('p', { class: 'hint left', text: tr('Flow for this day is under “How did you feel?” below.') }));
    return box;
  }

  var dayFrom = 'home';
  var dayFeelOpen = false;
  // Folded "How did you feel?" check-in for day d (day page + workout).
  function feelBox(d, redraw, title) {
    var feel = el('div', { class: 'section day-feel' + (dayFeelOpen ? ' open' : '') }, [
      el('button', { class: 'feel-head', 'aria-expanded': dayFeelOpen ? 'true' : 'false', on: { click: function () { dayFeelOpen = !dayFeelOpen; redraw(); } } }, [
        el('h3', { class: 'deco grow', text: title || tr('How did you feel?') }), el('span', { class: 'pm', 'aria-hidden': 'true', text: dayFeelOpen ? '−' : '+' })])
    ]);
    if (dayFeelOpen) {
      checkin(d, true, redraw).forEach(function (n) { feel.appendChild(n); });
      feel.appendChild(el('button', { class: 'primary wide feel-done', text: tr('Done'), on: { click: function () { dayFeelOpen = false; redraw(); } } }));
    }
    return feel;
  }
  function renderDay(d) {
    titleEl.textContent = dayText(dayNum(d), true);
    backBtn.hidden = false;
    app.innerHTML = '';
    function redraw() { var y = window.scrollY; renderDay(d); window.scrollTo(0, y); }
    var c = cyc(), info = cycInfo(c, d), mode = phaseMode(c);
    var head = el('div', { class: 'section day-head' }, [
      el('div', { class: 'cyc-day' }, [el('span', { class: 'cyc-dot ' + (info ? info.phase : '') }),
        el('span', { class: 'day-t', text: info ? (mode === 'none' ? tr('Cycle day {0}', info.day) : tr('Cycle day {0}', info.day) + ' · ' + cl(CY.phases[info.phase].name)) : tr('No cycle info yet') })])
    ]);
    app.appendChild(head);
    // Check-in first, folded: tap + / − to show or hide it.
    app.appendChild(feelBox(d, redraw));
    // Workout: open what you logged, or log one for this day.
    var ws = db.workouts.filter(function (w) { return w.date === d; });
    var wk = el('div', { class: 'section day-wk' }, [el('h3', { class: 'deco', text: tr('Workout') })]);
    ws.forEach(function (w) {
      wk.appendChild(el('button', { class: 'row', on: { click: function () { location.hash = '#w/' + w.id; } } }, [
        el('span', { class: 'grow', text: tr('Open workout') }), el('span', { class: 'tag ' + w.type, text: short(w.type) })]));
    });
    wk.appendChild(el('div', { class: 'gl', text: ws.length ? tr('Log another workout') : tr('Log a workout') }));
    wk.appendChild(el('div', { class: 'day-types' }, TYPES.map(function (ty) {
      return el('button', { class: 'tag-btn ' + ty, text: label(ty), on: { click: function () { startWorkout(ty, d); } } });
    })));
    app.appendChild(wk);
    app.appendChild(periodEditor(c, d, redraw));
    app.appendChild(el('p', { class: 'cyc-private', text: tr('Saved on this phone, and to your account when you’re signed in. Never put in backup files.') }));
  }

  // Period page: tidy folded sections. Turns a .section whose first child is
  // its h3 title into a closed <details>; remembers which ones you opened.
  var foldOpen = {};
  function fold(key, node, note) {
    if (!node) return null;
    var h = node.firstChild, title = h && h.tagName === 'H3' ? h.textContent : key;
    if (h && h.tagName === 'H3') node.removeChild(h);
    var d = el('details', { class: 'section fold cyc-fold', id: node.id || undefined, open: foldOpen[key] ? '' : undefined },
      [el('summary', {}, [el('span', { class: 'grow' }, [el('span', { text: title }), note ? el('span', { class: 'fold-note', text: note }) : null])])]);
    while (node.firstChild) d.appendChild(node.firstChild);
    d.addEventListener('toggle', function () { foldOpen[key] = d.open; });
    return d;
  }
  function openFold(id) { var e0 = document.getElementById(id); if (e0) { if (e0.tagName === 'DETAILS') e0.open = true; e0.scrollIntoView({ behavior: 'smooth' }); } }
  var cycleFrom = 'settings', cycOffAsk = false;
  // Scroll spots (strip at today, carousel slide) are set right after the page
  // is built, before the phone draws it. With a timer the phone first showed
  // the strip at its left edge for a split second = the flicker.
  var mountFns = [];
  function onMount(fn) { mountFns.push(fn); }
  function renderCycle() {
    mountFns = [];
    renderCycleNow();
    var fns = mountFns; mountFns = [];
    fns.forEach(function (fn) { fn(); });
  }
  function renderCycleNow() {
    titleEl.textContent = tr('Period & cycle');
    // Opened from the menu or Home it is a main section: menu, no back arrow.
    backBtn.hidden = cycleFrom === 'home'; menuBtn.hidden = cycleFrom !== 'home';
    app.innerHTML = '';
    var c = cyc();
    function redraw() { var y = window.scrollY; renderCycle(); window.scrollTo(0, y); }
    function put(fn) { var x = cyc(); fn(x); cycSave(x); redraw(); }
    var privacy = el('p', { class: 'cyc-private', text: tr('Private: saved on this phone, and to your account when you’re signed in so it’s on your other devices. Only you can see it. Never put in backup files.') });

    if (!c.on) {
      app.appendChild(el('div', { class: 'section cyc-intro' }, [
        el('h3', { class: 'deco', text: tr('Train with your body, not against it') }),
        el('p', { text: tr('Optional. Log your period and how you feel. LiftLog shows where you are in your cycle, why you might feel tired or crampy, and gentle ideas for rough days. Nothing is ever forced.') }),
        privacy,
        el('button', { class: 'cyc-btn wide', text: tr('Turn on'), on: { click: function () { put(function (x) { x.on = true; }); } } })
      ]));
      app.appendChild(learnBox(c));
      return;
    }

    var t = today(), info = cycInfo(c, t), mode = phaseMode(c);
    // 0. Moon ring + hormone strip at the top
    var calNode = calendarBox({ cycle: true, redraw: redraw, noSwipe: true });
    if (mode !== 'none' && predict(c)) calNode = el('div', {}, [calNode, el('p', { class: 'cyc-warn small', text: tr('Estimates only. Cycles and ovulation vary a lot, so don’t use this for birth control or to plan a pregnancy.') })]);
    var heroSlot = el('div', { class: 'hero-slide' });
    app.appendChild(info ? carousel([heroSlot, calNode], [tr('Cycle'), tr('Calendar')]) : el('div', { class: 'section cyc-cal' }, [calNode]));
    // Hormone waves + phase bar right under the circle / calendar.
    if (info) app.appendChild(hormoneStrip(c, info, mode, redraw));

    // 1. Today
    var card = el('div', { class: 'section cyc-card' });
    if (!info) {
      card.appendChild(el('h3', { class: 'deco', text: tr('Today') }));
      card.appendChild(el('p', { class: 'sub', text: tr('Log when your last period started to see your cycle day.') }));
      card.appendChild(el('button', { class: 'cyc-btn wide', text: tr('Log period'), on: { click: function () { dayFrom = 'cycle'; location.hash = '#day/' + today(); } } }));
    } else {
      card.appendChild(el('div', { class: 'cd-head', text: tr('Cycle day {0}', info.day) }));
      if (mode !== 'none') {
        var P = CY.phases[info.phase];
        card.appendChild(el('p', { class: 'cd-lead', text: cl(P.feel) }));
        card.appendChild(el('h3', { class: 'deco', text: cl(P.name) + (mode === 'guess' ? ' ' + tr('(guess)') : '') }));
        card.appendChild(el('div', { class: 'sci', text: cl(P.sci) }));
        if (mode === 'guess') card.appendChild(el('p', { class: 'hint left', text: tr('Your cycles may vary, so this may not match your body.') }));
        card.appendChild(el('details', { class: 'horm-more' }, [el('summary', { text: tr('Why & training ideas') }),
          el('p', { text: cl(P.why) }),
          el('ul', { class: 'cyc-tips' }, (P.tips[lang] || P.tips.en).map(function (x) { return el('li', { text: x }); }))]));
      }
    }
    // Today's cycle day + phase sit right under the ring, in the same slide.
    if (info) { heroSlot.appendChild(cycleHero(c, info, mode)); card.className = 'cyc-card hero-card'; heroSlot.appendChild(card); }
    else app.appendChild(card);

    // 2. Check-in
    var e = c.log[t] || {};
    // Same folded check-in as workouts and calendar days.
    var chk = feelBox(t, redraw, tr('How do you feel today?'));
    var recent = c.starts.some(function (s) { return s <= t && dayNum(t) - dayNum(s) < 10; });
    if (e.f && e.f !== 'none' && !recent) {
      chk.appendChild(el('button', { class: 'ghost wide', text: tr('Mark today as a period start'), on: { click: function () {
        put(function (x) { if (x.starts.indexOf(t) < 0) x.starts.push(t); });
      } } }));
    }
    if (rough(e)) chk.appendChild(el('p', { class: 'hint left', text: tr('Rough day. An easy day or rest is a good choice. On a workout, tap “Easy day”.') }));
    app.appendChild(chk);

    // 3. Averages. Periods are logged and edited by tapping a calendar day.
    var lenInfo = cycLen(c), pl = perLen(c);
    if (c.starts.length) app.appendChild(el('div', { class: 'section cyc-avg' }, [
      el('div', {}, [el('div', { class: 'gl', text: tr('Average period') }), el('div', { class: 'pred-v', text: tr('{0} days', pl.len) }),
        el('div', { class: 'sub', text: pl.n ? (pl.n === 1 ? tr('From 1 period') : tr('From {0} periods', pl.n)) : tr('Add end dates to work this out') })]),
      el('div', {}, [el('div', { class: 'gl', text: tr('Average cycle') }), el('div', { class: 'pred-v', text: tr('{0} days', lenInfo.len) }),
        el('div', { class: 'sub', text: lenInfo.n ? (lenInfo.n === 1 ? tr('From 1 cycle') : tr('From {0} cycles', lenInfo.n)) : tr('Typical, until you log 2 periods') })])
    ]));

    // 4. Your patterns: from your own check-ins, not assumed rules.
    app.appendChild(fold('patterns', patternsBox(c, mode)));
    app.appendChild(fold('moon', moonBox(c)));

    // 5. Conditions
    var conds = el('div', { class: 'section' }, [
      el('h3', { class: 'deco', text: tr('Anything that affects your cycle?') }),
      el('p', { class: 'sub', text: tr('Optional. Only changes the wording and tips.') }),
      el('div', { class: 'chips' }, CY.conditions.filter(function (k) { return !k.minAge || (+about().age || 0) >= k.minAge || c.cond.indexOf(k.id) >= 0; }).map(function (k) {
        var on = c.cond.indexOf(k.id) >= 0;
        return el('button', { class: 'chip' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', text: cl(k.name), on: { click: function () {
          put(function (x) { x.cond = on ? x.cond.filter(function (y) { return y !== k.id; }) : x.cond.concat(k.id); });
        } } });
      }))
    ]);
    CY.conditions.forEach(function (k) {
      if (c.cond.indexOf(k.id) < 0) return;
      conds.appendChild(el('div', { class: 'gl', text: cl(k.name) }));
      conds.appendChild(el('ul', { class: 'cyc-tips' }, (k.note[lang] || k.note.en).map(function (x) { return el('li', { text: x }); })));
    });
    app.appendChild(fold('conds', conds));
    learnParts().forEach(function (x) { app.appendChild(fold(x[0], x[1])); });
    app.appendChild(fold('import', importBox(redraw)));

    // Turn off: erases everything (two taps).
    app.appendChild(el('div', { class: 'section' }, [
      privacy,
      el('button', { class: 'danger' + (cycOffAsk ? ' ask' : ''), text: cycOffAsk ? tr('Tap again to erase all cycle data') : tr('Turn off and erase'), on: { click: function () {
        if (!cycOffAsk) { cycOffAsk = true; redraw(); setTimeout(function () { if (cycOffAsk) { cycOffAsk = false; if (location.hash === '#cycle') redraw(); } }, 4000); return; }
        cycOffAsk = false; localStorage.removeItem(CKEY); healthTouch(); redraw();
      } } })
    ]));
  }

  function dayText(n, wd) {
    var x = new Date(n * 864e5 + 12 * 36e5);
    return x.toLocaleDateString(locale(), wd ? { weekday: 'short', month: 'short', day: 'numeric' } : { month: 'short', day: 'numeric' });
  }
  // Import period dates from another app: paste text or read a screenshot.
  var pimp = { text: '', list: null, msg: '', busy: false, setLen: true };
  var OCR_LIB = 'https://cdn.jsdelivr.net/npm/tesseract.js@7.0.0/dist/tesseract.min.js';
  function loadScript(src) {
    return new Promise(function (ok, bad) {
      if (document.querySelector('script[src="' + src + '"]')) return ok();
      var tag = document.createElement('script'); tag.src = src; tag.onload = ok; tag.onerror = bad; document.head.appendChild(tag);
    });
  }
  function importBox(redraw) {
    var c = cyc();
    var box = el('div', { class: 'section pimp' }, [
      el('h3', { class: 'deco', text: tr('Import from another app') }),
      el('p', { class: 'sub', text: tr('Copy your period history from Flo, Clue, Apple Health or any tracker and paste it here, or add a screenshot of a list of dates.') })
    ]);
    function find() {
      pimp.list = window.LIFTLOG_PERIODS.parse(pimp.text, today(), lang).map(function (x) {
        return { date: x.date, len: x.len, on: c.starts.indexOf(x.date) < 0, had: c.starts.indexOf(x.date) >= 0 };
      });
      pimp.msg = pimp.list.length ? '' : tr('No period dates found. Try a list or history screen with dates like “Nov 3 – Nov 8”.');
      redraw();
    }
    var ta = el('textarea', { class: 'look-in', rows: '4', placeholder: tr('e.g. Nov 3 – Nov 8\nOct 6 – Oct 11'), on: { input: function (e) { pimp.text = e.target.value; } } }, [pimp.text]);
    var file = el('input', { type: 'file', accept: 'image/*', hidden: true, on: { change: function (e) {
      var f = e.target.files[0]; if (!f) return;
      pimp.busy = true; pimp.msg = tr('Reading screenshot… The first time downloads the reader (a few MB).'); redraw();
      loadScript(OCR_LIB).then(function () { return window.Tesseract.recognize(f, 'eng'); }).then(function (r) {
        pimp.busy = false;
        pimp.text = (pimp.text ? pimp.text + '\n' : '') + ((r && r.data && r.data.text) || '').trim();
        find();
      }).catch(function () {
        pimp.busy = false; pimp.msg = navigator.onLine === false ? tr('Reading screenshots needs internet the first time.') : tr('Couldn’t read that screenshot. Try pasting the text instead.'); redraw();
      });
    } } });
    box.appendChild(ta);
    box.appendChild(el('div', { class: 'pimp-btns' }, [
      el('button', { class: 'cyc-btn', disabled: pimp.busy ? 'disabled' : undefined, text: tr('Find dates'), on: { click: find } }),
      el('button', { class: 'ghost-btn', disabled: pimp.busy ? 'disabled' : undefined, text: tr('Add screenshot'), on: { click: function () { file.click(); } } }),
      file
    ]));
    if (pimp.msg) box.appendChild(el('p', { class: 'hint left', text: pimp.msg }));
    box.appendChild(el('p', { class: 'hint left', text: tr('Screenshots are read on this phone. The picture isn’t uploaded anywhere.') }));
    if (pimp.list && pimp.list.length) {
      box.appendChild(el('div', { class: 'gl', text: tr('Check the dates') }));
      box.appendChild(el('div', { class: 'list' }, pimp.list.map(function (x, i) {
        return el('div', { class: 'row static pimp-row' + (x.on ? '' : ' off') }, [
          el('input', { type: 'checkbox', checked: x.on ? 'checked' : undefined, 'aria-label': tr('Use this date'), on: { change: function (e) { x.on = e.target.checked; redraw(); } } }),
          el('input', { type: 'date', value: x.date, max: today(), 'aria-label': tr('Period start'), on: { change: function (e) { if (e.target.value) { x.date = e.target.value; x.had = c.starts.indexOf(x.date) >= 0; redraw(); } } } }),
          el('span', { class: 'grow sub', text: x.had ? tr('Already logged') : x.len ? tr('{0} days', x.len) : '' }),
          el('button', { class: 'x del', 'aria-label': tr('Delete'), text: '×', on: { click: function () { pimp.list.splice(i, 1); redraw(); } } })
        ]);
      })));
      var add = pimp.list.filter(function (x) { return x.on && !x.had; });
      box.appendChild(el('button', { class: 'cyc-btn wide', disabled: add.length ? undefined : 'disabled',
        text: add.length === 1 ? tr('Add 1 period') : tr('Add {0} periods', add.length), on: { click: function () {
          var x = cyc();
          x.ends = x.ends || {};
          add.forEach(function (a) {
            if (x.starts.indexOf(a.date) < 0) x.starts.push(a.date);
            if (a.len && !x.ends[a.date]) x.ends[a.date] = isoN(dayNum(a.date) + a.len - 1);
          });
          cycSave(x);
          pimp = { text: '', list: null, msg: tr('Added {0}. Predictions are updated.', add.length), busy: false, setLen: true };
          redraw();
        } } }));
      box.appendChild(el('button', { class: 'ghost wide', text: tr('Cancel'), on: { click: function () { pimp.list = null; pimp.text = ''; pimp.msg = ''; redraw(); } } }));
    }
    return box;
  }

  // ---- the real moon (computed here, no internet) ----
  var SYN = 29.530588853; // days from new moon to new moon
  function moonAge(iso) { // days since the last new moon, at local noon
    var p = iso.split('-'), t = new Date(+p[0], +p[1] - 1, +p[2], 12).getTime() / 864e5 + 2440587.5;
    var a = (t - 2451550.1) % SYN; return a < 0 ? a + SYN : a;
  }
  // 'new' / 'full' on the one day closest to it.
  function moonMark(iso) {
    var a = moonAge(iso);
    if (a < 0.5 || a >= SYN - 0.5) return 'new';
    if (Math.abs(a - SYN / 2) < 0.5) return 'full';
    return '';
  }
  var MOON_NAMES = ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'];
  function moonName(iso) { return tr(MOON_NAMES[Math.floor(((moonAge(iso) / SYN) * 8 + 0.5) % 8)]); }
  function moonDist(iso, target) { var a = moonAge(iso) - target; a = ((a % SYN) + SYN) % SYN; return Math.min(a, SYN - a); }
  function moonIcon(iso, size) { // lit part drawn from the moon's age
    var f = moonAge(iso) / SYN, r = size / 2, k = Math.cos(f * 2 * Math.PI), wax = f < 0.5;
    var d = 'M' + r + ' 0 A' + r + ' ' + r + ' 0 0 ' + (wax ? 1 : 0) + ' ' + r + ' ' + size +
      ' A' + Math.abs(k * r) + ' ' + r + ' 0 0 ' + ((k > 0) === wax ? 0 : 1) + ' ' + r + ' 0';
    return sv('svg', { viewBox: '0 0 ' + size + ' ' + size, width: size, height: size, class: 'moon-ic' }, [
      sv('circle', { cx: r, cy: r, r: r - 0.5, fill: '#2a2a35', stroke: 'rgba(255,255,255,.35)', 'stroke-width': 1 }),
      sv('path', { d: d, fill: '#f4f1e6' })]);
  }
  function moonBox(c) {
    var t = today(), box = el('div', { class: 'section moon' }, [el('h3', { class: 'deco', text: tr('Your period & the moon') })]);
    box.appendChild(el('div', { class: 'moon-now' }, [moonIcon(t, 40), el('div', {}, [el('div', { class: 'gl', text: tr('Tonight') }), el('div', { class: 'pred-v', text: moonName(t) })])]));
    var st = c.starts.filter(function (x) { return x <= t; });
    if (st.length >= 2) {
      var nf = 0, nn = 0;
      st.forEach(function (x) { if (moonDist(x, SYN / 2) <= 3) nf++; if (moonDist(x, 0) <= 3) nn++; });
      box.appendChild(el('p', { text: tr('Of your {0} periods, {1} started within 3 days of a full moon and {2} within 3 days of a new moon.', st.length, nf, nn) }));
    } else box.appendChild(el('p', { class: 'sub', text: tr('Log 2 or more periods to see if yours start near a full or new moon.') }));
    // Research stays folded until tapped.
    box.appendChild(el('details', { class: 'horm-more' }, [el('summary', { text: tr('Do most periods start near a full or new moon?') }),
      st.length >= 2 ? el('p', { class: 'sub', text: tr('By chance alone, about 1 in 4 would land near each one.') }) : null,
      el('ul', { class: 'cyc-tips' }, (CY.moon[lang] || CY.moon.en).map(function (x) { return el('li', { text: x }); })),
      ]));
    return box;
  }

  // ---- moon ring: one moon-shaped dot per cycle day ----
  // Each dot's shape follows the cycle like a moon's phases (day 1 = full),
  // its color is the phase, and today is bigger and glowing.
  function moonShape(x, y, r, f, color) { // f = 0..1 through a "lunar" cycle, 0 = new
    var k = Math.cos(f * 2 * Math.PI), wax = f < 0.5;
    var d = 'M' + x + ' ' + (y - r) + ' A' + r + ' ' + r + ' 0 0 ' + (wax ? 1 : 0) + ' ' + x + ' ' + (y + r) +
      ' A' + Math.abs(k * r) + ' ' + r + ' 0 0 ' + ((k > 0) === wax ? 0 : 1) + ' ' + x + ' ' + (y - r);
    return [sv('circle', { cx: x, cy: y, r: r, fill: 'none', stroke: color, 'stroke-width': 1, opacity: 0.35 }), sv('path', { d: d, fill: color })];
  }
  function phaseAt(c, day, L) {
    var P = Math.min(perLen(c).len, L - 1);
    return phaseOf(day, L, P);
  }
  // Interactive: tap or drag around the ring to pick a day; the middle shows
  // that day's date, cycle day, phase and how far the period is from it.
  function cycleHero(c, info, mode) {
    var L = info.len, W = 320, cx = 160, cy = 150, R = 128, kids = [], dots = [];
    var start = 115, span = 310, tN = dayNum(today()), first = tN - info.day + 1, todayD = Math.min(info.day, L);
    function ang(d) { return (start + (d - 1) / Math.max(1, L - 1) * span) * Math.PI / 180; }
    for (var d = 1; d <= L; d++) {
      var a = ang(d), x = cx + R * Math.cos(a), y = cy + R * Math.sin(a);
      var ph = phaseAt(c, d, L), col = mode === 'none' ? 'var(--purple)' : PH_COLOR[ph];
      var f = ((d - 1) / L + 0.5) % 1;
      var glow = sv('circle', { cx: x, cy: y, r: 15, fill: col, opacity: 0, class: 'ring-glow' });
      var small = sv('g', {}, moonShape(x, y, 6.5, f, col)), big = sv('g', { opacity: 0 }, moonShape(x, y, 10, f, col));
      var ring = sv('circle', { cx: x, cy: y, r: 14, fill: 'none', stroke: 'var(--text)', 'stroke-width': 2, opacity: 0 });
      var hit = sv('circle', { cx: x, cy: y, r: 16, fill: 'transparent', class: 'ring-hit', 'data-d': d });
      kids.push(glow, small, big, ring);
      if (d === todayD) kids.push(sv('circle', { cx: x + 12, cy: y - 12, r: 3, fill: 'var(--text)' }));
      kids.push(hit);
      dots.push({ glow: glow, small: small, big: big, ring: ring });
    }
    var svg = sv('svg', { viewBox: '0 0 ' + W + ' 290', class: 'ring' }, kids);
    var p = predict(c), Pl = perLen(c).len;
    var dateEl = el('div', { class: 'ring-date' }), label = el('div', { class: 'ring-label' }), bigEl = el('div', { class: 'ring-big' });
    var sub = el('div', { class: 'ring-sub' });
    var back = el('button', { class: 'ring-back', text: tr('Back to today'), hidden: true, on: { click: function () { pick(todayD); } } });
    var sel = 0;
    function pick(d) {
      d = Math.max(1, Math.min(L, d));
      if (sel) { var o = dots[sel - 1]; o.glow.setAttribute('opacity', 0); o.big.setAttribute('opacity', 0); o.small.setAttribute('opacity', 1); o.ring.setAttribute('opacity', 0); }
      sel = d; var q = dots[d - 1];
      q.glow.setAttribute('opacity', 0.3); q.big.setAttribute('opacity', 1); q.small.setAttribute('opacity', 0); q.ring.setAttribute('opacity', 1);
      var n = first + d - 1, ph = phaseAt(c, d, L);
      dateEl.textContent = d === todayD ? tr('Today') + ' · ' + dayText(n) : dayText(n, true);
      if (d <= Pl) { label.textContent = tr('Period'); bigEl.textContent = tr('Day {0}', d); }
      else if (p) {
        var k = first + L - n; // days from this day to the next period start
        if (p.late && d === todayD) { label.textContent = tr('Period'); bigEl.textContent = tr('Running late'); }
        else { label.textContent = tr('Period in'); bigEl.textContent = k <= 0 ? tr('Any day') : k === 1 ? tr('1 day') : tr('{0} days', k); }
      }
      sub.innerHTML = '';
      sub.appendChild(el('span', { text: tr('Cycle day {0}', d) }));
      if (mode !== 'none') sub.appendChild(el('span', { text: cl(CY.phases[ph].name) }));
      back.hidden = d === todayD;
    }
    // Tap or drag: the nearest day to the finger's angle.
    function fromEvent(e) {
      var r = svg.getBoundingClientRect(), sc = W / r.width;
      var px = (e.clientX - r.left) * sc - cx, py = (e.clientY - r.top) * sc - cy;
      var deg = Math.atan2(py, px) * 180 / Math.PI; if (deg < start - 25) deg += 360;
      var d = Math.round((deg - start) / span * (L - 1)) + 1;
      return Math.max(1, Math.min(L, d));
    }
    var dragging = false;
    svg.addEventListener('pointerdown', function (e) {
      var tgt = e.target; if (!tgt.classList || !tgt.classList.contains('ring-hit')) return;
      dragging = true; svg.setPointerCapture(e.pointerId); pick(+tgt.getAttribute('data-d')); e.preventDefault();
    });
    svg.addEventListener('pointermove', function (e) { if (dragging) pick(fromEvent(e)); });
    function end() { dragging = false; }
    svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
    pick(todayD);
    var center = el('div', { class: 'ring-center' }, [
      dateEl, label, bigEl, sub,
      el('button', { class: 'ring-btn', text: tr('Log period'), on: { click: function () { dayFrom = 'cycle'; location.hash = '#day/' + today(); } } }),
      back,
      el('div', { class: 'ring-moon' }, [moonIcon(today(), 16), ' ' + tr('Tonight: {0}', moonName(today()))])
    ]);
    return el('div', { class: 'ring-box' }, [svg, center]);
  }

  // Ring and calendar side by side: swipe between them.
  var cycSlide = 0;
  function carousel(slides, labels) {
    var track = el('div', { class: 'car-track' }, slides.map(function (x) { return el('div', { class: 'car-slide' }, [x]); }));
    var dots = el('div', { class: 'car-dots' }, slides.map(function (x, i) {
      return el('button', { class: 'car-dot' + (i === cycSlide ? ' on' : ''), 'aria-label': labels[i], on: { click: function () { track.scrollTo({ left: i * track.clientWidth, behavior: 'smooth' }); } } });
    }));
    // The track takes the height of the slide you're on, so a short slide
    // leaves no empty gap under it.
    function fit() { var sl = track.children[cycSlide]; if (sl) track.style.height = sl.firstChild.offsetHeight + 'px'; }
    track.addEventListener('scroll', function () {
      var i = Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
      if (i !== cycSlide) { cycSlide = i; Array.prototype.forEach.call(dots.children, function (b, k) { b.classList.toggle('on', k === i); }); fit(); }
    }, { passive: true });
    onMount(function () { track.scrollLeft = cycSlide * track.clientWidth; fit(); });
    if (window.ResizeObserver) slides.forEach(function (x) { new ResizeObserver(fit).observe(x); });
    return el('div', { class: 'section carousel' }, [track, dots]);
  }

  // ---- swipeable day strip with layered hormone waves ----
  var stripLeft = null;
  function hormoneStrip(c, info, mode, redraw) {
    var box = el('div', { class: 'section strip-box' });
    if (mode === 'none') {
      box.appendChild(el('p', { class: 'sub', text: tr('Hormonal birth control changes these levels, so a typical chart wouldn’t match you.') }));
      return box;
    }
    var tN = dayNum(today()), L = info.len, last = tN - info.day + 1;
    function cday(n) { // cycle day for any date: logged past, or projected forward
      if (n <= tN) { var i = cycInfo(c, isoN(n)); if (i) return Math.min(i.day, 45); }
      var k = ((n - last) % L + L) % L; return k + 1;
    }
    // Exactly one month back and one month ahead of today (Nov 7 → Jan 7 on Dec 7).
    var ymd = today().split('-').map(Number), U = function (k) { return Date.UTC(ymd[0], ymd[1] - 1 + k, ymd[2]); };
    var before = Math.round((U(0) - U(-1)) / 864e5), after = Math.round((U(1) - U(0)) / 864e5), CW = 46, n0 = tN - before, N = before + after + 1, W = N * CW, H = 210;
    var top = 46, base = 160, kids = [];
    function x(i) { return i * CW + CW / 2; }
    // Day labels + grid
    for (var i = 0; i < N; i++) {
      var n = n0 + i, dt = new Date(n * 864e5 + 12 * 36e5), me = n === tN;
      kids.push(sv('line', { x1: x(i), y1: top, x2: x(i), y2: base, stroke: 'var(--line)', 'stroke-width': 1, opacity: 0.7 }));
      kids.push(sv('text', { x: x(i), y: 14, 'text-anchor': 'middle', class: 'strip-wd' + (me ? ' me' : '') }, [dt.toLocaleDateString(locale(), { weekday: 'short' }).toUpperCase()]));
      kids.push(sv('text', { x: x(i), y: 32, 'text-anchor': 'middle', class: 'strip-dn' + (me ? ' me' : '') }, [String(dt.getDate())]));
    }
    // Waves (filled, layered)
    function val(id, n) { var d = cday(n), Lc = Math.max(L, d); return hval(HKEYS[id], modelDay(Math.min(d, Lc), Lc)); }
    ['p4', 'e2', 't', 'lh', 'fsh'].forEach(function (id) {
      if (hOff[id]) return;
      var h = CY.hormones.filter(function (q) { return q.id === id; })[0], d = '', pts = [];
      for (var s = 0; s <= (N - 1) * 4; s++) {
        var fi = s / 4, nA = n0 + Math.floor(fi), fr = fi - Math.floor(fi);
        var dA = cday(nA), dB = cday(nA + 1), v;
        if (dB === dA + 1) { var Lc = Math.max(L, dB); v = hval(HKEYS[id], modelDay(dA + fr, Lc)); } // smooth inside a cycle
        else v = val(id, nA) * (1 - fr) + val(id, nA + 1) * fr;
        pts.push([x(fi), base - v * (base - top - 6)]);
      }
      d = 'M' + pts[0][0] + ' ' + base + pts.map(function (q) { return 'L' + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join('') + 'L' + pts[pts.length - 1][0] + ' ' + base + 'Z';
      kids.push(sv('path', { d: d, fill: h.color, opacity: 0.22 }));
      kids.push(sv('path', { d: 'M' + pts.map(function (q) { return q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join('L'), fill: 'none', stroke: h.color, 'stroke-width': 1.8 }));
    });
    // Energy on top: typical energy for each day (dashed) + your own check-ins.
    if (!hOff.energy) {
      var ep = [];
      for (var s2 = 0; s2 <= (N - 1) * 4; s2++) {
        var fe = s2 / 4, ne = n0 + Math.floor(fe), fre = fe - Math.floor(fe);
        ep.push([x(fe), base - (val('energy', ne) * (1 - fre) + val('energy', ne + 1) * fre) * (base - top - 6)]);
      }
      kids.push(sv('path', { d: 'M' + ep.map(function (q) { return q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join('L'), fill: 'none', stroke: 'var(--text)', 'stroke-width': 2, 'stroke-dasharray': '5 4', 'stroke-linecap': 'round' }));
      var EV = { good: .9, ok: .6, low: .25 };
      for (i = 0; i < before + 1; i++) {
        var lg = (c.log || {})[isoN(n0 + i)], ee = lg && lg.e;
        if (EV[ee]) kids.push(sv('circle', { cx: x(i), cy: base - EV[ee] * (base - top - 6), r: 4.5, fill: 'var(--text)', stroke: 'var(--bg)', 'stroke-width': 1.5 }));
      }
    }
    // Today line
    kids.push(sv('line', { x1: x(before), y1: top - 4, x2: x(before), y2: base + 4, stroke: 'var(--text)', 'stroke-width': 1.5 }));
    // Phase bar: runs of the same phase
    var runs = [], P = perLen(c).len;
    for (i = 0; i < N; i++) {
      var dd = cday(n0 + i), ph = phaseOf(dd, Math.max(L, dd), P);
      if (ph === 'pre') ph = 'luteal';
      if (runs.length && runs[runs.length - 1].ph === ph) runs[runs.length - 1].to = i; else runs.push({ ph: ph, from: i, to: i });
    }
    var BAR = { period: 'Menstrual', follicular: 'Follicular', ovulation: 'Ovulation', luteal: 'Luteal', late: 'Late' };
    runs.forEach(function (r) {
      var x0 = r.from * CW + 2, w = (r.to - r.from + 1) * CW - 4;
      kids.push(sv('rect', { x: x0, y: base + 14, width: w, height: 26, rx: 13, fill: PH_COLOR[r.ph], opacity: 0.85 }));
      if (w > 70) kids.push(sv('text', { x: x0 + w / 2, y: base + 31, 'text-anchor': 'middle', class: 'strip-ph' }, [tr(BAR[r.ph]).toUpperCase()]));
    });
    var svg = sv('svg', { width: W, height: H, viewBox: '0 0 ' + W + ' ' + H, class: 'strip-svg', role: 'img', 'aria-label': tr('Typical hormone levels across your cycle') }, kids);
    var scroller = el('div', { class: 'strip' }, [svg]);
    // Stay where you scrolled when the page redraws (sync, legend taps); new visit = today.
    onMount(function () { scroller.scrollLeft = stripLeft != null ? stripLeft : x(before) - scroller.clientWidth / 2; });
    scroller.addEventListener('scroll', function () { stripLeft = scroller.scrollLeft; }, { passive: true });
    box.appendChild(scroller);
    box.appendChild(el('div', { class: 'horm-lg' }, CY.hormones.map(function (h) { return [h.id, cl(h.name), 'background:' + h.color]; })
      .concat([['energy', tr('Energy'), 'color:var(--text)', 'dash']]).map(function (h) {
      return el('button', { class: 'lg' + (hOff[h[0]] ? ' off' : ''), 'aria-pressed': hOff[h[0]] ? 'false' : 'true', on: { click: function () { hOff[h[0]] = !hOff[h[0]]; redraw(); } } },
        [el('i', { style: h[2], class: h[3] || '' }), h[1]]);
    })));
    if (!hOff.energy) box.appendChild(el('p', { class: 'hint left', text: tr('Dashed line = typical energy. Dots = your own energy check-ins.') }));
    var more = el('details', { class: 'horm-more' }, [el('summary', { text: tr('What these hormones do') }),
      el('ul', { class: 'cyc-tips horm-what' }, CY.hormones.map(function (h) { return el('li', {}, [el('b', { style: 'color:' + h.color, text: cl(h.name) }), ' ' + cl(h.what)]); }))]);
    box.appendChild(more);
    box.appendChild(el('p', { class: 'cyc-warn', text: tr('Typical patterns from research, not measured from your body. Real levels differ from person to person and cycle to cycle.') }));
    return box;
  }

  // ---- cycle wheel (moon-phase style ring) ----
  var SVGNS = 'http://www.w3.org/2000/svg';
  function sv(tag, attrs, kids) {
    var n = document.createElementNS(SVGNS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    (kids || []).forEach(function (c) { if (c) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return n;
  }
  var PH_COLOR = { period: '#ff5a7a', follicular: 'var(--blue)', ovulation: 'var(--teal)', luteal: 'var(--purple)', pre: 'var(--pink)', late: 'var(--pink)' };
  function cycleWheel(c, info, mode) {
    var L = info.len, P = Math.min(perLen(c).len, L - 1);
    var cx = 110, cy = 110, r = 86, segs = [];
    // Arc pieces for each phase (day ranges, 1-based, inclusive).
    var ov = L - 14, parts = mode === 'none' ? [['', 1, L]] : [['period', 1, P], ['follicular', P + 1, ov - 2], ['ovulation', ov - 1, ov + 1], ['luteal', ov + 2, L - 5], ['pre', L - 4, L]];
    function pt(day, rad) { var a = (day - 1) / L * 2 * Math.PI - Math.PI / 2; return [cx + rad * Math.cos(a), cy + rad * Math.sin(a)]; }
    parts.forEach(function (q) {
      if (q[2] < q[1]) return;
      var a = pt(q[1], r), b = pt(q[2] + 1, r), big = (q[2] + 1 - q[1]) / L > 0.5 ? 1 : 0;
      segs.push(sv('path', { d: 'M' + a[0] + ' ' + a[1] + ' A' + r + ' ' + r + ' 0 ' + big + ' 1 ' + b[0] + ' ' + b[1],
        stroke: q[0] ? PH_COLOR[q[0]] : 'var(--purple)', 'stroke-width': 14, fill: 'none', opacity: q[0] === info.phase || !q[0] ? 1 : 0.35 }));
    });
    // Day ticks
    for (var d = 1; d <= L; d++) { var i0 = pt(d + 0.5, r - 13), i1 = pt(d + 0.5, r - 9); segs.push(sv('line', { x1: i0[0], y1: i0[1], x2: i1[0], y2: i1[1], stroke: 'var(--muted)', 'stroke-width': 1, opacity: 0.4 })); }
    var day = Math.min(info.day, L), m = pt(day + 0.5, r);
    segs.push(sv('circle', { cx: m[0], cy: m[1], r: 13, fill: 'var(--bg)', stroke: 'var(--text)', 'stroke-width': 3, class: 'wheel-me' }));
    segs.push(sv('circle', { cx: m[0], cy: m[1], r: 6, fill: 'var(--text)' }));
    // Tonight's real moon, at the top of the circle.
    var mi = moonIcon(today(), 24); mi.setAttribute('x', cx - 12); mi.setAttribute('y', cy - 62);
    segs.push(mi);
    segs.push(sv('text', { x: cx, y: cy - 26, 'text-anchor': 'middle', class: 'wheel-moon' }, [moonName(today())]));
    segs.push(sv('text', { x: cx, y: cy + 6, 'text-anchor': 'middle', class: 'wheel-day' }, [tr('Day {0}', info.day)]));
    segs.push(sv('text', { x: cx, y: cy + 26, 'text-anchor': 'middle', class: 'wheel-of' }, [tr('of about {0}', L)]));
    if (mode !== 'none') segs.push(sv('text', { x: cx, y: cy + 46, 'text-anchor': 'middle', class: 'wheel-ph', fill: PH_COLOR[info.phase] }, [cl(CY.phases[info.phase].sci)]));
    var svg = sv('svg', { viewBox: '0 0 220 220', class: 'wheel', role: 'img', 'aria-label': tr('Cycle day {0}', info.day) }, segs);
    var legend = mode === 'none' ? null : el('div', { class: 'wheel-lg' }, ['period', 'follicular', 'ovulation', 'luteal', 'pre'].map(function (k) {
      return el('span', { class: 'lg' + (k === info.phase ? ' on' : '') }, [el('i', { style: 'background:' + PH_COLOR[k] }), cl(CY.phases[k].sci)]);
    }));
    return el('div', { class: 'wheel-box' }, [svg, legend]);
  }

  // ---- typical hormone levels across a cycle ----
  // Shapes from textbook 28-day curves, stretched to your cycle length
  // (the follicular half stretches; the luteal half stays about 14 days).
  var HKEYS = {
    e2: [[1, .2], [5, .22], [9, .4], [12, .8], [13, 1], [14, .75], [15, .4], [17, .45], [21, .65], [24, .55], [28, .2]],
    p4: [[1, .05], [13, .06], [15, .15], [18, .6], [21, 1], [24, .7], [27, .15], [28, .07]],
    lh: [[1, .12], [11, .15], [12.5, .35], [13.5, 1], [14.5, .35], [16, .13], [28, .12]],
    t: [[1, .3], [8, .4], [12, .6], [13.5, .7], [15, .5], [20, .4], [28, .3]],
    fsh: [[1, .4], [4, .45], [8, .3], [12, .28], [13.5, .6], [14.5, .3], [17, .2], [25, .2], [28, .38]],
    energy: [[1, .35], [3, .4], [7, .65], [12, .85], [14, .85], [18, .7], [22, .6], [25, .45], [28, .38]]
  };
  function hval(keys, m) {
    for (var i = 1; i < keys.length; i++) {
      if (m <= keys[i][0]) {
        var a = keys[i - 1], b = keys[i], f = (m - a[0]) / (b[0] - a[0] || 1), g = (1 - Math.cos(f * Math.PI)) / 2;
        return a[1] + (b[1] - a[1]) * g;
      }
    }
    return keys[keys.length - 1][1];
  }
  function modelDay(d, L) { var O = L - 14; return d <= O ? 1 + (d - 1) * 13 / Math.max(1, O - 1) : 14 + (d - O) * 14 / Math.max(1, L - O); }
  var hOff = {};
  function hormoneBox(c, info, mode) {
    var box = el('div', { class: 'section horm' }, [el('h3', { class: 'deco', text: tr('Hormones & energy') })]);
    if (mode === 'none') {
      box.appendChild(el('p', { class: 'sub', text: tr('Hormonal birth control changes these levels, so a typical chart wouldn’t match you.') }));
      return box;
    }
    var L = info.len, W = 320, H = 150, padL = 4, padR = 4, top = 10, bot = 22;
    function x(d) { return padL + (d - 1) / (L - 1 || 1) * (W - padL - padR); }
    function y(v) { return top + (1 - v) * (H - top - bot); }
    var kids = [];
    // Phase bands
    var ov = L - 14, P = Math.min(perLen(c).len, L - 1);
    [['period', 1, P], ['follicular', P + 1, ov - 2], ['ovulation', ov - 1, ov + 1], ['luteal', ov + 2, L - 5], ['pre', L - 4, L]].forEach(function (q) {
      if (q[2] < q[1]) return;
      kids.push(sv('rect', { x: x(q[1] - 0.5 < 1 ? 1 : q[1] - 0.5), y: top, width: Math.max(0, x(Math.min(L, q[2] + 0.5)) - x(q[1] - 0.5 < 1 ? 1 : q[1] - 0.5)), height: H - top - bot, fill: PH_COLOR[q[0]], opacity: 0.08 }));
    });
    function line(keys, color, dash, w) {
      var d = '';
      for (var k = 1; k <= L; k += 0.25) d += (d ? 'L' : 'M') + x(k).toFixed(1) + ' ' + y(hval(keys, modelDay(k, L))).toFixed(1);
      return sv('path', { d: d, fill: 'none', stroke: color, 'stroke-width': w || 2.2, 'stroke-dasharray': dash || '', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    }
    CY.hormones.forEach(function (h) { if (!hOff[h.id]) kids.push(line(HKEYS[h.id], h.color)); });
    if (!hOff.energy) kids.push(line(HKEYS.energy, 'var(--text)', '4 4', 1.6));
    // Your own energy check-ins, by cycle day.
    var ev = { good: .9, ok: .6, low: .25 };
    if (!hOff.energy) Object.keys(c.log).forEach(function (d) {
      var e = c.log[d].e, i = e && cycInfo(c, d);
      if (i && i.day <= L) kids.push(sv('circle', { cx: x(i.day), cy: y(ev[e]), r: 3, fill: 'var(--text)', opacity: 0.75 }));
    });
    // You are here
    var td = Math.min(info.day, L);
    kids.push(sv('line', { x1: x(td), y1: top - 4, x2: x(td), y2: H - bot, stroke: 'var(--text)', 'stroke-width': 1.5 }));
    kids.push(sv('text', { x: Math.min(W - 40, Math.max(40, x(td))), y: H - 6, 'text-anchor': 'middle', class: 'horm-here' }, [tr('You are here')]));
    kids.push(sv('text', { x: padL, y: H - 6, class: 'horm-ax' }, ['1']));
    kids.push(sv('text', { x: W - padR, y: H - 6, 'text-anchor': 'end', class: 'horm-ax' }, [String(L)]));
    box.appendChild(sv('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'horm-chart', role: 'img', 'aria-label': tr('Typical hormone levels across your cycle') }, kids));
    // Legend: tap to hide/show a line.
    function redraw() { var yy = window.scrollY; renderCycle(); window.scrollTo(0, yy); }
    var items = CY.hormones.map(function (h) { return [h.id, cl(h.name), h.color, false]; }).concat([['energy', tr('Typical energy'), 'var(--text)', true]]);
    box.appendChild(el('div', { class: 'horm-lg' }, items.map(function (it) {
      return el('button', { class: 'lg' + (hOff[it[0]] ? ' off' : ''), 'aria-pressed': hOff[it[0]] ? 'false' : 'true', on: { click: function () { hOff[it[0]] = !hOff[it[0]]; redraw(); } } },
        [el('i', { class: it[3] ? 'dash' : '', style: it[3] ? 'border-color:' + it[2] : 'background:' + it[2] }), it[1]]);
    })));
    box.appendChild(el('p', { class: 'hint left', text: tr('Dots are your own energy check-ins.') }));
    box.appendChild(el('ul', { class: 'cyc-tips horm-what' }, CY.hormones.map(function (h) {
      return el('li', {}, [el('b', { style: 'color:' + h.color, text: cl(h.name) }), ' ' + cl(h.what)]);
    })));
    box.appendChild(el('p', { class: 'cyc-warn', text: tr('Typical patterns from research, not measured from your body. Real levels differ from person to person and cycle to cycle.') }));
    return box;
  }

  function patternsBox(c, mode) {
    var box = el('div', { class: 'section' }, [el('h3', { class: 'deco', text: tr('Your patterns') })]);
    var days = Object.keys(c.log).filter(function (d) { return cycInfo(c, d); });
    if (days.length < 5) {
      box.appendChild(el('p', { class: 'sub', text: tr('Check in on 5 or more days and your own patterns show up here: which cycle days feel rough for you.') }));
      sleepPatterns(c, mode, box);
      return box;
    }
    // Rough days by phase (or by week when phases are off).
    var groups = mode === 'none'
      ? [['w1', tr('Days 1–7')], ['w2', tr('Days 8–14')], ['w3', tr('Days 15–21')], ['w4', tr('Day 22+')]]
      : ['period', 'follicular', 'ovulation', 'luteal', 'pre', 'late'].map(function (p) { return [p, cl(CY.phases[p].name)]; });
    var tot = {}, bad = {}, byDay = {};
    days.forEach(function (d) {
      var i = cycInfo(c, d), g = mode === 'none' ? 'w' + Math.min(4, Math.ceil(i.day / 7)) : i.phase;
      tot[g] = (tot[g] || 0) + 1;
      if (rough(c.log[d])) { bad[g] = (bad[g] || 0) + 1; byDay[i.day] = (byDay[i.day] || 0) + 1; }
    });
    box.appendChild(el('div', { class: 'gl', text: tr('Rough days (low energy or bad pain)') }));
    box.appendChild(el('div', { class: 'bars' }, groups.filter(function (g) { return tot[g[0]]; }).map(function (g) {
      var b = bad[g[0]] || 0, n = tot[g[0]];
      return el('div', { class: 'bar-row' }, [
        el('span', { class: 'bar-l', text: g[1] }),
        el('span', { class: 'bar' }, [el('i', { style: 'width:' + Math.round(b / n * 100) + '%' })]),
        el('span', { class: 'bar-n', text: tr('{0} of {1}', b, n) })
      ]);
    })));
    // Your roughest stretch: the 3 cycle days with the most rough check-ins.
    var best = 0, at = 0;
    for (var d = 1; d <= 60; d++) {
      var s = (byDay[d] || 0) + (byDay[d + 1] || 0) + (byDay[d + 2] || 0);
      if (s > best) { best = s; at = d; }
    }
    if (best >= 3) box.appendChild(el('p', { text: tr('Your roughest days are usually cycle days {0}–{1}. Plan easier sessions then if it helps.', at, at + 2) }));
    // Your most common symptoms, and the part of your cycle they show up in most.
    var symc = {}, symPh = {};
    days.forEach(function (d) {
      var ph = mode === 'none' ? null : cycInfo(c, d).phase;
      (c.log[d].s || []).forEach(function (k) {
        symc[k] = (symc[k] || 0) + 1;
        if (ph) { symPh[k] = symPh[k] || {}; symPh[k][ph] = (symPh[k][ph] || 0) + 1; }
      });
    });
    var top = Object.keys(symc).sort(function (a, b) { return symc[b] - symc[a]; }).slice(0, 3);
    if (top.length) {
      box.appendChild(el('div', { class: 'gl', text: tr('Most logged symptoms') }));
      box.appendChild(el('ul', { class: 'cyc-tips' }, top.map(function (k) {
        var nm = tr(SYMPTOMS.filter(function (x) { return x[0] === k; })[0][1]);
        var ph = symPh[k] && Object.keys(symPh[k]).sort(function (a, b) { return symPh[k][b] - symPh[k][a]; })[0];
        return el('li', { text: ph ? tr('{0}: {1} days, mostly {2}', nm, symc[k], cl(CY.phases[ph].name).toLowerCase()) : tr('{0} · {1} days', nm, symc[k]) });
      })));
    }
    sleepPatterns(c, mode, box);
    return box;
  }
  // Sleep: your average, by part of your cycle, and short nights.
  function sleepPatterns(c, mode, box) {
    var ns = Object.keys(c.log).filter(function (d) { return typeof c.log[d].sl === 'number'; });
    box.appendChild(el('div', { class: 'gl', text: tr('Sleep') }));
    if (ns.length < 3) { box.appendChild(el('p', { class: 'sub', text: tr('Log your hours of sleep on 3 or more days to see your sleep here.') })); return; }
    function avg(l) { return Math.round(l.reduce(function (a, d) { return a + c.log[d].sl; }, 0) / l.length * 10) / 10; }
    var short = ns.filter(function (d) { return c.log[d].sl < 7; }).length;
    box.appendChild(el('p', { text: tr('Average: {0} hours a night ({1} nights logged). Under 7 hours: {2} nights.', avg(ns), ns.length, short) }));
    if (mode === 'none') return;
    var by = {};
    ns.forEach(function (d) { var i = cycInfo(c, d); if (i) (by[i.phase] = by[i.phase] || []).push(d); });
    var ph = ['period', 'follicular', 'ovulation', 'luteal', 'pre', 'late'].filter(function (p) { return by[p]; });
    if (!ph.length) return;
    box.appendChild(el('div', { class: 'bars' }, ph.map(function (p) {
      var a = avg(by[p]);
      return el('div', { class: 'bar-row' }, [
        el('span', { class: 'bar-l', text: cl(CY.phases[p].name) }),
        el('span', { class: 'bar' }, [el('i', { style: 'width:' + Math.min(100, Math.round(a / 10 * 100)) + '%' })]),
        el('span', { class: 'bar-n', text: tr('{0} h', a) })
      ]);
    })));
  }

  // New women's health studies (research.js, checked every Sunday).
  function researchBox() {
    var R = window.LIFTLOG_RESEARCH;
    if (!R || !R.items.length) return null;
    return el('details', { class: 'horm-more' }, [el('summary', { text: tr('New research on women’s health') }),
      el('p', { class: 'sub', text: tr('Checked every Sunday. Last checked {0}.', dayText(dayNum(R.checked))) }),
      el('ul', { class: 'cyc-src' }, R.items.map(function (q) { return el('li', {}, [el('a', { href: q[1], target: '_blank', rel: 'noopener', text: q[0] }), q[2] ? el('div', { class: 'sub', text: q[2] }) : null]); }))]);
  }
  // The research box in three parts, for the folded Period page.
  function learnParts() {
    return [
      ['learn', el('div', { class: 'section learn' }, [el('h3', { text: tr('What research says') }),
        el('p', { class: 'cyc-limited', text: cl(CY.limited) }),
        el('ul', { class: 'cyc-tips' }, (CY.research[lang] || CY.research.en).map(function (x) { return el('li', { text: x }); })),
        el('div', { class: 'gl', text: tr('Myths vs facts') }),
        el('div', { class: 'myths' }, CY.myths.map(function (m) {
          return el('div', { class: 'myth' }, [el('div', {}, [el('b', { class: 'myth-tag', text: tr('Myth') }), ' ' + cl(m.m)]),
            el('div', { class: 'sub' }, [el('b', { class: 'fact-tag', text: tr('Fact') }), ' ' + cl(m.f)])]);
        }))])],
      ['doctor', el('div', { class: 'section' }, [el('h3', { text: tr('When to see a doctor') }),
        el('ul', { class: 'cyc-tips' }, (CY.doctor[lang] || CY.doctor.en).map(function (x) { return el('li', { text: x }); })),
        el('div', { class: 'gl', text: tr('Sleep') }),
        el('ul', { class: 'cyc-tips' }, (CY.sleep[lang] || CY.sleep.en).map(function (x) { return el('li', { text: x }); })),
        researchBox(),
        el('p', { class: 'hint left', text: tr('General information, not medical advice. If something feels wrong, talk to a doctor.') })])],
      ['sources', el('div', { class: 'section' }, [el('h3', { text: tr('Sources') }),
        el('ol', { class: 'cyc-src' }, CY.sources.concat(CY.moonSources).map(function (q) { return el('li', {}, [el('a', { href: q[1], target: '_blank', rel: 'noopener', text: q[0] })]); }))])]
    ];
  }
  function learnBox(c) {
    var box = el('div', { class: 'section learn' }, [
      el('h3', { class: 'deco', text: tr('What research says') }),
      el('p', { class: 'cyc-limited', text: cl(CY.limited) }),
      el('ul', { class: 'cyc-tips' }, (CY.research[lang] || CY.research.en).map(function (x) { return el('li', { text: x }); })),
      el('div', { class: 'gl', text: tr('Myths vs facts') }),
      el('div', { class: 'myths' }, CY.myths.map(function (m) {
        return el('div', { class: 'myth' }, [
          el('div', {}, [el('b', { class: 'myth-tag', text: tr('Myth') }), ' ' + cl(m.m)]),
          el('div', { class: 'sub' }, [el('b', { class: 'fact-tag', text: tr('Fact') }), ' ' + cl(m.f)])
        ]);
      })),
      el('div', { class: 'gl', text: tr('When to see a doctor') }),
      el('ul', { class: 'cyc-tips' }, (CY.doctor[lang] || CY.doctor.en).map(function (x) { return el('li', { text: x }); })),
      el('div', { class: 'gl', text: tr('Sources') }),
      el('ol', { class: 'cyc-src' }, CY.sources.map(function (s) {
        return el('li', {}, [el('a', { href: s[1], target: '_blank', rel: 'noopener', text: s[0] })]);
      })),
      el('p', { class: 'hint', text: tr('General information, not medical advice. If something feels wrong, talk to a doctor.') })
    ]);
    return box;
  }

  // ---------- cloud saving (optional) ----------
  // Uses Supabase (free). Each person's data is one row that only they can
  // read or write (row-level security). The key in config.js is public on purpose.
  var CLOUD = window.LIFTLOG_CLOUD || {};
  var SB_LIB = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.2/dist/umd/supabase.js';
  var sb = null, user = null;
  var sync$ = { busy: false, again: false, timer: null, at: 0, err: '' };
  function cloudOn() { return !!(CLOUD.url && CLOUD.key); }

  var merge = window.LIFTLOG_MERGE.merge; // sync-merge.js

  function startCloud() {
    if (!cloudOn()) return;
    var tag = document.createElement('script');
    tag.src = SB_LIB;
    tag.onload = function () {
      sb = window.supabase.createClient(CLOUD.url, CLOUD.key, { auth: { flowType: 'implicit' } });
      refresh(true);
      sb.auth.onAuthStateChange(function (ev, session) {
        var was = user && user.id;
        if (ev === 'PASSWORD_RECOVERY') {
          acct.recover = true; acct.msg = '';
          setTimeout(function () { location.hash = '#account'; refresh(true); }, 0);
        }
        user = session ? session.user : null;
        if (user && user.id !== was) { acct.msg = ''; setTimeout(sync, 0); }
        if (!user && was) setTimeout(refresh, 0);
      });
    };
    tag.onerror = function () { sync$.err = tr('Offline. Your data is safe on this phone.'); refresh(true); };
    document.head.appendChild(tag);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) sync(); });
    window.addEventListener('online', function () { sync(); });
  }

  function queueSync() {
    if (!user) return;
    clearTimeout(sync$.timer);
    sync$.timer = setTimeout(sync, 1500);
  }

  function sync() {
    if (!sb || !user) return;
    if (sync$.busy) { sync$.again = true; return; }
    sync$.busy = true; sync$.err = ''; refresh(true);
    var uidNow = user.id;
    var before = JSON.stringify(db);
    sb.from('liftlog').select('data').eq('user_id', uidNow).maybeSingle().then(function (r) {
      if (r.error) throw r.error;
      var remote = r.data && r.data.data;
      stamp();
      // Period & About me ride along as db.health in the cloud copy only,
      // never in the phone's main data (so never in backup files).
      var local = Object.assign({}, db, { health: healthLocal() });
      var full = merge(local, remote && Array.isArray(remote.workouts) ? fixDb(remote) : { workouts: [] });
      var gotHealth = healthApply(full.health);
      db = fixDb(Object.assign({}, full)); delete db.health;
      resetSnap(); store();
      var after = JSON.stringify(db);
      if (after !== before || gotHealth) refresh();
      var payload = JSON.stringify(full);
      if (remote && JSON.stringify(remote) === payload) return null;
      return sb.from('liftlog').upsert({ user_id: uidNow, data: full, updated_at: new Date().toISOString() })
        .then(function (u) { if (u.error) throw u.error; });
    }).then(function () {
      sync$.at = Date.now();
    }).catch(function (e) {
      sync$.err = navigator.onLine === false ? tr('Offline. Will save to the cloud when you’re back online.')
        : tr('Couldn’t reach the cloud ({0}). Your data is safe on this phone.', (e && e.message) || e);
    }).then(function () {
      sync$.busy = false;
      refresh(true);
      if (sync$.again) { sync$.again = false; sync(); }
    });
  }

  // Re-draw after cloud changes, but never while you're typing.
  function refresh(statusOnly) {
    unitBtn.textContent = db.unit;
    applyColors(); setLang();
    if (location.hash === '#account') { renderAccount(); return; }
    if (statusOnly) return;
    var a = document.activeElement;
    // Typing: redraw once you leave the box, so the screen never keeps
    // showing (and editing) an old copy of the workout.
    if (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) {
      if (!refresh.waiting) { refresh.waiting = true; a.addEventListener('blur', function () { refresh.waiting = false; setTimeout(refresh, 300); }, { once: true }); }
      return;
    }
    var y = window.scrollY; route(); window.scrollTo(0, y);
  }

  var acct = { email: '', msg: '', ok: false, busy: false, recover: false };
  function renderAccount() {
    titleEl.textContent = tr('Cloud saving');
    backBtn.hidden = false;
    app.innerHTML = '';
    var box = el('div', { class: 'section account' });
    app.appendChild(box);

    if (user && acct.recover) { renderNewPassword(box); return; }
    if (user) {
      var status = sync$.busy ? tr('Saving…') : sync$.err ? sync$.err
        : sync$.at ? tr('Saved ✓ {0}', new Date(sync$.at).toLocaleTimeString(locale(), { hour: 'numeric', minute: '2-digit' })) : tr('Saved ✓');
      box.appendChild(el('h3', { text: tr('You’re signed in') }));
      box.appendChild(el('p', { class: 'sub wrap', text: user.email || '' }));
      box.appendChild(el('p', { class: 'status' + (sync$.err ? ' warn' : ''), text: status }));
      box.appendChild(el('p', { class: 'hint left', text: tr('Every change saves to your account. Sign in with the same email on another phone to see the same workouts.') }));
      box.appendChild(el('div', { class: 'tools' }, [
        el('button', { text: tr('Sync now'), on: { click: sync } }),
        el('button', { text: tr('Sign out'), on: { click: function () { sb.auth.signOut(); } } })
      ]));
      box.appendChild(el('p', { class: 'hint left', text: tr('Signing out keeps your workouts on this phone.') }));
      return;
    }
    if (!sb) {
      box.appendChild(el('p', { class: 'sub wrap', text: sync$.err || tr('Loading…') }));
      return;
    }

    box.appendChild(el('h3', { text: tr('Keep your workouts safe') }));
    box.appendChild(el('p', { class: 'sub wrap', text: tr('Sign in to save everything to your own account and use it on any phone. Workouts already on this phone are kept and uploaded.') }));
    var email = el('input', { type: 'email', placeholder: 'you@example.com', autocomplete: 'email', value: acct.email, 'aria-label': tr('Email') });
    var pass = el('input', { type: 'password', placeholder: tr('Password (6+ characters)'), autocomplete: 'current-password', 'aria-label': tr('Password') });
    var msg = el('p', { class: 'status' + (acct.ok ? '' : ' warn'), text: acct.msg });
    function back() { return location.origin + location.pathname; }
    function done(text, ok) { acct.busy = false; acct.msg = text; acct.ok = !!ok; renderAccount(); }
    function why(err) {
      var c = err && err.code;
      if (c === 'invalid_credentials') return tr('Email or password is wrong.');
      if (c === 'email_not_confirmed') return tr('Confirm your email first: tap the link we sent you.');
      if (c === 'over_email_send_rate_limit') return tr('Too many emails. Try again in an hour.');
      if (c === 'weak_password') return tr('Password must be at least 6 characters.');
      return (err && err.message) || String(err);
    }
    function read(needPass) {
      acct.email = email.value.trim();
      if (!/.+@.+\..+/.test(acct.email)) { msg.textContent = tr('Enter your email.'); return false; }
      if (needPass && pass.value.length < 6) { msg.textContent = tr('Password must be at least 6 characters.'); return false; }
      acct.busy = true; return true;
    }
    function signIn() {
      if (!read(true)) return;
      sb.auth.signInWithPassword({ email: acct.email, password: pass.value }).then(function (r) {
        done(r.error ? why(r.error) : '');
      });
    }
    function signUp() {
      if (!read(true)) return;
      sb.auth.signUp({ email: acct.email, password: pass.value, options: { emailRedirectTo: back() } }).then(function (r) {
        if (r.error) return done(why(r.error));
        if (r.data && r.data.session) return done('');
        if (r.data && r.data.user && r.data.user.identities && !r.data.user.identities.length)
          return done(tr('That email already has an account. Sign in instead.'));
        done(tr('Check your email and tap the link to confirm. Then come back here and sign in.'), true);
      });
    }
    function forgot() {
      if (!read(false)) return;
      sb.auth.resetPasswordForEmail(acct.email, { redirectTo: back() }).then(function (r) {
        done(r.error ? why(r.error) : tr('We sent a link to reset your password to {0}.', acct.email), !r.error);
      });
    }

    box.appendChild(email);
    box.appendChild(pass);
    box.appendChild(el('button', { class: 'primary', text: tr('Sign in'), disabled: acct.busy, on: { click: signIn } }));
    box.appendChild(el('button', { class: 'secondary', text: tr('Create account'), disabled: acct.busy, on: { click: signUp } }));
    box.appendChild(msg);
    box.appendChild(el('button', { class: 'ghost', text: tr('Forgot password?'), on: { click: forgot } }));
    pass.addEventListener('keydown', function (e) { if (e.key === 'Enter') signIn(); });
  }

  // After tapping the reset link in the email: choose a new password.
  function renderNewPassword(box) {
    var pass = el('input', { type: 'password', placeholder: tr('Password (6+ characters)'), autocomplete: 'new-password', 'aria-label': tr('Password') });
    var msg = el('p', { class: 'status warn', text: acct.msg });
    box.appendChild(el('h3', { text: tr('Set a new password') }));
    box.appendChild(pass);
    box.appendChild(el('button', { class: 'primary', text: tr('Save new password'), on: { click: function () {
      if (pass.value.length < 6) { msg.textContent = tr('Password must be at least 6 characters.'); return; }
      sb.auth.updateUser({ password: pass.value }).then(function (r) {
        acct.recover = !!r.error;
        acct.msg = r.error ? ((r.error && r.error.message) || '') : '';
        renderAccount();
      });
    } } }));
    box.appendChild(msg);
  }

  // How-to panel under an exercise: setup, feet, what to feel, tips, mistakes.
  function guideBox(name, gd, type) {
    var loc = lang !== 'en' && I18N.guide[name] && I18N.guide[name][lang];
    if (loc) gd = { setup: loc[0], feet: loc[1], feel: loc[2], tips: loc[3], avoid: loc[4] };
    function item(label, kids) { return el('div', { class: 'gi' }, [el('div', { class: 'gl', text: label })].concat(kids)); }
    function list(a) { return el('ul', {}, a.map(function (t) { return el('li', { text: t }); })); }
    return el('div', { class: 'guide ' + type }, [
      el('div', { class: 'guide-fig' }, [GUIDES.viewer(name, COLOR[type], { front: tr('Front'), side: tr('Side'), back: tr('Back'), hint: tr('Drag to turn') })]),
      item(tr('Set up'), [el('p', { text: gd.setup })]),
      item(tr('Feet'), [el('p', { text: gd.feet })]),
      item(tr('Feel it'), [el('p', { text: gd.feel })]),
      item(tr('Tips'), [list(gd.tips)]),
      item(tr('Avoid'), [list(gd.avoid)])
    ]);
  }

  // ---------- colors ----------
  // Pick the accent color for each day and the background. Saved with your data.
  function applyColors() {
    var st = STYLES[styleId()], th = st.bg ? st : (THEMES[db.theme] || THEMES.black), root = document.documentElement.style;
    TYPES.forEach(function (t) {
      var hex = dayColor(t);
      root.setProperty(CSSVAR[t], hex);
      // Dark text on light colors so labels stay readable.
      var n = parseInt(hex.slice(1), 16), lum = (0.299 * (n >> 16) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) / 255;
      root.setProperty(CSSVAR[t] + '-ink', lum > 0.62 ? '#111114' : '#ffffff');
    });
    root.setProperty('--bg', th.bg); root.setProperty('--soft', th.soft); root.setProperty('--line', th.line);
    root.setProperty('--text', st.text || '#f5f5f7'); root.setProperty('--muted', st.muted || '#8b8b98');
    document.documentElement.setAttribute('data-style', styleId());
    applyFx(styleId());
    var meta = document.querySelector('meta[name=theme-color]');
    if (meta) meta.setAttribute('content', th.bg);
  }

  // Background effects. Coquette: a few satin bows and hearts drifting up
  // (CSS). Galaxy and Fairy: drawn on a canvas by fx.js.
  var fxFor = '';
  function applyFx(st) {
    if (window.LIFTLOG_FX) window.LIFTLOG_FX.start(st);
    if (st === fxFor) return;
    fxFor = st;
    var old = document.getElementById('fx'); if (old) old.remove();
    if (st !== 'coquette') return;
    var seed = 7; function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
    var h = '';
    for (var i = 0; i < 9; i++) {
      var heart = i % 3 !== 0, w = heart ? 9 + rnd() * 8 : 22 + rnd() * 10;
      h += '<i class="fl ' + (heart ? 'heart' : 'bow') + '" style="left:' + (i * 11 + rnd() * 6).toFixed(1) + '%;width:' + w.toFixed(0) +
        'px;animation-duration:' + (24 + rnd() * 18).toFixed(1) + 's;animation-delay:-' + (rnd() * 36).toFixed(1) + 's;--o:' + (0.3 + rnd() * 0.3).toFixed(2) + '"></i>';
    }
    var box = document.createElement('div');
    box.id = 'fx'; box.className = 'fx-coquette'; box.setAttribute('aria-hidden', 'true'); box.innerHTML = h;
    document.body.insertBefore(box, document.body.firstChild);
  }

  function renderColors() {
    titleEl.textContent = tr('Colors');
    backBtn.hidden = false;
    app.innerHTML = '';
    db.colors = db.colors || {};
    function set(fn) { fn(); save(); applyColors(); var y = window.scrollY; renderColors(); window.scrollTo(0, y); }

    // Theme cards, each a tiny preview drawn in that theme's own colors.
    var curStyle = styleId();
    app.appendChild(el('h2', { text: tr('Theme') }));
    app.appendChild(el('div', { class: 'th-grid' }, Object.keys(STYLES).map(function (k) {
      var S = STYLES[k], bg = S.bg || '#000000', on = k === curStyle;
      return el('button', { class: 'th-card' + (on ? ' on' : ''), 'data-prev': k, 'aria-pressed': on ? 'true' : 'false',
        style: 'background:' + bg + ';color:' + (S.text || '#f5f5f7'), on: { click: function () {
          if (k !== curStyle) set(function () { db.style = k; db.colors = {}; });
        } } }, [
        el('span', { class: 'th-name', text: tr(S.name) }),
        el('span', { class: 'th-pills' }, ['upper', 'lower', 'core'].map(function (t) {
          return el('i', { style: 'background:' + S.colors[t] });
        })),
        el('span', { class: 'th-note', style: 'color:' + (S.muted || '#8b8b98'), text: tr(S.note) }),
        on ? el('span', { class: 'th-tick', text: '✓' }) : null
      ]);
    })));

    // Live preview: the home screen buttons.
    app.appendChild(el('div', { class: 'start preview' }, TYPES.map(function (t) {
      return el('div', { class: 'big ' + t, text: label(t) });
    })));

    TYPES.forEach(function (t) {
      var cur = dayColor(t).toLowerCase();
      app.appendChild(el('div', { class: 'section' }, [
        el('h3', { text: label(t) }),
        el('div', { class: 'swatches' }, SWATCHES.map(function (c) {
          return el('button', { class: 'swatch' + (c === cur ? ' on' : ''), style: 'background:' + c,
            'aria-label': tr('{0} color {1}', label(t), c), 'aria-pressed': c === cur ? 'true' : 'false',
            on: { click: function () { set(function () { db.colors[t] = c; }); } } });
        }))
      ]));
    });

    var curTheme = THEMES[db.theme] ? db.theme : 'black';
    if (curStyle === 'classic') app.appendChild(el('div', { class: 'section' }, [
      el('h3', { text: tr('Background') }),
      el('div', { class: 'chips themes' }, Object.keys(THEMES).map(function (k) {
        return el('button', { class: 'chip' + (k === curTheme ? ' on' : ''), on: { click: function () {
          set(function () { db.theme = k; });
        } } }, [el('span', { class: 'dot-sw', style: 'background:' + THEMES[k].bg }), tr(THEMES[k].name)]);
      }))
    ]));
    app.appendChild(el('button', { class: 'danger', text: tr('Reset to original colors'), on: { click: function () {
      set(function () { db.colors = {}; delete db.theme; delete db.style; });
    } } }));
  }

  // ---------- language screen ----------
  function langName(c) { return I18N.langs.filter(function (l) { return l[0] === c; })[0][1]; }
  function renderLanguage() {
    titleEl.textContent = tr('Language');
    backBtn.hidden = false;
    app.innerHTML = '';
    app.appendChild(el('p', { class: 'last', text: tr('Pick a language. Your saved workouts stay the same.') }));
    app.appendChild(el('div', { class: 'list' }, I18N.langs.map(function (l) {
      var on = l[0] === lang;
      return el('button', { class: 'row', 'aria-pressed': on ? 'true' : 'false', lang: l[0], on: { click: function () {
        db.lang = l[0]; save(); setLang(); renderLanguage();
      } } }, [el('div', { class: 'grow', text: l[1] }), on ? el('span', { class: 'added', text: '✓' }) : null]);
    })));
  }

  // ---------- import from Notes ----------
  // Paste text copied from the iPhone Notes app, check the preview, then save.
  var imp = { text: '', list: null, done: null };
  function knownType(name) {
    var k = name.toLowerCase(), hit = sorted().filter(function (w) { return hasEx(w, name); })[0];
    if (hit) return hit.type;
    for (var t in SUGGEST) if (SUGGEST[t].some(function (n) { return n.toLowerCase() === k; })) return t;
    return null;
  }
  function exKey(w) {
    return w.exercises.map(function (e) { return e.name.trim().toLowerCase(); }).sort().join('|') +
      '#' + (w.cardio ? w.cardio.minutes : '');
  }
  // Already saved: same date, and every exercise (and the cardio) is already in that day.
  function sameAsSaved(x) {
    return db.workouts.some(function (w) {
      if (w.date !== x.date) return false;
      if (x.exercises.length) return x.exercises.every(function (e) { return hasEx(w, e.name); });
      return !!(w.cardio && x.cardio && String(w.cardio.minutes) === String(x.cardio.minutes));
    });
  }
  // Saved workouts on the same date that this one would clash with
  // (same day type, or any of the same exercises).
  function clashes(x) {
    return db.workouts.filter(function (w) {
      return w.date === x.date && (w.type === x.type || x.exercises.some(function (e) { return hasEx(w, e.name); }));
    });
  }
  // What to do with a workout that clashes: 'both', 'replace' or 'skip'.
  function choiceOf(x) {
    if (!clashes(x).length) return 'new';
    if (!x.choice) x.choice = sameAsSaved(x) ? 'skip' : 'ask';
    return x.choice;
  }
  function isDup(x, idx) {
    var c = choiceOf(x);
    if (c === 'skip') return true;
    if (c !== 'new') return false;
    return imp.list.slice(0, idx).some(function (y) { return y.date === x.date && exKey(y) === exKey(x); });
  }
  // Things that look odd and are worth a second look before saving.
  function oddSet(st, e) {
    var r = num(st.reps), wt = num(st.weight);
    if (r !== null && r > 50 && !/-/.test(st.reps)) return true;
    if (wt !== null && wt > (db.unit === 'kg' ? 300 : 600)) return true;
    var ws = e.sets.map(function (o) { return num(o.weight); }).filter(function (n) { return n; }).sort(function (a, b) { return a - b; });
    var mid = ws[Math.floor(ws.length / 2)];
    return ws.length >= 3 && wt !== null && wt > 0 && (wt > mid * 3 || wt < mid / 3);
  }
  function toCheck(x) {
    var n = (choiceOf(x) === 'ask' ? 1 : 0) + (x.cardio && x.cardio.ai && !x.cardio.aiOk ? 1 : 0);
    x.exercises.forEach(function (e) {
      (e.flags || []).forEach(function (f) { if (!f.ok) n++; });
      (e.ai || []).forEach(function (a) { if (!a.ok && a.sets.some(function (st) { return e.sets.indexOf(st) >= 0; })) n++; });
      if (!e.okName && e.name.trim().replace(/[^a-z가-힣À-ɏ]/gi, '').length <= 3) n++;
      if (!e.okNums && e.sets.some(function (st) { return oddSet(st, e); })) n++;
    });
    return n;
  }
  // ---------- optional AI help for unread lines (ai-import.js) ----------
  // Free and private: the model runs on this device. Off unless you tap it.
  function aiBox() {
    var AI = window.LIFTLOG_AI, a = imp.ai || {};
    if (!AI || !imp.text) return null;
    var box = el('div', { class: 'ai-box' });
    function set(v) { imp.ai = v; if (location.hash === '#import') { var y = window.scrollY; renderImport(); window.scrollTo(0, y); } }
    function btn(text, fn, cls) { return el('button', { class: cls || '', text: text, on: { click: fn } }); }
    function run(engine) {
      var stop = false;
      set({ step: 'load', pct: 0, engine: engine, stop: function () { stop = true; } });
      AI.load(engine, function (f) { if (imp.ai && imp.ai.step === 'load') { imp.ai.pct = Math.round(f * 100); paint(); } }).then(function (ask) {
        set({ step: 'run', done: 0, total: 0, stop: function () { stop = true; imp.ai.stopping = true; paint(); } });
        var o = { today: today(), unit: db.unit, canon: function (n) { return joined(canon(n)); }, typeOf: knownType, dayFirst: lang === 'es' };
        return AI.fixSkipped(imp.text, window.LIFTLOG_NOTES.parse, o, ask, function (i, n) {
          if (imp.ai) { imp.ai.done = i; imp.ai.total = n; paint(); }
        }, function () { return stop; });
      }).then(function (r) {
        if (!imp.list) return;
        if (stop && !r.fixed.length) { set(null); return; }
        r.list.forEach(function (x) { x.skip = false; });
        imp.list = r.list;
        imp.aiNote = r.fixed.length ? tr('AI read {0} of {1} lines. Check the ones marked ⚠ below.', r.fixed.length, r.tried)
          : tr('AI could not read these lines either.');
        set({ step: 'done' });
      }, function () {
        set({ step: 'fail' });
      });
    }
    // Update the progress line without rebuilding the page.
    function paint() {
      var p = document.querySelector('.ai-box .ai-prog'), x = imp.ai || {};
      if (!p) return;
      p.textContent = x.step === 'load' ? (x.pct ? tr('Getting AI ready… {0}%', x.pct) : tr('Getting AI ready…'))
        : x.stopping ? tr('Stopping…') : x.total ? tr('Reading line {0} of {1}…', x.done, x.total) : tr('Reading…');
    }
    if (!a.step) {
      box.appendChild(btn(tr('Try AI on lines I couldn’t read'), function () {
        set({ step: 'check' });
        AI.pick().then(function (eng) {
          if (!eng) set({ step: 'none' });
          else if (eng.download === 0) run(eng);
          else set({ step: 'ask', engine: eng });
        });
      }, 'ghost ai-btn'));
    } else if (a.step === 'check') {
      box.appendChild(el('p', { class: 'sub', text: tr('Checking this device…') }));
    } else if (a.step === 'none') {
      box.appendChild(el('p', { class: 'sub', text: tr('AI can’t run in this browser. It needs Safari on iOS 26 or newer, or Chrome or Edge on a computer.') }));
    } else if (a.step === 'ask') {
      var mb = a.engine.download;
      box.appendChild(el('p', { class: 'sub', text: tr('Free and private: the AI runs on this device, so your notes never leave it.') }));
      box.appendChild(el('p', { class: 'sub', text: mb > 0 ? tr('One-time download of about {0} MB. Use Wi-Fi.', mb) : tr('Your browser will download its AI once. Use Wi-Fi.') }));
      box.appendChild(el('div', { class: 'imp-q-btns' }, [
        btn(tr('Download and try'), function () { run(a.engine); }, 'pick'),
        btn(tr('Not now'), function () { set(null); })]));
    } else if (a.step === 'load' || a.step === 'run') {
      box.appendChild(el('p', { class: 'sub ai-prog' }));
      box.appendChild(el('div', { class: 'imp-q-btns' }, [btn(tr('Stop'), function () { if (imp.ai && imp.ai.stop) imp.ai.stop(); })]));
      setTimeout(paint);
    } else if (a.step === 'fail') {
      box.appendChild(el('p', { class: 'sub', text: tr('AI didn’t work on this device. Your import is fine, fix these lines by hand.') }));
    }
    if ((a.step === 'done' || a.step === 'fail' || a.step === 'none') && AI.downloaded())
      box.appendChild(btn(tr('Remove AI download'), function () { AI.forget().then(function () { set({ step: 'done' }); }); }, 'link-btn'));
    return box;
  }

  // Every exercise in the import preview that matches.
  function sameName(match) {
    var out = [];
    (imp.list || []).forEach(function (x) { x.exercises.forEach(function (e) { if (match(e)) out.push({ e: e, x: x }); }); });
    return out;
  }
  function renderImport() {
    titleEl.textContent = tr('Import from Notes');
    backBtn.hidden = false;
    app.innerHTML = '';
    if (imp.done) {
      app.appendChild(el('p', { class: 'imp-done', text: tr('Saved {0} workouts.', imp.done[0]) }));
      if (imp.done[1]) app.appendChild(el('p', { class: 'last', text: tr('Skipped {0} already saved.', imp.done[1]) }));
      app.appendChild(el('button', { class: 'primary wide', text: tr('Done'), on: { click: function () { imp.done = null; location.hash = ''; } } }));
      return;
    }
    if (!imp.list) {
      app.appendChild(el('p', { class: 'last', text: tr('In Notes, select your workouts and tap Copy. Then paste them here.') }));
      var ta = el('textarea', { class: 'imp-text', rows: '12', placeholder: tr('Dec 4 leg day\nStairmaster 15 min\nGlute bridge 10x70, 10x100, 8x110'),
        'aria-label': tr('Paste your notes here'), on: { input: function (e) { imp.text = e.target.value; } } });
      ta.value = imp.text;
      app.appendChild(ta);
      var msg = el('p', { class: 'status warn' });
      app.appendChild(msg);
      app.appendChild(el('button', { class: 'primary wide', text: tr('Preview'), on: { click: function () {
        var found = window.LIFTLOG_NOTES.parse(imp.text, { today: today(), unit: db.unit, canon: function (n) { return joined(canon(n)); }, typeOf: knownType, dayFirst: lang === 'es' });
        if (!found.length) { msg.textContent = tr('No workouts found. Start each one with a date, then lines like "Glute bridge 10x70, 10x100".'); return; }
        found.forEach(function (x) { x.skip = false; });
        imp.list = found; imp.ai = null; imp.aiNote = ''; renderImport();
      } } }));
      return;
    }

    var list = imp.list, count = 0, dups = 0;
    app.appendChild(el('p', { class: 'last', text: tr('Fix or remove anything, then tap Import all.') }));
    var isch = schemeSets(list);
    if (isch.length) app.appendChild(schemeBox(isch, keep));
    var checks = list.reduce(function (n, x) { return n + toCheck(x); }, 0) + (isch.length ? 1 : 0);
    if (checks) app.appendChild(el('p', { class: 'status warn', text: checks === 1 ? tr('1 thing to check below (⚠).') : tr('{0} things to check below (⚠).', checks) }));
    if (imp.aiNote) app.appendChild(el('p', { class: 'status', text: imp.aiNote }));
    if (list.skipped && list.skipped.length) {
      app.appendChild(el('div', { class: 'imp-q' }, [el('p', { text: tr('These lines were not read. Tap Edit text to fix them, or ignore them.') }),
        el('ul', { class: 'imp-skipped' }, list.skipped.map(function (l) { return el('li', { text: l }); })),
        aiBox()]));
    }
    function del(label, fn) {
      return el('button', { class: 'x del', 'aria-label': label, text: '×', on: { click: function () { fn(); keep(); } } });
    }
    function field(obj, key, attrs, after) {
      var a = { value: obj[key], on: {
        input: function (e) { obj[key] = e.target.value; },
        change: function (e) { obj[key] = after ? after(e.target.value) : e.target.value; keep(); } } };
      for (var k in attrs) a[k] = attrs[k];
      return el('input', a);
    }
    var numA = { type: 'number', inputmode: 'decimal', min: '0', placeholder: '0' };
    if (!list.length) app.appendChild(el('p', { class: 'empty', text: tr('Nothing left to import.') }));
    list.forEach(function (x, idx) {
      var dup = isDup(x, idx);
      if (dup) dups++; else count++;
      var box = el('div', { class: 'section imp' + (dup ? ' off' : '') });
      box.appendChild(el('div', { class: 'meta' }, [
        el('input', { type: 'date', value: x.date, 'aria-label': tr('Date'),
          on: { change: function (e) { if (e.target.value) { x.date = e.target.value; x.dateGuessed = false; keep(); } } } }),
        del(tr('Remove workout'), function () { list.splice(idx, 1); }),
        el('div', { class: 'toggle' }, TYPES.map(function (t) {
          return el('button', { class: (x.type === t ? 'on ' : '') + t, text: short(t), on: { click: function () { x.type = t; keep(); } } });
        }))
      ]));
      var ch = choiceOf(x);
      if (ch !== 'new') {
        var have = clashes(x).map(function (w) { return short(w.type); }).join(', ');
        var opts = [['both', tr('Keep both')], ['replace', tr('Replace')], ['skip', tr('Skip')]];
        box.appendChild(el('div', { class: 'imp-q' + (ch === 'ask' ? ' ask' : '') }, [
          el('p', { text: tr('You already have one for this date ({0}). Save this one too?', have) }),
          el('div', { class: 'toggle' }, opts.map(function (o) {
            return el('button', { class: ch === o[0] ? 'on pick' : '', text: o[1], on: { click: function () { x.choice = o[0]; keep(); } } });
          })),
          ch === 'replace' ? el('p', { class: 'sub', text: tr('The saved one is deleted and this one is saved instead.') }) : null
        ]));
      } else if (dup) box.appendChild(el('p', { class: 'status', text: tr('Listed twice. It will be skipped.') }));
      if (x.dateGuessed) box.appendChild(el('p', { class: 'status warn', text: tr('No date found. Check it.') }));

      if (x.cardio && x.cardio.ai && !x.cardio.aiOk) {
        box.appendChild(el('div', { class: 'imp-q ask' }, [el('p', { text: '⚠ ' + tr('AI read “{0}”. Does this look right?', x.cardio.ai) }),
          el('div', { class: 'imp-q-btns' }, [
            el('button', { class: 'pick', text: tr('Looks right'), on: { click: function () { x.cardio.aiOk = true; keep(); } } }),
            el('button', { text: tr('Remove'), on: { click: function () { delete x.cardio; keep(); } } })])]));
      }
      // Cardio: just a machine and minutes.
      if (x.cardio) {
        box.appendChild(el('div', { class: 'imp-cardio' }, [
          field(x.cardio, 'name', { 'aria-label': tr('Cardio machine'), placeholder: exName('Stairmaster') }, canon),
          field(x.cardio, 'minutes', Object.assign({ 'aria-label': tr('Minutes') }, numA)),
          el('span', { class: 'sub', text: tr('min') }),
          del(tr('Remove cardio'), function () { delete x.cardio; })
        ]));
      } else {
        box.appendChild(el('button', { class: 'ghost', text: tr('+ Add cardio warm-up'), on: { click: function () {
          x.cardio = { name: 'Stairmaster', minutes: '' }; keep(); } } }));
      }

      x.exercises.forEach(function (e, ei) {
        var ex = el('div', { class: 'imp-ex' });
        function ask(text, buttons) {
          ex.appendChild(el('div', { class: 'imp-q ask' }, [el('p', { text: '⚠ ' + text }),
            el('div', { class: 'imp-q-btns' }, buttons.map(function (b) {
              return el('button', { class: b[2] ? 'pick' : '', text: b[0], on: { click: function () { b[1](); keep(); } } });
            }))]));
        }
        // Pending "just this one or all of them?" question for this exercise.
        if (imp.multi && imp.multi.e === e) {
          var q = imp.multi;
          ex.appendChild(el('div', { class: 'imp-q ask' }, [el('p', { text: q.text }),
            el('div', { class: 'imp-q-btns' }, [
              el('button', { text: tr('Just this one'), on: { click: function () { imp.multi = null; q.one(); keep(); } } }),
              el('button', { class: 'pick', text: tr('All {0}', q.n), on: { click: function () { imp.multi = null; q.all(); keep(); } } }),
              q.cancel ? el('button', { text: tr('Cancel'), on: { click: function () { imp.multi = null; keep(); } } }) : null
            ])]));
        }
        // Apply to just this one, or every exercise in the import with the same name.
        function oneOrAll(text, match, fn, cancel) {
          var hits = sameName(match);
          if (hits.length < 2) { fn(e, x); return; }
          imp.multi = { e: e, n: hits.length, text: text.replace('{n}', hits.length), cancel: cancel,
            one: function () { fn(e, x); }, all: function () { hits.slice().reverse().forEach(function (h) { fn(h.e, h.x); }); } };
        }
        (e.flags || []).forEach(function (f) {
          if (f.ok || !f.sets.some(function (st) { return e.sets.indexOf(st) >= 0; })) return;
          var word = f.word.toLowerCase();
          function flagsOf(ee) { return (ee.flags || []).filter(function (g) { return !g.ok && g.word.toLowerCase() === word; }); }
          function byWord(ee) { return flagsOf(ee).length > 0; }
          ask(tr('“{0}” was saved as part of {1}. Does this look right?', f.word, exName(e.name)), [
            [tr('Looks right'), function () {
              oneOrAll(tr('Same answer for all {n} “{0}”?', f.word), byWord, function (ee) { flagsOf(ee).forEach(function (g) { g.ok = true; }); });
            }, true],
            [tr('Make “{0}” its own exercise', exName(f.as)), function () {
              oneOrAll(tr('Same answer for all {n} “{0}”?', f.word), byWord, function (ee, xx) {
                flagsOf(ee).forEach(function (g) {
                  g.ok = true;
                  ee.sets = ee.sets.filter(function (st) { return g.sets.indexOf(st) < 0; });
                  var at = xx.exercises.indexOf(ee);
                  xx.exercises.splice(at + 1, 0, { name: g.as, sets: g.sets });
                  if (!ee.sets.length) xx.exercises.splice(at, 1);
                });
              });
            }]
          ]);
        });
        // Sets the AI helper read from a line the normal reader couldn't.
        (e.ai || []).forEach(function (a) {
          if (a.ok || !a.sets.some(function (st) { return e.sets.indexOf(st) >= 0; })) return;
          ask(tr('AI read “{0}”. Does this look right?', a.line), [
            [tr('Looks right'), function () { a.ok = true; }, true],
            [tr('Remove'), function () {
              a.ok = true;
              e.sets = e.sets.filter(function (st) { return a.sets.indexOf(st) < 0; });
              if (!e.sets.length) x.exercises.splice(x.exercises.indexOf(e), 1);
            }]
          ]);
        });
        var nameKey = e.name.trim().toLowerCase();
        function byName(ee) { return ee.name.trim().toLowerCase() === nameKey; }
        if (!e.okName && e.name.trim().replace(/[^a-z가-힣À-ɏ]/gi, '').length <= 3)
          ask(tr('“{0}” is a very short name. Is that the exercise?', e.name), [[tr('Looks right'), function () {
            oneOrAll(tr('Same answer for all {n} “{0}”?', e.name), byName, function (ee) { ee.okName = true; });
          }, true]]);
        if (!e.okNums && e.sets.some(function (st) { return oddSet(st, e); }))
          ask(tr('Some numbers look unusual. Check the highlighted ones.'), [[tr('Looks right'), function () {
            oneOrAll(tr('Same answer for all {n} “{0}”?', exName(e.name)), function (ee) {
              return byName(ee) && !ee.okNums && ee.sets.some(function (st) { return oddSet(st, ee); });
            }, function (ee) { ee.okNums = true; });
          }, true]]);
        ex.appendChild(el('div', { class: 'imp-name' }, [
          field(e, 'name', { 'aria-label': tr('Exercise name'), placeholder: tr('Exercise name') }, function (v) {
            var nu = canon(v) || v, old = nameKey;
            if (!nu.trim() || nu.trim().toLowerCase() === old) return nu;
            // Renamed: offer to rename the others with the old name too.
            e.name = nu;
            var others = sameName(function (ee) { return ee !== e && ee.name.trim().toLowerCase() === old; });
            if (others.length) imp.multi = { e: e, n: others.length + 1, text: tr('Rename all {0} “{1}” to “{2}”?', others.length + 1, old, nu),
              one: function () {}, all: function () { others.forEach(function (h) { h.e.name = nu; }); } };
            return nu;
          }),
          del(tr('Remove exercise'), function () {
            function drop(ee, xx) {
              var at = xx.exercises.indexOf(ee); if (at >= 0) xx.exercises.splice(at, 1);
              if (!xx.exercises.length && !xx.cardio && list.indexOf(xx) >= 0) list.splice(list.indexOf(xx), 1);
            }
            oneOrAll(tr('Delete all {n} “{0}” in this import?', e.name), byName, drop, true);
          })
        ]));
        ex.appendChild(el('div', { class: 'imp-sets' }, e.sets.map(function (st, si) {
          return el('div', { class: 'imp-set' + (!e.okNums && oddSet(st, e) ? ' odd' : '') }, [
            field(st, 'reps', { 'aria-label': tr('Reps, set {0}', si + 1), type: 'text', inputmode: 'decimal', placeholder: '0' }, cleanReps),
            el('span', { text: '×' }),
            field(st, 'weight', Object.assign({ 'aria-label': tr('Weight, set {0}', si + 1) }, numA)),
            del(tr('Remove set'), function () { e.sets.splice(si, 1); })
          ]);
        }).concat([el('button', { class: 'ghost', text: tr('+ Add set'), on: { click: function () {
          var l = e.sets[e.sets.length - 1]; e.sets.push({ reps: l ? l.reps : '', weight: l ? l.weight : '' }); keep(); } } })])));
        box.appendChild(ex);
      });
      app.appendChild(box);
    });
    function keep() { var y = window.scrollY; renderImport(); window.scrollTo(0, y); }

    if (dups) app.appendChild(el('p', { class: 'last', text: tr('{0} already saved, will be skipped.', dups) }));
    app.appendChild(el('button', { class: 'primary wide', disabled: count ? undefined : 'disabled',
      text: !count ? tr('Nothing new to save') : tr('Import all ({0})', count), on: { click: function () {
        if (checks && !confirm(checks === 1 ? tr('1 thing still looks odd. Import anyway?') : tr('{0} things still look odd. Import anyway?', checks))) return;
        var now = Date.now(), n = 0;
        list.forEach(function (x, idx) {
          if (isDup(x, idx)) return;
          if (choiceOf(x) === 'replace') clashes(x).forEach(function (w) {
            db.workouts.splice(db.workouts.indexOf(w), 1);
            db.deleted = db.deleted || {}; db.deleted[w.id] = now;
          });
          var exs = x.exercises.filter(function (e) { return e.name.trim(); });
          var cardio = x.cardio && (x.cardio.minutes || x.cardio.name.trim()) ? x.cardio : null;
          if (!exs.length && !cardio) return;
          var w = { id: uid(), date: x.date, type: x.type, created: now + n, exercises: exs.map(function (e) {
            return { name: e.name.trim(), sets: e.sets.map(function (s) { var o = { reps: s.reps, weight: s.weight }; if (s.keepReps) o.keepReps = true; return o; }) };
          }) };
          if (cardio) w.cardio = { name: cardio.name, minutes: cardio.minutes };
          if (GY.home(db) !== GY.FIRST) w.gym = GY.home(db);
          db.workouts.push(w); n++;
        });
        save();
        imp = { text: '', list: null, done: [n, dups] };
        renderImport();
      } } }));
    app.appendChild(el('button', { class: 'ghost wide', text: tr('Edit text'), on: { click: function () { imp.list = null; imp.ai = null; imp.aiNote = ''; renderImport(); } } }));
  }

  // ---------- router ----------
  var lastRoute = null;
  // Safety net: if a screen ever fails to draw, repair the saved data and
  // go home instead of leaving a blank or frozen page.
  var routeFails = 0;
  function route() {
    try { drawRoute(); routeFails = 0; } catch (err) {
      if (window.console) console.error(err);
      if (++routeFails > 2) { app.textContent = 'Something went wrong. Your workouts are saved. Please reload.'; return; }
      db = fixDb(db); store();
      if (location.hash) location.hash = ''; else route();
    }
  }
  function drawRoute() {
    applyColors();
    menuBtn.hidden = true;
    var h = location.hash, wr;
    if (h !== lastRoute) { stripLeft = null; lastRoute = h; }
    var m = h.match(/^#w\/(.+)$/);
    var w = m && byId(m[1]);
    dropEmpty(w && w.id);
    var p = h.match(/^#progress\/(.+)$/);
    if (w) renderWorkout(w);
    else if (p) renderExercise(decodeURIComponent(p[1]));
    else if (h === '#progress') renderProgress();
    else if (h === '#goals') renderGoals();
    else if (h === '#wrapped' && (wr = wrapStats())) renderWrapped(wr);
    else if (h === '#account' && cloudOn()) renderAccount();
    else if (h === '#colors') renderColors();
    else if (h === '#language') renderLanguage();
    else if (h === '#import') renderImport();
    else if (h === '#settings') renderSettings();
    else if (h === '#cycle') renderCycle();
    else if (h === '#about') renderAbout();
    else if (/^#day\/\d{4}-\d\d-\d\d$/.test(h) && cycOn()) renderDay(h.slice(5));
    else if (h === '#delete-all' && db.workouts.length) renderDeleteAll();
    else renderHome();
    window.scrollTo(0, 0);
  }
  // Any other error (e.g. from a button): show it on screen so it can be
  // screenshotted, and redraw so the app keeps working.
  var errBar = null, lastErr = 0;
  function showErr(msg) {
    if (!errBar) {
      errBar = el('div', { class: 'err-bar', role: 'alert' });
      errBar.addEventListener('click', function () { errBar.hidden = true; });
      document.body.appendChild(errBar);
    }
    errBar.textContent = 'Something went wrong (tap to hide). Your workouts are saved. ' + msg;
    errBar.hidden = false;
    if (Date.now() - lastErr > 2000) { lastErr = Date.now(); try { db = fixDb(db); store(); var y = window.scrollY; route(); window.scrollTo(0, y); } catch (e) { /* shown above */ } }
  }
  window.addEventListener('error', function (e) {
    if (!e.message) return; // a file that failed to load, not a code error
    showErr(e.message + ' (' + String(e.filename || '').split('/').pop() + ':' + e.lineno + ')');
  });
  fixNames();
  route();
  startCloud();

  if ('serviceWorker' in navigator) {
    // Check for a new version on every open, and reload once it's installed.
    var hadSW = !!navigator.serviceWorker.controller, reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (!hadSW || reloaded) return;
      var t = document.activeElement;
      if (t && /INPUT|TEXTAREA/.test(t.tagName)) return; // don't interrupt typing; next open gets it
      reloaded = true; location.reload();
    });
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(function (r) {
        document.addEventListener('visibilitychange', function () { if (!document.hidden) r.update(); });
      });
    });
  }
})();
