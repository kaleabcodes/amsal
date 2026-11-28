import { describe, expect, it } from 'vitest';
import { EYE_SHAPES, personFrame, renderPersonSvg, validatePerson } from '../src/core/index.ts';
import { getPerson } from '../src/core/person/examples.ts';
import { asPortrait } from '../src/core/person/portrait.ts';

const still = { time: 0, reducedMotion: true } as const;
const shaped = (eyeShape: string) => ({ ...getPerson('selam')!, face: { ...getPerson('selam')!.face, eyeShape } }) as never;

describe('eye shapes', () => {
  it('accepts each shape and rejects others', () => {
    for (const shape of EYE_SHAPES) expect(validatePerson(shaped(shape)).ok).toBe(true);
    expect(validatePerson(shaped('cat')).ok).toBe(false);
  });

  it('draws each shape differently, and almond as before', () => {
    const svgs = EYE_SHAPES.map((shape) => renderPersonSvg(shaped(shape), still));
    expect(new Set(svgs).size).toBe(EYE_SHAPES.length);
    // Ids come from the definition's hash, so give both the same prefix to compare the drawing.
    const same = { ...still, idPrefix: 'x-' };
    expect(renderPersonSvg(shaped('almond'), same)).toBe(renderPersonSvg(getPerson('selam')!, same));
  });

  it('mirrors the tilt between the eyes, keeps the crease off a monolid, and still blinks', () => {
    const up = renderPersonSvg(shaped('upturned'), still);
    expect(up).toContain('rotate(11)');
    expect(up).toContain('rotate(-11)');
    expect(renderPersonSvg(shaped('monolid'), still)).not.toContain('Q-.7-4.8');
    // Blinks and lids act on the eye around the shape, so they work the same for every shape.
    const blink = (shape: string) => personFrame(shaped(shape), { ...still, expression: { eyeBlinkLeft: 1 } }).eye1.transform;
    expect(blink('hooded')).toBe(blink('almond'));
    for (const shape of EYE_SHAPES) {
      expect(renderPersonSvg(asPortrait(shaped(shape)), { ...still, yaw: 0.4 })).not.toMatch(/NaN|Infinity|undefined/);
    }
  });
});
