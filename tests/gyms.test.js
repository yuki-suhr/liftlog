import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const G = require('../gyms.js');
const W = require('../workout.js');
const { merge, clean } = require('../sync-merge.js');
const ex = (name, ...sets) => ({ name, sets: sets.map(([reps, weight, more]) => ({ reps, weight, done: false, ...more })) });

describe('gyms', () => {
  it('starts with two gyms; old workouts belong to the usual one', () => {
    expect(G.list({}).map((g) => g.id)).toEqual(['g1', 'g2']);
    expect(G.of({})).toBe('g1');
  });
  it('a deleted gym leaves the picker but keeps its workouts; the next one becomes usual', () => {
    const db = { gyms: [{ id: 'g1', name: '', gone: true }, { id: 'g2', name: 'B' }] };
    expect(G.active(db).map((g) => g.id)).toEqual(['g2']);
    expect(G.home(db)).toBe('g2');
    expect(G.list(db)).toHaveLength(2);
    expect(G.home({})).toBe('g1');
  });
  it('machine weights stay in their gym; dumbbells and no-weight exercises are shared', () => {
    const here = { gym: 'g2' }, there = {};
    const c = (e) => G.counts(there, e, here, e);
    expect(c(ex('Leg press', ['10', '110']))).toBe(false);
    expect(c(ex('Dumbbell press', ['10', '20']))).toBe(true);
    expect(c(ex('Plank', ['60', '']))).toBe(true);
    expect(G.counts({ gym: 'g2' }, ex('Leg press', ['10', '90']), here, ex('Leg press'))).toBe(true);
  });
  it('switching gyms only changes grey hints, never ticked or typed numbers', () => {
    const e = ex('Leg press', ['10', '70', { done: true }], ['10', '100', { typed: { weight: 1 } }], ['8', '110'], ['10', '0']);
    G.rehint(e, null);
    expect(e.sets.map((s) => s.weight)).toEqual(['70', '100', '', '0']);
    G.rehint(e, [{ reps: '12', weight: '60' }, { reps: '12', weight: '80' }]);
    expect(e.sets.map((s) => s.weight)).toEqual(['70', '100', '80', '0']);
    expect(e.sets.map((s) => s.reps)).toEqual(['10', '12', '12', '10']);
  });
  it('"Same as last time" can leave out exercises new to this gym', () => {
    const w = { exercises: [ex('Leg press', ['10', ''])] };
    expect(W.sameAsLast(w, false, () => true)).toBe(0);
    expect(w.exercises[0].sets[0].done).toBe(false);
  });
  it('sync: newest names win and a gym added on either phone stays', () => {
    const a = { workouts: [], settingsUpdated: 2, gyms: [{ id: 'g1', name: 'Home' }, { id: 'x', name: 'X' }] };
    const b = { workouts: [], settingsUpdated: 1, gyms: [{ id: 'g1', name: '' }, { id: 'y', name: 'Y' }] };
    expect(merge(a, b).gyms.map((g) => g.name)).toEqual(['Home', 'X', 'Y']);
    expect(merge(b, a).gyms.map((g) => g.name)).toEqual(['Home', 'X', 'Y']);
    expect(clean({ gyms: [null, { id: 'g1' }] }).gyms).toEqual([{ id: 'g1', name: '' }]);
  });
});
