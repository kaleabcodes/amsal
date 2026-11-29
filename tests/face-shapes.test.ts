import { describe, expect, it } from 'vitest';
import { LEGACY_PORTRAITS, PORTRAITS, portraitGeometry, validatePerson } from '../src/core/index.ts';
import { getPerson } from '../src/core/person/examples.ts';
import { asPortrait } from '../src/core/person/portrait.ts';

describe('face shapes', () => {
  it('are named for their shape, and the earlier names still work the same', () => {
    expect(Object.keys(PORTRAITS)).toEqual(['heart', 'square', 'round', 'oblong']);
    const kai = getPerson('kai')!;
    for (const [old, shape] of Object.entries(LEGACY_PORTRAITS)) {
      for (const preset of [old, shape]) expect(validatePerson({ ...kai, face: { portrait: { preset } } }).ok).toBe(true);
      expect(portraitGeometry({ preset: old as never })).toEqual(portraitGeometry({ preset: shape }));
    }
    expect(validatePerson({ ...kai, face: { portrait: { preset: 'triangle' } } }).ok).toBe(false);
  });

  it('keeps each cast member on the shape first drawn for them', () => {
    expect(asPortrait(getPerson('hirut')!).face?.portrait).toEqual({ preset: 'heart', adjust: {} });
    expect(asPortrait(getPerson('tesfaye')!).face?.portrait).toEqual({ preset: 'oblong', adjust: {} });
  });
});
