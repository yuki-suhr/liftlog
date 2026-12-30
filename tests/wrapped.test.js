import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const R = require('../wrapped.js');
const ex = (name, sets, more) => ({ name, sets: sets.map(([reps, weight, done]) => ({ reps, weight, ...(done === false ? { done } : {}) })), ...more });
const w = (date, type, exercises, more) => ({ date, type, exercises, ...more });
const run = (list) => R.stats(list, 2026, { eidOf: (e) => e.name.toLowerCase() });

describe('yearly wrapped', () => {
  it('shows only Dec 25 to 31', () => {
    expect(['2026-12-24', '2026-12-25', '2026-12-31', '2027-01-01', '2026-11-25'].map(R.season)).toEqual([null, 2026, 2026, null, null]);
  });
  it('counts this year, but pounds gained go back to the first log', () => {
    const s = run([
      w('2026-05-01', 'lower', [ex('Glute bridge', [['10', '100'], ['8-8', '110']]), ex('Squat', [['5', '50']])]),
      w('2025-11-01', 'lower', [ex('Glute bridge', [['10', '70']])]),
      w('2026-06-01', 'lower', [ex('Glute bridge', [['10', '90'], ['10', '500', false]])]),
      w('2026-06-02', 'core', [ex('Plank', [['60', '10']])]),
      w('2026-06-03', 'cardio', [ex('Stairmaster', [['10', '']])], { cardio: { minutes: '5' } }),
      w('2026-06-04', 'upper', [ex('Row', [['10', '50', false]])])
    ]);
    expect(s.days).toBe(5); // like the calendar: a day counts once, even with nothing ticked
    expect(s.minutes).toBe(15);
    expect(s.types).toEqual([{ type: 'lower', n: 2 }, { type: 'core', n: 1 }]);
    expect(s.favorite).toEqual({ name: 'Glute bridge', days: 2 });
    expect(s.gains).toEqual([{ name: 'Glute bridge', gym: 'g1', variation: '', from: 70, to: 110, add: 40 }]);
    expect(s.gained).toBe(40);
    expect(s.volume).toBe(1000 + 16 * 110 + 250 + 900 + 600);
  });
  it('never calls a different gym or machine a gain', () => {
    const s = run([
      w('2026-01-02', 'upper', [ex('Row', [['10', '80']], { variation: 'Cable' })]),
      w('2026-01-03', 'upper', [ex('Row', [['10', '120']], { variation: 'Machine' })]),
      w('2026-01-04', 'upper', [ex('Row', [['10', '140']], { variation: 'Cable' })], { gym: 'g2' })
    ]);
    expect(s.gains).toEqual([]);
  });
  it('counts days, not workouts: two in one day is one day', () => {
    const s = run([w('2026-01-01', 'lower', [ex('Squat', [['5', '50']])]), w('2026-01-01', 'lower', [ex('Squat', [['5', '50']])]), w('2026-01-01', 'core', [ex('Plank', [['60', '']])])]);
    expect(s.days).toBe(1);
    expect(s.types).toEqual([{ type: 'lower', n: 1 }, { type: 'core', n: 1 }]);
    expect(s.favorite.days).toBe(1);
  });
  it('is empty with no workouts', () => {
    expect(run([])).toMatchObject({ days: 0, any: false, favorite: null, gained: 0, volume: 0 });
  });
});
