import { describe, expect, it } from 'vitest';
import { getPerson, people } from '../src/core/person/examples.ts';
import { personFrame, renderPersonSvg } from '../src/core/person/render.ts';
import { HAIR_STYLES, OUTFIT_STYLES, type PersonDefinition } from '../src/core/person/types.ts';
import { definePerson, isPersonDefinition, validatePerson } from '../src/core/person/validate.ts';

const base: PersonDefinition = {
  version: 1,
  kind: 'person',
  id: 'test',
  name: 'Test',
  skin: '#e8b48f',
  hair: { style: 'short', color: '#222' },
  outfit: { style: 'tee', color: '#2a4fb0' },
};

describe('person definitions', () => {
  it('ships valid examples with unique ids', () => {
    const ids = new Set<string>();
    for (const p of people) {
      const result = validatePerson(p);
      expect(result.ok, `${p.id}: ${!result.ok && result.errors.join('; ')}`).toBe(true);
      expect(ids.has(p.id)).toBe(false);
      ids.add(p.id);
    }
    expect(people.some((p) => p.id === 'mei')).toBe(false);
    expect(getPerson('mei')?.name).toBe('Mei');
    expect(getPerson('nobody')).toBeUndefined();
  });

  it('rejects unknown fields, bad colors and impossible combinations', () => {
    const bad = validatePerson({
      ...base,
      skin: 'peach',
      extra: 1,
      hair: { style: 'dreadlocks', color: '#222' },
      accessories: [{ kind: 'beanie' }, { kind: 'cap' }, { kind: 'cap' }],
    });
    expect(bad.ok).toBe(false);
    if (bad.ok) return;
    expect(bad.errors).toEqual(
      expect.arrayContaining([
        'extra: unknown field',
        'skin: expected a #rgb or #rrggbb color',
        expect.stringContaining('hair.style: expected one of'),
        'accessories[2].kind: cap is listed twice',
        'accessories: wear one hat at a time',
      ]),
    );
    expect(validatePerson(null).ok).toBe(false);
    expect(validatePerson({ ...base, kind: 'object' }).ok).toBe(false);
  });

  it('tells people apart from other definitions', () => {
    expect(isPersonDefinition(base)).toBe(true);
    expect(isPersonDefinition({ version: 1, id: 'box' })).toBe(false);
  });
});

describe('renderPersonSvg', () => {
  it('draws every hairstyle and outfit', () => {
    for (const style of HAIR_STYLES) {
      for (const outfit of OUTFIT_STYLES) {
        const svg = renderPersonSvg({ ...base, hair: { style, color: '#7a4a2a', tips: '#3b6cf0' }, outfit: { style: outfit, color: '#e86a4a' } });
        expect(svg.startsWith('<svg')).toBe(true);
        expect(svg).not.toMatch(/NaN|undefined/);
      }
    }
  });

  it('is deterministic and keeps ids per definition', () => {
    const a = renderPersonSvg(people[0], { time: 3.2 });
    expect(renderPersonSvg(people[0], { time: 3.2 })).toBe(a);
    expect(renderPersonSvg(people[0], { time: 3.2, idPrefix: 'x-' })).toContain('id="x-skin"');
    expect(a).not.toBe(renderPersonSvg(people[1], { time: 3.2 }));
  });

  it('shows the mood on the face and the state around it', () => {
    const neutral = personFrame(base, { reducedMotion: true });
    const happy = personFrame(base, { reducedMotion: true, mood: 'happy' });
    expect(Number(neutral.arc0.opacity)).toBe(0);
    expect(Number(happy.arc0.opacity)).toBe(1);
    expect(happy.mouth.d).not.toBe(neutral.mouth.d);
    expect(Number(happy.teeth.opacity)).toBeGreaterThan(0);

    expect(Number(personFrame(base, { reducedMotion: true, state: 'thinking' }).dots.opacity)).toBe(1);
    expect(Number(personFrame(base, { reducedMotion: true, state: 'blocked' }).bang.opacity)).toBe(1);
    expect(Number(neutral.dots.opacity)).toBe(0);
  });

  it('turns toward a look target', () => {
    const right = personFrame(base, { reducedMotion: false, gaze: { x: 1, y: 0 } });
    const left = personFrame(base, { reducedMotion: false, gaze: { x: -1, y: 0 } });
    const shift = (frame: ReturnType<typeof personFrame>) => Number(/translate\((-?[\d.]+)/.exec(frame.face.transform)?.[1]);
    expect(shift(right)).toBeGreaterThan(0);
    expect(shift(left)).toBeLessThan(0);
  });

  it('has a fluffy finish that keeps the face crisp', () => {
    const flat = renderPersonSvg(base, { idPrefix: 'a-' });
    const fluffy = renderPersonSvg(base, { idPrefix: 'a-', material: 'fluffy' });
    expect(flat).not.toContain('filter');
    expect(fluffy).toContain('<filter id="a-finish"');
    expect(fluffy).toContain('a-skinfinish');
    expect(renderPersonSvg(base, { material: 'comic' })).toContain('feMorphology');
    // The face's group (eyes, mouth) is never inside a filtered group.
    const face = fluffy.indexOf('data-p="face"');
    for (const id of ['a-finish', 'a-skinfinish']) {
      const open = fluffy.lastIndexOf(`filter="url(#${id})"`, face);
      const between = fluffy.slice(open, face);
      expect(between.split('<g').length - 1).toBeLessThanOrEqual(between.split('</g>').length - 1);
    }
    // A beard takes the finish.
    const bearded = renderPersonSvg({ ...base, face: { facialHair: 'beard' } }, { idPrefix: 'b-', material: 'fluffy' });
    expect(bearded).toContain('<g filter="url(#b-finish)"><clipPath id="b-whiskers">');
    expect(bearded).toContain('<g clip-path="url(#b-headclip)"><g filter="url(#b-finish)">');
    expect(bearded.indexOf('id="b-whiskers"')).toBeLessThan(bearded.indexOf('data-p="face"'));
  });

  it('shows each profile, hides the face at the back, and returns to the front after a full turn', () => {
    const turn = (yaw: number) => personFrame(base, { yaw, reducedMotion: true });
    expect(turn(Math.PI / 2).eyeSurface1.opacity).toBe('0');
    expect(turn(-Math.PI / 2).eyeSurface0.opacity).toBe('0');
    expect(turn(Math.PI).face.opacity).toBe('0');
    expect(turn(Math.PI).outfitFront.opacity).toBe('0');
    expect(turn(2 * Math.PI).face).toEqual(turn(0).face);
  });

  it('tilts the face and hair with the head while preserving the horizontal view', () => {
    const options = { yaw: -0.8, reducedMotion: true };
    const up = personFrame(base, { ...options, pitch: 0.6 });
    const down = personFrame(base, { ...options, pitch: -0.6 });
    expect(up.face.transform).not.toBe(down.face.transform);
    expect(up.head.transform).not.toBe(down.head.transform);
    expect(up.front.transform).not.toBe(down.front.transform);
    expect(up.skinWindow.d).toBe(down.skinWindow.d);
    expect(personFrame(base, { pitch: 10 })).toEqual(personFrame(base, { pitch: 0.9 }));
  });

  it('turns the hair silhouette and fringe with long-haired portraits', () => {
    const person = { ...base, hair: { ...base.hair, style: 'bangs' as const } };
    const render = (yaw: number) => personFrame(person, { yaw, reducedMotion: true });
    const front = render(0);
    const left = render(-Math.PI / 2);
    const right = render(Math.PI / 2);
    expect(left.hairShell.d).not.toBe(right.hairShell.d);
    expect(left.hairOpening.d).not.toBe(front.hairOpening.d);
    expect(render(Math.PI).hairline.opacity).toBe('0');
    expect(renderPersonSvg(person, { yaw: 1 })).toContain('data-p="hairOpening"');
  });

  it('gives each new emotion a distinct face while reading with reduced motion', () => {
    const moods = ['neutral', 'happy', 'sad', 'angry', 'worried', 'curious', 'shy', 'excited', 'surprised', 'confused', 'calm', 'proud', 'loving', 'scared'] as const;
    const expressions = moods.map((mood) => {
      const frame = personFrame(base, { state: 'reading', mood, reducedMotion: true });
      return JSON.stringify([frame.mouth, frame.browL, frame.browR, frame.eye0, frame.blush]);
    });
    expect(new Set(expressions).size).toBe(moods.length);
  });

  it('combines a face covering with audio gear and keeps their chosen colors', () => {
    for (const mask of ['face-mask', 'bandana'] as const) {
      for (const audio of ['headphones', 'headset', 'earbuds'] as const) {
        const person = { ...base, accessories: [{ kind: mask, color: '#246888' }, { kind: audio, color: '#cc5544' }] };
        expect(validatePerson(person).ok).toBe(true);
        const svg = renderPersonSvg(person, { yaw: 0.3 });
        expect(svg).toContain('#246888');
        expect(svg).toContain('#cc5544');
      }
    }
    for (const kinds of [['face-mask', 'bandana'], ['headphones', 'earbuds']]) {
      expect(validatePerson({ ...base, accessories: kinds.map((kind) => ({ kind })) }).ok).toBe(false);
    }
  });

  it('wears accessories', () => {
    const svg = renderPersonSvg({ ...base, accessories: [{ kind: 'cap', color: '#123456' }, { kind: 'sunglasses' }, { kind: 'earrings' }] });
    expect(svg).toContain('underhat');
    expect(svg).toContain('#f2c14e');
  });
});

describe('definePerson', () => {
  it('types parsed JSON after checking it, and lists every problem when it is wrong', () => {
    const parsed: unknown = JSON.parse(JSON.stringify({ ...base, name: '  Test  ' }));
    const person = definePerson(parsed);
    expect(person.name).toBe('Test');
    expect(person).not.toBe(parsed);
    expect(() => definePerson({ ...base, skin: 'pink', hair: { style: 'nope', color: '#000' } })).toThrow(/skin[\s\S]*hair\.style/);
    expect(() => definePerson(null)).toThrow(/invalid person definition/);
  });
});

describe('age', () => {
  it('is optional, and only the listed ages pass', () => {
    expect(validatePerson({ ...base, age: 'senior' }).ok).toBe(true);
    expect(validatePerson(base).ok).toBe(true);
    const bad = validatePerson({ ...base, age: 'ancient' });
    expect(!bad.ok && bad.errors.join()).toMatch(/age: expected one of child, teen, adult, middle-aged, senior/);
  });

  it('gives the young bigger eyes and narrower shoulders, and the old lines', () => {
    const eyeScale = (age?: PersonDefinition['age']) => Number(/scale\(([\d.]+)/.exec(personFrame({ ...base, age }, { reducedMotion: true }).eye0.transform)![1]);
    expect(eyeScale('child')).toBeGreaterThan(eyeScale('teen'));
    expect(eyeScale('teen')).toBeGreaterThan(eyeScale());
    expect(eyeScale('senior')).toBeLessThan(eyeScale());

    const lines = (age?: PersonDefinition['age']) => (renderPersonSvg({ ...base, age }).match(/stroke-width="\.38"/g) ?? []).length;
    expect(lines()).toBe(0);
    expect(lines('child')).toBe(0);
    expect(lines('middle-aged')).toBeGreaterThan(0);

    const senior = renderPersonSvg({ ...base, age: 'senior' });
    const adult = renderPersonSvg(base);
    expect(senior.length).toBeGreaterThan(renderPersonSvg({ ...base, age: 'middle-aged' }).length);
    expect(renderPersonSvg({ ...base, age: 'child' })).toContain('scale(0.82 1)');
    expect(adult).not.toContain('scale(0.82 1)');
  });

  it("doesn't grow facial hair on a child", () => {
    const bearded: PersonDefinition = { ...base, face: { facialHair: 'beard' } };
    expect(renderPersonSvg(bearded)).toContain('whiskers');
    expect(renderPersonSvg({ ...bearded, age: 'child' })).not.toContain('whiskers');
    expect(renderPersonSvg({ ...bearded, age: 'teen' })).toContain('whiskers');
  });
});
