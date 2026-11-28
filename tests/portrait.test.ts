import { describe, expect, it } from 'vitest';
import { asPortrait, personFrame, personFromId, renderPersonSvg, validatePerson, visemeAt } from '../src/core';
import { getPerson, people } from '../src/examples';

describe('portrait identities', () => {
  it('opts every cast member in without altering the original or losing JSON fidelity', () => {
    for (const classic of people) {
      const portrait = asPortrait(classic);
      expect(classic.face?.portrait).toBeUndefined();
      expect(asPortrait(portrait)).toBe(portrait);
      expect(validatePerson(JSON.parse(JSON.stringify(portrait)))).toEqual({ ok: true, value: portrait });
    }
  });
  it('keeps the iris round as the lid closes and retains a distinct silhouette when turning', () => {
    const hirut = asPortrait(getPerson('hirut')!);
    const awake = personFrame(hirut);
    const sleeping = personFrame(hirut, { state: 'sleeping', time: 3 });
    expect(sleeping.eye0.transform.split('scale')[1]).toBe(awake.eye0.transform.split('scale')[1]);
    expect(awake.aperture0.d).not.toBe(sleeping.aperture0.d);
    const yaw = .55;
    const skull = (id: string) => personFrame(asPortrait(getPerson(id)!), { yaw }).skull.d;
    expect(new Set(['hirut','dawit','bontu','tesfaye'].map(skull)).size).toBe(4);
    expect(renderPersonSvg({ ...hirut, face: { ...hirut.face, irisColor: '#749abc' } })).toContain('stop-color="#749abc"');
  });
  it('rejects malformed portrait settings', () => {
    for (const portrait of [{ preset: 'other' }, { preset: 'hirut', adjust: { width: 2 } }, { preset: 'hirut', adjust: { nose: 1 } }]) {
      expect(validatePerson({ ...people[0], face: { portrait } }).ok).toBe(false);
    }
  });
  it('derives appearance from the account ID independently of the display name', () => {
    const first = personFromId('acct-42', 'A');
    expect(personFromId('acct-42', 'B')).toEqual({ ...first, name: 'B' });
    expect(validatePerson(first).ok).toBe(true);
    expect(first).toMatchObject({ id: 'v1-19irmtf', skin: '#4f2f20', hair: { style: 'ponytail', color: '#ecebe6' }, outfit: { style: 'tee', color: '#ec4899' } });
    expect(first.id).not.toBe(personFromId('acct-43').id);
  });
  it('uses audio time for cues, including seeks, interruptions and gaps', () => {
    const cues = [{start: .1, end: .2, shape: 'closed'}, {start: .2, end: .3, shape: 'round'}] as const;
    expect([0,.1,.2,.3,.15].map(time => visemeAt(cues,time))).toEqual([undefined,'closed','round',undefined,'closed']);
    const mouth = (shape: 'closed' | 'round' | 'open') => personFrame(people[0], { speech: 1, viseme: shape }).mouth.d;
    expect(new Set([mouth('closed'), mouth('round'), mouth('open')]).size).toBe(3);
  });
});
