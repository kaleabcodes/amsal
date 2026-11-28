import { describe, expect, it } from 'vitest';
import { blinkAt, computePose, wanderAt } from '../src/core/motion.ts';

const seed = 4242;
const dt = 1 / 240;
const idle = (time: number, reducedMotion = false) => computePose({ seed, time, state: 'idle', mood: 'neutral', reducedMotion });

/** Every blink in `seconds` of idle: when it started, how long it took to close and to open. */
function blinks(seconds: number) {
  const found: { start: number; close: number; open: number; depth: number }[] = [];
  let prev = 0, start = 0, top = 0, topAt = 0;
  for (let t = 0; t < seconds; t += dt) {
    const b = idle(t).blink;
    if (prev === 0 && b > 0) [start, top] = [t, 0];
    if (b > top) [top, topAt] = [b, t];
    if (prev > 0 && b === 0) found.push({ start, close: topAt - start, open: t - topAt, depth: top });
    prev = b;
  }
  return found;
}

describe('signs of life', () => {
  it('blinks about as often as people do, at irregular intervals', () => {
    const all = blinks(60);
    expect(all.length).toBeGreaterThanOrEqual(12);
    expect(all.length).toBeLessThanOrEqual(26);
    const gaps = all.slice(1).map((b, i) => b.start - all[i].start);
    expect(Math.max(...gaps) - Math.min(...gaps)).toBeGreaterThan(2);
  });

  it('closes the lids faster than it opens them, with the odd half blink', () => {
    const all = blinks(60);
    const avg = (pick: (b: (typeof all)[number]) => number) => all.reduce((n, b) => n + pick(b), 0) / all.length;
    expect(avg((b) => b.close)).toBeLessThan(avg((b) => b.open));
    expect(all.some((b) => b.depth < 0.9)).toBe(true);
    expect(all.every((b) => b.depth <= 1)).toBe(true);
  });

  it('never holds the eyes dead still, and keeps them in range', () => {
    let frozen = 0;
    let last = wanderAt(seed, 0);
    for (let t = dt; t < 20; t += dt) {
      const g = wanderAt(seed, t);
      if (g[0] === last[0] && g[1] === last[1]) frozen++;
      expect(Math.abs(g[0])).toBeLessThanOrEqual(1);
      expect(Math.abs(g[1])).toBeLessThanOrEqual(1);
      last = g;
    }
    expect(frozen).toBe(0);
  });

  it('is deterministic, and still for people who prefer reduced motion', () => {
    expect(blinkAt(seed, 9.87)).toBe(blinkAt(seed, 9.87));
    expect(idle(5.5)).toEqual(idle(5.5));
    for (let t = 0; t < 10; t += 0.05) {
      const pose = idle(t, true);
      expect(pose.blink).toBe(0);
      expect([pose.gazeX, pose.gazeY]).toEqual([0, 0]);
    }
  });
});
