import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { parse } = require('../notes-import.js');
const AI = require('../ai-import.js');

const opts = { today: '2026-12-06' };

// A pretend AI: answers from a table, so tests never download a model.
function fakeAI(answers) {
  return (msgs) => {
    const line = msgs[msgs.length - 1].content.split('Line: ')[1];
    return Promise.resolve(answers[line] ?? 'SKIP');
  };
}

describe('AI helper for unread Notes lines', () => {
  it('keeps the line number of every unread line', () => {
    const out = parse(['GLUTE BRIDGE', '-12.2 the most recent one is i did 8 reps of 65'].join('\n'), opts);
    expect(out.skippedAt).toEqual([{ line: 'the most recent one is i did 8 reps of 65', at: 1 }]);
  });

  it('accepts a clean answer and refuses made-up numbers', () => {
    const src = '-12.2 the most recent one is i did 8 reps of 65';
    expect(AI.cleanReply('12.2 Glute bridge 8 (65)', src)).toBe('12.2 Glute bridge 8 (65)');
    expect(AI.cleanReply('Answer: "12.2 Glute bridge 8 (65)"\nextra text', src)).toBe('12.2 Glute bridge 8 (65)');
    expect(AI.cleanReply('12.2 Glute bridge 8 (70)', src)).toBeNull(); // 70 isn't in the note
    expect(AI.cleanReply('SKIP', src)).toBeNull();
    expect(AI.cleanReply('', src)).toBeNull();
  });

  it('understands number words when checking numbers', () => {
    expect(AI.cleanReply('Hip thrust 3 10 (95)', 'did hip thrusts three sets of ten with 95')).toBe('Hip thrust 3 10 (95)');
  });

  it('finds the heading above a line', () => {
    const lines = ['GLUTE BRIDGE', '-11.25 machine 8 (60)', '-12.2 some comment 8 of 65'];
    expect(AI.headingFor(lines, 2)).toBe('GLUTE BRIDGE');
    expect(AI.headingFor(['hello there 5'], 0)).toBe('');
  });

  it('sends the heading and line to the model, after the worked examples', () => {
    const m = AI.messages('-12.2 did 8 of 65', 'GLUTE BRIDGE');
    expect(m[0].role).toBe('system');
    expect(m[m.length - 1]).toEqual({ role: 'user', content: 'Heading: GLUTE BRIDGE\nLine: -12.2 did 8 of 65' });
  });

  it('rewrites unread lines, reads the note again and marks AI sets to check', async () => {
    const text = [
      'GLUTE BRIDGE',
      '-11.25 machine 8 (60), 10 (75)',
      '-12.2 the most recent one is i did 8 reps of 65',
      'felt really tired today, slept badly and stuff'
    ].join('\n');
    const r = await AI.fixSkipped(text, parse, opts, fakeAI({
      '-12.2 the most recent one is i did 8 reps of 65': '12.2 Glute bridge 8 (65)'
    }));
    expect(r.tried).toBe(2);
    expect(r.fixed).toEqual([{ from: '-12.2 the most recent one is i did 8 reps of 65', to: '-12.2 Glute bridge 8 (65)' }]);
    const dec2 = r.list.find((w) => w.date === '2026-12-02');
    expect(dec2.exercises[0].name).toBe('Glute bridge');
    expect(dec2.exercises[0].sets).toEqual([{ reps: '8', weight: '65' }]);
    expect(dec2.exercises[0].ai[0].line).toBe('-12.2 the most recent one is i did 8 reps of 65');
    // The normal lines are not marked, and the comment stays unread.
    expect(r.list.find((w) => w.date === '2026-11-25').exercises[0].ai).toBeUndefined();
    expect(r.list.skipped).toEqual(['felt really tired today, slept badly and stuff']);
  });

  it('never breaks the import when the AI fails or makes things up', async () => {
    const text = 'Squat 10x135\nwent heavy on squats after, like 5 at 185';
    const broken = () => Promise.reject(new Error('no GPU'));
    const r1 = await AI.fixSkipped(text, parse, opts, broken);
    expect(r1.fixed).toEqual([]);
    expect(r1.list[0].exercises[0].sets).toEqual([{ reps: '10', weight: '135' }]);

    const liar = () => Promise.resolve('Squat 5 (225)');
    const r2 = await AI.fixSkipped(text, parse, opts, liar);
    expect(r2.fixed).toEqual([]);
    expect(r2.list.skipped).toHaveLength(1);
  });

  it('can stop early', async () => {
    const text = 'went heavy on squats after, like 5 at 185\nand then some lunges i think 12 each side';
    let asked = 0;
    const r = await AI.fixSkipped(text, parse, opts, () => { asked++; return Promise.resolve('SKIP'); }, null, () => asked >= 1);
    expect(asked).toBe(1);
    expect(r.tried).toBe(2);
  });
});
