import { describe, expect, it } from 'vitest';
import { renderPersonSvg, validatePerson } from '../src/core/index.ts';
import { getPerson } from '../src/core/person/examples.ts';
import { asPortrait } from '../src/core/person/portrait.ts';

const still = { time: 0, reducedMotion: true } as const;

describe('hearing aids', () => {
  const selam = getPerson('selam')!;

  it('can be worn with glasses, headphones and a hat', () => {
    const person = { ...selam, accessories: [{ kind: 'hearing-aids' as const }, { kind: 'headphones' as const }, { kind: 'glasses-round' as const }, { kind: 'cap' as const }] };
    expect(validatePerson(person).ok).toBe(true);
  });

  it('draws them in their color, cleanly from any angle', () => {
    expect(renderPersonSvg({ ...selam, accessories: [{ kind: 'hearing-aids', color: '#3a7bd5' }] }, still)).toContain('#3a7bd5');
    for (const person of [selam, asPortrait(selam)]) {
      for (const yaw of [undefined, 0.5, -0.5]) {
        expect(renderPersonSvg({ ...person, accessories: [{ kind: 'hearing-aids' }] }, { ...still, yaw })).not.toMatch(/NaN|Infinity|undefined/);
      }
    }
  });
});
