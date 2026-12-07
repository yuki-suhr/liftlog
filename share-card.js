// Share card: draws one workout (date, exercises, total volume, PRs) onto a
// canvas as a PNG, then opens the phone's share sheet or downloads it.
// No account, no server. stats() is plain math so it can be unit tested.
(function () {
  function num(v) { var n = parseFloat(v); return isNaN(n) ? 0 : n; }
  function done(s) { return s.done !== false && (num(s.reps) || num(s.weight)); }
  // "8-8-8" = 24 reps.
  function reps(r) { return String(r || '').split('-').reduce(function (n, p) { return n + num(p); }, 0); }
  function top(ex) { return ex.sets.filter(done).reduce(function (m, s) { return Math.max(m, num(s.weight)); }, 0); }

  // w = this workout. earlier = workouts before it. same(a, b) = same exercise.
  // A PR = heavier than every earlier set of that exercise (needs history).
  function stats(w, earlier, same) {
    same = same || function (a, b) { return a.trim().toLowerCase() === b.trim().toLowerCase(); };
    var volume = 0, prs = [];
    var rows = w.exercises.map(function (ex) {
      var sets = ex.sets.filter(done);
      sets.forEach(function (s) { volume += reps(s.reps) * num(s.weight); });
      var best = top(ex), before = null;
      earlier.forEach(function (o) {
        o.exercises.forEach(function (e) { if (same(e.name, ex.name)) { var t = top(e); if (t > (before || 0)) before = t; } });
      });
      var pr = best > 0 && before !== null && best > before;
      if (pr) prs.push(ex.name);
      return { name: ex.name, sets: sets, top: best, pr: pr };
    }).filter(function (r) { return r.sets.length; });
    return { rows: rows, volume: Math.round(volume), prs: prs };
  }

  // c = { title, date, color, unit, rows:[{name, text, pr}], cardio, volume,
  //       labels: { volume, pr, more } }
  function draw(c) {
    var W = 1080, H = 1350, P = 84;
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var g = cv.getContext('2d'), F = '-apple-system, system-ui, "Segoe UI", Roboto, sans-serif';
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    glow(g, W * 0.1, 0, 700, '79,124,255');
    glow(g, W, H, 800, '162,89,255');

    g.textBaseline = 'top';
    g.fillStyle = c.color; g.font = '600 34px ' + F;
    g.fillText(c.title.toUpperCase(), P, P);
    g.fillStyle = '#fff'; g.font = '700 64px ' + F;
    g.fillText(fit(g, c.date, W - 2 * P), P, P + 50);

    var y = P + 170, rowH = 104, room = H - y - 300;
    var max = Math.max(1, Math.floor(room / rowH)), rows = c.rows;
    if (c.cardio) max--;
    var shown = rows.length > max ? rows.slice(0, max - 1) : rows;
    if (c.cardio) { row(c.cardio.name, c.cardio.text, false); }
    shown.forEach(function (r) { row(r.name, r.text, r.pr); });
    if (shown.length < rows.length) {
      g.fillStyle = '#8a8a99'; g.font = '400 30px ' + F;
      g.fillText(c.labels.more.replace('{0}', rows.length - shown.length), P, y + 10);
    }

    // Total volume at the bottom.
    var by = H - P - 150;
    g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(P, by - 30, W - 2 * P, 2);
    g.fillStyle = '#8a8a99'; g.font = '500 30px ' + F; g.fillText(c.labels.volume, P, by);
    g.fillStyle = '#fff'; g.font = '700 72px ' + F;
    g.fillText(c.volume.toLocaleString() + ' ' + c.unit, P, by + 44);

    // Small brand in the corner.
    g.font = '600 28px ' + F; g.textAlign = 'right'; g.textBaseline = 'bottom';
    g.fillStyle = 'rgba(255,255,255,.45)'; g.fillText('LiftLog', W - P, H - P + 10);
    g.textAlign = 'left';
    return cv;

    function row(name, text, pr) {
      g.textBaseline = 'top';
      g.fillStyle = c.color; g.fillRect(P, y + 6, 6, 72);
      var x = P + 30, nameW = W - x - P - (pr ? 120 : 0);
      g.fillStyle = '#fff'; g.font = '600 40px ' + F; g.fillText(fit(g, name, nameW), x, y);
      g.fillStyle = '#9a9aaa'; g.font = '400 30px ' + F; g.fillText(fit(g, text, W - x - P), x, y + 52);
      if (pr) {
        g.font = '700 26px ' + F;
        var t = c.labels.pr, tw = g.measureText(t).width + 32, bx = W - P - tw;
        var grad = g.createLinearGradient(bx, 0, bx + tw, 0);
        grad.addColorStop(0, '#4f7cff'); grad.addColorStop(1, '#a259ff');
        g.fillStyle = grad; pill(g, bx, y + 2, tw, 42, 21); g.fill();
        g.fillStyle = '#fff'; g.fillText(t, bx + 16, y + 10);
      }
      y += rowH;
    }
  }
  function glow(g, x, y, r, rgb) {
    var gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(' + rgb + ',.28)'); gr.addColorStop(1, 'rgba(' + rgb + ',0)');
    g.fillStyle = gr; g.fillRect(0, 0, g.canvas.width, g.canvas.height);
  }
  function pill(g, x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  function fit(g, t, w) {
    if (g.measureText(t).width <= w) return t;
    while (t.length > 1 && g.measureText(t + '…').width > w) t = t.slice(0, -1);
    return t + '…';
  }

  // Share sheet if the phone can share images, else save the PNG.
  function share(canvas, fileName) {
    return new Promise(function (ok) { canvas.toBlob(ok, 'image/png'); }).then(function (blob) {
      var file = typeof File === 'function' ? new File([blob], fileName, { type: 'image/png' }) : null;
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        return navigator.share({ files: [file] }).catch(function (e) { if (e && e.name !== 'AbortError') download(blob, fileName); });
      }
      download(blob, fileName);
    });
  }
  function download(blob, fileName) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fileName;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }

  var api = { stats: stats, draw: draw, share: share };
  if (typeof window !== 'undefined') window.LIFTLOG_SHARE = api;
  if (typeof module !== 'undefined') module.exports = api;
})();
