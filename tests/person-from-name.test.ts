import { candidates, appearanceKey } from "../src/avatarAssignments";
import { describe, expect, it } from 'vitest';
import { validatePerson } from '../src/core';
import { personFromName } from '../src/personFromName';

describe('name generation', () => {
  it('produces the same appearance across whitespace, case and Unicode composition', () => {
    const avatar = personFromName('  Jose\u0301  Li ');
    expect(avatar?.name).toBe('José Li');
    expect(personFromName('JOSÉ LI')).toEqual({ ...avatar, name: 'JOSÉ LI' });
  });

  it('produces editable, valid and distinct avatars for different names', () => {
    const maya = personFromName('Maya')!;
    const selam = personFromName('ሰላም')!;
    expect(validatePerson(maya).ok).toBe(true);
    expect(validatePerson(selam).ok).toBe(true);
    expect(maya.hair).not.toEqual(selam.hair);
    expect(personFromName('Maya')).toEqual(maya);
  });

  it('handles whitespace-only input and the editor name length limit', () => {
    expect(personFromName('   ')).toBeNull();
    expect(personFromName('a'.repeat(49))).toBeNull();
    expect(validatePerson(personFromName('a'.repeat(48))).ok).toBe(true);
  });
});

describe('appearance reservations', () => {
  it('offers distinct alternatives when the first design is already taken', () => {
    const first = personFromName('Maya')!;
    const appearances = new Set<string>();
    for (const option of candidates(first)) {
      expect(appearances.has(appearanceKey(option))).toBe(false);
      expect(validatePerson(option).ok).toBe(true);
      appearances.add(appearanceKey(option));
      if (appearances.size === 50) break;
    }
    expect(appearances.size).toBe(50);
  });
});
