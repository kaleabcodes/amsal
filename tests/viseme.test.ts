import { describe, expect, it } from 'vitest';
import {
  personFrame,
  renderPersonSvg,
  visemeAt,
  visemesFromAzure,
  visemesFromCharacters,
  visemesFromText,
  visemesFromWords,
  VISEMES,
  type VisemeCue,
} from '../src/core/index.ts';
import { getPerson } from '../src/core/person/examples.ts';

const kai = getPerson('kai')!;
const still = { time: 0, reducedMotion: true } as const;
const shapes = (cues: VisemeCue[]) => cues.map((c) => c.shape);
/** Cues must run in order, never overlap, and never be empty. */
const wellFormed = (cues: VisemeCue[]) =>
  cues.every((c, i) => c.end > c.start && (i === 0 || c.start >= cues[i - 1].end - 1e-9));

describe('visemes', () => {
  it('draws all 15 standard shapes, each finite, and keeps the four older names', () => {
    const mouths = new Set<string>();
    for (const viseme of VISEMES) {
      const svg = renderPersonSvg(kai, { ...still, viseme });
      expect(svg).not.toMatch(/NaN|Infinity/);
      mouths.add(personFrame(kai, { ...still, viseme }).mouth.d);
    }
    expect(mouths.size).toBeGreaterThan(10);
    // The older name `closed` is the same shape as PP.
    expect(personFrame(kai, { ...still, viseme: 'closed' }).mouth.d).toBe(personFrame(kai, { ...still, viseme: 'PP' }).mouth.d);
    // An unknown name (from JavaScript) is ignored rather than breaking the frame.
    expect(personFrame(kai, { ...still, viseme: 'zz' as never }).mouth.d).toBe(personFrame(kai, still).mouth.d);
  });

  it('closes the lips for p, b and m, and opens wide for a', () => {
    const open = (viseme: (typeof VISEMES)[number]) => {
      // The path is x,y pairs: every second number is a height.
      const ys = (personFrame(kai, { ...still, viseme }).mouth.d.match(/-?[\d.]+/g) ?? []).map(Number).filter((_, i) => i % 2 === 1);
      return Math.max(...ys) - Math.min(...ys);
    };
    expect(open('aa')).toBeGreaterThan(open('PP') * 3);
  });

  it('maps Azure viseme events (100 ns ticks) to timed cues', () => {
    const cues = visemesFromAzure([
      { audioOffset: 0, visemeId: 0 },
      { audioOffset: 1_000_000, visemeId: 21 },
      { audioOffset: 2_500_000, visemeId: 2 },
      { audioOffset: 4_000_000, visemeId: 18 },
    ]);
    expect(shapes(cues)).toEqual(['sil', 'PP', 'aa', 'FF']);
    expect(cues[1]).toMatchObject({ start: 0.1, end: 0.25 });
    expect(wellFormed(cues)).toBe(true);
    expect(visemeAt(cues, 0.3)).toBe('aa');
  });

  it('reads English spelling as sounds over a span of time', () => {
    const cues = visemesFromText('Hi Bob, thanks!', 1, 2.5);
    expect(cues[0].start).toBe(1);
    expect(cues[cues.length - 1].end).toBeCloseTo(2.5);
    expect(shapes(cues)).toEqual(expect.arrayContaining(['PP', 'oh', 'TH', 'SS']));
    expect(wellFormed(cues)).toBe(true);
    expect(visemesFromText('', 0, 1)).toEqual([]);
    expect(visemesFromText('hello', 2, 1)).toEqual([]);
  });

  it('turns word and character timings into cues within each word', () => {
    const words = visemesFromWords([{ word: 'map', start: 0, end: 0.3 }, { word: 'fish', start: 0.5, end: 0.8 }]);
    expect(words[0].shape).toBe('PP');
    expect(words.every((c) => c.end <= 0.3 + 1e-9 || c.start >= 0.5 - 1e-9)).toBe(true);
    const text = 'oh no';
    const chars = visemesFromCharacters({
      characters: [...text],
      character_start_times_seconds: [...text].map((_, i) => i * 0.1),
      character_end_times_seconds: [...text].map((_, i) => i * 0.1 + 0.1),
    });
    expect(shapes(chars)).toEqual(expect.arrayContaining(['oh', 'nn']));
    expect(wellFormed(chars)).toBe(true);
  });

  it('finds the cue for a moment, and nothing in the gaps or for bad times', () => {
    const cues: VisemeCue[] = [{ start: 0, end: 0.2, shape: 'aa' }, { start: 0.4, end: 0.6, shape: 'ou' }];
    expect(visemeAt(cues, 0.1)).toBe('aa');
    expect(visemeAt(cues, 0.3)).toBeUndefined();
    expect(visemeAt(cues, 0.5)).toBe('ou');
    expect(visemeAt(cues, Number.NaN)).toBeUndefined();
  });
});
