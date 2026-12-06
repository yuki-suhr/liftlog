import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { parse, parseSets } = require('../notes-import.js');

// A fixed "today" so date guesses never depend on when the tests run.
const opts = { today: '2026-12-06' };

describe('Notes import parser', () => {
  it('reads "Bench 135x8, 145x6" as 2 sets with the right weight and reps', () => {
    const [w] = parse('Bench 135x8, 145x6', opts);
    expect(w.exercises).toHaveLength(1);
    expect(w.exercises[0].name).toBe('Bench press');
    expect(w.exercises[0].sets).toEqual([
      { reps: '8', weight: '135' },
      { reps: '6', weight: '145' }
    ]);
    expect(w.type).toBe('upper');
  });

  it("reads Yuki's real format: ALL-CAPS heading, then dated lines", () => {
    const text = [
      'GLUTE BRIDGE',
      '-11.25 machine 8 (60), 10 (75), 2 8 (35)',
      '-12.2 10 (70), 10 (100), 8 (110)'
    ].join('\n');
    const out = parse(text, opts);
    expect(out.map((w) => w.date)).toEqual(['2026-11-25', '2026-12-02']);

    // "2 8 (35)" means 2 sets of 8 reps at 35 lb.
    expect(out[0].exercises[0].sets).toEqual([
      { reps: '8', weight: '60' },
      { reps: '10', weight: '75' },
      { reps: '8', weight: '35' },
      { reps: '8', weight: '35' }
    ]);
    expect(out[1].exercises[0].sets.map((s) => s.weight)).toEqual(['70', '100', '110']);
    expect(out.every((w) => w.type === 'lower')).toBe(true);
  });

  it('joins different headings with the same date into one workout', () => {
    const text = [
      'GLUTE BRIDGE',
      '-12.2 10 (70), 10 (100), 8 (110)',
      'HIP ABDUCTION',
      '-12.2 3 12 (90)'
    ].join('\n');
    const out = parse(text, opts);
    expect(out).toHaveLength(1);
    expect(out[0].exercises).toHaveLength(2);
    expect(out[0].exercises[1].sets).toHaveLength(3);
  });

  it('reads a written date and cardio minutes', () => {
    const [w] = parse('Dec 1\nBench press 135x8, 145x6\nStairmaster 15 min', opts);
    expect(w.date).toBe('2026-12-01');
    expect(w.dateGuessed).toBe(false);
    expect(w.cardio).toEqual({ name: 'Stairmaster', minutes: '15' });
  });

  it('puts a date that would be in the future into last year', () => {
    const [w] = parse('Dec 20\nSquat 10x95', opts);
    expect(w.date).toBe('2025-12-20');
  });

  it('understands common set styles', () => {
    const [a] = parse('Squat 3x10 @ 95', opts);
    expect(a.exercises[0].sets).toHaveLength(3);
    expect(a.exercises[0].sets[0]).toEqual({ reps: '10', weight: '95' });
    expect(parseSets('10 x 70')).toBeTruthy();
  });

  it('never crashes on messy or empty input', () => {
    const messy = [
      '', '   ', null, undefined, 42, '🙂🙂🙂', '((((', 'x x x @@@ ,,,',
      'random thoughts about lunch', '-13.45 (((', 'BENCH\n-\n-\n-99.99 abc',
      'a'.repeat(5000), '\r\n\r\n\t'
    ];
    for (const m of messy) {
      expect(() => parse(m, opts)).not.toThrow();
      expect(Array.isArray(parse(m, opts))).toBe(true);
    }
  });

  it('keeps lines it could not read, so the user can check them', () => {
    const out = parse('Leg day\nfelt great today!!\nSquat 10x95', opts);
    expect(out).toHaveLength(1);
    expect(Array.isArray(out.skipped)).toBe(true);
  });
});
