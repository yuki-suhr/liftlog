import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { clean, cleanCycle } = require('../sync-merge.js');

describe('repair saved data (crash fix)', () => {
  it('drops broken workouts, exercises and sets but keeps good ones', () => {
    const d = clean({ unit: 'lb', workouts: [null, 'x',
      { id: 'a', date: '2026-12-08', type: 'lower', exercises: [null, { name: 'Glute bridge', sets: [null, { reps: '10', weight: '70' }] }, { sets: null }] },
      { id: 'b', type: 'upper' }] });
    expect(d.workouts.length).toBe(2);
    expect(d.workouts[0].exercises).toEqual([{ name: 'Glute bridge', sets: [{ reps: '10', weight: '70' }] }, { name: '', sets: [] }]);
    expect(d.workouts[1].exercises).toEqual([]);
    expect(d.workouts[1].date).toMatch(/^\d{4}-\d\d-\d\d$/);
  });
  it('gives duplicate or missing ids a new id', () => {
    const d = clean({ workouts: [{ id: 'a', date: '2026-12-01', exercises: [] }, { id: 'a', date: '2026-12-02', exercises: [] }, { date: '2026-12-03', exercises: [] }] });
    expect(new Set(d.workouts.map((w) => w.id)).size).toBe(3);
  });
  it('fixes wrong-shaped settings', () => {
    const d = clean({ workouts: [], goals: {}, queued: [], colors: null, unit: 'stone' });
    expect(d.goals).toEqual([]);
    expect(d.queued).toBeUndefined();
    expect(d.unit).toBe('lb');
  });
  it('repairs period data', () => {
    const c = cleanCycle({ on: true, starts: ['', null, '2026-13-45', '2026-11-01', '2026-10-03', '2026-11-01'], ends: { '2026-11-01': null }, log: { '2026-11-02': null, '2026-11-03': { f: 'light' } }, cond: null, days: 'x' });
    expect(c.starts).toEqual(['2026-10-03', '2026-11-01']);
    expect(c.ends).toEqual({});
    expect(c.log).toEqual({ '2026-11-03': { f: 'light' } });
    expect(c.cond).toEqual([]);
    expect(c.days).toBe(5);
    expect(cleanCycle(null).starts).toEqual([]);
  });
});

describe('names you chose to keep (rename glitch fix)', () => {
  it('sync keeps the list of names you said to keep', () => {
    const { merge } = require('../sync-merge.js');
    const out = merge({ workouts: [], keep: ['machine hip thrust'], settingsUpdated: 2 }, { workouts: [], settingsUpdated: 1 });
    expect(out.keep).toEqual(['machine hip thrust']);
    expect(clean({ workouts: [], keep: 'x' }).keep).toEqual([]);
  });
});
