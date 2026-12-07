import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { target } = require('../overload.js');

const day = (...sets) => ({ sets: sets.map(([reps, weight]) => ({ reps: String(reps), weight: String(weight) })) });

describe('progressive overload target', () => {
  it('holds the weight until the top of the range is hit twice', () => {
    expect(target([day([12, 100], [12, 100])], true, 'lb')).toEqual({ weight: 100, why: 'hold' });
    expect(target([day([12, 100]), day([10, 100])], true, 'lb').why).toBe('hold');
  });

  it('adds 10 lb lower / 5 lb upper after two full sessions', () => {
    const two = [day([12, 100], [12, 100]), day([12, 100], [12, 100])];
    expect(target(two, true, 'lb')).toEqual({ weight: 110, why: 'up', add: 10 });
    expect(target(two, false, 'lb')).toEqual({ weight: 105, why: 'up', add: 5 });
  });

  it('uses 5 kg lower / 2.5 kg upper', () => {
    const two = [day([12, 60]), day([12, 60])];
    expect(target(two, true, 'kg').weight).toBe(65);
    expect(target(two, false, 'kg').weight).toBe(62.5);
  });

  it('never jumps more than 10% at once', () => {
    expect(target([day([12, 50]), day([12, 50])], true, 'lb').weight).toBe(55);
  });

  it('does not add right after a weight increase', () => {
    expect(target([day([12, 110]), day([12, 100])], true, 'lb')).toEqual({ weight: 110, why: 'hold' });
  });

  it('cuts 10% when reps drop two sessions in a row', () => {
    const s = [day([8, 110]), day([10, 110]), day([12, 110])];
    expect(target(s, true, 'lb')).toEqual({ weight: 97.5, why: 'deload' });
  });

  it('no deload at a weight you have held steady for 4+ sessions', () => {
    const s = [day([8, 10]), day([10, 10]), day([12, 10]), day([10, 10])];
    expect(target(s, false, 'lb')).toEqual({ weight: 10, why: 'hold' });
  });

  it('no deload when reps dropped because the weight went up', () => {
    const s = [day([8, 120]), day([10, 110]), day([12, 100])];
    expect(target(s, true, 'lb').why).toBe('hold');
  });

  it('ignores no-weight sets and returns null without data', () => {
    expect(target([day([30, 0])], false, 'lb')).toBeNull();
    expect(target([], false, 'lb')).toBeNull();
  });
});
