import { describe, expect, it } from 'vitest';
import { FACE_CONTROLS, personFrame, renderPersonSvg, validateExpression } from '../src/core/index.ts';
import { getPerson } from '../src/core/person/examples.ts';
import { asPortrait } from '../src/core/person/portrait.ts';

const selam = getPerson('selam')!;
const still = { time: 0, reducedMotion: true } as const;
/** How open each eye is drawn: the vertical scale of the classic eye groups. */
const openness = (frame: ReturnType<typeof personFrame>) =>
  [frame.eye0, frame.eye1].map((eye) => Number(/scale\([\d.]+ ([\d.]+)\)/.exec(eye.transform)![1]));
const mouthWidth = (frame: ReturnType<typeof personFrame>) => {
  const xs = [...frame.mouth.d.matchAll(/[MQ]([\d.]+) /g)].map((m) => Number(m[1]));
  return Math.max(...xs) - Math.min(...xs);
};

describe('face controls', () => {
  it('changes nothing without an expression, or with every control at 0', () => {
    const plain = personFrame(selam, still);
    const zeros = Object.fromEntries(FACE_CONTROLS.map((c) => [c, 0]));
    expect(personFrame(selam, { ...still, expression: zeros })).toEqual(plain);
    expect(personFrame(selam, { ...still, expression: {} })).toEqual(plain);
  });

  it('winks one eye: the person’s left eye is on the viewer’s right', () => {
    const [left, right] = openness(personFrame(selam, { ...still, expression: { eyeBlinkLeft: 1 } }));
    const [restL, restR] = openness(personFrame(selam, still));
    expect(left).toBeCloseTo(restL);
    expect(right).toBeLessThan(restR * 0.2);
  });

  it('opens wide eyes past rest and squints them below it', () => {
    const [rest] = openness(personFrame(selam, still));
    expect(openness(personFrame(selam, { ...still, expression: { eyeWideRight: 1 } }))[0]).toBeGreaterThan(rest);
    expect(openness(personFrame(selam, { ...still, expression: { eyeSquintRight: 1 } }))[0]).toBeLessThan(rest);
  });

  it('opens the jaw and puckers the lips', () => {
    const rest = personFrame(selam, still);
    expect(personFrame(selam, { ...still, expression: { jawOpen: 1 } }).mouth.d).not.toBe(rest.mouth.d);
    expect(mouthWidth(personFrame(selam, { ...still, expression: { mouthPucker: 1 } }))).toBeLessThan(mouthWidth(rest) * 0.8);
  });

  it('works on portraits, ignores bad values and keeps every frame finite', () => {
    const portrait = asPortrait(selam);
    const svg = renderPersonSvg(portrait, { ...still, expression: { eyeBlinkLeft: 1, browInnerUp: 0.5, mouthPucker: 0.7 } });
    expect(svg).not.toMatch(/NaN|Infinity/);
    const weird = { jawOpen: Number.NaN, mouthPucker: 7, eyeWideLeft: -3, nope: 1 } as Record<string, number>;
    expect(renderPersonSvg(portrait, { ...still, expression: weird })).not.toMatch(/NaN|Infinity/);
  });

  it('validates expressions from outside, such as JSON', () => {
    expect(validateExpression({ eyeBlinkLeft: 1, jawOpen: 0.4 })).toEqual({ ok: true, value: { eyeBlinkLeft: 1, jawOpen: 0.4 } });
    const bad = validateExpression({ smile: 1, jawOpen: 2 });
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.errors).toHaveLength(2);
    expect(validateExpression('wink').ok).toBe(false);
  });
});
