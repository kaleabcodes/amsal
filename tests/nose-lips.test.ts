import { describe, expect, it } from 'vitest';
import { LIP_SHAPES, NOSE_STYLES, personFrame, personFromId, renderPersonSvg, validatePerson } from '../src/core/index.ts';
import { getPerson } from '../src/core/person/examples.ts';
import { asPortrait } from '../src/core/person/portrait.ts';

const still = { time: 0, reducedMotion: true, idPrefix: 'x-' } as const;
const selam = getPerson('selam')!;
const withFace = (face: object) => ({ ...selam, face: { ...selam.face, ...face } }) as never;

describe('nose and lip shapes', () => {
  it('accepts every nose and lip shape and rejects others', () => {
    for (const nose of NOSE_STYLES) expect(validatePerson(withFace({ nose })).ok).toBe(true);
    for (const lips of LIP_SHAPES) expect(validatePerson(withFace({ lips })).ok).toBe(true);
    expect(validatePerson(withFace({ nose: 'beak' })).ok).toBe(false);
    expect(validatePerson(withFace({ lips: 'pouty' })).ok).toBe(false);
  });

  it('draws every nose differently, on classic and portrait faces', () => {
    for (const base of [selam, asPortrait(selam)]) {
      const svgs = NOSE_STYLES.map((nose) => renderPersonSvg({ ...base, face: { ...base.face, nose } }, still));
      expect(new Set(svgs).size).toBe(NOSE_STYLES.length);
      svgs.forEach((svg) => expect(svg).not.toMatch(/NaN|Infinity|undefined/));
    }
  });

  it('shapes the lips at rest and while talking, with medium as before', () => {
    const lipsOf = (lips: string, viseme?: 'aa') => {
      const frame = personFrame(withFace({ lips }), { ...still, viseme });
      return frame.upperLip.d + frame.lowerLip.d;
    };
    expect(new Set(LIP_SHAPES.map((l) => lipsOf(l))).size).toBe(LIP_SHAPES.length);
    expect(new Set(LIP_SHAPES.map((l) => lipsOf(l, 'aa'))).size).toBe(LIP_SHAPES.length);
    expect(personFrame(withFace({ lips: 'medium' }), still)).toEqual(personFrame(selam, still));
  });

  it('keeps generated people exactly as they were', () => {
    // Generated noses come from the original three, so adding nose styles changes no one's face.
    expect(personFromId('acct-42', 'A').face?.nose).toMatch(/^(button|round|long)$/);
    const sample = Array.from({ length: 200 }, (_, i) => personFromId(`user-${i}`).face?.nose);
    expect(sample.every((nose) => ['button', 'round', 'long'].includes(nose!))).toBe(true);
  });
});
