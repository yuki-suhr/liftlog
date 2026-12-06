import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { merge } = require('../sync-merge.js');

const set = (reps, weight) => ({ reps: String(reps), weight: String(weight) });
const workout = (id, updated, sets = [set(10, 70)]) => ({
  id, updated, date: '2026-12-01', type: 'lower',
  exercises: [{ name: 'Glute bridge', sets }]
});
const ids = (db) => db.workouts.map((w) => w.id).sort();

describe('cloud sync merge', () => {
  it('combines phone and cloud workouts with no duplicates', () => {
    const phone = { workouts: [workout('a', 1), workout('b', 1)] };
    const cloud = { workouts: [workout('b', 1), workout('c', 1)] };
    expect(ids(merge(phone, cloud))).toEqual(['a', 'b', 'c']);
  });

  it('keeps the newest edit of a workout, so no sets are lost', () => {
    const old = workout('a', 100, [set(10, 70)]);
    const edited = workout('a', 200, [set(10, 70), set(10, 100), set(8, 110)]);
    expect(merge({ workouts: [old] }, { workouts: [edited] }).workouts[0].exercises[0].sets).toHaveLength(3);
    expect(merge({ workouts: [edited] }, { workouts: [old] }).workouts[0].exercises[0].sets).toHaveLength(3);
  });

  it('keeps the phone copy when both copies are equally new', () => {
    const phone = workout('a', 100, [set(8, 60)]);
    const cloud = workout('a', 100, [set(12, 50)]);
    expect(merge({ workouts: [phone] }, { workouts: [cloud] }).workouts[0]).toBe(phone);
  });

  it('removes a workout deleted on another device (tombstone)', () => {
    const phone = { workouts: [workout('a', 100), workout('b', 100)] };
    const cloud = { workouts: [workout('b', 100)], deleted: { a: 150 } };
    const out = merge(phone, cloud);
    expect(ids(out)).toEqual(['b']);
    expect(out.deleted).toEqual({ a: 150 });
  });

  it('keeps a workout edited after it was deleted elsewhere', () => {
    const phone = { workouts: [workout('a', 300)] };
    const cloud = { workouts: [], deleted: { a: 200 } };
    expect(ids(merge(phone, cloud))).toEqual(['a']);
  });

  it('merges tombstones from both sides, keeping the latest time', () => {
    const out = merge(
      { workouts: [], deleted: { a: 5, b: 9 } },
      { workouts: [], deleted: { a: 7, c: 1 } }
    );
    expect(out.deleted).toEqual({ a: 7, b: 9, c: 1 });
  });

  it('uses created when a workout has no updated time', () => {
    const a = { id: 'x', created: 50, exercises: [] };
    const b = { id: 'x', created: 10, exercises: [], note: 'older' };
    expect(merge({ workouts: [b] }, { workouts: [a] }).workouts[0]).toBe(a);
  });

  it('takes settings from whichever side changed them last', () => {
    const phone = { workouts: [], unit: 'lb', lang: 'en', settingsUpdated: 10 };
    const cloud = { workouts: [], unit: 'kg', lang: 'ko', settingsUpdated: 20 };
    const out = merge(phone, cloud);
    expect(out).toMatchObject({ unit: 'kg', lang: 'ko', settingsUpdated: 20 });
  });

  it('handles an empty cloud (first sign-in) without losing anything', () => {
    const phone = { workouts: [workout('a', 1)], unit: 'lb' };
    const out = merge(phone, { workouts: [] });
    expect(ids(out)).toEqual(['a']);
    expect(out.unit).toBe('lb');
  });

  it('syncs period & About me as one bundle, newest copy wins', () => {
    const phone = { workouts: [], health: { cycle: { on: true, starts: ['2026-11-16'] }, about: { sex: 'female' }, updated: 200 } };
    const cloud = { workouts: [], health: { cycle: { on: true, starts: [] }, updated: 100 } };
    expect(merge(phone, cloud).health.cycle.starts).toEqual(['2026-11-16']);
    expect(merge(cloud, phone).health.cycle.starts).toEqual(['2026-11-16']);
  });

  it('keeps health from whichever side has it, and leaves it out when neither does', () => {
    const h = { cycle: { on: true }, updated: 5 };
    expect(merge({ workouts: [] }, { workouts: [], health: h }).health).toEqual(h);
    expect(merge({ workouts: [], health: h }, { workouts: [] }).health).toEqual(h);
    expect('health' in merge({ workouts: [] }, { workouts: [] })).toBe(false);
  });

  it('passes on turning period tracking off (cycle erased) when that is newest', () => {
    const off = { workouts: [], health: { cycle: null, updated: 300 } };
    const old = { workouts: [], health: { cycle: { on: true, starts: ['2026-11-16'] }, updated: 200 } };
    expect(merge(old, off).health.cycle).toBeNull();
  });
});

