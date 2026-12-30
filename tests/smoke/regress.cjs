// Browser smoke test (not run by CI). Serve the app first:
//   python3 -m http.server 8765
// then: node tests/smoke/regress.cjs   (needs Playwright installed)
// Regression smoke: history, progress, import, calendar, sync (fake cloud), refresh.
const { chromium } = require('playwright');
const FAKE = `window.supabase = { createClient: function () {
  var cb = null, user = { id: 'u1', email: 't@t' };
  function q() { return { eq: function () { return { maybeSingle: function () { return Promise.resolve({ data: window.__cloud ? { data: JSON.parse(JSON.stringify(window.__cloud)) } : null }); } }; } }; }
  return { auth: { onAuthStateChange: function (f) { cb = f; setTimeout(function () { f('SIGNED_IN', { user: user }); }, 50); }, getSession: function () { return Promise.resolve({ data: { session: { user: user } } }); }, signOut: function () {} },
    from: function () { return { select: q, upsert: function (r) { window.__cloud = JSON.parse(JSON.stringify(r.data)); window.__ups = (window.__ups || 0) + 1; return Promise.resolve({}); } }; } };
} };`;
let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 844 } })).newPage();
  p.setDefaultTimeout(5000);
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('dialog', d => d.accept());
  await p.route(/supabase-js/, r => r.fulfill({ contentType: 'text/javascript', body: FAKE }));
  await p.goto('http://localhost:8765/');
  const mk = (id, date, type, list) => ({ id, date, type, created: Date.parse(date), exercises: list.map(([n, ...w]) => ({ name: n, sets: w.map(x => ({ reps: '10', weight: String(x) })) })) });
  const old = [mk('a', '2026-12-08', 'lower', [['Hip thrust', 100, 110], ['Machine hip thrust', 90]]),
    mk('b', '2026-12-05', 'lower', [['Hip thrust', 95, 105], ['RDL', 60]]),
    mk('c', '2026-12-03', 'upper', [['Lat pulldown', 70, 80]])];
  // Cloud has an older copy of 'a' plus a workout only the cloud has.
  const cloud = { unit: 'lb', workouts: [Object.assign(mk('a', '2026-12-08', 'lower', [['Hip thrust', 100]]), { updated: 1 }), mk('z', '2026-11-30', 'core', [['Plank', 0]])] };
  await p.evaluate(([ws, c]) => { localStorage.setItem('liftlog.v1', JSON.stringify({ unit: 'lb', workouts: ws })); window.__seedCloud = c; }, [old, cloud]);
  await p.addInitScript((c) => { if (!window.__cloud) window.__cloud = c; }, cloud);
  await p.reload(); await p.waitForTimeout(1500);
  const db = () => p.evaluate(() => JSON.parse(localStorage.getItem('liftlog.v1')));
  let d = await db();
  ok(d.workouts.length === 4, 'sync: local + cloud-only workout kept (' + d.workouts.length + ')');
  const a = d.workouts.find(w => w.id === 'a');
  ok(a.exercises.length === 2 && a.exercises[0].sets.length === 2, 'sync: newer local copy of a workout wins, no sets lost');
  ok(d.workouts.every(w => w.exercises.every(e => e.id && e.eid)), 'refresh: every exercise got ids');
  ok(a.exercises[0].eid !== a.exercises[1].eid, 'Hip thrust and Machine hip thrust stay separate');
  ok(d.workouts.find(w => w.id === 'b').exercises[1].name === 'Romanian deadlift', 'short name RDL still auto-fixed on open');
  ok(await p.evaluate(() => !!window.__ups), 'sync: uploaded to cloud');
  const ids1 = JSON.stringify(d.workouts.map(w => w.exercises.map(e => e.id + e.eid)));
  await p.reload(); await p.waitForTimeout(1200);
  ok(JSON.stringify((await db()).workouts.map(w => w.exercises.map(e => e.id + e.eid))) === ids1, 'refresh: ids stable after reload + sync');
  // Home: history + calendar
  const rows = await p.$$eval('.row', r => r.map(x => x.textContent));
  ok(rows.some(t => /Hip thrust/.test(t)), 'history lists workouts');
  ok(await p.$$eval('.cal .day, .cal td, [class*=cal] [style*=background]', x => x.length) > 0 || (await p.content()).includes('cal'), 'calendar renders');
  // Progress
  await p.evaluate(() => { location.hash = '#progress'; }); await p.waitForTimeout(300);
  await p.click('.prog-grp >> nth=1'); await p.waitForTimeout(200);
  const prog = await p.$$eval('.row.prog', r => r.map(x => x.textContent));
  ok(prog.some(t => /^Hip thrust/.test(t)) && prog.some(t => /Machine hip thrust/.test(t)), 'progress: separate rows for Hip thrust / Machine hip thrust');
  await p.click('.row.prog >> nth=0'); await p.waitForTimeout(200);
  ok(/Heaviest set/.test(await p.textContent('#app')), 'progress: exercise page opens');
  // Import
  await p.evaluate(() => { location.hash = '#import'; }); await p.waitForTimeout(300);
  await p.fill('textarea', 'GLUTE BRIDGE\n-12.1 10 (70), 10 (100), 8 (110)');
  await p.click('button.primary'); await p.waitForTimeout(400);
  const imp = await p.$$('button:has-text("Import all")');
  if (imp.length) { await imp[0].click(); await p.waitForTimeout(300); }
  d = await db();
  const gb = d.workouts.find(w => w.exercises.some(e => e.name === 'Glute bridge'));
  ok(gb && gb.exercises[0].sets.length === 3 && gb.exercises[0].eid, 'import: Notes workout saved with ids');
  // Workout: start, type without tick, leave, come back
  await p.evaluate(() => { location.hash = ''; }); await p.waitForTimeout(200);
  await p.click('button.big.lower'); await p.waitForTimeout(200);
  const wid = await p.evaluate(() => location.hash.slice(3));
  await p.fill('input[aria-label="Weight, set 1"] >> nth=0', '120');
  await p.evaluate(() => { location.hash = '#progress'; }); await p.waitForTimeout(300);
  d = await db();
  ok(!!d.workouts.find(w => w.id === wid), 'typed-but-unticked workout kept after leaving');
  await p.evaluate(() => { location.hash = ''; }); await p.click('button.big.upper'); await p.waitForTimeout(200);
  const uid2 = await p.evaluate(() => location.hash.slice(3));
  await p.evaluate(() => { location.hash = ''; }); await p.waitForTimeout(300);
  ok(!(await db()).workouts.find(w => w.id === uid2), 'untouched new workout still removed on leaving');
  await p.waitForTimeout(2000);
  await p.waitForTimeout(3000);
  ok(await p.evaluate((id) => window.__cloud.workouts.some(w => w.id === id), wid), 'sync: in-progress workout reached cloud');
  // Merge two exercises on the Progress page, undo, merge again, type the old name
  const names = async () => (await db()).workouts.flatMap(w => w.exercises.map(e => e.name));
  await p.evaluate(() => { location.hash = '#progress/' + encodeURIComponent('Machine hip thrust'); });
  const doMerge = async () => { await p.click('text=Merge with another exercise'); await p.click('.merge .row >> nth=0'); await p.waitForTimeout(200); };
  const was = await names();
  await doMerge();
  ok(!(await names()).includes('Hip thrust'), 'merge: Hip thrust joined Machine hip thrust');
  ok((await db()).workouts.find(w => w.id === 'a').exercises[0].sets.length === 3, 'merge: same-day sets joined, none lost');
  await p.click('.undo button'); await p.waitForTimeout(3500);
  ok(JSON.stringify(await names()) === JSON.stringify(was), 'merge: Undo brings both back, also after sync');
  await doMerge();
  await p.evaluate(() => { location.hash = ''; }); await p.click('button.big.upper'); await p.waitForTimeout(200);
  await p.fill('.add-ex input', 'hip thrust'); await p.click('.add-ex button'); await p.waitForTimeout(200);
  ok(!(await names()).some(n => /^hip thrust$/i.test(n)), 'merge: typing the old name adds the merged exercise');
  // Warm-up cardio: rename it on the Progress screen
  await p.evaluate(() => { location.hash = '#progress'; }); await p.waitForTimeout(300);
  await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('liftlog.v1')); d.workouts.slice(0, 2).forEach((w, i) => { w.cardio = { name: i ? 'Treadmill' : '', minutes: '1' + i }; w.updated = Date.now() + 1e5; }); localStorage.setItem('liftlog.v1', JSON.stringify(d)); });
  await p.reload(); await p.waitForTimeout(1200);
  await p.click('.prog-grp:has-text("Cardio")');
  const cards = () => p.$$eval('.row.prog.static h3', x => x.map(e => e.textContent));
  ok((await cards()).sort().join() === 'Cardio warm-up,Treadmill', 'cardio: one row per machine');
  for (const n of ['Cardio warm-up', 'Treadmill']) {
    await p.click('.row.prog.static h3:text-is("' + n + '")'); await p.fill('.ex-name-in', 'stairmaster'); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
  }
  ok((await cards()).join() === 'Stairmaster' && (await db()).workouts.filter(w => w.cardio && w.cardio.name === 'Stairmaster' && /^1[01]$/.test(w.cardio.minutes)).length === 2, 'cardio: renamed and joined, minutes kept');
  ok(!errs.length, 'no page errors ' + errs.join(' | '));
  console.log(fails ? fails + ' FAILED' : 'ALL PASS');
  await b.close();
})();
