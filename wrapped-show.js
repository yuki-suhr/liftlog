// Yearly Wrapped, full screen: tap right = next, tap left = back, hold = pause.
// open(d, o): d = the numbers (see wrapped.js), o = { t(text, ...), n(number), close() }.
(function () {
  'use strict';
  // Elephant and cat shapes: Material Design Icons (Pictogrammers, Apache 2.0).
  var ANIMAL = {
    elephant: 'M19.5,15.5A0.5,0.5 0 0,1 19,16A0.5,0.5 0 0,1 18.5,15.5V8.5C18.5,6.57 16.43,5 14.5,5H6A4,4 0 0,0 2,9V19H6V15H11V19H15V14.5A0.5,0.5 0 0,1 15.5,14A0.5,0.5 0 0,1 16,14.5V16A3,3 0 0,0 19,19A3,3 0 0,0 22,16V14H19.5V15.5Z',
    cat: 'M12,8L10.67,8.09C9.81,7.07 7.4,4.5 5,4.5C5,4.5 3.03,7.46 4.96,11.41C4.41,12.24 4.07,12.67 4,13.66L2.07,13.95L2.28,14.93L4.04,14.67L4.18,15.38L2.61,16.32L3.08,17.21L4.53,16.32C5.68,18.76 8.59,20 12,20C15.41,20 18.32,18.76 19.47,16.32L20.92,17.21L21.39,16.32L19.82,15.38L19.96,14.67L21.72,14.93L21.93,13.95L20,13.66C19.93,12.67 19.59,12.24 19.04,11.41C20.97,7.46 19,4.5 19,4.5C16.6,4.5 14.19,7.07 13.33,8.09L12,8Z'
  };
  // Purple and blue only, like the app.
  var DAY = { lower: ['#a259ff', '#14062e'], upper: ['#4f7cff', '#060a24'], core: ['#d9c8ff', '#14062e'], cardio: ['#2f3bb8', '#fff'] };
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function css(o) { return ' style="' + Object.keys(o).map(function (k) { return '--' + k + ':' + o[k]; }).join(';') + '"'; }

  // Each scene: [background, text color, html, seconds].
  function scenes(d, o) {
    var t = function () { return esc(o.t.apply(null, arguments)); }, n = o.n, u = '<small>' + esc(d.unit) + '</small>', out = [];
    // Korean letters are about 1.6x as wide.
    function wide(s) { return String(s).replace(/[\u3131-\uffff]/g, 'mm').length * .8 + String(s).replace(/[\u3131-\uffff]/g, '').length * .2; }
    // fs keeps the longest thing on one line: width / characters.
    function fit(text, max) { return Math.min(max, Math.floor(150 / Math.max(1, wide(text)))) + 'cqw'; }
    function count(v, max, pre, after, d0) { return '<p class="ws-n ws-up"' + css({ fs: fit((pre || '') + n(v) + (after ? 'l' : ''), max), d: (d0 || .3) + 's' }) + '>' + (pre || '') + '<span data-to="' + v + '">' + n(v) + '</span>' + (after || '') + '</p>'; }
    function line(cls, text, dl) { return '<p class="ws-' + cls + ' ws-up"' + css({ d: dl + 's' }) + '>' + text + '</p>'; }

    var yr = '';
    ['#4a1fb8', '#6b2bff', '#a259ff', '#d9c8ff', '#8fb0ff', '#4f7cff', '#2746ff'].forEach(function (c, i) {
      yr += '<b style="color:' + c + ';--d:' + i * .09 + 's;--from:' + (i % 2 ? '' : '-') + '120cqw;--sway:' + (i % 2 ? '-' : '') + '5cqw">' + d.year + '</b>';
    });
    out.push(['#14062e', '#fff', '<div class="ws-year" aria-hidden="true">' + yr + '</div><div class="ws-plaque ws-up"' + css({ d: '1s' }) + '><p class="ws-l">' + t('Your year in lifting') + '</p><p class="ws-n"' + css({ fs: '15cqw' }) + '>LiftLog Wrapped</p></div>', 5]);

    var dots = '', order = [];
    d.types.concat(d.other ? [{ type: 'cardio', n: d.other }] : []).forEach(function (x) { for (var i = 0; i < x.n; i++) order.push(x.type); });
    var N = order.length, R0 = 27, R1 = 72;
    order.sort(function (a, b) { return a < b ? -1 : a > b ? 1 : 0; });
    order.forEach(function (ty, i) {
      var k = (i * 37 + 11) % N, r = Math.sqrt(R0 * R0 + (R1 * R1 - R0 * R0) * (i + .5) / N), a = i * 2.39996;
      dots += '<i' + css({ x: (r * Math.cos(a)).toFixed(1), y: (r * Math.sin(a)).toFixed(1), s: Math.max(3, Math.min(9, 70 / Math.sqrt(N))).toFixed(1) + 'cqw', c: DAY[ty][0], d: (.2 + k / N * 1.2).toFixed(2) + 's' }) + '></i>';
    });
    out.push(['#0b0b12', '#fff', '<div class="ws-dots" aria-hidden="true">' + dots + '</div>' + line('l', t('You showed up'), .2) +
      '<div class="ws-mid">' + count(d.workouts, 30, '', '', .4) + line('s', t(d.workouts === 1 ? 'workout' : 'workouts'), .7) + '</div>' +
      line('s ws-end', t('One light for every workout') + (d.minutes ? '<br>' + t('plus {0} minutes of cardio', n(d.minutes)) : ''), 1.2), 7]);

    if (d.types.length) out.push([DAY[d.types[0].type][0], DAY[d.types[0].type][1], '<div class="ws-fill">' + d.types.map(function (x, i) {
      return '<div' + css({ n: x.n, c: DAY[x.type][0], t: DAY[x.type][1], d: (.9 - i * .3).toFixed(1) + 's' }) + '><span>' + esc(x.label) + '</span><span data-to="' + x.n + '">' + x.n + '</span></div>';
    }).join('') + '</div>' + line('l', t('You hit this the most'), .2), 6]);

    if (d.favorite) {
      var row = '<span>' + new Array(9).join(esc(d.favorite.name) + ' &nbsp;') + '</span>';
      out.push(['#b07bff', '#14062e', '<div class="ws-reel" aria-hidden="true">' + new Array(12).join(row) + '</div><div class="ws-plaque ws-pop">' +
        '<p class="ws-l">' + t('Your favorite exercise') + '</p><p class="ws-n"' + css({ fs: Math.min(20, Math.floor(140 / Math.max.apply(null, d.favorite.name.split(' ').map(wide)))) + 'cqw' }) + ' >' + esc(d.favorite.name) + '</p><p class="ws-s" style="margin-top:2.5cqh">' +
        (d.favorite.days === 1 ? t('You did it on 1 day') : t('You came back to it {0} times', d.favorite.days) + '<br>' + t('It must be love')) + '</p></div>', 6]);
    }

    // A loaded bar: white plates = where you started, bright ones = what you added.
      var side = function (sg) {
        var p = [[34, '#f1edff', .5], [34, '#f1edff', .7], [30, '#4f7cff', 1.2], [24, '#4f7cff', 1.5], [17, '#a9c2ff', 1.8]].map(function (x) {
          return '<i' + css({ h: x[0] + 'cqh', c: x[1], d: x[2] + 's', from: sg + '80cqw' }) + '></i>';
        });
        return (sg === '-' ? p.reverse() : p).join('');
      };
    var bar = '<div class="ws-bar" aria-hidden="true">' + side('-') + '<u></u>' + side('') + '</div>';
    var g = d.gains[0];
    if (g) {
      out.push(['#1a1266', '#fff', line('l', t('Your biggest growth'), .2) + line('l', esc(g.name), .35) + bar +
        count(g.add, 36, '+', u, .6) + line('s', '<br>' + g.from + ' → ' + g.to + ' ' + esc(d.unit) + ', ' + t('since your first log'), 1.2), 6]);
      var top = d.gains.slice(0, 5);
      out.push(['#1b2be0', '#fff', line('l', t('All your gains together'), .2) + '<div style="margin-top:3cqh">' + count(d.gained, 36, '+', u, .3) + '</div>' +
        '<div class="ws-rows">' + top.map(function (x, i) {
          return '<div' + css({ w: Math.round(28 + 56 * x.add / g.add) + '%', d: (.6 + i * .15).toFixed(2) + 's' }) + '><span>' + esc(x.name) + '</span><span style="flex:none">+' + n(x.add) + '</span></div>';
        }).join('') + '</div>' + line('s ws-end', (d.gains.length === 1 ? t('on 1 exercise') : t('across {0} exercises', d.gains.length)) + '<br>' + t('since you started logging'), 1.4), 7]);
    }

    var a = d.animal;
    if (a) {
      var herd = '', m = Math.min(a.n, 24), tone = ['#3a3fb0', '#23237e', '#0f0b3d'];
      for (var i = 0; i < m; i++) {
        var rows = Math.min(m > 9 ? 4 : 3, m), depth = i % rows, per = Math.ceil((m - depth) / rows), col = Math.floor(i / rows), w = m === 1 ? 74 : Math.min([24, 32, 43, 43][depth], 125 / per - 3), gap = Math.min(w + 3, 94 / per);
        herd += '<svg viewBox="2 5 20 14" aria-hidden="true"' + css({ w: w + 'cqw', b: (rows === 4 ? [32, 22, 11, 1] : [30, 16, 1])[depth] + 'cqh', l: (m === 1 ? 13 : (94 - per * gap) * [.5, .8, .3, .5][depth] + 3 + (gap - w) / 2 + col * gap).toFixed(1) + 'cqw', c: tone[Math.min(depth, 2)], d: (.3 + (per - col) * .25 + depth * .15).toFixed(2) + 's' }) + '><path d="' + ANIMAL[a.kind] + '"/></svg>';
      }
      out.push(['#a259ff', '#0f0b3d', '<div class="ws-sun"></div><div class="ws-parade">' + herd + '</div>' + line('l', t('You lifted {0} in total', n(d.volume) + ' ' + d.unit), .2) + count(a.n, 40, '', '', .4) + line('l', esc(a.label), .6) + line('s', esc(a.note), .9), 7]);
    }

    var f = [[t('Workouts'), n(d.workouts)]];
    if (d.gained) f.push([t(d.unit === 'kg' ? 'Weight gained' : 'Pounds gained'), '+' + n(d.gained) + ' ' + esc(d.unit)]);
    if (d.favorite) f.push([t('Favorite'), esc(d.favorite.name)]);
    if (d.types.length) f.push([t('Most trained'), esc(d.types[0].label)]);
    out.push(['#6b2bff', '#fff', '<div class="ws-rays"></div>' + line('l', t('{0} in one look', d.year), .2) + '<p class="ws-n ws-pop"' + css({ fs: fit(o.t('Stronger'), 21), d: '.4s' }) + '>' + t('Stronger') + '</p>' + bar.replace('ws-bar', 'ws-bar sm') + '<dl class="ws-facts">' + f.map(function (x, i) {
      return '<div class="ws-up"' + css({ d: (.7 + i * .15).toFixed(2) + 's' }) + '><dt>' + x[0] + '</dt><dd>' + x[1] + '</dd></div>';
    }).join('') + '</dl><button class="ws-again ws-up"' + css({ d: '1.4s' }) + '>' + t('Replay') + '</button>', 0]);
    return out;
  }

  function open(d, o) {
    var list = scenes(d, o), at = -1, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, raf = 0, last = 0, down = 0, held = false;
    var root = document.createElement('div');
    root.className = 'ws'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'LiftLog Wrapped');
    root.innerHTML = '<div class="ws-stage"><div class="ws-segs">' + list.map(function (s) { return '<i' + css({ len: (s[3] || .6) + 's' }) + '></i>'; }).join('') + '</div><div class="ws-live" aria-live="polite"></div>' +
      '<button class="ws-tap prev" aria-label="' + esc(o.t('Back')) + '"></button><button class="ws-tap next" aria-label="' + esc(o.t('Next')) + '"></button>' + (o.close ? '<button class="ws-x" aria-label="' + esc(o.t('Close')) + '">×</button>' : '') + '</div>';
    document.body.appendChild(root);
    document.body.style.overflow = 'hidden';
    var live = root.querySelector('.ws-live'), segs = root.querySelectorAll('.ws-segs i');

    function go(i) {
      i = Math.max(0, Math.min(list.length - 1, i));
      if (i === at) return;
      at = i;
      var old = live.querySelectorAll('.ws-scene'), s = list[i], el = document.createElement('div');
      old.forEach(function (x) { x.remove(); });
      el.className = 'ws-scene'; el.style.cssText = '--bg:' + s[0] + ';--fg:' + s[1]; el.innerHTML = s[2];
      live.appendChild(el);
      segs.forEach(function (x, k) { x.className = k < i ? 'past' : ''; void x.offsetWidth; if (k === i) x.className = 'now'; });
      var again = el.querySelector('.ws-again'); if (again) again.addEventListener('click', function () { go(0); });
      root.querySelector('.ws-tap.next').hidden = i === list.length - 1;
      tick(el.querySelectorAll('[data-to]'));
    }
    // Numbers count up; holding pauses them with everything else.
    function tick(els) {
      cancelAnimationFrame(raf);
      if (calm || !els.length) return;
      var ms = 0; last = 0;
      (function step(now) {
        if (last && !root.classList.contains('paused')) ms += Math.min(50, now - last);
        last = now || 0;
        var p = Math.max(0, Math.min(1, (ms - 350) / 1500)), e = 1 - Math.pow(1 - p, 4);
        els.forEach(function (x) { var v = +x.dataset.to; x.textContent = o.n(p === 1 ? v : Math.floor(v * e)); });
        if (p < 1) raf = requestAnimationFrame(step);
      })(0);
    }
    function close() { cancelAnimationFrame(raf); document.removeEventListener('keydown', key); root.remove(); document.body.style.overflow = ''; }
    function key(e) {
      if (e.key === 'ArrowRight') go(at + 1); else if (e.key === 'ArrowLeft') go(at - 1);
      else if (e.key === 'Escape' && o.close) o.close();
    }
    document.addEventListener('keydown', key);
    root.addEventListener('animationend', function (e) { if (e.animationName === 'ws-fill' && list[at][3]) go(at + 1); });
    root.querySelectorAll('.ws-tap').forEach(function (b) {
      b.addEventListener('pointerdown', function () { down = Date.now(); root.classList.add('paused'); });
      b.addEventListener('click', function () { if (held) { held = false; return; } go(at + (b.classList.contains('next') ? 1 : -1)); });
      b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    });
    function up() { held = root.classList.contains('paused') && Date.now() - down > 300; root.classList.remove('paused'); }
    root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up); root.addEventListener('pointerleave', up);
    if (o.close) root.querySelector('.ws-x').addEventListener('click', o.close);
    go(0);
    return { close: close, go: go, root: root, count: list.length };
  }
  window.LIFTLOG_SHOW = { open: open };
})();
