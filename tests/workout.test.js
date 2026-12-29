import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const W = require('../workout.js');
const { renameEntry, renameEid, fixShortNames } = require('../names.js');
const { merge, clean } = require('../sync-merge.js');

const ALIAS = { rdl: 'Romanian deadlift' };
const key = (n) => W.nameKey(n, ALIAS, {});
let n = 0;
const newId = () => 'r' + (++n);
const set = (reps, weight, extra = {}) => ({ reps: String(reps), weight: String(weight), ...extra });
const plan = (reps, weight) => set(reps, weight, { done: false });
const ex = (name, sets, extra = {}) => ({ name, sets, ...extra });
const wk = (id, date, exercises, extra = {}) => ({ id, date, type: 'lower', exercises, ...extra });
const eidOf = (e) => e.eid;

describe('add and copy sets', () => {
  it('+ Add set adds exactly one new, separate set', () => {
    const e = ex('Glute bridge', [set(10, 70), set(10, 100)]);
    const s = W.addSet(e);
    expect(e.sets.length).toBe(3);
    expect(s).toEqual({ reps: '10', weight: '100', done: false });
    s.weight = '110';
    expect(e.sets[1].weight).toBe('100'); // not linked to the set it came from
  });
  it('Copy duplicates numbers right after, never overwriting the other sets', () => {
    const e = ex('Glute bridge', [set(10, 70), set(10, 100), set(8, 110)]);
    W.copySet(e, 0);
    expect(e.sets.map((s) => s.weight)).toEqual(['70', '70', '100', '110']);
    expect(e.sets[1]).toEqual({ reps: '10', weight: '70', done: false, typed: { reps: 1, weight: 1 } });
    e.sets[1].weight = '80';
    expect(e.sets[0].weight).toBe('70');
  });
  it('Copy of a set with only hints stays a hint', () => {
    const e = ex('Leg press', [plan(10, 90)]);
    W.copySet(e, 0);
    expect(e.sets[1]).toEqual({ reps: '10', weight: '90', done: false });
  });
});

describe('what counts as real data', () => {
  it('hints are not data; typed or ticked numbers are', () => {
    expect(W.setHasData(plan(10, 90))).toBe(false);
    expect(W.setHasData(set(10, 90, { done: false, typed: { weight: 1 } }))).toBe(true);
    expect(W.setHasData(set(10, 90))).toBe(true); // ticked / old data
  });
});

describe('Finished: skip empty exercises', () => {
  it('drops only untouched exercises, keeps partly done ones with every set', () => {
    const w = wk('w', '2026-12-09', [
      ex('Hip thrust', [set(10, 100), plan(10, 110), plan(8, 120)]),
      ex('Leg press', [plan(10, 90), plan(10, 90)]),
      ex('Leg curl', [plan(10, 40), set(12, 45, { done: false, typed: { reps: 1, weight: 1 } })]),
      ex('Abductor', [plan('', '')])
    ]);
    expect(W.skipEmpty(w)).toBe(2);
    expect(w.exercises.map((e) => e.name)).toEqual(['Hip thrust', 'Leg curl']);
    expect(w.exercises[0].sets.length).toBe(3);
    expect(w.exercises[1].sets[1].weight).toBe('45');
  });
  it('a day with typed-but-unticked numbers is not empty (was deleted on leaving)', () => {
    const w = wk('w', '2026-12-09', [ex('Hip thrust', [set('', 120, { done: false, typed: { weight: 1 } })])]);
    expect(W.hasData(w)).toBe(true);
    expect(W.hasData(wk('v', '2026-12-09', [ex('Hip thrust', [plan(10, 100)])]))).toBe(false);
  });
});

describe('suggestions', () => {
  const day = (id, date, names, extra) => wk(id, date, names.map((nm) => ex(nm, [set(10, 50)], { eid: 'n:' + nm.toLowerCase() })), extra);
  it('suggests usual exercises; one skipped last time still comes back', () => {
    const list = [
      day('c', '2026-12-08', ['Hip thrust', 'Leg press']),
      day('b', '2026-12-05', ['Hip thrust', 'Leg press', 'Leg curl']),
      day('a', '2026-12-02', ['Hip thrust', 'Leg curl', 'Once only'])
    ];
    expect(W.usual(list, 'lower', eidOf).map((e) => e.name)).toEqual(['Hip thrust', 'Leg press', 'Leg curl']);
  });
  it('untouched suggestions in a saved day do not count as done', () => {
    const c = day('c', '2026-12-08', ['Hip thrust']);
    c.exercises.push(ex('Leg curl', [plan(10, 40)], { eid: 'n:leg curl' }));
    const list = [c, day('b', '2026-12-05', ['Hip thrust'])];
    expect(W.usual(list, 'lower', eidOf).map((e) => e.name)).toEqual(['Hip thrust']);
  });
  it('ignores easy days and other day types', () => {
    const list = [day('e', '2026-12-08', ['Light walk'], { easy: true }), { ...day('u', '2026-12-07', ['Row']), type: 'upper' }, day('b', '2026-12-05', ['Squat'])];
    expect(W.usual(list, 'lower', eidOf).map((e) => e.name)).toEqual(['Squat']);
  });
});

describe('suggestions by how often, per day type', () => {
  const d = (id, type, names) => ({ id, date: '2026-12-0' + id.length, type, exercises: names.map((nm) => ex(nm, [set(10, 50)], { eid: 'n:' + nm.toLowerCase() })) });
  it('ranks by how often you did it on that day type, never mixing types', () => {
    const list = [d('a', 'upper', ['Row']), d('b', 'upper', ['Lat pulldown', 'Row']), d('c', 'upper', ['Lat pulldown']), d('e', 'upper', ['Lat pulldown', 'Curl']),
      d('f', 'lower', ['Hip thrust']), d('g', 'lower', ['Hip thrust']), d('h', 'lower', ['Hip thrust']), d('i', 'lower', ['Hip thrust'])];
    expect(W.freq(list, 'upper', eidOf).map((r) => [r.ex.name, r.n])).toEqual([['Lat pulldown', 3], ['Row', 2], ['Curl', 1]]);
    expect(W.freq(list, 'core', eidOf)).toEqual([]);
  });
  it('untouched suggestions do not count', () => {
    const w = d('a', 'upper', ['Row']); w.exercises.push(ex('Fly', [plan(10, 20)], { eid: 'n:fly' }));
    expect(W.freq([w], 'upper', eidOf).map((r) => r.ex.name)).toEqual(['Row']);
  });
});

describe('exercise ids', () => {
  it('old data gets the same ids on every phone and on every refresh', () => {
    const mk = () => [wk('w1', '2026-12-01', [ex('RDL', [set(8, 60)]), ex('Hip thrust', [set(10, 100)]), ex('Machine hip thrust', [set(10, 90)])]),
      wk('w2', '2026-12-03', [ex('Romanian deadlift', [set(8, 65)])])];
    const a = mk(), b = mk();
    W.ensureIds(a, key, true, newId);
    W.ensureIds(b, key, true, newId);
    expect(a).toEqual(b);
    expect(a[0].exercises[0].eid).toBe(a[1].exercises[0].eid); // real alias
    expect(a[0].exercises[1].eid).not.toBe(a[0].exercises[2].eid); // similar name, different exercise
    const again = JSON.stringify(a);
    expect(W.ensureIds(a, key, true, newId)).toBe(false);
    expect(JSON.stringify(a)).toBe(again);
  });
  it('adding ids never changes names, sets or dates', () => {
    const w = [wk('w1', '2026-12-01', [ex('hip  Thrust ', [set(10, 100)])])];
    W.ensureIds(w, key, true, newId);
    expect(w[0].exercises[0].name).toBe('hip  Thrust ');
    expect(w[0].exercises[0].sets).toEqual([set(10, 100)]);
    expect(w[0].date).toBe('2026-12-01');
  });
  it('a new exercise does not take the id of one you renamed away', () => {
    const w = [wk('w1', '2026-12-01', [ex('Machine hip thrust', [set(10, 90)], { id: 'x', eid: 'n:hip thrust' })]),
      wk('w2', '2026-12-09', [ex('Hip thrust', [plan(10, 100)])])];
    W.ensureIds(w, key, false, newId);
    expect(w[1].exercises[0].eid).not.toBe('n:hip thrust');
  });
});

describe('renaming', () => {
  it('rename here keeps your name and marks it as yours', () => {
    const w = wk('w', '2026-12-09', [ex('Hip thrust', [set(10, 100)], { id: 'a', eid: 'n:hip thrust' })]);
    renameEntry(w, w.exercises[0], 'Machine hip thrust', 'e:1', 5);
    expect(w.exercises[0]).toMatchObject({ name: 'Machine hip thrust', eid: 'e:1', named: 5 });
    expect(w.exercises[0].sets).toEqual([set(10, 100)]);
  });
  it('rename everywhere changes that exercise only, not similar ones', () => {
    const list = [wk('a', '2026-12-01', [ex('RDL', [set(8, 60)], { eid: 'n:romanian deadlift' }), ex('Single leg RDL', [set(8, 20)], { eid: 'n:single leg rdl' })]),
      wk('b', '2026-12-05', [ex('Romanian deadlift', [set(8, 65)], { eid: 'n:romanian deadlift' })])];
    renameEid(list, 'n:romanian deadlift', 'DB RDL', null, 7);
    expect(list.map((w) => w.exercises.map((e) => e.name))).toEqual([['DB RDL', 'Single leg RDL'], ['DB RDL']]);
  });
  it('merge joins another exercise into the one you picked, keeping every set', () => {
    const list = [wk('a', '2026-12-01', [ex('Tricep press', [set(10, 40)], { eid: 'n:tricep press' })]),
      wk('b', '2026-12-05', [ex('Tricep press', [set(10, 45)], { eid: 'n:tricep press' }), ex('Tricep press machine', [set(10, 50)], { eid: 'n:tricep press machine' })])];
    renameEid(list, 'n:tricep press', 'Tricep press machine', 'n:tricep press machine', 7);
    expect(list.map((w) => w.exercises.map((e) => [e.name, e.eid, e.sets.length]))).toEqual([
      [['Tricep press machine', 'n:tricep press machine', 1]], [['Tricep press machine', 'n:tricep press machine', 2]]]);
  });
  it('merged Cable and Machine in one workout stay two entries, and both come back next time', () => {
    const w = wk('a', '2026-12-05', [ex('Lat pulldown machine', [set(10, 100)], { eid: 'm', variation: 'Machine' }), ex('Lat pulldown cable', [set(10, 60)], { eid: 'c', variation: 'Cable' })]);
    renameEid([w], 'c', 'Lat pulldown machine', 'm', 7);
    expect(w.exercises.map((e) => [e.eid, e.variation, e.sets.length])).toEqual([['m', 'Machine', 1], ['m', 'Cable', 1]]);
    expect(W.usual([w], 'lower', eidOf).map((e) => e.variation)).toEqual(['Machine', 'Cable']);
  });
  it('auto-fix of short names never touches a name you set by hand', () => {
    const w = wk('w', '2026-12-09', [ex('RDL', [set(8, 60)], { named: 3 })]);
    expect(fixShortNames([w], ALIAS, [])).toBe(false);
    expect(w.exercises[0].name).toBe('RDL');
  });
});

describe('sync', () => {
  it('your rename survives an older copy edited on another phone', () => {
    const mine = wk('w', '2026-12-09', [ex('Machine hip thrust', [set(10, 90)], { id: 'a', eid: 'e:1', named: 100 })], { updated: 100 });
    const other = wk('w', '2026-12-09', [ex('Hip thrust', [set(10, 90), set(10, 95)], { id: 'a', eid: 'n:hip thrust' })], { updated: 200 });
    const out = merge({ workouts: [mine] }, { workouts: [other] });
    expect(out.workouts[0].exercises[0]).toMatchObject({ name: 'Machine hip thrust', eid: 'e:1', named: 100 });
    expect(out.workouts[0].exercises[0].sets.length).toBe(2); // the other phone's newer sets stay
  });
  it('never drops or merges workouts; repair ids are the same on every phone', () => {
    const raw = () => ({ workouts: [{ id: 'a', date: '2026-12-01', exercises: [] }, { id: 'a', date: '2026-12-02', exercises: [] }, { date: '2026-12-03', created: 9, exercises: [] }] });
    const x = clean(raw()), y = clean(raw());
    expect(x.workouts.map((w) => w.id)).toEqual(y.workouts.map((w) => w.id));
    expect(new Set(x.workouts.map((w) => w.id)).size).toBe(3);
  });
});

describe('Same as last time', () => {
  it('ticks untouched sets that have last time numbers, leaves typed and empty ones', () => {
    const w = { exercises: [{ name: 'Crunch', sets: [
      { reps: '20', weight: '', done: false },
      { reps: '15', weight: '', done: false, typed: { reps: 1 } },
      { reps: '', weight: '', done: false },
      { reps: '10', weight: '' }] }] };
    expect(W.sameAsLast(w, true)).toBe(1);
    expect(w.exercises[0].sets[0].done).toBe(false);
    expect(W.sameAsLast(w)).toBe(1);
    expect(w.exercises[0].sets.map((s) => s.done !== false)).toEqual([true, false, false, true]);
  });
});

describe('cardio in minutes', () => {
  it('cardio names are minutes on their own; your choice wins', () => {
    ['Stairmaster', 'Treadmill', 'Incline walk', 'Bike', 'Rowing machine', 'Running'].forEach((name) => expect(W.isMins({ name })).toBe(true));
    ['Walking lunge', 'Bicycle crunch', 'Seated row', 'Step-up', 'Plank'].forEach((name) => expect(W.isMins({ name })).toBe(false));
    expect(W.isMins({ name: 'Stairmaster', mins: false })).toBe(false);
    expect(W.isMins({ name: 'Boxing', mins: true })).toBe(true);
  });
  it('reads old numbers as minutes', () => {
    expect(W.minsText({ reps: '10', weight: '0' })).toBe('10');
    expect(W.minsText({ reps: '6-5', weight: '' })).toBe('6.5');
    expect(W.minsText({ reps: '', weight: '12' })).toBe('12');
    expect(W.minsText({ reps: '', weight: '' })).toBe('');
  });
});
