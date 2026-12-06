// Optional, free AI helper for Import from Notes.
// Lines the normal reader (notes-import.js) can't read are rewritten by a small
// AI model into the plain format it does read, then the whole note is read again.
// The model runs ON THIS DEVICE (nothing is sent to a server, nothing to pay):
//   1. Chrome's built-in AI (Gemini Nano, Prompt API) when the browser has it, or
//   2. a small open model (Qwen2.5 0.5B) run in the browser with Transformers.js + WebGPU.
// If neither works, the button just says so. The normal import never depends on this.
(function () {
  'use strict';

  var TJS = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.min.js';
  var MODEL = 'onnx-community/Qwen2.5-0.5B-Instruct';
  var SIZE = { q4f16: 480, q4: 790 }; // MB, one-time download
  var CACHE = 'transformers-cache';   // where Transformers.js keeps the model
  var READY = 'liftlog.aiModel';      // localStorage: model already downloaded
  var MAX_LINES = 40;

  var SYSTEM = [
    'You rewrite one line from a gym notebook so a simple program can read it.',
    'Answer with ONE line in this format and nothing else:',
    'DATE NAME REPS (WEIGHT), REPS (WEIGHT)',
    '- DATE: copy the date at the start of the line exactly (like 11.25 or 12/2). Leave it out if there is none.',
    '- NAME: the exercise. If the line does not say one, use the heading.',
    '- One "REPS (WEIGHT)" per set. Several sets with the same numbers: SETS REPS (WEIGHT), like 3 10 (70). No weight: just REPS.',
    '- Cardio: DATE NAME MINUTES min',
    '- Use only numbers that are in the line. Never make up numbers.',
    '- If the line is not a workout (a comment or a feeling), answer SKIP.'
  ].join('\n');

  var EXAMPLES = [
    ['GLUTE BRIDGE', '-11.25 the most recent one is i did 8 reps of 65', '11.25 Glute bridge 8 (65)'],
    ['', 'did hip thrusts three sets of ten with 95', 'Hip thrust 3 10 (95)'],
    ['', 'lat pulldown first set 12 reps at 50 then 10 at 60', 'Lat pulldown 12 (50), 10 (60)'],
    ['', 'felt really tired today, slept badly', 'SKIP'],
    ['STAIRMASTER', '12/2 did about 12 minutes before legs', '12/2 Stairmaster 12 min']
  ];

  function userMsg(heading, line) {
    return (heading ? 'Heading: ' + heading + '\n' : 'Heading: (none)\n') + 'Line: ' + line;
  }

  // Chat messages for one line (system rules + a few worked examples).
  function messages(line, heading) {
    var m = [{ role: 'system', content: SYSTEM }];
    EXAMPLES.forEach(function (e) {
      m.push({ role: 'user', content: userMsg(e[0], e[1]) });
      m.push({ role: 'assistant', content: e[2] });
    });
    m.push({ role: 'user', content: userMsg(heading, line) });
    return m;
  }

  // The nearest heading above a line ("GLUTE BRIDGE"): a short line with no digits.
  function headingFor(lines, at) {
    for (var i = at - 1; i >= 0; i--) {
      var l = String(lines[i] || '').replace(/^\s*[-•*–·]+\s*/, '').trim();
      if (!l || /\d/.test(l)) continue;
      if (l.split(/\s+/).length <= 4 && /[a-z가-힣À-ɏ]/i.test(l)) return l;
    }
    return '';
  }

  var WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
    eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17,
    eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, a: 1, an: 1, once: 1, twice: 2 };
  // Every number in a text, including number words ("three sets of ten").
  function numbersIn(text) {
    var out = {};
    String(text).toLowerCase().replace(/\d+(?:\.\d+)?/g, function (n) { out[String(parseFloat(n))] = true; return ' '; })
      .replace(/[a-z]+/g, function (w) { if (WORDS[w]) out[WORDS[w]] = true; return w; });
    return out;
  }

  // Turn the model's answer into one safe line, or null when it should be ignored.
  // Guard against made-up numbers: every number in the answer must be in the original.
  function cleanReply(reply, original) {
    var line = String(reply || '').replace(/```[a-z]*/gi, '').split('\n')
      .map(function (l) { return l.trim(); }).filter(Boolean)[0] || '';
    line = line.replace(/^(?:answer|output|line|rewritten)\s*:\s*/i, '').replace(/^["'`]+|["'`]+$/g, '').trim();
    if (!line || /^skip\b/i.test(line) || line.length > 200) return null;
    if (!/\d/.test(line) || !/[a-z가-힣À-ɏ]/i.test(line)) return null;
    var have = numbersIn(original);
    var nums = line.match(/\d+(?:\.\d+)?/g) || [];
    for (var i = 0; i < nums.length; i++) if (!have[String(parseFloat(nums[i]))]) return null;
    if (line.toLowerCase() === String(original).trim().toLowerCase()) return null;
    return line;
  }

  // Put rewritten lines back in place. Returns the new text and which lines changed.
  function applyRewrites(text, rewrites) {
    var lines = String(text || '').replace(/\r/g, '').split('\n'), marked = {};
    Object.keys(rewrites).forEach(function (at) {
      var nu = rewrites[at];
      if (nu == null || lines[at] == null) return;
      marked[at] = lines[at].trim();
      // Keep a leading "-" bullet so the line still looks like the ones around it.
      lines[at] = (/^\s*[-•*–]/.test(lines[at]) ? '-' : '') + nu;
    });
    return { text: lines.join('\n'), marked: marked };
  }

  // Ask the AI about every unread line, then read the note again.
  // ask(messages) -> Promise<string>. onStep(done, total). shouldStop() -> true to stop early.
  function fixSkipped(text, parseFn, parseOpts, ask, onStep, shouldStop) {
    var first = parseFn(text, parseOpts);
    var todo = (first.skippedAt || []).slice(0, MAX_LINES);
    var lines = String(text || '').replace(/\r/g, '').split('\n');
    var rewrites = {}, i = 0;
    function next() {
      if (i >= todo.length || (shouldStop && shouldStop())) return Promise.resolve();
      var s = todo[i++], raw = lines[s.at] != null ? lines[s.at].trim() : s.line;
      if (onStep) onStep(i, todo.length);
      return Promise.resolve(ask(messages(raw, headingFor(lines, s.at)))).then(function (reply) {
        rewrites[s.at] = cleanReply(reply, raw);
      }, function () { rewrites[s.at] = null; }).then(next);
    }
    return next().then(function () {
      var r = applyRewrites(text, rewrites);
      var o = {}; for (var k in parseOpts) o[k] = parseOpts[k];
      o.marked = r.marked;
      var list = parseFn(r.text, o);
      var still = {}; (list.skippedAt || []).forEach(function (s) { still[s.at] = true; });
      var fixed = Object.keys(r.marked).filter(function (at) { return !still[at]; })
        .map(function (at) { return { from: r.marked[at], to: r.text.split('\n')[at].trim() }; });
      return { list: list, tried: todo.length, fixed: fixed };
    });
  }

  // ---------- engines (browser only) ----------
  var g = typeof window !== 'undefined' ? window : {};
  var LM_OPTS = { expectedInputs: [{ type: 'text', languages: ['en'] }], expectedOutputs: [{ type: 'text', languages: ['en'] }] };

  // Which free on-device AI this browser can use, if any.
  // -> { kind: 'chrome'|'web', download: MB or 0 } or null.
  function pick() {
    var chrome = Promise.resolve(null);
    if (g.LanguageModel && g.LanguageModel.availability) {
      chrome = g.LanguageModel.availability(LM_OPTS).then(function (a) {
        return a && a !== 'unavailable' ? { kind: 'chrome', download: a === 'available' ? 0 : -1 } : null;
      }, function () { return null; });
    }
    return chrome.then(function (c) {
      if (c) return c;
      var gpu = g.navigator && g.navigator.gpu;
      if (!gpu) return null;
      if (g.navigator.deviceMemory && g.navigator.deviceMemory < 4) return null;
      return gpu.requestAdapter().then(function (ad) {
        if (!ad) return null;
        var dtype = ad.features && ad.features.has('shader-f16') ? 'q4f16' : 'q4';
        var have = false; try { have = g.localStorage.getItem(READY) === MODEL + ':' + dtype; } catch (e) { /* private mode */ }
        return { kind: 'web', dtype: dtype, download: have ? 0 : SIZE[dtype] };
      }, function () { return null; });
    });
  }

  // Load the engine. onProgress(fraction 0..1). -> Promise<ask(messages) -> Promise<string>>
  function load(engine, onProgress) {
    if (engine.kind === 'chrome') {
      var o = {}; for (var k in LM_OPTS) o[k] = LM_OPTS[k];
      o.initialPrompts = [{ role: 'system', content: SYSTEM }];
      o.monitor = function (m) { m.addEventListener('downloadprogress', function (e) { if (onProgress) onProgress(e.loaded); }); };
      return g.LanguageModel.create(o).then(function (base) {
        return function (msgs) {
          // A fresh copy per line, so earlier lines don't leak into the next answer.
          return base.clone().then(function (s) {
            return s.prompt(msgs.slice(1).map(function (m) { return { role: m.role, content: m.content }; }))
              .then(function (r) { s.destroy(); return r; });
          });
        };
      });
    }
    var files = {};
    return import(TJS).then(function (T) {
      T.env.allowLocalModels = false;
      return T.pipeline('text-generation', MODEL, {
        device: 'webgpu', dtype: engine.dtype,
        progress_callback: function (p) {
          if (p.status !== 'progress' || !p.total) return;
          files[p.file] = [p.loaded, p.total];
          var a = 0, b = 0; for (var f in files) { a += files[f][0]; b += files[f][1]; }
          if (onProgress && b) onProgress(a / b);
        }
      });
    }).then(function (gen) {
      try { g.localStorage.setItem(READY, MODEL + ':' + engine.dtype); } catch (e) { /* ok */ }
      return function (msgs) {
        return gen(msgs, { max_new_tokens: 64, do_sample: false }).then(function (out) {
          var t = out && out[0] && out[0].generated_text;
          return Array.isArray(t) ? t[t.length - 1].content : String(t || '');
        });
      };
    });
  }

  // Free up the space the downloaded model uses.
  function forget() {
    try { g.localStorage.removeItem(READY); } catch (e) { /* ok */ }
    return g.caches ? g.caches.delete(CACHE) : Promise.resolve(false);
  }
  function downloaded() {
    try { return !!g.localStorage.getItem(READY); } catch (e) { return false; }
  }

  var api = { messages: messages, headingFor: headingFor, numbersIn: numbersIn, cleanReply: cleanReply,
    applyRewrites: applyRewrites, fixSkipped: fixSkipped, pick: pick, load: load, forget: forget, downloaded: downloaded,
    SYSTEM: SYSTEM, MODEL: MODEL };
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.LIFTLOG_AI = api;
})();
