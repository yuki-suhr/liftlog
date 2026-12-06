// Period import: find period dates in text pasted (or read from a screenshot)
// from another period tracker. Works on English, Korean and Spanish dates.
// Returns period starts, oldest first: [{ date: 'YYYY-MM-DD', len: days or null }].
(function () {
  'use strict';
  var MONTHS = {
    jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4, may: 5, jun: 6, june: 6,
    jul: 7, july: 7, aug: 8, august: 8, sep: 9, sept: 9, september: 9, oct: 10, october: 10,
    nov: 11, november: 11, dec: 12, december: 12,
    ene: 1, enero: 1, febrero: 2, marzo: 3, abr: 4, abril: 4, mayo: 5, junio: 6, julio: 7, ago: 8, agosto: 8,
    septiembre: 9, set: 9, setiembre: 9, octubre: 10, noviembre: 11, dic: 12, diciembre: 12
  };
  var MN = Object.keys(MONTHS).sort(function (a, b) { return b.length - a.length; }).join('|');
  // Lines about the future (predictions in the other app) are skipped.
  var FUTURE = /next|predict|expected|upcoming|fertil|ovulat|forecast|pr[oó]xim|previst|esperad|f[eé]rtil|ovulaci|다음|예정|예상|배란|가임/i;
  var RANGE = /^\s*(?:-|–|—|~|to|until|thru|through|a|al|hasta|부터|에서)\s*(?:~|-)?\s*$/i;

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dnum(y, m, d) { return Date.UTC(y, m - 1, d) / 864e5; }
  function iso(n) { var x = new Date(n * 864e5); return x.getUTCFullYear() + '-' + pad(x.getUTCMonth() + 1) + '-' + pad(x.getUTCDate()); }
  function valid(y, m, d) { if (!(m >= 1 && m <= 12 && d >= 1 && d <= 31)) return false; var x = new Date(Date.UTC(y || 2000, m - 1, d)); return x.getUTCDate() === d; }

  // All dates in one line, in order: { i, end, y, m, d }.
  function findDates(line, dayFirst) {
    var pats = [
      [/(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/g, function (a) { return { y: +a[1], m: +a[2], d: +a[3] }; }],
      [/(?:(\d{4})\s*년\s*)?(\d{1,2})\s*월\s*(\d{1,2})\s*일?/g, function (a) { return { y: a[1] ? +a[1] : null, m: +a[2], d: +a[3] }; }],
      [new RegExp('\\b(' + MN + ')\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?:,?\\s+(\\d{4}))?', 'gi'),
        function (a) { return { y: a[3] ? +a[3] : null, m: MONTHS[a[1].toLowerCase()], d: +a[2] }; }],
      [new RegExp('\\b(\\d{1,2})(?:st|nd|rd|th|º)?\\.?\\s+(?:de\\s+)?(' + MN + ')\\b\\.?(?:,?\\s+(?:de\\s+)?(\\d{4}))?', 'gi'),
        function (a) { return { y: a[3] ? +a[3] : null, m: MONTHS[a[2].toLowerCase()], d: +a[1] }; }],
      [/\b(\d{1,2})[/.](\d{1,2})(?:[/.](\d{4}|\d{2}))?\b/g, function (a) {
        var p = +a[1], q = +a[2], y = a[3] ? (a[3].length === 2 ? 2000 + +a[3] : +a[3]) : null;
        if (p > 12 || (dayFirst && q <= 12)) return { y: y, m: q, d: p };
        return { y: y, m: p, d: q };
      }]
    ];
    var found = [];
    pats.forEach(function (P) {
      var re = P[0], a; re.lastIndex = 0;
      while ((a = re.exec(line))) {
        var o = P[1](a);
        if (o.m && valid(o.y, o.m, o.d)) { o.i = a.index; o.end = a.index + a[0].length; found.push(o); }
      }
    });
    // Keep the earliest, longest match where they overlap.
    found.sort(function (a, b) { return a.i - b.i || (b.end - b.i) - (a.end - a.i); });
    var out = [];
    found.forEach(function (f) { if (!out.length || f.i >= out[out.length - 1].end) out.push(f); });
    // "Nov 3–8": a bare day after a dash ends the range in the same month.
    var more = [];
    out.forEach(function (f, k) {
      var rest = line.slice(f.end), mm = rest.match(/^\s*(?:-|–|—|~|to|a|al)\s*(\d{1,2})\b(?![/.\d]|\s*(?:월|[a-zA-Z]))/);
      if (mm && (!out[k + 1] || out[k + 1].i > f.end + mm[0].length) && valid(f.y, f.m, +mm[1]) && +mm[1] >= f.d) {
        more.push({ i: f.end + mm[0].length - mm[1].length, end: f.end + mm[0].length, y: f.y, m: f.m, d: +mm[1], rangeEnd: true });
      }
    });
    return out.concat(more).sort(function (a, b) { return a.i - b.i; });
  }

  // No year written: the latest date on or before today.
  function withYear(o, todayN, ty) {
    if (o.y) return dnum(o.y, o.m, o.d);
    for (var y = ty + 1; y > ty - 30; y--) { if (valid(y, o.m, o.d) && dnum(y, o.m, o.d) <= todayN) return dnum(y, o.m, o.d); }
    return null;
  }

  function parse(text, todayIso, lang) {
    var t = (todayIso || new Date().toISOString().slice(0, 10)).split('-');
    var todayN = dnum(+t[0], +t[1], +t[2]), ty = +t[0];
    var dayFirst = lang === 'es';
    var spans = []; // [startN, endN or null]
    // Common screenshot-reading slips: "0ct" for Oct, "l" or "I" for 1 next to digits.
    text = String(text || '').replace(/\b0ct/gi, 'Oct').replace(/\b0ctubre/gi, 'octubre').replace(/(\d)[lI](?=\d|\b)/g, '$11').replace(/\b[lI](\d)/g, '1$1');
    text.split(/\r?\n/).forEach(function (line) {
      if (!line.trim() || FUTURE.test(line)) return;
      var ds = findDates(line, dayFirst);
      for (var k = 0; k < ds.length; k++) {
        var a = withYear(ds[k], todayN, ty);
        if (a === null || a > todayN) continue;
        var b = ds[k + 1], between = b ? line.slice(ds[k].end, b.i) : '';
        if (b && (b.rangeEnd || RANGE.test(between))) {
          var bo = b.y ? b : { m: b.m, d: b.d, y: null };
          var e = bo.y ? dnum(bo.y, bo.m, bo.d) : withYear(bo, todayN + 400, ty + 1);
          // Year rolls over: Dec 29 – Jan 3.
          if (e !== null && e < a) { e = dnum(new Date(a * 864e5).getUTCFullYear() + 1, bo.m, bo.d); }
          if (e !== null && e - a >= 0 && e - a < 15) { spans.push([a, e]); k++; continue; }
        }
        spans.push([a, null]);
      }
    });
    spans.sort(function (x, y) { return x[0] - y[0]; });
    // Dates within 10 days of a start belong to that same period.
    var out = [];
    spans.forEach(function (s) {
      var last = out[out.length - 1];
      if (last && s[0] - last.n < 11) {
        var end = Math.max(s[1] || s[0], last.e || last.n);
        if (end - last.n < 15) last.e = end;
        return;
      }
      out.push({ n: s[0], e: s[1] });
    });
    return out.map(function (o) { return { date: iso(o.n), len: o.e && o.e > o.n ? o.e - o.n + 1 : null }; });
  }

  window.LIFTLOG_PERIODS = { parse: parse };
})();
