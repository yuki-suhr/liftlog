// Reads workouts typed in the iPhone Notes app (pasted as text).
// Forgiving on purpose: many date styles, "10 x 70", "10 reps 70lb", "70x10",
// "10@100", "3x10 @ 70", "stairmaster 15 min", bullets, Korean/Spanish dates.
(function () {
  'use strict';

  var MONTHS = {
    jan: 1, january: 1, enero: 1, ene: 1,
    feb: 2, february: 2, febrero: 2,
    mar: 3, march: 3, marzo: 3,
    apr: 4, april: 4, abril: 4, abr: 4,
    may: 5, mayo: 5,
    jun: 6, june: 6, junio: 6,
    jul: 7, july: 7, julio: 7,
    aug: 8, august: 8, agosto: 8, ago: 8,
    sep: 9, sept: 9, september: 9, septiembre: 9, setiembre: 9,
    oct: 10, october: 10, octubre: 10,
    nov: 11, november: 11, noviembre: 11,
    dec: 12, december: 12, diciembre: 12, dic: 12
  };
  var MON = Object.keys(MONTHS).sort(function (a, b) { return b.length - a.length; }).join('|');
  var WEEKDAY = '(?:mon|monday|tue|tues|tuesday|wed|weds|wednesday|thu|thur|thurs|thursday|fri|friday|sat|saturday|sun|sunday|' +
    'lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo|[월화수목금토일](?:요일)?)\\.?';

  // Day type words, e.g. "Leg day", "Upper body", "Abs".
  var TYPE_WORDS = [
    ['lower', /\b(legs?|lower(\s*body)?|glutes?|booty|butt|hamstrings?|quads?|pierna|piernas|gl[uú]teos?)\b|하체|다리|엉덩이/],
    ['upper', /\b(upper(\s*body)?|arms?|back|chest|shoulders?|push|pull|biceps?|triceps?|torso|brazos?|espalda|pecho|hombros?)\b|상체|팔|등|가슴|어깨/],
    ['core', /\b(core|abs?|abdominals?|obliques?|abdomen|abdominales)\b|코어|복근/]
  ];

  // Exercise name -> day type guess.
  var GUESS = [
    ['core', /plank|crunch|sit.?up|\babs?\b|dead ?bug|bird ?dog|knee raise|leg raise|toes to bar|russian twist|oblique|v.?up|hollow|ab wheel|rollout|pallof|mountain climber|flutter|bicycle|woodchop|core/],
    ['lower', /glute|hip|leg|squat|lunge|deadlift|\brdl\b|calf|calves|hamstring|quad|abduct|adduct|kickback|step.?up|bridge|thrust|good morning|split squat|bulgarian|clamshell|lateral walk|monster walk|sumo|goblet|hack|donkey|fire hydrant|pistol|wall sit|box jump/],
    ['upper', /press|row|pull|curl|tricep|bicep|\blat|shoulder|chest|fly|flye|raise|dip|push|bench|face pull|shrug|delt|arm|skull|chin.?up|pec|kickback/]
  ];
  // Side-lying leg raise is a glute move, not core.
  var GUESS_FIRST = [['lower', /side.?lying leg raise|hip abduction|leg press/]];

  var CARDIO = [
    ['Stairmaster', /escaladora|stair\s*master|stairmaster|stair\s*mill|stairmill|step\s*mill|stepmill|stairs?|escaleras?|천국의\s*계단|계단/],
    ['Treadmill', /treadmill|incline walk|cinta|런닝머신|트레드밀/],
    ['Elliptical', /elliptical|el[ií]ptica|일립티컬/],
    ['Bike', /\bbike\b|cycling|cycle|spin|bici(cleta)?|자전거|사이클/],
    ['Rowing machine', /rower|rowing machine|erg\b/],
    ['Walk', /\bwalk(ing)?\b|caminar|걷기/],
    ['Run', /\brun(ning)?\b|jog(ging)?|correr|달리기|러닝/]
  ];
  var WARMUP = /warm.?up|calentamiento|워밍업|cardio|유산소/;

  // Common short forms -> app names.
  var ALIAS = {
    'rdl': 'Romanian deadlift', 'rdls': 'Romanian deadlift', 'romanian deadlifts': 'Romanian deadlift',
    'hip thrusts': 'Hip thrust', 'glute bridges': 'Glute bridge', 'bridges': 'Glute bridge', 'bridge': 'Glute bridge',
    'lat pull down': 'Lat pulldown', 'lat pull downs': 'Lat pulldown', 'lat pulldowns': 'Lat pulldown', 'pulldown': 'Lat pulldown', 'pulldowns': 'Lat pulldown',
    'squats': 'Squat', 'lunges': 'Lunge', 'deadlifts': 'Deadlift', 'leg curls': 'Leg curl', 'leg extensions': 'Leg extension',
    'calf raises': 'Calf raise', 'bicep curls': 'Bicep curl', 'curls': 'Bicep curl', 'tricep pushdowns': 'Tricep pushdown',
    'lateral raises': 'Lateral raise', 'side raises': 'Lateral raise', 'rows': 'Seated row', 'seated rows': 'Seated row', 'cable rows': 'Seated row',
    'face pulls': 'Face pull', 'pull ups': 'Pull-up', 'pullups': 'Pull-up', 'pull-ups': 'Pull-up', 'pull up': 'Pull-up', 'pullup': 'Pull-up',
    'assisted pull ups': 'Assisted pull-up', 'assisted pullups': 'Assisted pull-up', 'assisted pull up': 'Assisted pull-up',
    'bulgarian split squats': 'Bulgarian split squat', 'bulgarians': 'Bulgarian split squat', 'bss': 'Bulgarian split squat',
    'kickbacks': 'Cable kickback', 'cable kickbacks': 'Cable kickback', 'glute kickbacks': 'Cable kickback', 'step ups': 'Step-up', 'step up': 'Step-up', 'stepups': 'Step-up',
    'abductor': 'Hip abduction machine', 'abductors': 'Hip abduction machine', 'abduction': 'Hip abduction machine', 'hip abduction': 'Hip abduction machine',
    'abduction machine': 'Hip abduction machine', 'clamshells': 'Clamshell', 'curtsy lunges': 'Curtsy lunge', 'lateral walks': 'Banded lateral walk',
    'shoulder presses': 'Shoulder press', 'ohp': 'Shoulder press', 'bench': 'Bench press', 'planks': 'Plank', 'dead bugs': 'Dead bug',
    'cable crunches': 'Cable crunch', 'crunches': 'Cable crunch', 'russian twists': 'Russian twist', 'back extensions': 'Back extension',
    'hanging knee raises': 'Hanging knee raise', 'knee raises': 'Hanging knee raise', 'reverse crunches': 'Reverse crunch',
    'leg press machine': 'Leg press', 'lpm': 'Leg press', 'lp': 'Leg press', 'side plank': 'Side plank', 'side planks': 'Side plank'
  };

  var EQUIP = /^(?:(?:the|on|with|w\/?|using)\s+)?(?:machine|cable|cables|dumbbells?|db|barbell|bb|smith(?: machine)?|bands?|kettlebells?|kb|plate|plates|bar|ez bar|rope|free weights?|seated|standing|light|heavy|warm.?up|máquina|maquina|mancuernas?|polea|머신|기구|덤벨|바벨|케이블)$/i;
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function validDate(y, m, d) {
    if (!(m >= 1 && m <= 12 && d >= 1 && d <= 31)) return false;
    var t = new Date(y, m - 1, d);
    return t.getMonth() === m - 1;
  }
  var forceYear = null; // year worked out from the order of the notes (see yearsByOrder)
  function makeDate(y, m, d, today) {
    if (y === null && forceYear && validDate(forceYear, m, d)) y = forceYear;
    else if (y === null) {
      // No year written: use this year, or last year if that would be in the future.
      y = +today.slice(0, 4);
      if (validDate(y, m, d) && y + '-' + pad(m) + '-' + pad(d) > addDays(today, 1)) y -= 1;
    } else if (y < 100) y += 2000;
    if (!validDate(y, m, d) || y < 2000 || y > 2100) return null;
    return y + '-' + pad(m) + '-' + pad(d);
  }
  function addDays(iso, n) {
    var t = new Date(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10) + n));
    return t.toISOString().slice(0, 10);
  }

  // Finds a date in a line. Returns { date, rest } or null.
  function findDate(line, today, dayFirst) {
    var s = line, m, d = null;
    var tries = [
      // 2026-12-04, 2026/12/4, 2026.12.04
      [/\b(20\d\d)[-\/.](\d{1,2})[-\/.](\d{1,2})\b/, function (x) { return makeDate(+x[1], +x[2], +x[3], today); }],
      // 2026년 12월 4일, 12월 4일
      [/(?:(\d{2,4})\s*년\s*)?(\d{1,2})\s*월\s*(\d{1,2})\s*일?/, function (x) { return makeDate(x[1] ? +x[1] : null, +x[2], +x[3], today); }],
      // Dec 4, December 4th 2026, Dec. 4, '26
      [new RegExp('\\b(' + MON + ')\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?:,?\\s*(\\d{4})\\b|\\s*,?\\s*\'(\\d{2})\\b|,\\s*(\\d{2})\\b(?!\\s*[(x@]))?', 'i'), function (x) {
        var y = x[3] || x[4] || x[5];
        return makeDate(y ? +y : null, MONTHS[x[1].toLowerCase()], +x[2], today); }],
      // 4 Dec 2026, 4 de diciembre de 2026
      [new RegExp('\\b(\\d{1,2})(?:st|nd|rd|th)?\\s*(?:de\\s+)?(' + MON + ')\\.?\\b(?:,?\\s*(?:de\\s+)?(\\d{4})\\b|\\s*,?\\s*\'(\\d{2})\\b)?', 'i'), function (x) {
        var y = x[3] || x[4];
        return makeDate(y ? +y : null, MONTHS[x[2].toLowerCase()], +x[1], today); }],
      // 12/4, 12/4/26, 12-4-2026, 12.4.26
      [/(^|[^\d.\/-])(\d{1,2})([\/.-])(\d{1,2})(?:\3(\d{4}|\d{2}))?(?![\d\/]|\.\d|\s*(?:lb|kg|x|reps?)\b)/i, function (x) {
        var a = +x[2], b = +x[4], y = x[5] ? +x[5] : null;
        if (y !== null && y < 100 && y < 20) return null; // "10/10/8" are reps, not a date
        var r = dayFirst ? makeDate(y, b, a, today) : makeDate(y, a, b, today);
        return r || (dayFirst ? makeDate(y, a, b, today) : makeDate(y, b, a, today));
      }]
    ];
    for (var i = 0; i < tries.length; i++) {
      m = s.match(tries[i][0]);
      if (m && (d = tries[i][1](m))) {
        return { date: d, rest: (s.slice(0, m.index) + ' ' + s.slice(m.index + m[0].length)).trim() };
      }
    }
    // Words like "today" / "yesterday".
    m = s.match(/\b(today|yesterday|hoy|ayer)\b|오늘|어제/i);
    if (m) {
      var back = /yesterday|ayer|어제/i.test(m[0]) ? -1 : 0;
      return { date: addDays(today, back), rest: s.replace(m[0], '').trim() };
    }
    return null;
  }

  function typeWord(text) {
    var t = text.toLowerCase();
    for (var i = 0; i < TYPE_WORDS.length; i++) if (TYPE_WORDS[i][1].test(t)) return TYPE_WORDS[i][0];
    return null;
  }
  // A line that is only a heading like "Leg day" or "Upper body workout".
  function isHeading(text) {
    var t = text.toLowerCase().replace(new RegExp('\\b' + WEEKDAY + '\\b', 'g'), '')
      .replace(/\b(day|days|workout|session|training|gym|d[ií]a( de)?|entreno|entrenamiento|rutina)\b|운동|루틴|날|데이/g, '')
      .replace(/[^a-zÀ-ɏ가-힣]+/g, ' ').trim();
    if (!t) return true;
    var words = t.split(' ');
    if (words.length > 3) return false;
    var stripped = t;
    TYPE_WORDS.forEach(function (tw) { stripped = stripped.replace(new RegExp(tw[1].source, 'g'), ' '); });
    return !stripped.replace(/\b(and|y|body|&)\b|[+&\/]/g, '').trim();
  }

  function guessType(name) {
    var n = name.toLowerCase(), i;
    for (i = 0; i < GUESS_FIRST.length; i++) if (GUESS_FIRST[i][1].test(n)) return GUESS_FIRST[i][0];
    for (i = 0; i < GUESS.length; i++) if (GUESS[i][1].test(n)) return GUESS[i][0];
    return null;
  }

  // ---------- sets ----------
  // Turns "10 x 70, 10 at 100, 8 at 110 lb" into [{reps, weight}, ...].
  function parseSets(text, unit) {
    var s = ' ' + text.toLowerCase() + ' ';
    // "+10" after weighted sets = 10 more reps with no weight.
    s = s.replace(/(^|[\s,;(])\+\s*(\d{1,3})(?!\s*(?:lbs?|kgs?|#|\d|\.\d))/g, '$1 , $2 r @ 0 lb , ');
    // Split reps like "8-8-8 (100)" (full, half, hold) stay one set: kept as "8z8z8" until the end.
    s = s.replace(/(^|[^\d.\/-])(\d{1,2}(?:\s*-\s*\d{1,2}){2,4}|\d{1,2}\s*-\s*\d{1,2}(?=\s*(?:\(|x|×|@|reps?\b)))(?![\d.\/-])/g,
      function (m, pre, r) { return pre + r.replace(/\s/g, '').replace(/-/g, 'z'); });
    // Weight in brackets: "15 (5)" = 15 reps at 5, "2 8 (10)" = 2 sets of 8 at 10.
    s = s.replace(/(\d+)\s+(\d+(?:z\d+)*)\s*\(\s*(\d+(?:\.\d+)?)\s*(lbs?|kgs?)?\s*\)/g, function (m, a, b, c, u) { return ' ' + a + ' sets ' + b + ' reps @ ' + c + ' ' + (u || 'lb') + ' , '; })
      .replace(/\(\s*(\d+(?:\.\d+)?)\s*(lbs?|kgs?)?\s*\)/g, function (m, c, u) { return ' @ ' + c + ' ' + (u || 'lb') + ' , '; });
    s = s.replace(/[×✕✖*]/g, 'x')
      .replace(/\bset\s*\d+\s*[:.)\-]/g, ' ')
      .replace(/(\d)\s*(?:lbs?|pounds?|#|libras?|파운드)(?![a-z])/g, '$1 lb ')
      .replace(/(\d)\s*(?:kgs?|kilos?|킬로)(?![a-z])/g, '$1 kg ')
      .replace(/\b(?:lbs?|pounds?)\b/g, ' lb ').replace(/\bkgs?\b/g, ' kg ')
      .replace(/(\d)\s*(?:seconds?|secs?|segundos?|초)(?![a-z])/g, '$1 r ')
      .replace(/(\d)\s*(?:reps?|repetitions?|repeticiones|reps?\.|회|개)(?![a-z])/g, '$1 r ')
      .replace(/(\d)\s*(?:sets?|series|세트)(?![a-z])/g, '$1 s ')
      .replace(/(\d)\s*(?:minutes?|mins?|minutos?|분)(?![a-z])/g, '$1 min ')
      .replace(/\b(?:bw|body\s*weight|bodyweight|peso corporal|맨몸)\b/g, ' 0 lb ')
      .replace(/(\d)\s*x\s*(?=\d)/g, '$1 x ')
      .replace(/(\d)\s*@\s*/g, '$1 @ ').replace(/\s@\s*/g, ' @ ')
      .replace(/\b(?:at|with|con|a)\b/g, ' @ ').replace(/\b(?:for|por)\b/g, ' for ').replace(/\b(?:of|de)\b/g, ' of ')
      .replace(/[,;|\/]|\bthen\b|\band\b|\by\b|→|->|>/g, ' , ');
    var toks = s.match(/\d+(?:z\d+)+|\d+(?:\.\d+)?|lb|kg|min|\br\b|\bs\b|x|@|for|of|,/g) || [];

    // Numbers, with what they are (r = reps, w = weight, s = sets) and the word before them.
    var nums = [], op = null;
    toks.forEach(function (t) {
      if (/^\d+z/.test(t)) { nums.push({ v: parseFloat(t), raw: t.replace(/z/g, '-'), role: 'r', op: op, kg: false }); op = null; return; }
      if (/^\d/.test(t)) { nums.push({ v: parseFloat(t), role: null, op: op, kg: false }); op = null; return; }
      var last = nums[nums.length - 1];
      if (t === 'lb' || t === 'kg') { if (last && !last.role) { last.role = 'w'; last.kg = t === 'kg'; } }
      else if (t === 'r') { if (last) last.role = 'r'; }
      else if (t === 's') { if (last) last.role = 's'; }
      else if (t === 'min') { if (last) last.role = 'min'; }
      else op = t === ',' ? ',' : t;
    });
    nums = nums.filter(function (n) { return n.role !== 'min'; });

    // Group numbers that belong to the same set.
    var groups = [], g = null;
    nums.forEach(function (n) {
      var join = g && n.op !== ',' && g.length < 3 && (
        n.op === 'x' || n.op === '@' || n.op === 'for' || n.op === 'of' ||
        (n.role && g.every(function (o) { return o.role && o.role !== n.role; })));
      if (join) g.push(n); else { g = [n]; groups.push(g); }
    });

    var sets = [];
    groups.forEach(function (grp) {
      var roles = grp.map(function (n) { return n.role; });
      var known = function (r) { return roles.indexOf(r) >= 0; };
      if (grp.length === 1) {
        if (!roles[0]) roles[0] = grp[0].v > 30 ? 'w' : 'r';
      } else if (grp.length === 2) {
        var a = grp[0], b = grp[1];
        if (!roles[0] && !roles[1]) {
          if (b.op === '@' || b.op === 'of') roles = a.v <= 10 && b.op === 'of' ? ['s', 'r'] : ['r', 'w'];
          else if (b.op === 'for') roles = ['w', 'r'];
          else if (a.v > 30 && b.v <= 30) roles = ['w', 'r'];
          else if (a.v <= 5 && b.v >= 6 && b.v <= 20 && b.v % 1 === 0) roles = ['s', 'r'];
          else roles = ['r', 'w'];
        } else if (!roles[0]) roles[0] = roles[1] === 'r' ? (b.op === 'of' || (a.v <= 5 && b.op === 'x') ? 's' : 'w') : 'r';
        else if (!roles[1]) roles[1] = roles[0] === 'r' ? 'w' : roles[0] === 'w' ? 'r' : 'r';
        if (roles[0] === roles[1]) roles = ['r', 'w'];
      } else {
        var left = ['s', 'r', 'w'].filter(function (r) { return !known(r); });
        // "70 x 10 x 3" (weight x reps x sets) when the first number is clearly a weight.
        if (!roles[0] && !roles[1] && !roles[2] && grp[0].v > 30 && grp[2].v <= 10) left = ['w', 'r', 's'];
        roles = roles.map(function (r) { return r || left.shift() || 'r'; });
      }
      var set = { reps: null, weight: null, times: 1 };
      grp.forEach(function (n, i) {
        if (roles[i] === 'r') set.reps = n.raw || n.v;
        else if (roles[i] === 's') set.times = Math.min(10, Math.max(1, Math.round(n.v)));
        else {
          var w = n.v;
          if (n.kg && unit === 'lb') w = Math.round(w * 2.20462 * 2) / 2;
          else if (n.role === 'w' && !n.kg && unit === 'kg' && w > 0) w = Math.round(w / 2.20462 * 2) / 2;
          set.weight = w;
        }
      });
      sets.push(set);
    });

    // "10 70, 10 100" with no x: a reps-only number followed by a weight-only number = one set.
    var merged = [];
    for (var i = 0; i < sets.length; i++) {
      var c = sets[i], nx = sets[i + 1];
      if (nx && c.reps !== null && c.weight === null && c.times === 1 && nx.weight !== null && nx.reps === null && nx.times === 1 &&
          groups[i + 1][0].op !== ',') {
        merged.push({ reps: c.reps, weight: nx.weight, times: 1 }); i++;
      } else merged.push(c);
    }
    // "10, 10, 8 @ 70": sets with no weight share the nearest weight.
    var firstW = null;
    merged.forEach(function (x) { if (firstW === null && x.weight !== null) firstW = x.weight; });
    var lastW = null;
    merged.forEach(function (x) {
      if (x.weight !== null) lastW = x.weight;
      else if (x.reps !== null) x.weight = lastW !== null ? lastW : firstW;
    });

    var out = [];
    merged.forEach(function (x) {
      for (var k = 0; k < x.times; k++) out.push({ reps: x.reps === null ? '' : String(x.reps), weight: x.weight === null ? '' : String(x.weight) });
    });
    return out;
  }

  function cleanName(n) {
    n = n.replace(/\([^)]*\)/g, ' ').replace(/[:=\-–—~|>•·]+\s*$/, '').replace(/^[:=\-–—~|>•·\s]+/, '')
      .replace(/\b(x|at|for|of|reps?|sets?|lbs?|kg|min)\s*$/i, '').replace(/\s+/g, ' ').trim();
    return n;
  }

  function cardioName(low) {
    for (var i = 0; i < CARDIO.length; i++) if (CARDIO[i][1].test(low)) return CARDIO[i][0];
    if (WARMUP.test(low) && /\d/.test(low)) return 'Stairmaster';
    return null;
  }
  function minutesIn(low) {
    var m = low.match(/(\d+(?:\.\d+)?)\s*(?:minutes?|mins?|min\b|m\b|minutos?|분)/) || low.match(/(\d+(?:\.\d+)?)/);
    return m ? String(parseFloat(m[1])) : '';
  }
  function setCardio(w, name, minutes) {
    if (!w.cardio) w.cardio = { name: name, minutes: String(minutes || '') };
    else if (!w.cardio.minutes && minutes) w.cardio.minutes = String(minutes);
  }

  // Dates with no year: notes go oldest (top) to newest (bottom), so the
  // bottom date is the most recent. Walking up, a date later in the calendar
  // than the one below it (12.30 above 1.8) is from the year before.
  // Each heading (like "HIP THRUST") starts a new run. Newest-first notes
  // are spotted and walked the other way.
  function cleanLine(raw) {
    return raw.replace(/^\s*(?:[-•*–·◦▪▫○●☐☑✓✔✅□■>]+|\d{1,2}[.)](?!\d))\s*/, '').replace(/\u00a0/g, ' ').trim();
  }
  function yearsByOrder(lines, today, dayFirst) {
    var years = {}, runs = [], run = [];
    lines.forEach(function (raw, i) {
      var line = cleanLine(raw);
      if (!line) return;
      forceYear = null;
      var f = findDate(line, today, dayFirst);
      if (f && !/\b(19|20)\d\d\b|년|'\d\d\b/.test(line) && !/^\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4}\b/.test(line)) {
        run.push({ i: i, md: f.date.slice(5), y: +f.date.slice(0, 4) });
      } else if (!f && !/\d/.test(line) && /[a-z가-힣À-ɏ]/i.test(line)) { if (run.length) runs.push(run); run = []; }
    });
    if (run.length) runs.push(run);
    runs.forEach(function (r) {
      var up = 0, down = 0;
      for (var k = 1; k < r.length; k++) { if (r[k].md > r[k - 1].md) up++; else if (r[k].md < r[k - 1].md) down++; }
      var list = down > up ? r.slice() : r.slice().reverse(); // newest first
      var y = list[0].y; // newest: this year, or last year if it would be in the future
      years[list[0].i] = y;
      for (var j = 1; j < list.length; j++) {
        if (list[j].md > list[j - 1].md) y -= 1;
        years[list[j].i] = y;
      }
    });
    forceYear = null;
    return years;
  }

  // ---------- main ----------
  // opts: { today: 'YYYY-MM-DD', unit: 'lb'|'kg', canon(name), typeOf(name) }
  function parse(text, opts) {
    opts = opts || {};
    var today = opts.today || new Date().toISOString().slice(0, 10);
    var canon = opts.canon || function (n) { return n; };
    var typeOf = opts.typeOf || function () { return null; };
    var dayFirst = !!opts.dayFirst;
    var lines = String(text || '').replace(/\r/g, '').split('\n');
    var yearOf = yearsByOrder(lines, today, dayFirst);
    var workouts = [], w = null, ex = null, section = null, sectionCardio = null, skipped = [], skippedAt = [];
    // opts.marked: { lineNumber: 'original text' } for lines rewritten by the AI helper,
    // so the preview can ask the user to check them.
    var marked = opts.marked || {}, li = 0;
    function skip(line) { skipped.push(line); skippedAt.push({ line: line, at: li }); }

    function newWorkout(date, type) {
      w = { date: date, dateGuessed: !date, type: type, typeFromHeading: !!type, cardio: null, exercises: [] };
      workouts.push(w); ex = null;
    }
    function ensure() { if (!w) newWorkout(null, null); }

    lines.forEach(function (raw, lineNo) {
      li = lineNo;
      forceYear = yearOf[li] || null;
      var line = raw.replace(/^\s*(?:[-•*–·◦▪▫○●☐☑✓✔✅□■>]+|\d{1,2}[.)](?!\d))\s*/, '').replace(/ /g, ' ').trim();
      if (!line) return;
      var low = line.toLowerCase();

      // A date starts a new workout.
      var d = findDate(line, today, dayFirst), dated = false;
      if (d) {
        var rest = d.rest.replace(new RegExp('\\b' + WEEKDAY, 'gi'), ' ').replace(/[,()\-–—:|]+/g, ' ').trim();
        // Only treat as a date line if nothing else that looks like sets is on it.
        if (!/\d/.test(rest) || (isHeading(rest) && /[a-z\uac00-\ud7a3\u00c0-\u024f]/i.test(rest))) {
          var t = rest ? typeWord(rest) : null;
          if (rest && !t && /[a-z가-힣À-ɏ]{3,}/i.test(rest)) skip(line);
          if (w && !w.exercises.length && !w.cardio && w.dateGuessed) { w.date = d.date; w.dateGuessed = false; if (t) { w.type = t; w.typeFromHeading = true; } }
          else newWorkout(d.date, t);
          return;
        }
        // "11/25 15 (5), 2 8 (10)" under an exercise name: that exercise, on that date.
        // Lines with the same date (under different exercises) go into one workout.
        var onDay = workouts.filter(function (x) { return x.date === d.date; }).pop();
        if (onDay) { w = onDay; ex = null; } else newWorkout(d.date, null);
        line = d.rest.replace(new RegExp('^\\s*(?:' + WEEKDAY + ')?[\\s,:\\-–—|]*', 'i'), '').trim();
        low = line.toLowerCase();
        dated = true;
      }

      // "Leg day" heading.
      if (!/\d/.test(line) && isHeading(line) && typeWord(line)) {
        var tt = typeWord(line);
        if (w && !w.exercises.length && (!w.type || !w.typeFromHeading)) { w.type = tt; w.typeFromHeading = true; ex = null; }
        else if (w && w.dateGuessed === false && !w.exercises.length) { w.type = tt; w.typeFromHeading = true; }
        else { var prevDate = w ? w.date : null, guessed = w ? w.dateGuessed : true; newWorkout(prevDate, tt); w.dateGuessed = guessed; }
        return;
      }

      // Cardio warm-up: just minutes, e.g. "stairmaster 5" or, under a STAIRMASTER heading, "-11.25 5".
      var c = cardioName(low);
      if (!c && sectionCardio && (dated || !/[a-z]/i.test(low)) && /\d/.test(low) && !/[a-z]{3,}/i.test(low.replace(/\b(?:minutes?|mins?|min|m|minutos?)\b/g, ''))) c = sectionCardio;
      if (c && !/\d+\s*(?:x|×|\*|reps?|@)\s*\d/i.test(low)) {
        var mm = minutesIn(low);
        if (!mm && !dated) { section = null; sectionCardio = c; ex = null; return; } // heading like "STAIRMASTER"
        ensure();
        setCardio(w, c, mm);
        if (marked[li] != null && w.cardio) w.cardio.ai = marked[li];
        ex = null;
        return;
      }

      // Exercise line: name, maybe followed (or preceded) by sets.
      var firstDigit = line.search(/\+\s*\d|\d|(?:^|\s)x\s*\d|\bbw\b/i);
      var name, setsText;
      if (firstDigit < 0) { name = line; setsText = ''; }
      else {
        name = line.slice(0, firstDigit); setsText = line.slice(firstDigit);
        if (!cleanName(name)) {
          // "3x10 squats" -> name after the numbers.
          var tail = setsText.match(/^(.*?\d[^a-z가-힣]*(?:\b(?:x|lbs?|kg|reps?|sets?|@|at|for|of)\b[^a-z가-힣]*)*)([a-z가-힣À-ɏ].*)$/i);
          if (tail && !/^(lbs?|kg|reps?|sets?|x|at|for|of|bw)\b/i.test(tail[2])) { name = tail[2]; setsText = tail[1]; }
        }
      }
      var rawName = cleanName(name);
      name = rawName;
      var sets = setsText ? parseSets(setsText, opts.unit || 'lb') : [];
      // Under an exercise heading, a short word like "LPM" before the sets is probably
      // a note about the machine, not a new exercise. Keep it with the heading, but ask.
      var note = null;
      if (dated && sets.length && section && /^[a-z\u00c0-\u024f]{1,5}$/i.test(name) && !EQUIP.test(name) &&
          canon(ALIAS[name.toLowerCase()] || name).toLowerCase() !== section.toLowerCase()) { note = name; name = section; }
      // Under an exercise heading, a word like "machine" before the sets is just a note.
      if (dated && sets.length && section && (!/[a-z\uac00-\ud7a3\u00c0-\u024f]/i.test(name) || EQUIP.test(name))) name = section;
      // Long text is a comment, e.g. "the most recent one is i did 8 reps of 65".
      if (name.split(/\s+/).length > 5) { skip(line); return; }
      if (name === name.toUpperCase() && name !== name.toLowerCase()) name = name.toLowerCase();

      if (name && /[a-z가-힣À-ɏ]/i.test(name) && !/^(set|sets|reps?|x|at|then|and)\b/i.test(name)) {
        // Long text with no numbers is probably a comment ("felt good today").
        if (!sets.length && name.split(/\s+/).length > 6) { skip(line); return; }
        ensure();
        var key = canon(ALIAS[name.toLowerCase()] || name);
        key = key.charAt(0).toUpperCase() + key.slice(1);
        var same = w.exercises.filter(function (e) { return e.name.toLowerCase() === key.toLowerCase(); })[0];
        if (same) { ex = same; ex.sets = ex.sets.concat(sets); }
        else { ex = { name: key, sets: sets }; w.exercises.push(ex); }
        if (marked[li] != null && sets.length) (ex.ai = ex.ai || []).push({ line: marked[li], sets: sets });
        if (note) {
          var as = canon(ALIAS[note.toLowerCase()] || note);
          (ex.flags = ex.flags || []).push({ kind: 'note', word: rawName, as: as.charAt(0).toUpperCase() + as.slice(1), sets: sets });
        }
        if (!dated) { section = key; sectionCardio = null; }
      } else if (sets.length && ex) {
        ex.sets = ex.sets.concat(sets); // sets on their own line under the name
        if (marked[li] != null) (ex.ai = ex.ai || []).push({ line: marked[li], sets: sets });
      } else if (/[a-z가-힣À-ɏ\d]/i.test(line)) skip(line);
    });

    forceYear = null;
    // Tidy up: drop empty exercises and workouts, guess day types.
    var out = [];
    workouts.forEach(function (x) {
      // "Stairmaster 5 x 0" logged like an exercise is really cardio minutes.
      x.exercises = x.exercises.filter(function (e) {
        var cn = cardioName(e.name.toLowerCase());
        if (!cn || !e.sets.length) return true;
        var s0 = e.sets[0];
        setCardio(x, cn, s0.reps || s0.weight || '');
        return false;
      });
      x.exercises = x.exercises.filter(function (e) { return e.sets.length; });
      if (!x.exercises.length && !x.cardio) return;
      if (!x.type) {
        var votes = { upper: 0, lower: 0, core: 0 };
        x.exercises.forEach(function (e) { var t = typeOf(e.name) || guessType(e.name); if (t) votes[t]++; });
        x.type = ['lower', 'upper', 'core'].reduce(function (best, t) { return votes[t] > votes[best] ? t : best; }, 'lower');
        if (!x.exercises.length && x.cardio) x.type = 'cardio';
      }
      if (!x.date) x.date = today;
      delete x.typeFromHeading;
      out.push(x);
    });
    out.skipped = skipped; // lines that were not read, so they can be checked
    out.skippedAt = skippedAt; // same, with the line number in the pasted text
    return out;
  }

  var api = { parse: parse, parseSets: parseSets, guessType: guessType, ALIAS: ALIAS };
  // Browser: window.LIFTLOG_NOTES. Node (unit tests): require('./notes-import.js').
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.LIFTLOG_NOTES = api;
})();
