// Background effects for the Galaxy and Fairy themes, drawn on one canvas.
// Heavy shapes (the black hole) are drawn once to offscreen
// canvases; each frame only moves and fades small things. ~30 fps, pauses
// when the app is hidden, and draws one still frame for reduced motion.
(function () {
  'use strict';

  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cv = null, ctx = null, scene = null, raf = 0, last = 0, W = 0, H = 0, DPR = 1, kind = '';

  function rng(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function gauss(r) { return (r() + r() + r() + r() - 2) / 2; }
  function off(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  function rgba(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }

  // Soft round glow, reused for stars, bokeh and fireflies.
  function glowSprite(col, size, core) {
    var c = off(size, size), g = c.getContext('2d'), r = size / 2;
    var gr = g.createRadialGradient(r, r, 0, r, r, r);
    gr.addColorStop(0, rgba(col, 1)); gr.addColorStop(core || 0.15, rgba(col, 0.55));
    gr.addColorStop(0.45, rgba(col, 0.12)); gr.addColorStop(1, rgba(col, 0));
    g.fillStyle = gr; g.fillRect(0, 0, size, size);
    return c;
  }

  // ---------- galaxy: stars only ----------
  function galaxyScene() {
    var r = rng(11);
    var starCols = [[255, 255, 255], [210, 225, 255], [255, 240, 220], [200, 210, 255], [255, 225, 205]];
    var sprites = starCols.map(function (c) { return glowSprite(c, 24 * DPR, 0.08); });
    var stars = [];
    // Three depths: many faint far stars, fewer bright near ones.
    [[420, 0.5, 0.25, 1.2], [140, 0.9, 0.6, 3], [28, 1.4, 1, 6]].forEach(function (L, li) {
      var count = Math.round(L[0] * W * H / (390 * 844 * DPR * DPR));
      for (var i = 0; i < count; i++) {
        stars.push({ x: r() * W, y: r() * H, s: (L[1] + r() * L[1]) * DPR, a: L[2] * (0.4 + r() * 0.6), v: L[3] * DPR,
          c: Math.floor(r() * starCols.length), p: r() * 6.28, f: 0.6 + r() * 1.8, glow: li === 2 || r() < 0.03 });
      }
    });
    var shoot = null, nextShoot = 4 + r() * 6;
    return function draw(t, dt) {
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i], y = (s.y - t * s.v) % H; if (y < 0) y += H;
        var tw = reduce ? 1 : 0.7 + 0.3 * Math.sin(t * s.f + s.p);
        ctx.globalAlpha = s.a * tw;
        if (s.glow) { var sz = s.s * 7; ctx.drawImage(sprites[s.c], s.x - sz / 2, y - sz / 2, sz, sz); }
        else { ctx.fillStyle = rgba(starCols[s.c], 1); ctx.fillRect(s.x, y, s.s, s.s); }
      }
      // A rare, thin shooting star.
      if (!reduce) {
        nextShoot -= dt;
        if (!shoot && nextShoot <= 0) { shoot = { x: W * (0.3 + r() * 0.7), y: H * r() * 0.5, a: 2.6 + r() * 0.4, life: 0 }; nextShoot = 7 + r() * 10; }
        if (shoot) {
          shoot.life += dt; var k = shoot.life / 0.9;
          if (k >= 1) shoot = null;
          else {
            var len = 140 * DPR, hx = shoot.x + Math.cos(shoot.a) * 420 * DPR * k, hy = shoot.y + Math.sin(shoot.a) * 420 * DPR * k;
            var tx = hx - Math.cos(shoot.a) * len, ty = hy - Math.sin(shoot.a) * len;
            var lg = ctx.createLinearGradient(tx, ty, hx, hy);
            lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(1, 'rgba(235,240,255,' + (1 - k) * 0.9 + ')');
            ctx.globalAlpha = 1; ctx.strokeStyle = lg; ctx.lineWidth = 1.2 * DPR; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx, hy); ctx.stroke();
          }
        }
      }
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    };
  }

  // ---------- fairy pieces ----------
  function fairyScene() {
    var r = rng(21);
    var cols = [[255, 214, 120], [150, 235, 190], [200, 175, 255], [255, 180, 220], [255, 240, 200]];
    // Bokeh: soft disks with a slightly brighter rim, like out-of-focus lights.
    function bokehSprite(col, size) {
      var c = off(size, size), g = c.getContext('2d'), R = size / 2;
      var gr = g.createRadialGradient(R, R, 0, R, R, R);
      gr.addColorStop(0, rgba(col, 0.35)); gr.addColorStop(0.72, rgba(col, 0.42)); gr.addColorStop(0.86, rgba(col, 0.6));
      gr.addColorStop(0.93, rgba(col, 0.25)); gr.addColorStop(1, rgba(col, 0));
      g.fillStyle = gr; g.beginPath(); g.arc(R, R, R, 0, 6.29); g.fill();
      return c;
    }
    var bokehS = cols.map(function (c) { return bokehSprite(c, 96 * DPR); });
    var glowS = cols.map(function (c) { return glowSprite(c, 48 * DPR, 0.1); });
    var area = W * H / (390 * 844 * DPR * DPR);
    var bokeh = [], dust = [], flies = [];
    for (var i = 0; i < Math.round(16 * area); i++) {
      bokeh.push({ x: r() * W, y: r() * H, s: (14 + r() * 46) * DPR, a: 0.07 + r() * 0.15, c: i % cols.length,
        vx: (r() - 0.5) * 4 * DPR, vy: -(2 + r() * 5) * DPR, p: r() * 6.28 });
    }
    for (var j = 0; j < Math.round(90 * area); j++) {
      dust.push({ x: r() * W, y: r() * H, s: (0.5 + r() * 1.1) * DPR, c: j % cols.length, p: r() * 6.28, f: 1 + r() * 3,
        vy: (4 + r() * 10) * DPR, sw: r() * 6.28, glint: r() < 0.18 });
    }
    for (var k = 0; k < Math.round(13 * area); k++) {
      flies.push({ x: r() * W, y: r() * H, c: k % 2 ? 0 : 1, p: r() * 6.28, f: 0.5 + r() * 0.7, ax: r() * 6.28, ay: r() * 6.28,
        rx: (20 + r() * 50) * DPR, ry: (15 + r() * 40) * DPR, sp: 0.08 + r() * 0.12 });
    }
    return function draw(t) {
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      bokeh.forEach(function (b) {
        var x = ((b.x + t * b.vx + Math.sin(t * 0.2 + b.p) * 10 * DPR) % (W + b.s * 2) + W + b.s * 2) % (W + b.s * 2) - b.s;
        var y = ((b.y + t * b.vy) % (H + b.s * 2) + H + b.s * 2) % (H + b.s * 2) - b.s;
        ctx.globalAlpha = b.a * (0.75 + 0.25 * Math.sin(t * 0.5 + b.p));
        ctx.drawImage(bokehS[b.c], x - b.s, y - b.s, b.s * 2, b.s * 2);
      });
      flies.forEach(function (f) {
        var x = f.x + Math.sin(t * f.sp + f.ax) * f.rx + Math.sin(t * f.sp * 2.3 + f.ay) * f.rx * 0.4;
        var y = f.y + Math.cos(t * f.sp * 0.8 + f.ay) * f.ry;
        var pulse = reduce ? 0.8 : Math.max(0, Math.sin(t * f.f + f.p)) * 0.85 + 0.1;
        var s = 26 * DPR;
        ctx.globalAlpha = pulse; ctx.drawImage(glowS[f.c], x - s / 2, y - s / 2, s, s);
        ctx.globalAlpha = Math.min(1, pulse * 1.3); ctx.fillStyle = 'rgba(255,252,225,1)'; ctx.fillRect(x - DPR, y - DPR, 2 * DPR, 2 * DPR);
      });
      dust.forEach(function (d) {
        var y = (d.y + t * d.vy) % H, x = d.x + Math.sin(t * 0.6 + d.sw) * 8 * DPR;
        var tw = reduce ? 0.6 : Math.pow(Math.max(0, Math.sin(t * d.f + d.p)), 3);
        ctx.globalAlpha = 0.15 + tw * 0.85; ctx.fillStyle = rgba(cols[d.c], 1);
        ctx.fillRect(x, y, d.s, d.s);
        if (d.glint && tw > 0.6) {
          // A brief thin glint, like light catching glitter.
          var L = (3 + tw * 5) * DPR; ctx.globalAlpha = (tw - 0.6) * 1.6;
          ctx.fillRect(x - L, y + d.s / 2 - 0.25 * DPR, L * 2 + d.s, 0.5 * DPR);
          ctx.fillRect(x + d.s / 2 - 0.25 * DPR, y - L, 0.5 * DPR, L * 2 + d.s);
        }
      });
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    };
  }

  // ---------- black hole image (Galaxy theme, under Delete all) ----------
  function blackHole(size) {
    var c = off(size, size), g = c.getContext('2d'), R = size / 2, sh = size * 0.12;
    g.translate(R, R);
    var glow = g.createRadialGradient(0, 0, sh, 0, 0, R);
    glow.addColorStop(0, 'rgba(255,170,90,0.28)'); glow.addColorStop(0.4, 'rgba(150,90,255,0.1)'); glow.addColorStop(1, 'rgba(60,40,160,0)');
    g.fillStyle = glow; g.fillRect(-R, -R, size, size);
    // The disk, drawn flat on its own canvas so beaming only tints the disk.
    function disk(half) {
      var d = off(size, size), dg = d.getContext('2d');
      dg.translate(R, R); dg.scale(1, 0.13);
      var rg = dg.createRadialGradient(0, 0, sh * 1.25, 0, 0, R * 0.96);
      rg.addColorStop(0, 'rgba(255,253,240,1)'); rg.addColorStop(0.1, 'rgba(255,226,160,0.95)'); rg.addColorStop(0.3, 'rgba(255,170,85,0.8)');
      rg.addColorStop(0.65, 'rgba(210,80,60,0.22)'); rg.addColorStop(1, 'rgba(120,40,90,0)');
      dg.fillStyle = rg; dg.beginPath(); dg.arc(0, 0, R * 0.96, 0, 6.29); dg.arc(0, 0, sh * 1.25, 0, 6.29, true); dg.fill();
      dg.setTransform(1, 0, 0, 1, 0, 0); dg.globalCompositeOperation = 'source-atop';
      var lg = dg.createLinearGradient(0, 0, size, 0);
      lg.addColorStop(0, 'rgba(255,245,225,0.45)'); lg.addColorStop(0.5, 'rgba(255,255,255,0)'); lg.addColorStop(1, 'rgba(40,10,30,0.4)');
      dg.fillStyle = lg; dg.fillRect(0, 0, size, size);
      g.save(); g.beginPath(); g.rect(-R, half > 0 ? 0 : -R, size, R); g.clip();
      g.drawImage(d, -R, -R); g.restore();
    }
    // Light from behind the hole, bent into a ring around the shadow.
    var ring = g.createRadialGradient(0, 0, sh * 0.98, 0, 0, sh * 1.75);
    ring.addColorStop(0, 'rgba(255,250,232,1)'); ring.addColorStop(0.12, 'rgba(255,215,140,0.85)'); ring.addColorStop(0.45, 'rgba(255,140,60,0.28)'); ring.addColorStop(1, 'rgba(255,110,60,0)');
    g.fillStyle = ring; g.beginPath(); g.arc(0, 0, sh * 1.75, 0, 6.29); g.fill();
    disk(-1);
    g.fillStyle = '#000'; g.beginPath(); g.arc(0, 0, sh, 0, 6.29); g.fill();
    disk(1);
    return c.toDataURL();
  }

  // ---------- run loop ----------
  function size() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.round(innerWidth * DPR); H = Math.round(innerHeight * DPR);
    cv.width = W; cv.height = H;
  }
  function frame(now) {
    raf = 0;
    if (!cv || document.hidden) return;
    if (now - last >= 33) {
      var dt = last ? Math.min(0.1, (now - last) / 1000) : 0.033; last = now;
      scene(now / 1000, dt);
    }
    if (!reduce) raf = requestAnimationFrame(frame);
  }
  function build() {
    size();
    scene = kind === 'galaxy' ? galaxyScene() : fairyScene();
    last = 0; scene(reduce ? 0 : performance.now() / 1000, 0.033);
    if (!reduce && !raf) raf = requestAnimationFrame(frame);
  }
  var resizeT = 0;
  addEventListener('resize', function () {
    if (!cv) return; clearTimeout(resizeT);
    resizeT = setTimeout(function () { if (Math.abs(innerWidth * DPR - W) > 2 || Math.abs(innerHeight * DPR - H) > 120) build(); }, 200);
  });
  document.addEventListener('visibilitychange', function () { if (cv && !document.hidden && !reduce && !raf) raf = requestAnimationFrame(frame); });

  var bhUrl = '';
  window.LIFTLOG_FX = {
    start: function (style) {
      if (style === kind) return;
      kind = style;
      if (raf) cancelAnimationFrame(raf); raf = 0;
      if (cv) { cv.remove(); cv = null; }
      if (style !== 'galaxy' && style !== 'fairy') return;
      cv = document.createElement('canvas'); cv.id = 'fxc'; cv.setAttribute('aria-hidden', 'true');
      document.body.insertBefore(cv, document.body.firstChild);
      ctx = cv.getContext('2d');
      build();
      if (style === 'galaxy' && !bhUrl) {
        bhUrl = blackHole(360);
        document.documentElement.style.setProperty('--bh', 'url(' + bhUrl + ')');
      }
    }
  };
})();
