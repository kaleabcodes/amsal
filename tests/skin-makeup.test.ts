import { describe, expect, it } from 'vitest';
import { renderPersonSvg, validatePerson } from '../src/core/index.ts';
import { getPerson } from '../src/core/person/examples.ts';
import { asPortrait } from '../src/core/person/portrait.ts';

const still = { time: 0, reducedMotion: true, idPrefix: 'x-' } as const;
const selam = getPerson('selam')!;
const withFace = (face: object) => ({ ...selam, face: { ...selam.face, ...face } }) as never;

describe('skin details and makeup', () => {
  it('validates the new fields', () => {
    expect(validatePerson(withFace({ moles: true, vitiligo: true, dimples: true, makeup: { eyeliner: true, eyeshadow: '#8a6d9e', lipstick: '#b3263e', blush: '#e88aa5' } })).ok).toBe(true);
    const bad = validatePerson(withFace({ moles: 'yes', makeup: { lipstick: 'red', glitter: true, eyeliner: 1 } }));
    expect(bad.ok).toBe(false);
    if (!bad.ok) {
      expect(bad.errors.join('\n')).toMatch(/face\.moles: expected true or false/);
      expect(bad.errors.join('\n')).toMatch(/face\.makeup\.lipstick/);
      expect(bad.errors.join('\n')).toMatch(/face\.makeup\.glitter: unknown field/);
      expect(bad.errors.join('\n')).toMatch(/face\.makeup\.eyeliner: expected true or false/);
    }
  });

  it('changes nothing when left out, and each option changes the drawing', () => {
    const plain = renderPersonSvg(selam, still);
    expect(renderPersonSvg(withFace({ moles: false, vitiligo: false, dimples: false, makeup: {} }), still)).toBe(plain);
    for (const face of [{ moles: true }, { vitiligo: true }, { dimples: true }, { makeup: { eyeliner: true } }, { makeup: { eyeshadow: '#5b7fa8' } }, { makeup: { lipstick: '#b3263e' } }, { makeup: { blush: '#e88aa5' } }]) {
      expect(renderPersonSvg(withFace(face), still)).not.toBe(plain);
    }
  });

  it('places moles and vitiligo per person, the same every time', () => {
    const marks = (id: string) => renderPersonSvg({ ...getPerson(id)!, face: { ...getPerson(id)!.face, moles: true, vitiligo: true } }, still);
    expect(marks('selam')).toBe(marks('selam'));
    const spots = (svg: string) => [...svg.matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)" r="0\.[\d]+"\/>/g)].map((m) => m[1] + ',' + m[2]).join(' ');
    expect(spots(marks('selam'))).not.toBe(spots(marks('kofi')));
  });

  it('uses the chosen makeup colors, and draws cleanly on portraits from any angle', () => {
    expect(renderPersonSvg(withFace({ makeup: { eyeshadow: '#5b7fa8' } }), still)).toContain('#5b7fa8');
    expect(renderPersonSvg(withFace({ makeup: { blush: '#e88aa5' } }), still)).toContain('#e88aa5');
    const all = { moles: true, vitiligo: true, dimples: true, makeup: { eyeliner: true, eyeshadow: '#8a6d9e', lipstick: '#b3263e', blush: '#e88aa5' } };
    for (const yaw of [undefined, 0.5, -0.5]) {
      expect(renderPersonSvg(asPortrait(withFace(all)), { ...still, yaw })).not.toMatch(/NaN|Infinity|undefined/);
    }
  });
});
