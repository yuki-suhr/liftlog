// How-to guides for suggested exercises: a tiny looping stick-figure animation
// (drawn here, no outside images) plus form cues. Used by the Goals screen.
(function () {
  'use strict';

  // Body part lengths, in drawing units. The drawing is 100 wide, 90 tall.
  var L = { t: 24, th: 17, sh: 16, ft: 6, ua: 12, fa: 11 };
  var FLOOR = 75.5;
  var NS = 'http://www.w3.org/2000/svg';

  // Angles: 0 = straight down, 90 = forward (right), 180 = up, -90 = back (left).
  function V(a, l) { var r = a * Math.PI / 180; return [Math.sin(r) * l, Math.cos(r) * l]; }
  function add(p, v) { return [p[0] + v[0], p[1] + v[1]]; }
  function dir(a, b) { return Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / Math.PI; }

  // Two-bone reach: where the knee/elbow goes so the foot/hand reaches `to`.
  // pick: f = forward (right), b = back, u = up, d = down.
  function reach(root, to, l1, l2, pick) {
    var D = Math.hypot(to[0] - root[0], to[1] - root[1]);
    D = Math.max(Math.abs(l1 - l2) + 0.01, Math.min(l1 + l2 - 0.01, D));
    var base = dir(root, to);
    var a = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + D * D - l2 * l2) / (2 * l1 * D)))) * 180 / Math.PI;
    var m1 = add(root, V(base + a, l1)), m2 = add(root, V(base - a, l1));
    var first = pick === 'b' ? m1[0] < m2[0] : pick === 'u' ? m1[1] < m2[1] : pick === 'd' ? m1[1] > m2[1] : m1[0] > m2[0];
    var mid = first ? m1 : m2;
    return [mid, add(mid, V(dir(mid, to), l2))];
  }

  // Work out every joint for one pose.
  function solve(d, p) {
    var J = {};
    J.hip = [p.x, p.y];
    J.sho = add(J.hip, V(p.t, L.t * (p.tl || 1)));
    J.head = add(J.sho, V(p.hd != null ? p.hd : p.t, 8));
    J.hp1 = d.front ? add(J.hip, [4, 0]) : J.hip;
    J.hp2 = d.front ? add(J.hip, [-4, 0]) : J.hip;
    J.s1 = d.front ? add(J.sho, [7, 0]) : J.sho;
    J.s2 = d.front ? add(J.sho, [-7, 0]) : J.sho;
    var leg2 = d.front || p.th2 != null || p.f2, arm2 = d.front || p.ua2 != null || p.h2 || p.hs2;
    function leg(n, root, th, sh, f, ft, pick) {
      var kn, an;
      if (f && th == null) { var r = reach(root, f, L.th, L.sh, pick || 'f'); kn = r[0]; an = r[1]; }
      else { kn = add(root, V(th || 0, L.th)); an = f ? f : add(kn, V(sh || 0, L.sh)); }
      J['kn' + n] = kn; J['an' + n] = an;
      J['to' + n] = add(an, V(ft != null ? ft : 90, d.front ? 3 : L.ft));
    }
    function arm(n, root, ua, fa, h, hs, pick) {
      if (hs) h = add(J.sho, hs);
      var el, hd;
      if (h) { var r = reach(root, h, L.ua, L.fa, pick || 'd'); el = r[0]; hd = r[1]; }
      else { el = add(root, V(ua || 0, L.ua)); hd = add(el, V(fa || 0, L.fa)); }
      J['el' + n] = el; J['ha' + n] = hd;
    }
    leg('', J.hp1, p.th, p.sh, p.f, p.ft, d.kb);
    arm('', J.s1, p.ua, p.fa, p.h, p.hs, d.eb);
    if (leg2) leg('2', J.hp2, p.th2, p.sh2, p.f2, p.ft2, d.kb2);
    else ['kn', 'an', 'to'].forEach(function (k) { J[k + '2'] = J[k]; });
    if (arm2) arm('2', J.s2, p.ua2, p.fa2, p.h2, p.hs2, d.eb2);
    else ['el', 'ha'].forEach(function (k) { J[k + '2'] = J[k]; });
    return J;
  }

  // Blend two poses. Angles take the short way round.
  var ANG = /^(t|hd|th|sh|ft|ua|fa)2?$/;
  function mix(a, b, k) {
    var o = {};
    Object.keys(a).forEach(function (key) {
      var x = a[key], y = b[key] != null ? b[key] : x;
      if (Array.isArray(x)) o[key] = [x[0] + (y[0] - x[0]) * k, x[1] + (y[1] - x[1]) * k];
      else if (ANG.test(key)) { var df = ((y - x + 540) % 360) - 180; o[key] = x + df * k; }
      else o[key] = x + (y - x) * k;
    });
    return o;
  }
  // Hold at the start, move, hold at the end, come back.
  function phase(u) {
    function ease(v) { return (1 - Math.cos(Math.PI * v)) / 2; }
    if (u < 0.12) return 0;
    if (u < 0.48) return ease((u - 0.12) / 0.36);
    if (u < 0.62) return 1;
    return 1 - ease((u - 0.62) / 0.38);
  }

  function s(tag, a) { var n = document.createElementNS(NS, tag); for (var k in a) n.setAttribute(k, a[k]); return n; }
  function line(cls) { return s('line', { class: cls }); }
  function put(ln, a, b) {
    ln.setAttribute('x1', a[0].toFixed(1)); ln.setAttribute('y1', a[1].toFixed(1));
    ln.setAttribute('x2', b[0].toFixed(1)); ln.setAttribute('y2', b[1].toFixed(1));
  }

  var BONES = [
    ['th2', 'hp2', 'kn2', 1], ['shin2', 'kn2', 'an2', 1], ['ft2', 'an2', 'to2', 1],
    ['ua2', 's2', 'el2', 1], ['fa2', 'el2', 'ha2', 1],
    ['torso', 'hip', 'sho'], ['hips', 'hp1', 'hp2'], ['shoulders', 's1', 's2'],
    ['th', 'hp1', 'kn'], ['shin', 'kn', 'an'], ['ft', 'an', 'to'],
    ['ua', 's1', 'el'], ['fa', 'el', 'ha']
  ];

  // Turn the flat drawing into 3D so it can be seen from any side.
  // Side drawings: x is forward, left/right limbs sit a hip or shoulder
  // width apart. Front drawings: x is left/right, all at one depth.
  // ang: 0 = side (as drawn for side drawings), -90 = front, 90 = back.
  function projector(d, ang) {
    var cx = d.a.x, r = ang * Math.PI / 180, c = Math.cos(r), sn = Math.sin(r);
    function zOf(j) {
      if (j === 'hip' || j === 'sho' || j === 'head') return 0;
      var w = /^(hp|kn|an|to)/.test(j) ? 4 : 7;
      return /2$/.test(j) ? -w : w;
    }
    function raw(f, z, y) { return [cx + f * c + z * sn, y, -f * sn + z * c]; }
    function at(x, y, z) { return d.front ? raw(0, -(x - cx), y) : raw(x - cx, z || 0, y); }
    return {
      raw: raw, at: at, zOf: zOf, flat: ang === (d.front ? -90 : 0),
      j: function (J, j) { return at(J[j][0], J[j][1], d.front ? 0 : zOf(j)); },
      // A box prop: its corners seen from this angle.
      box: function (x, w) {
        var dz = w < 8 ? 3 : 9, xs = [];
        [x, x + w].forEach(function (xx) { [-dz, dz].forEach(function (zz) {
          xs.push(d.front ? raw(zz, -(xx - cx), 0)[0] : raw(xx - cx, zz, 0)[0]);
        }); });
        return [Math.min.apply(null, xs), Math.max.apply(null, xs)];
      },
      // Which way the face points (for the eyes).
      face: function (J) {
        if (d.front) return { f: 1, y: 0 };
        var tx = J.sho[0] - J.hip[0], ty = J.sho[1] - J.hip[1], n = Math.hypot(tx, ty) || 1;
        return { f: -ty / n, y: tx / n };
      }
    };
  }

  var live = [];
  function draw(name, color, ang) {
    var d = GUIDE[name];
    if (!d) return null;
    var base = d.front ? -90 : 0;
    if (ang == null) ang = base;
    var svg = s('svg', { viewBox: fit(d, [ang]), class: 'fig', role: 'img', 'aria-label': 'How to do ' + name });
    svg.style.setProperty('--hi', color);
    if (!d.nofloor) svg.appendChild(s('line', { x1: -200, x2: 300, y1: FLOOR, y2: FLOOR, class: 'floor' }));
    var props = (d.props || []).map(function (p) {
      var n = p[0] === 'r' ? s('rect', { y: p[2], height: p[4], rx: 1.5, class: 'prop' })
        : p[0] === 'l' ? s('line', { y1: p[2], y2: p[4], class: 'prop-l' })
        : s('circle', { cy: p[2], r: p[3], class: 'load' });
      svg.appendChild(n); return [n, p];
    });
    var cables = (d.cable || []).map(function (c) { var n = line('cable'); svg.appendChild(n); return [n, c]; });
    var hi = d.hi || [];
    var bones = BONES.map(function (b) {
      var n = line('bone' + (hi.indexOf(b[0]) >= 0 ? ' hi' : ''));
      svg.appendChild(n); return [n, b, ''];
    });
    var head = s('circle', { r: 4.6, class: 'head' }); svg.appendChild(head);
    var eyes = [0, 1].map(function () { var n = s('circle', { r: 0.85, class: 'eye' }); svg.appendChild(n); return n; });
    var spots = hi.filter(function (h) { return !BONES.some(function (b) { return b[0] === h; }); })
      .map(function (j) { var n = s('circle', { r: 4.2, class: 'spot' }); svg.appendChild(n); return [n, j]; });
    var band = d.band && line('band'); if (band) svg.appendChild(band);
    var loads = (d.load || []).map(function (l) {
      var n = l.k === 'plate' ? s('circle', { r: 6.5, class: 'plate' })
        : l.k === 'sled' ? line('prop-l thick')
        : s('circle', { r: l.k === 'db' ? 3 : l.k === 'pad' ? 3.2 : 1.8, class: 'load' });
      svg.appendChild(n); return [n, l];
    });

    var f = { svg: svg, start: performance.now() - Math.random() * 600, dur: (d.dur || 2.8) * 1000, k: 0, ang: ang };
    var P = projector(d, ang);
    function pl(ln, a, b) { put(ln, a, b); }
    f.setAngle = function (a2) {
      f.ang = a2; P = projector(d, a2);
      props.forEach(function (x) {
        var p = x[1], n = x[0];
        if (p[0] === 'r') { var bx = P.box(p[1], p[3]); n.setAttribute('x', bx[0].toFixed(1)); n.setAttribute('width', Math.max(bx[1] - bx[0], 1).toFixed(1)); }
        if (p[0] === 'l') { var a1 = P.at(p[1], p[2]), b1 = P.at(p[3], p[4]); n.setAttribute('x1', a1[0].toFixed(1)); n.setAttribute('x2', b1[0].toFixed(1)); }
        if (p[0] === 'c') n.setAttribute('cx', P.at(p[1], p[2])[0].toFixed(1));
      });
      f.render(f.k);
    };
    f.render = function (k) {
      f.k = k;
      var J = solve(d, k === 0 ? d.a : k === 1 ? d.b : mix(d.a, d.b, k));
      var Q = {};
      for (var j in J) Q[j] = P.j(J, j);
      bones.forEach(function (x) {
        var b = x[1], A = Q[b[1]], B = Q[b[2]];
        pl(x[0], A, B);
        // Dim the limbs on the far side.
        var dep = (A[2] + B[2]) / 2, far = P.flat ? !!b[3] : dep < -0.5;
        var cls = far ? 'far' : '';
        if (cls !== x[2]) { x[0].classList.toggle('far', far); x[2] = cls; }
      });
      head.setAttribute('cx', Q.head[0].toFixed(1)); head.setAttribute('cy', Q.head[1].toFixed(1));
      var fc = P.face(J), r = f.ang * Math.PI / 180, toward = -fc.f * Math.sin(r);
      eyes.forEach(function (n, i) {
        var hf = d.front ? 0 : J.head[0] - d.a.x, hz = d.front ? -(J.head[0] - d.a.x) : 0;
        var e = P.raw(hf + fc.f * 2.6, hz + (i ? 1.7 : -1.7), J.head[1] + fc.y * 2.6);
        n.setAttribute('cx', e[0].toFixed(1)); n.setAttribute('cy', e[1].toFixed(1));
        n.style.display = toward > -0.25 ? '' : 'none';
      });
      spots.forEach(function (x) { var p = Q[x[1]]; x[0].setAttribute('cx', p[0].toFixed(1)); x[0].setAttribute('cy', p[1].toFixed(1)); });
      cables.forEach(function (x) {
        var c = x[1], from = d.front ? P.at(c.from[0], c.from[1]) : P.at(c.from[0], c.from[1], P.zOf(c.j));
        pl(x[0], from, Q[c.j]);
      });
      if (band) pl(band, Q[d.band[0]], Q[d.band[1]]);
      loads.forEach(function (x) {
        var l = x[1], p = Q[l.j], dy = l.dy || 0;
        if (l.k === 'sled') {
          var o = J[l.j], z = d.front ? 0 : P.zOf(l.j), e1 = add(o, V(l.a, 9)), e2 = add(o, V(l.a + 180, 9));
          pl(x[0], P.at(e1[0], e1[1], z), P.at(e2[0], e2[1], z));
        } else { x[0].setAttribute('cx', p[0].toFixed(1)); x[0].setAttribute('cy', (p[1] + dy).toFixed(1)); }
      });
    };
    f.setAngle(ang);
    var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    f.render(still ? 1 : 0);
    if (!still) { live.push(f); if (live.length === 1) requestAnimationFrame(tick); }
    svg._fig = f;
    return svg;
  }

  // Big picture with Front / Side / Back buttons. Drag sideways to turn it.
  function viewer(name, color, labels) {
    var d = GUIDE[name];
    if (!d) return null;
    var base = d.front ? -90 : 0;
    var svg = draw(name, color, base), f = svg._fig;
    // One frame that fits every angle, so turning doesn't jump.
    var all = []; for (var a = -180; a < 180; a += 30) all.push(a);
    svg.setAttribute('viewBox', fit(d, all));
    // Side drawings look clearer a little turned (three-quarter) than flat on.
    var views = d.front ? [['front', -90], ['side', 0], ['back', 90]] : [['front', -60], ['side', 0], ['back', 120]];
    var btns = views.map(function (v) {
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = labels[v[0]]; b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', function () { turn(v[1]); });
      return b;
    });
    var bar = document.createElement('div'); bar.className = 'seg fig-views'; bar.setAttribute('role', 'group');
    btns.forEach(function (b) { bar.appendChild(b); });
    function mark() {
      var a = ((f.ang % 360) + 540) % 360 - 180;
      views.forEach(function (v, i) {
        var on = Math.abs(((a - v[1]) + 540) % 360 - 180) < 20;
        btns[i].className = on ? 'on' : ''; btns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }
    var anim = 0;
    function turn(to) {
      var from = f.ang, diff = ((to - from) + 540) % 360 - 180, t0 = performance.now(), id = ++anim;
      (function step(now) {
        if (id !== anim) return;
        var u = Math.min(1, (now - t0) / 450), e = (1 - Math.cos(Math.PI * u)) / 2;
        f.setAngle(from + diff * e); mark();
        if (u < 1) requestAnimationFrame(step);
      })(t0);
    }
    var sx = null, sa = 0;
    svg.addEventListener('pointerdown', function (e) { sx = e.clientX; sa = f.ang; anim++; });
    svg.addEventListener('pointermove', function (e) {
      if (sx === null) return;
      f.setAngle(sa - (e.clientX - sx) * 0.9); mark();
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { svg.addEventListener(ev, function () { sx = null; }); });
    svg.classList.add('turn');
    mark();
    var wrap = document.createElement('div'); wrap.className = 'fig-wrap';
    wrap.appendChild(svg); wrap.appendChild(bar);
    if (labels.hint) { var h = document.createElement('div'); h.className = 'fig-hint'; h.textContent = labels.hint; wrap.appendChild(h); }
    return wrap;
  }

  // Zoom in on the figure: a box around every position it moves through,
  // from each of the given angles.
  function fit(d, angs) {
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    function pt(x, y) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    angs.forEach(function (ang) {
      var P = projector(d, ang);
      [0, 0.25, 0.5, 0.75, 1].forEach(function (k) {
        var J = solve(d, mix(d.a, d.b, k));
        for (var j in J) { var q = P.j(J, j); pt(q[0], q[1]); }
        var h = P.j(J, 'head'); pt(h[0] - 5, h[1] - 5); pt(h[0] + 5, h[1] + 5);
      });
      (d.props || []).forEach(function (p) {
        if (p[0] === 'r') { var bx = P.box(p[1], p[3]); pt(bx[0], p[2]); pt(bx[1], Math.min(p[2] + p[4], FLOOR)); }
        if (p[0] === 'l') { pt(P.at(p[1], p[2])[0], p[2]); pt(P.at(p[3], p[4])[0], p[4]); }
      });
    });
    if (!d.nofloor) pt(x0, FLOOR + 2);
    var W = 100, H = 90, pad = 5;
    var w = Math.max(x1 - x0 + pad * 2, 56), h = Math.max(y1 - y0 + pad * 2, 50);
    var sc = Math.max(w / W, h / H);
    w = W * sc; h = H * sc;
    var cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    var top = Math.min(cy - h / 2, (d.nofloor ? 1e9 : FLOOR + 4) - h);
    return [cx - w / 2, top, w, h].map(function (n) { return n.toFixed(1); }).join(' ');
  }

  function tick(now) {
    live = live.filter(function (f) { return f.svg.isConnected || now - f.start < 1000; });
    live.forEach(function (f) { f.render(phase(((now - f.start) % f.dur) / f.dur)); });
    if (live.length) requestAnimationFrame(tick);
  }

  // ---------- the exercises ----------
  // a = start position, b = end position. f = where the foot (ankle) goes,
  // h = where the hand goes, hs = hand relative to the shoulder.
  // hi = what you should feel working (lit up in the day's color).
  var BENCH = function (x, y, w) { return [['r', x, y, w, FLOOR - y]]; };
  var GUIDE = {
    // ----- back -----
    'Lat pulldown': {
      a: { x: 48, y: 60, t: -170, f: [68, 74], h: [51, 13] },
      b: { x: 48, y: 60, t: -168, f: [68, 74], h: [52, 36] },
      kb: 'u', props: [['r', 34, 62, 24, 4], ['r', 54, 46, 12, 4]], cable: [{ from: [51, -12], j: 'ha' }],
      load: [{ j: 'ha', k: 'bar' }], hi: ['torso'],
      setup: 'Sit with thighs snug under the pad. Grip the bar a little wider than shoulders.',
      feet: 'Flat on the floor, about hip-width apart.',
      feel: 'Sides of your back (lats), under your armpits. Not mostly in your arms.',
      tips: ['Lean back just a little and lift your chest.', 'Think “elbows down to your back pockets”.', 'Control the bar on the way up.'],
      avoid: ['Pulling the bar behind your neck.', 'Swinging your body to move heavy weight.']
    },
    'Seated row': {
      a: { x: 36, y: 64, t: 160, f: [67, 63], ft: 180, h: [64, 48] },
      b: { x: 36, y: 64, t: 180, f: [67, 63], ft: 180, h: [47, 51] },
      kb: 'u', eb: 'b', props: [['r', 16, 66, 34, 4], ['r', 70, 50, 3, 18]],
      cable: [{ from: [96, 58], j: 'ha' }], load: [{ j: 'ha', k: 'bar' }], hi: ['torso'],
      setup: 'Sit tall, knees slightly bent, chest up. Arms straight to start.',
      feet: 'On the foot plate, knees soft (not locked).',
      feel: 'Middle of your back, between your shoulder blades.',
      tips: ['Pull the handle to your belly button.', 'Squeeze your shoulder blades together and pause.', 'Let your arms reach forward at the start for a full stretch.'],
      avoid: ['Rocking far back to yank the weight.', 'Shrugging your shoulders up to your ears.']
    },
    'Single-arm dumbbell row': {
      a: { x: 36, y: 42, t: 95, f: [42, 74], th2: 0, sh2: -90, ft2: -90, h2: [62, 60], h: [60, 63] },
      b: { x: 36, y: 42, t: 95, f: [42, 74], th2: 0, sh2: -90, ft2: -90, h2: [62, 60], h: [47, 46] },
      eb: 'u', eb2: 'b', props: [['r', 12, 60.5, 56, 4], ['l', 18, 64, 18, FLOOR], ['l', 62, 64, 62, FLOOR]],
      load: [{ j: 'ha', k: 'db' }], hi: ['torso'],
      setup: 'One knee and the same hand on a bench. Back flat, like a table.',
      feet: 'Standing foot flat on the floor, slightly out to the side, knee soft.',
      feel: 'Your back on the working side, near the shoulder blade.',
      tips: ['Pull the dumbbell toward your hip, not your chest.', 'Keep your elbow close to your body.', 'Lower it all the way for a stretch.'],
      avoid: ['Twisting your body open to lift it.', 'Rounding your back.']
    },
    'Face pull': {
      a: { x: 40, y: 41, t: 180, f: [42, 74], f2: [38, 74], h: [62, 13] },
      b: { x: 40, y: 41, t: 180, f: [42, 74], f2: [38, 74], h: [47, 9] },
      eb: 'u', props: [['r', 92, -10, 5, 85.5]], cable: [{ from: [92, 9], j: 'ha' }],
      load: [{ j: 'ha', k: 'bar' }], hi: ['sho'],
      setup: 'Set the cable at face height with the rope. Hold the rope with thumbs pointing back.',
      feet: 'Hip-width or one foot slightly forward for balance.',
      feel: 'Back of your shoulders and upper back.',
      tips: ['Pull the rope toward your eyes and pull the ends apart.', 'Keep elbows high, level with your shoulders.', 'Light weight is fine. Go slow.'],
      avoid: ['Leaning back to pull heavy weight.', 'Letting elbows drop down.']
    },
    'Assisted pull-up': {
      a: { x: 49, y: 48, t: 180, th: 0, sh: -90, ft: -90, h: [51, 1.5] },
      b: { x: 48, y: 31, t: 180, th: 0, sh: -90, ft: -90, h: [51, 1.5] },
      eb: 'f', nofloor: true, props: [['l', 30, 0, 72, 0]],
      load: [{ j: 'kn', k: 'pad', dy: 3 }], hi: ['torso'],
      setup: 'Kneel on the pad (or stand on it). More assist weight = easier.',
      feet: 'Knees on the pad, ankles crossed or together.',
      feel: 'Sides of your back (lats) and arms.',
      tips: ['Start from straight arms.', 'Pull your chest toward the bar.', 'Lower slowly, 2–3 seconds.'],
      avoid: ['Kicking or swinging.', 'Only going halfway down.']
    },
    'Back extension': {
      a: { x: 50, y: 44, t: -135, th: 45, sh: 45, ft: -45, hs: [3, 7] },
      b: { x: 50, y: 44, t: -12, th: 45, sh: 45, ft: -45, hs: [4, -6] },
      eb: 'f', props: [['l', 44, 42, 52, 50], ['l', 48, 48, 40, FLOOR], ['l', 70, 72, 78, 64], ['l', 75, 67, 80, FLOOR]],
      hi: ['hip', 'torso'],
      setup: 'Set the pad just below your hip bones so you can bend at the hips. Arms crossed on your chest.',
      feet: 'Flat on the foot plate, heels under the roller.',
      feel: 'Glutes and lower back. Squeeze your glutes to come up.',
      tips: ['Bend at the hips, not by rounding your back.', 'Come up to a straight line, no higher.', 'Hold a plate to your chest when it gets easy.'],
      avoid: ['Arching way past straight at the top.', 'Swinging fast.']
    },
    // ----- glutes -----
    'Hip thrust': {
      a: { x: 47, y: 71, t: -135, hd: -150, f: [66, 74], h: [47, 65] },
      b: { x: 54, y: 54, t: -90, hd: -120, f: [66, 74], h: [54, 48] },
      kb: 'u', eb: 'u', props: BENCH(8, 57, 22), load: [{ j: 'hip', k: 'plate', dy: -6 }], hi: ['hip'],
      setup: 'Upper back (just under shoulder blades) on a bench. Bar or plate across your hip crease, use a pad.',
      feet: 'Flat, hip-width. At the top your shins should be straight up and down.',
      feel: 'Glutes. If you feel it in your thighs, move feet further out. Hamstrings? Bring them closer.',
      tips: ['Push through your heels.', 'Chin tucked, look forward, not at the ceiling.', 'Squeeze hard and pause 1–2 seconds at the top.'],
      avoid: ['Arching your lower back at the top.', 'Bouncing off the bottom.']
    },
    'Glute bridge': {
      a: { x: 48, y: 72, t: -90, hd: -90, f: [62, 74], h: [42, 74] },
      b: { x: 46, y: 62, t: -66, hd: -80, f: [62, 74], h: [42, 74] },
      kb: 'u', load: [{ j: 'hip', k: 'plate', dy: -6 }], hi: ['hip'],
      setup: 'Lie on your back, knees bent. Weight across your hips (optional).',
      feet: 'Flat, hip-width, close enough to touch your heels with your fingertips.',
      feel: 'Glutes.',
      tips: ['Push through your heels and lift hips until shoulders, hips, knees line up.', 'Squeeze at the top for 1–2 seconds.', 'Keep ribs down.'],
      avoid: ['Pushing through your toes.', 'Over-arching your back at the top.']
    },
    'Romanian deadlift': {
      a: { x: 50, y: 41, t: 180, f: [50, 74], ua: 0, fa: 0 },
      b: { x: 44.4, y: 44.6, t: 115, f: [50, 74], ua: -25, fa: -15 },
      load: [{ j: 'ha', k: 'plate' }], hi: ['th', 'hip'],
      setup: 'Stand tall holding the bar or dumbbells in front of your thighs.',
      feet: 'Hip-width, toes forward.',
      feel: 'Back of your thighs (hamstrings) stretching, then glutes as you stand.',
      tips: ['Push your hips back like closing a car door with your butt.', 'Knees slightly bent and stay there.', 'Keep the weight close, sliding down your legs.', 'Go down until you feel a good stretch, usually mid-shin.'],
      avoid: ['Rounding your back.', 'Turning it into a squat by bending the knees a lot.']
    },
    'Bulgarian split squat': {
      a: { x: 48, y: 44, t: 172, f: [58, 74], f2: [24, 59], ft2: -95, ua: 0, fa: 0 },
      b: { x: 44, y: 58, t: 158, f: [58, 74], f2: [24, 59], ft2: -95, ua: 0, fa: 0 },
      kb2: 'd', props: BENCH(6, 61, 22), load: [{ j: 'ha', k: 'db' }], hi: ['hip', 'th'],
      setup: 'Back foot laces-down on a bench behind you. Dumbbells at your sides (optional).',
      feet: 'Front foot far enough forward that the knee stays roughly over your foot at the bottom.',
      feel: 'Glute and thigh of the front leg.',
      tips: ['Lean your chest forward a little for more glutes.', 'Go straight down, not forward.', 'Push through the front heel to stand.'],
      avoid: ['Pushing off the back leg.', 'Front heel lifting off the floor.']
    },
    'Cable kickback': {
      a: { x: 45, y: 42, t: 150, f: [47, 72], f2: [47, 74], h: [76, 34] },
      b: { x: 45, y: 42, t: 150, f: [20, 60], ft: 0, f2: [47, 74], h: [76, 34] },
      kb: 'd', props: [['r', 80, -10, 6, 85.5]], cable: [{ from: [80, 73], j: 'an' }],
      load: [{ j: 'an', k: 'pad' }], hi: ['hip'],
      setup: 'Ankle strap on, face the machine, hold it with both hands. Lean forward slightly.',
      feet: 'Standing leg slightly bent. Working leg starts next to it.',
      feel: 'Glute of the kicking leg.',
      tips: ['Kick back and slightly up, squeeze at the top.', 'Keep your hips square to the machine.', 'Slow on the way back.'],
      avoid: ['Arching your lower back to kick higher.', 'Swinging with momentum.']
    },
    'Step-up': {
      a: { x: 46, y: 45, t: 165, f: [62, 60.5], f2: [40, 74], ua: 0, fa: 0 },
      b: { x: 60, y: 27.5, t: 180, f: [62, 60.5], f2: [56, 52], ua: 0, fa: 0 },
      props: [['r', 52, 62, 28, 13.5]], load: [{ j: 'ha', k: 'db' }], hi: ['hip', 'th'],
      setup: 'Box or bench about knee height. Dumbbells at your sides (optional).',
      feet: 'Whole foot on the box, not just your toes.',
      feel: 'Glute and thigh of the leg on the box.',
      tips: ['Drive through the heel on the box.', 'Lean forward a little.', 'Step down slowly.'],
      avoid: ['Pushing off the floor with the back foot.', 'Knee caving inward.']
    },
    // ----- side glutes -----
    'Hip abduction machine': {
      a: { x: 50, y: 50, t: 180, f: [56, 74], f2: [44, 74], h: [62, 52], h2: [38, 52] },
      b: { x: 50, y: 50, t: 180, f: [68, 72], f2: [32, 72], h: [62, 52], h2: [38, 52] },
      front: true, kb: 'f', kb2: 'b', eb: 'f', eb2: 'b', props: [['r', 38, 16, 24, 36], ['r', 32, 52, 36, 4]],
      load: [{ j: 'kn', k: 'pad' }, { j: 'kn2', k: 'pad' }], hi: ['hp1', 'hp2'],
      setup: 'Sit with pads on the outside of your knees. Lean your chest forward a little to hit the upper/side glutes more.',
      feet: 'On the foot rests.',
      feel: 'Sides of your hips and upper glutes.',
      tips: ['Push out, pause 1 second, come back slowly.', 'Sit tall or lean forward, but stay still.', 'Higher reps (12–20) work well.'],
      avoid: ['Letting the weights slam.', 'Rocking your body.']
    },
    'Cable hip abduction': {
      a: { x: 50, y: 41, t: 180, f: [55, 74], f2: [46, 74], h: [58, 40], h2: [20, 20] },
      b: { x: 50, y: 41, t: 180, f: [70, 70], f2: [46, 74], h: [58, 40], h2: [20, 20] },
      front: true, kb: 'f', kb2: 'b', eb: 'f', eb2: 'b', props: [['r', 12, -10, 6, 85.5]],
      cable: [{ from: [16, 74], j: 'an' }], load: [{ j: 'an', k: 'pad' }], hi: ['hp1'],
      setup: 'Ankle strap on the outside leg. Stand side-on to the machine, holding it.',
      feet: 'Standing leg slightly bent. Toes of the working leg point forward.',
      feel: 'Side of the hip on the working leg.',
      tips: ['Lift the leg out to the side, not forward.', 'Small, slow lifts. Pause at the top.', 'Stand tall.'],
      avoid: ['Leaning your body away to lift higher.', 'Turning your toes up to the ceiling.']
    },
    'Banded lateral walk': {
      a: { x: 50, y: 45, t: 180, f: [57, 74], f2: [43, 74], hs: [3, 12], hs2: [-3, 12] },
      b: { x: 54, y: 45, t: 180, f: [66, 74], f2: [44, 74], hs: [3, 12], hs2: [-3, 12] },
      front: true, kb: 'f', kb2: 'b', eb: 'f', eb2: 'b', band: ['kn', 'kn2'], hi: ['hp1', 'hp2'],
      setup: 'Band just above your knees (harder: around ankles). Half-squat, chest up.',
      feet: 'Hip-width, toes forward. Keep tension on the band the whole time.',
      feel: 'Sides of your hips.',
      tips: ['Take small steps sideways, 10–15 each way.', 'Stay low, don’t bob up and down.', 'Push knees out against the band.'],
      avoid: ['Feet coming all the way together.', 'Knees caving in.']
    },
    'Side-lying leg raise': {
      a: { x: 56, y: 66, t: -90, hd: -110, f: [88, 68], ft: 0, f2: [88, 70], ft2: 0, h: [44, 74], ua2: -60, fa2: 180 },
      b: { x: 56, y: 66, t: -90, hd: -110, f: [84, 49], ft: 0, f2: [88, 70], ft2: 0, h: [44, 74], ua2: -60, fa2: 180 },
      eb: 'u', hi: ['hip'],
      setup: 'Lie on your side, head on your arm, legs straight and stacked.',
      feet: 'Top foot: toes pointing slightly down.',
      feel: 'Side of the top hip.',
      tips: ['Lift slowly to about 30–45°, pause, lower slowly.', 'Lead with your heel.', 'Add an ankle weight or band when easy.'],
      avoid: ['Rolling your hips backward.', 'Swinging the leg fast.']
    },
    'Clamshell': {
      a: { x: 52, y: 66, t: -90, hd: -110, th: 95, f: [54, 68], th2: 80, f2: [54, 71], h: [40, 74], ua2: -60, fa2: 180 },
      b: { x: 52, y: 66, t: -90, hd: -110, th: 140, f: [54, 68], th2: 80, f2: [54, 71], h: [40, 74], ua2: -60, fa2: 180 },
      eb: 'u', band: ['kn', 'kn2'], hi: ['hip'],
      setup: 'Lie on your side, knees bent about 45°, band above your knees.',
      feet: 'Feet stay together the whole time.',
      feel: 'Side and back of the top hip.',
      tips: ['Open the top knee like a clam, pause, close slowly.', 'Keep hips stacked on top of each other.', 'Go for 15–20 reps.'],
      avoid: ['Rolling your top hip back to open wider.', 'Feet separating.']
    },
    'Curtsy lunge': {
      a: { x: 50, y: 41, t: 180, f: [54, 74], f2: [46, 74], hs: [2, 10], hs2: [-2, 10] },
      b: { x: 50, y: 53, t: 180, f: [54, 74], f2: [62, 71], hs: [2, 10], hs2: [-2, 10] },
      front: true, kb: 'f', kb2: 'd', eb: 'd', eb2: 'd', hi: ['hp1', 'hp2'],
      setup: 'Stand tall, hands together at your chest or dumbbells at your sides.',
      feet: 'Step one foot back and across behind the other, like a curtsy.',
      feel: 'Glutes, especially the side of the front hip.',
      tips: ['Keep most of your weight on the front leg.', 'Chest up, hips facing forward.', 'Push through the front heel to stand.'],
      avoid: ['Twisting your hips.', 'Front knee caving in.']
    },
    // ----- shoulders -----
    'Shoulder press': {
      a: { x: 50, y: 52, t: 180, f: [62, 74], f2: [38, 74], h: [62, 21], h2: [38, 21] },
      b: { x: 50, y: 52, t: 180, f: [62, 74], f2: [38, 74], h: [56, 5], h2: [44, 5] },
      front: true, kb: 'f', kb2: 'b', eb: 'f', eb2: 'b', props: [['r', 40, 4, 20, 50], ['r', 32, 54, 36, 4]],
      load: [{ j: 'ha', k: 'db' }, { j: 'ha2', k: 'db' }], hi: ['s1', 's2'],
      setup: 'Sit on a bench with back support. Dumbbells at shoulder height, palms forward.',
      feet: 'Flat on the floor, wider than hips for balance.',
      feel: 'Front and sides of your shoulders.',
      tips: ['Press up and slightly in, don’t clank them.', 'Elbows a little forward, not flared straight out.', 'Lower to about chin height.'],
      avoid: ['Arching your back off the pad.', 'Going heavier than you can control.']
    },
    'Lateral raise': {
      a: { x: 50, y: 41, t: 180, f: [54, 74], f2: [46, 74], h: [59.5, 39.5], h2: [40.5, 39.5] },
      b: { x: 50, y: 41, t: 180, f: [54, 74], f2: [46, 74], h: [79.5, 18.5], h2: [20.5, 18.5] },
      front: true, kb: 'f', kb2: 'b', eb: 'f', eb2: 'b',
      load: [{ j: 'ha', k: 'db' }, { j: 'ha2', k: 'db' }], hi: ['s1', 's2'],
      setup: 'Stand tall, light dumbbells at your sides.',
      feet: 'Hip-width, knees soft.',
      feel: 'Sides of your shoulders.',
      tips: ['Lift out to the sides to shoulder height, no higher.', 'Slight bend in the elbows.', 'Think “pushing the weights out” more than up.'],
      avoid: ['Shrugging your shoulders up.', 'Swinging. Use lighter weight.']
    },
    'Rear delt fly': {
      a: { x: 50, y: 42, t: 180, tl: 0.45, f: [55, 74], f2: [45, 74], h: [58, 54], h2: [42, 54] },
      b: { x: 50, y: 42, t: 180, tl: 0.45, f: [55, 74], f2: [45, 74], h: [79.5, 32], h2: [20.5, 32] },
      front: true, kb: 'f', kb2: 'b', eb: 'f', eb2: 'b',
      load: [{ j: 'ha', k: 'db' }, { j: 'ha2', k: 'db' }], hi: ['s1', 's2'],
      setup: 'Bend forward at the hips, back flat (seen from the front here). Or use the reverse fly machine.',
      feet: 'Hip-width, knees bent a little.',
      feel: 'Back of your shoulders.',
      tips: ['Open your arms out wide like wings.', 'Lead with your elbows, slight bend.', 'Light weight, slow.'],
      avoid: ['Squeezing shoulder blades so hard your back does the work.', 'Lifting your chest up as you go.']
    },
    // ----- arms -----
    'Bicep curl': {
      a: { x: 50, y: 41, t: 180, f: [50, 74], ua: 8, fa: 4 },
      b: { x: 50, y: 41, t: 180, f: [50, 74], ua: 12, fa: 150 },
      load: [{ j: 'ha', k: 'db' }], hi: ['ua'],
      setup: 'Stand tall, dumbbells at your sides, palms forward.',
      feet: 'Hip-width.',
      feel: 'Front of your upper arm.',
      tips: ['Elbows stay pinned at your sides.', 'Squeeze at the top, lower slowly.', 'Straighten fully at the bottom.'],
      avoid: ['Swinging your body.', 'Elbows drifting forward.']
    },
    'Tricep pushdown': {
      a: { x: 46, y: 41, t: 172, f: [48, 74], ua: 8, fa: 120 },
      b: { x: 46, y: 41, t: 172, f: [48, 74], ua: 8, fa: 8 },
      props: [['r', 80, -10, 5, 85.5]], cable: [{ from: [80, -8], j: 'ha' }],
      load: [{ j: 'ha', k: 'bar' }], hi: ['ua'],
      setup: 'Face the cable, rope or bar at the top. Lean forward a tiny bit.',
      feet: 'Hip-width or one foot slightly back.',
      feel: 'Back of your upper arm.',
      tips: ['Elbows tucked at your sides, only your forearms move.', 'Straighten all the way and squeeze.', 'With a rope, pull the ends apart at the bottom.'],
      avoid: ['Elbows flaring out or moving forward.', 'Leaning over the weight.']
    },
    'Overhead tricep extension': {
      a: { x: 50, y: 41, t: 180, f: [50, 74], ua: 162, fa: -35 },
      b: { x: 50, y: 41, t: 180, f: [50, 74], ua: 162, fa: 172 },
      load: [{ j: 'ha', k: 'db' }], hi: ['ua'],
      setup: 'Hold one dumbbell with both hands overhead. Standing or seated.',
      feet: 'Hip-width, core tight.',
      feel: 'Back of your upper arm, with a stretch at the bottom.',
      tips: ['Elbows point up and stay close to your head.', 'Lower behind your head slowly.', 'Straighten fully at the top.'],
      avoid: ['Elbows flaring wide.', 'Arching your lower back.']
    },
    // ----- legs -----
    'Squat': {
      a: { x: 50, y: 41, t: 180, f: [50, 74], hs: [6, 6] },
      b: { x: 40, y: 56.5, t: 145, f: [50, 74], hs: [6, 6] },
      load: [{ j: 'ha', k: 'db' }], hi: ['th', 'hip'],
      setup: 'Hold a dumbbell at your chest (goblet) or a bar on your upper back.',
      feet: 'Shoulder-width, toes turned out a little.',
      feel: 'Thighs and glutes.',
      tips: ['Sit back and down, like into a chair.', 'Knees follow your toes.', 'Chest up, go as low as you can with a flat back.'],
      avoid: ['Heels lifting.', 'Knees caving in.']
    },
    'Leg press': {
      a: { x: 40, y: 60, t: -135, f: [58.6, 47.1], ft: -145, h: [45, 64] },
      b: { x: 40, y: 60, t: -135, f: [66.5, 41.5], ft: -145, h: [45, 64] },
      kb: 'u', props: [['l', 42, 64, 22, 44], ['l', 40, 65, 52, 65]],
      load: [{ j: 'an', k: 'sled', a: -145 }], hi: ['hip', 'th'],
      setup: 'Back and hips flat against the pad. Hold the handles.',
      feet: 'Hip-width in the middle of the plate. Higher on the plate = more glutes.',
      feel: 'Thighs and glutes.',
      tips: ['Lower until knees are about 90°.', 'Push through your whole foot, heels down.', 'Stop just before your knees lock.'],
      avoid: ['Locking your knees at the top.', 'Hips lifting off the seat at the bottom.']
    },
    'Leg curl': {
      a: { x: 40, y: 52, t: 90, hd: 90, th: -90, sh: -88, ft: 0, h: [74, 62] },
      b: { x: 40, y: 52, t: 90, hd: 90, th: -90, sh: 160, ft: -100, h: [74, 62] },
      eb: 'u', props: [['r', 12, 55, 64, 4], ['l', 20, 59, 20, FLOOR], ['l', 68, 59, 68, FLOOR]],
      load: [{ j: 'an', k: 'pad', dy: -3 }], hi: ['th'],
      setup: 'Lie face down (or sit), pad just above your heels, knees just off the bench edge.',
      feet: 'Toes pulled up toward your shins.',
      feel: 'Back of your thighs (hamstrings).',
      tips: ['Curl your heels toward your butt.', 'Squeeze, then lower slowly (2–3 seconds).', 'Keep your hips pressed down.'],
      avoid: ['Hips lifting up.', 'Letting the weight drop.']
    },
    'Calf raise': {
      a: { x: 50.4, y: 35, t: 180, f: [50.4, 68], ft: 110, ua: 0, fa: 0 },
      b: { x: 51.8, y: 28.8, t: 180, f: [51.8, 61.8], ft: 45, ua: 0, fa: 0 },
      props: [['r', 53, 67.5, 30, 8]], load: [{ j: 'ha', k: 'db' }], hi: ['shin'],
      setup: 'Balls of your feet on a step edge, heels hanging off. Hold something for balance.',
      feet: 'Hip-width, toes forward.',
      feel: 'Calves.',
      tips: ['Lower heels for a deep stretch.', 'Rise up as high as you can and pause.', 'Slow and controlled.'],
      avoid: ['Bouncing.', 'Bending your knees to help.']
    },
    // ----- core -----
    'Plank': {
      a: { x: 50, y: 62, t: 96, hd: 96, f: [18, 72], ft: 0, ua: 0, fa: 90 },
      b: { x: 50, y: 61, t: 96, hd: 96, f: [18, 72], ft: 0, ua: 0, fa: 90 },
      dur: 3.5, hi: ['torso'],
      setup: 'Forearms on the floor, elbows under shoulders. Body in a straight line.',
      feet: 'On your toes, hip-width (wider is easier).',
      feel: 'Your whole stomach, tight like bracing for a poke.',
      tips: ['Squeeze your glutes.', 'Look at the floor, neck long.', 'Log seconds as reps (weight 0).'],
      avoid: ['Hips sagging down.', 'Butt up high.']
    },
    'Side plank': {
      a: { x: 48, y: 62, t: 95, hd: 95, f: [16, 72], ft: 0, ua2: 0, fa2: 90, ua: 180, fa: 180 },
      b: { x: 48, y: 57, t: 83, hd: 83, f: [16, 72], ft: 0, ua2: 0, fa2: 90, ua: 180, fa: 180 },
      dur: 3.2, hi: ['torso'],
      setup: 'On your side, elbow under your shoulder, body in a straight line.',
      feet: 'Stacked on top of each other (easier: top foot in front).',
      feel: 'Side of your waist (obliques).',
      tips: ['Lift your hips up high and hold.', 'Keep your body straight, not bent forward.', 'Do both sides. Log seconds as reps.'],
      avoid: ['Hips dropping.', 'Shoulder shrugged up to your ear.']
    },
    'Dead bug': {
      a: { x: 56, y: 72, t: -90, hd: -90, th: 180, sh: 90, ft: 180, ua: 180, fa: 180, th2: 180, sh2: 90, ft2: 180, ua2: 180, fa2: 180 },
      b: { x: 56, y: 72, t: -90, hd: -90, th: 95, sh: 95, ft: 180, ua: -100, fa: -100, th2: 180, sh2: 90, ft2: 180, ua2: 180, fa2: 180 },
      hi: ['torso'],
      setup: 'Lie on your back, arms straight up, knees bent 90° above your hips.',
      feet: 'Off the floor. Lower one heel toward the floor at a time.',
      feel: 'Deep in your stomach, lower abs.',
      tips: ['Press your lower back into the floor the whole time.', 'Opposite arm and leg go out together, slowly.', 'Breathe out as you reach.'],
      avoid: ['Lower back arching off the floor.', 'Rushing.']
    },
    'Bird dog': {
      a: { x: 36, y: 56, t: 75, th: 0, sh: -90, ft: -90, ua: 0, fa: 0, th2: 0, sh2: -90, ft2: -90, h2: [60, 73] },
      b: { x: 36, y: 56, t: 75, th: -86, sh: -86, ft: 0, ua: 98, fa: 98, th2: 0, sh2: -90, ft2: -90, h2: [60, 73] },
      eb2: 'b', hi: ['torso'],
      setup: 'On hands and knees. Hands under shoulders, knees under hips.',
      feet: 'Toes on the floor. Reach one leg straight back.',
      feel: 'Stomach and lower back working to keep you still.',
      tips: ['Reach the opposite arm and leg out long, pause 2 seconds.', 'Keep your back flat, like balancing a cup on it.', 'Switch sides each rep.'],
      avoid: ['Twisting your hips.', 'Lifting the leg too high and arching.']
    },
    'Cable crunch': {
      a: { x: 40, y: 56, t: 170, th: 0, sh: -90, ft: -90, hs: [3, -5] },
      b: { x: 40, y: 56, t: 70, th: 0, sh: -90, ft: -90, hs: [7, 1] },
      props: [['r', 76, -10, 5, 85.5]], cable: [{ from: [76, -8], j: 'ha' }],
      load: [{ j: 'ha', k: 'bar' }], hi: ['torso'],
      setup: 'Kneel facing the cable, rope held by the sides of your head.',
      feet: 'Knees hip-width, toes tucked or flat behind you.',
      feel: 'Your stomach crunching, like rolling up.',
      tips: ['Curl your ribs toward your hips, rounding your back.', 'Hips stay still. Only your upper body bends.', 'Pause at the bottom, come up slowly.'],
      avoid: ['Sitting back with your hips to pull the weight.', 'Pulling with your arms.']
    },
    'Hanging knee raise': {
      a: { x: 50, y: 42, t: 180, th: 0, sh: 0, ft: 30, h: [50, -3] },
      b: { x: 50, y: 42, t: 180, th: 95, sh: 5, ft: 60, h: [50, -3] },
      nofloor: true, props: [['l', 30, -3, 70, -3]], hi: ['torso'],
      setup: 'Hang from a bar or use the captain’s chair (back on the pad, forearms on the rests).',
      feet: 'Together, hanging below you.',
      feel: 'Lower stomach.',
      tips: ['Lift your knees up to hip height or higher.', 'Tilt your hips up a bit at the top.', 'Lower slowly. No swinging.'],
      avoid: ['Swinging to get the legs up.', 'Dropping your legs fast.']
    },
    'Reverse crunch': {
      a: { x: 56, y: 72, t: -90, hd: -90, th: 165, sh: 90, ft: 180, ua: 90, fa: 90 },
      b: { x: 52, y: 67, t: -101, hd: -95, th: -155, sh: 100, ft: 180, ua: 90, fa: 90 },
      hi: ['torso'],
      setup: 'Lie on your back, knees bent 90° in the air, arms flat by your sides.',
      feet: 'Off the floor, knees together.',
      feel: 'Lower stomach.',
      tips: ['Curl your hips up off the floor toward your chest.', 'Lower slowly until your hips touch down.', 'Breathe out as you curl.'],
      avoid: ['Swinging your legs.', 'Pushing with your hands.']
    }
  };

  // Same movement drawing as another exercise, with its own tips.
  function like(src, o) { var c = {}, k; for (k in GUIDE[src]) c[k] = GUIDE[src][k]; for (k in o) c[k] = o[k]; return c; }
  var MORE = {
    // ----- upper back -----
    'Shrug': {
      a: { x: 50, y: 41, t: 180, f: [54, 74], f2: [46, 74], ua: 0, fa: 0, ua2: 0, fa2: 0 },
      b: { x: 50, y: 41, t: 180, tl: 1.12, f: [54, 74], f2: [46, 74], ua: 0, fa: 0, ua2: 0, fa2: 0 },
      front: true, kb: 'f', kb2: 'b', load: [{ j: 'ha', k: 'db' }, { j: 'ha2', k: 'db' }], hi: ['shoulders'],
      setup: 'Stand tall with a dumbbell in each hand at your sides.',
      feet: 'Hip-width, knees soft.',
      feel: 'Top of your shoulders, up toward your neck (traps).',
      tips: ['Lift your shoulders straight up toward your ears.', 'Pause and squeeze for 1–2 seconds at the top.', 'Lower slowly all the way down.'],
      avoid: ['Rolling your shoulders in circles.', 'Bending your elbows to help.']
    },
    'Chest-supported row': {
      a: { x: 40, y: 46, t: 135, f: [27, 74], hs: [1, 22] },
      b: { x: 40, y: 46, t: 135, f: [27, 74], hs: [-9, 12] },
      kb: 'f', eb: 'u', props: [['l', 39, 51, 60, 30], ['l', 46, 45, 46, FLOOR]],
      load: [{ j: 'ha', k: 'db' }], hi: ['torso'],
      setup: 'Lie chest-down on an incline bench (about 30–45°), a dumbbell in each hand hanging down.',
      feet: 'Toes or flat feet on the floor behind you.',
      feel: 'Middle of your back, between your shoulder blades.',
      tips: ['Pull your elbows up and back.', 'Squeeze your shoulder blades together at the top.', 'Chest stays on the pad, so your lower back can relax.'],
      avoid: ['Lifting your chest off the pad.', 'Shrugging up to your ears.']
    },
    'Band pull-apart': {
      a: { x: 50, y: 41, t: 180, f: [54, 74], f2: [46, 74], h: [56, 19], h2: [44, 19] },
      b: { x: 50, y: 41, t: 180, f: [54, 74], f2: [46, 74], h: [80, 18], h2: [20, 18] },
      front: true, kb: 'f', kb2: 'b', eb: 'u', eb2: 'u', band: ['ha', 'ha2'], hi: ['shoulders'],
      setup: 'Hold a light band in front of you at shoulder height, arms straight.',
      feet: 'Hip-width.',
      feel: 'Back of your shoulders and upper back.',
      tips: ['Pull the band apart until it touches your chest.', 'Squeeze your shoulder blades together.', 'Go slow on the way back. High reps (15–20) work well.'],
      avoid: ['Shrugging your shoulders up.', 'Arching your lower back.']
    },
    // ----- lats -----
    'Straight-arm pulldown': {
      a: { x: 46, y: 41, t: 165, f: [48, 74], ua: 150, fa: 145 },
      b: { x: 46, y: 41, t: 165, f: [48, 74], ua: 8, fa: 8 },
      props: [['r', 82, -10, 5, 85.5]], cable: [{ from: [82, -8], j: 'ha' }],
      load: [{ j: 'ha', k: 'bar' }], hi: ['torso'],
      setup: 'Face a high cable with a bar or rope. Step back and hinge forward a little.',
      feet: 'Hip-width, knees soft.',
      feel: 'Sides of your back (lats), under your armpits.',
      tips: ['Keep your arms almost straight the whole time.', 'Sweep the bar down to your thighs.', 'Let your arms rise slowly for a stretch.'],
      avoid: ['Bending your elbows into a pushdown.', 'Rocking your body.']
    },
    // ----- lower back -----
    'Superman': {
      a: { x: 50, y: 72, t: 90, hd: 90, th: -90, sh: -90, ft: 0, ua: 90, fa: 90 },
      b: { x: 50, y: 72, t: 98, hd: 104, th: -97, sh: -98, ft: 0, ua: 103, fa: 103 },
      hi: ['torso', 'hip'],
      setup: 'Lie face down, arms reaching straight past your head.',
      feet: 'Legs straight, toes pointed back.',
      feel: 'Lower back and glutes.',
      tips: ['Lift arms, chest and legs a few inches together.', 'Hold 2–3 seconds, then lower slowly.', 'Look at the floor to keep your neck long.'],
      avoid: ['Cranking your head up.', 'Jerking up fast.']
    },
    // ----- legs -----
    'Leg extension': {
      a: { x: 40, y: 56, t: 175, th: 90, sh: 8, ft: 95, h: [42, 60] },
      b: { x: 40, y: 56, t: 175, th: 88, sh: 84, ft: 172, h: [42, 60] },
      eb: 'b', props: [['r', 26, 58, 30, 4], ['r', 26, 30, 4, 30], ['l', 36, 62, 36, FLOOR]],
      load: [{ j: 'an', k: 'pad' }], hi: ['th'],
      setup: 'Sit back in the seat. Pad on the front of your ankles, knees lined up with the machine’s pivot.',
      feet: 'Toes pointing up.',
      feel: 'Front of your thighs (quads).',
      tips: ['Straighten your legs fully and squeeze for 1 second.', 'Lower slowly, 2–3 seconds.', 'Hold the handles to keep your hips down.'],
      avoid: ['Kicking the weight up fast.', 'Hips lifting off the seat.']
    },
    'Lunge': {
      a: { x: 50, y: 41, t: 180, f: [52, 74], f2: [48, 74], ua: 0, fa: 0 },
      b: { x: 46, y: 56, t: 176, f: [63, 74], f2: [27, 70], ft2: 55, ua: 0, fa: 0 },
      kb2: 'd', load: [{ j: 'ha', k: 'db' }], hi: ['th', 'hip'],
      setup: 'Stand tall, dumbbells at your sides (optional).',
      feet: 'Hip-width. Take a big step so both knees bend to about 90°.',
      feel: 'Front of the thigh and glute of the front leg.',
      tips: ['Drop the back knee straight down toward the floor.', 'Front knee follows your toes.', 'Push through the front heel to come back up.'],
      avoid: ['Front heel lifting.', 'Leaning way forward.']
    },
    'Good morning': {
      a: { x: 50, y: 41, t: 180, f: [50, 74], hs: [-4, 2] },
      b: { x: 43, y: 43, t: 100, f: [50, 74], hs: [-4, 2] },
      eb: 'd', load: [{ j: 'sho', k: 'bar' }], hi: ['th', 'hip'],
      setup: 'Bar on your upper back like a squat (or hold a plate to your chest). Start light.',
      feet: 'Hip-width, knees soft.',
      feel: 'Back of your thighs (hamstrings) stretching, then glutes.',
      tips: ['Push your hips back and bow forward with a flat back.', 'Go down until you feel a strong stretch.', 'Squeeze your glutes to stand up.'],
      avoid: ['Rounding your back.', 'Going heavy before the move feels easy.']
    },
    'Single-leg Romanian deadlift': {
      a: { x: 50, y: 41, t: 180, f: [50, 74], th2: -8, sh2: -30, ft2: 60, ua: 0, fa: 0 },
      b: { x: 46, y: 43, t: 95, f: [50, 74], th2: -86, sh2: -86, ft2: 0, ua: 0, fa: 0 },
      load: [{ j: 'ha', k: 'db' }], hi: ['th', 'hip'],
      setup: 'Stand on one leg, a dumbbell in the opposite hand. Hold something for balance if you need to.',
      feet: 'Standing foot flat, knee slightly bent.',
      feel: 'Back of the thigh and glute of the standing leg.',
      tips: ['Tip forward from the hips as the back leg lifts behind you.', 'Keep your hips square to the floor.', 'Stand up by squeezing the glute.'],
      avoid: ['Rounding your back.', 'Opening your hip toward the ceiling.']
    },
    'Seated calf raise': {
      a: { x: 40, y: 52, t: 180, f: [57, 71], ft: 115, h: [56, 50] },
      b: { x: 40, y: 52, t: 180, f: [57, 64.5], ft: 50, h: [56, 50] },
      kb: 'u', eb: 'd', props: [['r', 26, 54, 20, 4], ['l', 36, 58, 36, FLOOR], ['r', 58, 70, 12, 5.5]],
      load: [{ j: 'kn', k: 'pad', dy: -3 }], hi: ['shin'],
      setup: 'Sit with the pad on top of your thighs, just above the knees. Balls of your feet on the step.',
      feet: 'Hip-width, heels hanging off.',
      feel: 'Lower calves, near the ankle.',
      tips: ['Let your heels drop for a deep stretch.', 'Push up as high as you can and pause.', 'Higher reps (12–20) work well.'],
      avoid: ['Bouncing.', 'Short half reps.']
    },
    'Single-leg calf raise': {
      a: { x: 50.4, y: 35, t: 180, f: [50.4, 68], ft: 110, th2: 8, sh2: -70, ft2: 20, h: [64, 30] },
      b: { x: 51.8, y: 28.8, t: 180, f: [51.8, 61.8], ft: 45, th2: 8, sh2: -70, ft2: 20, h: [64, 26] },
      eb: 'd', props: [['r', 53, 67.5, 30, 8], ['r', 66, -10, 4, 85.5]], hi: ['shin'],
      setup: 'Ball of one foot on a step edge, other foot tucked behind. Hold a wall or rail.',
      feet: 'Heel hanging off, toes forward.',
      feel: 'Calf of the standing leg.',
      tips: ['Drop the heel for a full stretch.', 'Rise as high as you can and pause.', 'Hold a dumbbell when both sides get easy.'],
      avoid: ['Bending your knee to help.', 'Pulling yourself up with your hand.']
    },
    'Hip adduction machine': {
      a: { x: 50, y: 50, t: 180, f: [68, 72], f2: [32, 72], h: [62, 52], h2: [38, 52] },
      b: { x: 50, y: 50, t: 180, f: [56, 74], f2: [44, 74], h: [62, 52], h2: [38, 52] },
      front: true, kb: 'f', kb2: 'b', eb: 'f', eb2: 'b', props: [['r', 38, 16, 24, 36], ['r', 32, 52, 36, 4]],
      load: [{ j: 'kn', k: 'pad' }, { j: 'kn2', k: 'pad' }], hi: ['th', 'th2'],
      setup: 'Sit with the pads on the inside of your knees. Start only as wide as feels comfortable.',
      feet: 'On the foot rests.',
      feel: 'Inner thighs.',
      tips: ['Squeeze your knees together and pause 1 second.', 'Open back up slowly.', 'Sit tall and still.'],
      avoid: ['Starting too wide and straining your groin.', 'Letting the weights slam.']
    },
    'Sumo squat': {
      a: { x: 50, y: 41, t: 180, f: [64, 74], f2: [36, 74], hs: [1, 22.5], hs2: [-1, 22.5] },
      b: { x: 50, y: 53, t: 180, f: [64, 74], f2: [36, 74], hs: [1, 22.5], hs2: [-1, 22.5] },
      front: true, kb: 'f', kb2: 'b', eb: 'f', eb2: 'b', load: [{ j: 'ha', k: 'db', dy: 2 }], hi: ['th', 'th2'],
      setup: 'Hold one dumbbell or kettlebell between your legs with both hands.',
      feet: 'Wider than shoulders, toes turned out.',
      feel: 'Inner thighs and glutes.',
      tips: ['Push your knees out over your toes.', 'Sit straight down, chest up.', 'Squeeze your glutes to stand.'],
      avoid: ['Knees caving in.', 'Leaning forward.']
    },
    'Copenhagen plank': {
      a: { x: 46, y: 64, t: 92, hd: 92, f: [14, 58], ft: 0, f2: [24, 74], ft2: 0, ua2: 0, fa2: 90, ua: 180, fa: 180 },
      b: { x: 46.6, y: 58, t: 78, hd: 78, f: [14, 58], ft: 0, f2: [14, 60], ft2: 0, ua2: 0, fa2: 90, ua: 180, fa: 180 },
      dur: 3.4, kb: 'u', kb2: 'd', props: [['r', 2, 60, 22, 15.5]], hi: ['th'],
      setup: 'Side plank on your elbow with your top leg resting on a bench. Easier: put the knee on the bench, not the foot.',
      feet: 'Top foot (or knee) on the bench. Bottom leg hangs under it.',
      feel: 'Inner thigh of the top leg, and your side.',
      tips: ['Lift your hips until your body is straight.', 'Bring the bottom leg up to meet the bench.', 'Start with 10–20 seconds a side. Log seconds as reps.'],
      avoid: ['Hips sagging.', 'Doing it if your groin hurts.']
    },
    // ----- arms -----
    'Incline dumbbell curl': {
      a: { x: 46, y: 56, t: -160, f: [64, 74], ua: 0, fa: 0 },
      b: { x: 46, y: 56, t: -160, f: [64, 74], ua: 2, fa: 145 },
      kb: 'u', props: [['l', 44, 60, 34, 30], ['r', 34, 58, 18, 4], ['l', 42, 62, 42, FLOOR]],
      load: [{ j: 'ha', k: 'db' }], hi: ['ua'],
      setup: 'Sit back on a bench set to about 45–60°. Arms hang straight down behind your body.',
      feet: 'Flat on the floor.',
      feel: 'Front of your upper arm, with a big stretch at the bottom.',
      tips: ['Keep your elbows pointing down.', 'Curl up, squeeze, lower all the way.', 'Use lighter weight than normal curls.'],
      avoid: ['Lifting your shoulders off the bench.', 'Swinging.']
    },
    'Skull crusher': {
      a: { x: 56, y: 57, t: -90, hd: -90, f: [74, 74], ua: 168, fa: 175 },
      b: { x: 56, y: 57, t: -90, hd: -90, f: [74, 74], ua: 168, fa: -112 },
      kb: 'u', props: [['r', 18, 60, 48, 4], ['l', 24, 64, 24, FLOOR], ['l', 60, 64, 60, FLOOR]],
      load: [{ j: 'ha', k: 'bar' }], hi: ['ua'],
      setup: 'Lie on a bench holding an EZ bar or dumbbells straight up over your shoulders.',
      feet: 'Flat on the floor.',
      feel: 'Back of your upper arm.',
      tips: ['Bend only at the elbows, lowering toward your forehead.', 'Upper arms tip back slightly and stay still.', 'Straighten fully and squeeze.'],
      avoid: ['Elbows flaring out.', 'Going too heavy. Your elbows should feel fine.']
    },
    'Bench dip': {
      a: { x: 47, y: 58, t: 178, f: [82, 74], ft: 180, h: [39, 58] },
      b: { x: 47, y: 69, t: 176, f: [82, 74], ft: 180, h: [39, 58] },
      kb: 'u', eb: 'b', props: [['r', 22, 60, 22, 15.5]], hi: ['ua'],
      setup: 'Hands on the edge of a bench behind you, fingers forward. Legs out in front.',
      feet: 'Heels on the floor. Bend your knees to make it easier.',
      feel: 'Back of your upper arms.',
      tips: ['Lower until elbows are about 90°.', 'Keep your back close to the bench.', 'Press up until your arms are straight.'],
      avoid: ['Going lower than 90° if your shoulders hurt.', 'Elbows flaring out wide.']
    },
    "Farmer's carry": {
      a: { x: 50, y: 41, t: 180, f: [58, 74], f2: [42, 74], ua: 0, fa: 0, ua2: 0, fa2: 0 },
      b: { x: 50, y: 41, t: 180, f: [42, 74], f2: [58, 74], ua: 0, fa: 0, ua2: 0, fa2: 0 },
      dur: 1.6, load: [{ j: 'ha', k: 'db' }], hi: ['fa'],
      setup: 'Pick up a heavy dumbbell or kettlebell in each hand.',
      feet: 'Walk with normal, steady steps.',
      feel: 'Grip and forearms, plus shoulders and core.',
      tips: ['Stand tall, shoulders back and down.', 'Squeeze the handles hard.', 'Walk 20–40 seconds or a set distance. Log seconds as reps.'],
      avoid: ['Leaning to one side.', 'Letting your shoulders round forward.']
    },
    'Dead hang': {
      a: { x: 50, y: 42, t: 180, th: 0, sh: 0, ft: 30, h: [50, -3] },
      b: { x: 50, y: 43, t: 180, th: 3, sh: -3, ft: 30, h: [50, -3] },
      dur: 4, nofloor: true, props: [['l', 30, -3, 70, -3]], hi: ['fa'],
      setup: 'Grab a pull-up bar with both hands, about shoulder-width.',
      feet: 'Hanging, feet off the floor (or toes lightly on a box).',
      feel: 'Grip and forearms, and a stretch in your shoulders.',
      tips: ['Just hang, as long as you can.', 'Keep your shoulders gently pulled down.', 'Log seconds as reps.'],
      avoid: ['Swinging.', 'Dropping down hard at the end.']
    },
    // ----- shoulders -----
    'Front raise': {
      a: { x: 50, y: 41, t: 180, f: [50, 74], ua: 3, fa: 3 },
      b: { x: 50, y: 41, t: 180, f: [50, 74], ua: 88, fa: 88 },
      load: [{ j: 'ha', k: 'db' }], hi: ['sho'],
      setup: 'Stand tall, light dumbbells in front of your thighs.',
      feet: 'Hip-width, knees soft.',
      feel: 'Front of your shoulders.',
      tips: ['Lift straight in front of you to shoulder height.', 'Slight bend in the elbows.', 'Lower slowly.'],
      avoid: ['Swinging the weight up.', 'Leaning back.']
    },
    'Arnold press': {
      a: { x: 50, y: 52, t: 180, f: [62, 74], f2: [38, 74], h: [55, 22], h2: [45, 22] },
      b: { x: 50, y: 52, t: 180, f: [62, 74], f2: [38, 74], h: [56, 5], h2: [44, 5] },
      front: true, kb: 'f', kb2: 'b', eb: 'd', eb2: 'd', props: [['r', 40, 4, 20, 50], ['r', 32, 54, 36, 4]],
      load: [{ j: 'ha', k: 'db' }, { j: 'ha2', k: 'db' }], hi: ['s1', 's2'],
      setup: 'Sit with back support. Dumbbells in front of your chin, palms facing you.',
      feet: 'Flat on the floor.',
      feel: 'Front and sides of your shoulders.',
      tips: ['Turn your palms forward as you press up.', 'Reverse the turn on the way down.', 'Smooth and slow.'],
      avoid: ['Arching your back.', 'Rushing the twist.']
    },
    'Cable lateral raise': {
      a: { x: 50, y: 41, t: 180, f: [54, 74], f2: [46, 74], h: [50, 40], h2: [22, 22] },
      b: { x: 50, y: 41, t: 180, f: [54, 74], f2: [46, 74], h: [79.5, 18.5], h2: [22, 22] },
      front: true, kb: 'f', kb2: 'b', eb: 'd', eb2: 'b', props: [['r', 14, -10, 6, 85.5]],
      cable: [{ from: [18, 72], j: 'ha' }], load: [{ j: 'ha', k: 'bar' }], hi: ['s1'],
      setup: 'Stand side-on to a low cable. Hold the handle with the far hand, in front of your hips.',
      feet: 'Hip-width. Hold the machine with your other hand.',
      feel: 'Side of the shoulder.',
      tips: ['Raise out to the side to shoulder height.', 'Lead with your elbow, slight bend.', 'Lower slowly. The cable keeps it working the whole way.'],
      avoid: ['Shrugging up.', 'Leaning away to swing it.']
    },
    // ----- chest -----
    'Bench press': {
      a: { x: 56, y: 57, t: -90, hd: -90, f: [74, 74], hs: [3, -22] },
      b: { x: 56, y: 57, t: -90, hd: -90, f: [74, 74], hs: [4, -6] },
      kb: 'u', eb: 'd', props: [['r', 18, 60, 48, 4], ['l', 24, 64, 24, FLOOR], ['l', 60, 64, 60, FLOOR]],
      load: [{ j: 'ha', k: 'plate' }], hi: ['torso'],
      setup: 'Lie on the bench, eyes under the bar. Grip a little wider than shoulders. Use a spotter or safety arms.',
      feet: 'Flat on the floor, a bit wider than hips.',
      feel: 'Chest, plus front shoulders and triceps.',
      tips: ['Squeeze your shoulder blades together and keep them down.', 'Lower the bar to mid-chest, elbows at about 45°.', 'Press up and slightly back.'],
      avoid: ['Bouncing the bar off your chest.', 'Elbows flared straight out to the sides.']
    },
    'Incline dumbbell press': {
      a: { x: 46, y: 56, t: -155, f: [64, 74], hs: [7, -3] },
      b: { x: 46, y: 56, t: -155, f: [64, 74], hs: [7, -22] },
      kb: 'u', eb: 'd', props: [['l', 44, 60, 33, 31], ['r', 34, 58, 18, 4], ['l', 42, 62, 42, FLOOR]],
      load: [{ j: 'ha', k: 'db' }], hi: ['torso'],
      setup: 'Bench at about 30°. Dumbbells at the sides of your chest.',
      feet: 'Flat on the floor.',
      feel: 'Upper chest and front shoulders.',
      tips: ['Press up over your chest, bring them a little closer at the top.', 'Lower slowly until you feel a stretch.', 'Keep shoulder blades pulled back.'],
      avoid: ['Bench too steep (it turns into a shoulder press).', 'Arching off the bench.']
    },
    'Push-up': {
      a: { x: 50, y: 56, t: 99, hd: 99, f: [18, 72], ft: 0, h: [74, 74] },
      b: { x: 50, y: 67, t: 94, hd: 94, f: [18, 72], ft: 0, h: [74, 74] },
      eb: 'u', hi: ['torso'],
      setup: 'Hands a little wider than shoulders, body in a straight line. Easier: hands on a bench or knees down.',
      feet: 'On your toes, together or hip-width.',
      feel: 'Chest, front shoulders and triceps. Core stays tight.',
      tips: ['Lower your chest to just above the floor.', 'Elbows at about 45°, not flared out.', 'Push the floor away to come up.'],
      avoid: ['Hips sagging.', 'Only going halfway down.']
    },
    'Cable chest fly': {
      a: { x: 50, y: 41, t: 180, f: [56, 74], f2: [44, 74], h: [82, 14], h2: [18, 14] },
      b: { x: 50, y: 41, t: 180, f: [56, 74], f2: [44, 74], h: [53, 32], h2: [47, 32] },
      front: true, kb: 'f', kb2: 'b', eb: 'd', eb2: 'd', props: [['r', 92, -10, 5, 85.5], ['r', 3, -10, 5, 85.5]],
      cable: [{ from: [92, -6], j: 'ha' }, { from: [8, -6], j: 'ha2' }], load: [{ j: 'ha', k: 'bar' }, { j: 'ha2', k: 'bar' }], hi: ['shoulders'],
      setup: 'Cables set high, a handle in each hand. Step forward, slight lean. Or use the pec deck machine.',
      feet: 'One foot forward for balance.',
      feel: 'Chest, squeezing at the middle.',
      tips: ['Hug a big tree: arms wide, then together in front of you.', 'Keep a slight bend in your elbows the whole time.', 'Squeeze 1 second, open slowly.'],
      avoid: ['Turning it into a press by bending the elbows a lot.', 'Going so wide your shoulders hurt.']
    },
    // ----- core -----
    'Cable woodchop': {
      a: { x: 50, y: 43, t: 180, f: [62, 74], f2: [38, 74], h: [30, 6], h2: [33, 9] },
      b: { x: 50, y: 46, t: 180, f: [62, 74], f2: [38, 74], h: [68, 46], h2: [66, 48] },
      front: true, kb: 'f', kb2: 'b', eb: 'd', eb2: 'd', props: [['r', 8, -10, 6, 85.5]],
      cable: [{ from: [14, -6], j: 'ha' }], load: [{ j: 'ha', k: 'bar' }], hi: ['torso'],
      setup: 'Set a cable high. Stand side-on and hold the handle with both hands up by the machine.',
      feet: 'Wider than hips, knees soft. Let the back foot pivot.',
      feel: 'Sides of your waist (obliques).',
      tips: ['Pull down and across to the opposite hip.', 'Turn from your middle, arms stay fairly straight.', 'Come back up slowly. Do both sides.'],
      avoid: ['Pulling with only your arms.', 'Twisting your lower back hard. Let the feet pivot.']
    },
    'Russian twist': {
      a: { x: 50, y: 70, t: 180, tl: 0.85, f: [58, 62], f2: [42, 62], h: [35, 54], h2: [38, 56] },
      b: { x: 50, y: 70, t: 180, tl: 0.85, f: [58, 62], f2: [42, 62], h: [65, 54], h2: [62, 56] },
      front: true, kb: 'f', kb2: 'b', eb: 'd', eb2: 'd', load: [{ j: 'ha', k: 'db' }], hi: ['torso'],
      setup: 'Sit with knees bent, lean back a little with a straight back. Hold a weight at your chest.',
      feet: 'On the floor (harder: lift them up).',
      feel: 'Sides of your waist.',
      tips: ['Turn your shoulders side to side, slowly.', 'Eyes follow your hands.', 'Count each side as 1 rep.'],
      avoid: ['Rounding your back.', 'Swinging only your arms.']
    },
    'Bicycle crunch': {
      a: { x: 54, y: 72, t: -115, hd: -120, th: 140, sh: 70, ft: 150, th2: 105, sh2: 100, ft2: 150, hs: [-7, -4], hs2: [-7, -4] },
      b: { x: 54, y: 72, t: -115, hd: -120, th: 105, sh: 100, ft: 150, th2: 140, sh2: 70, ft2: 150, hs: [-7, -4], hs2: [-7, -4] },
      eb: 'u', eb2: 'u', hi: ['torso'],
      setup: 'Lie on your back, hands lightly behind your head, legs up.',
      feet: 'Off the floor. One knee in, the other leg straight out.',
      feel: 'Sides of your waist and stomach.',
      tips: ['Bring one elbow toward the opposite knee.', 'Switch sides slowly, like pedaling.', 'Keep your lower back on the floor.'],
      avoid: ['Pulling on your neck.', 'Going fast and sloppy.']
    }
  };
  for (var mk in MORE) GUIDE[mk] = MORE[mk];
  GUIDE['Hammer curl'] = like('Bicep curl', {
    setup: 'Stand tall, dumbbells at your sides, palms facing each other.',
    feel: 'Outside of your upper arm and forearm.',
    tips: ['Keep palms facing in the whole time.', 'Elbows stay pinned at your sides.', 'Lower slowly.'],
    avoid: ['Swinging your body.', 'Elbows drifting forward.'] });
  GUIDE['Reverse curl'] = like('Bicep curl', {
    setup: 'Stand tall with a bar or dumbbells, palms facing down.',
    feel: 'Top of your forearms.',
    tips: ['Curl up with palms down, wrists straight.', 'Elbows stay at your sides.', 'Use lighter weight than normal curls.'],
    avoid: ['Wrists bending back.', 'Swinging.'] });
  GUIDE['Cable curl'] = like('Bicep curl', {
    props: [['r', 80, -10, 5, 85.5]], cable: [{ from: [80, 72], j: 'ha' }], load: [{ j: 'ha', k: 'bar' }],
    setup: 'Face a low cable with a straight bar or rope. Step back a little.',
    tips: ['Elbows pinned at your sides.', 'Squeeze at the top, lower slowly.', 'The cable keeps tension the whole way.'] });

  window.LIFTLOG_GUIDES = {
    names: Object.keys(GUIDE),
    has: function (name) { return !!GUIDE[name]; },
    draw: draw,
    viewer: viewer,
    info: function (name) { return GUIDE[name] || null; }
  };
})();
