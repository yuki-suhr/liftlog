import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { renameIn, fixShortNames } = require('../names.js');
const { merge, clean } = require('../sync-merge.js');

const ALIAS = { rdl: 'Romanian deadlift', 'hip thrusts': 'Hip thrust' };
const ex = (name, ...w) => ({ name, sets: w.map((x) => ({ reps: '10', weight: String(x) })) });
const workout = (...exercises) => ({ id: 'w1', date: '2026-12-08', type: 'lower', exercises });

describe('exercise names (Dec 7 regression)', () => {
  it('auto-fix never touches a custom name like "Machine hip thrust"', () => {
    const w = workout(ex('Machine hip thrust', 90));
    expect(fixShortNames([w], ALIAS, [])).toBe(false);
    expect(w.exercises[0].name).toBe('Machine hip thrust');
  });

  it('auto-fix never merges two exercises (section disappearing)', () => {
    const w = workout(ex('Hip thrust', 100), ex('Hip thrusts', 80));
    fixShortNames([w], ALIAS, []);
    expect(w.exercises.map((e) => e.name)).toEqual(['Hip thrust', 'Hip thrusts']);
    expect(w.exercises[1].sets.length).toBe(1);
  });

  it('auto-fix skips names you chose to keep, still fixes plain shorthand', () => {
    const a = workout(ex('RDL', 60)), b = workout(ex('RDL', 60));
    fixShortNames([a], ALIAS, ['rdl']);
    fixShortNames([b], ALIAS, []);
    expect(a.exercises[0].name).toBe('RDL');
    expect(b.exercises[0].name).toBe('Romanian deadlift');
  });

  it('rename changes only that exercise, keeping sets, and does not swallow similar ones', () => {
    const w = workout(ex('Hip thrust', 100, 110), ex('Glute bridge', 70));
    renameIn(w, 'Hip thrust', 'Machine hip thrust');
    expect(w.exercises).toEqual([ex('Machine hip thrust', 100, 110), ex('Glute bridge', 70)]);
    const v = workout(ex('Hip thrust', 100), ex('Machine hip thrust', 90));
    renameIn(v, 'Hip thrust', 'Barbell hip thrust');
    expect(v.exercises.map((e) => e.name)).toEqual(['Barbell hip thrust', 'Machine hip thrust']);
  });

  it('rename onto a name already in the workout joins it (no duplicate, no lost sets)', () => {
    const w = workout(ex('Squat', 100), ex('Goblet squat', 40));
    renameIn(w, 'Goblet squat', 'Squat');
    expect(w.exercises).toEqual([ex('Squat', 100, 40)]);
  });

  it('cloud sync keeps a renamed custom name and every set', () => {
    const local = { workouts: [{ ...workout(ex('Machine hip thrust', 90, 100)), updated: 2 }], keep: ['machine hip thrust'], settingsUpdated: 2 };
    const cloud = { workouts: [{ ...workout(ex('Hip thrust', 90)), updated: 1 }], settingsUpdated: 1 };
    const out = clean(merge(local, clean(cloud)));
    fixShortNames(out.workouts, ALIAS, out.keep);
    expect(out.workouts[0].exercises).toEqual([ex('Machine hip thrust', 90, 100)]);
  });
});
