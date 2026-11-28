// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderPersonSvg, validatePerson, NOSE_STYLES, HAIR_STYLES } from '../src/core/index.ts';
import { getPerson, people } from '../src/core/person/examples.ts';
import { asPortrait } from '../src/core/person/portrait.ts';
import { AvatarImage } from '../src/AvatarImage.tsx';
import { handleDescribe } from '../server/describe.ts';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const shapes = (svg: string) => (svg.match(/<(path|circle|ellipse|rect|use)\b/g) ?? []).length;
afterEach(() => vi.unstubAllGlobals());

describe('low detail', () => {
  it('draws far fewer shapes and nothing broken', () => {
    for (const person of [people[0], asPortrait(people[3])]) {
      const full = renderPersonSvg(person, { time: 0, reducedMotion: true });
      const low = renderPersonSvg(person, { time: 0, reducedMotion: true, detail: 'low' });
      expect(shapes(low)).toBeLessThan(shapes(full) - 10);
      expect(low).not.toMatch(/NaN|Infinity|undefined/);
    }
  });
});

describe('AvatarImage', () => {
  it('shows a still image, comes alive on hover, and goes back', async () => {
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    await act(async () => root.render(<AvatarImage definition={getPerson('selam')!} size={48} />));
    const img = host.querySelector('img')!;
    expect(img.getAttribute('src')).toMatch(/^data:image\/svg\+xml/);
    expect(img.getAttribute('alt')).toBe('Selam');
    const box = host.firstElementChild as HTMLElement;
    await act(async () => box.dispatchEvent(new FocusEvent('focusin', { bubbles: true })));
    expect(host.querySelector('img')).toBeNull();
    expect(host.querySelector('[role="img"]')).not.toBeNull();
    await act(async () => box.dispatchEvent(new FocusEvent('focusout', { bubbles: true })));
    expect(host.querySelector('img')).not.toBeNull();
    await act(async () => root.unmount());
    host.remove();
  });
});

describe('JSON Schema', () => {
  const schema = JSON.parse(readFileSync(`${process.cwd()}/schema/person.schema.json`, 'utf8'));
  it('lists the same values the validator accepts', () => {
    expect(schema.properties.hair.properties.style.enum).toEqual([...HAIR_STYLES]);
    expect(schema.properties.face.properties.nose.enum).toEqual([...NOSE_STYLES]);
    expect(schema.required).toEqual(expect.arrayContaining(['version', 'kind', 'id', 'name', 'skin', 'hair', 'outfit']));
  });
  it('lets person files point at it', () => {
    expect(validatePerson({ $schema: schema.$id, ...getPerson('kai')! }).ok).toBe(true);
  });
});

describe('describe endpoint', () => {
  const ask = (description: unknown) => handleDescribe(new Request('http://x/api/describe', { method: 'POST', body: JSON.stringify({ description, name: 'Abebe' }) }), 'key');
  const gemini = (reply: unknown) => vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(reply) }] } }] }))));

  it('returns a validated person, named as asked', async () => {
    gemini({ ...getPerson('kai')!, id: 'gran', name: 'Gran', age: 'senior', face: { nose: 'hooked', lips: 'thin' } });
    const res = await ask('a grandmother with a hooked nose');
    expect(res.status).toBe(200);
    const { person } = await res.json();
    expect(person.name).toBe('Abebe');
    expect(validatePerson(person).ok).toBe(true);
  });

  it('refuses invalid model output and bad requests', async () => {
    gemini({ kind: 'robot' });
    expect((await ask('a robot')).status).toBe(422);
    expect((await ask('')).status).toBe(400);
    expect((await handleDescribe(new Request('http://x', { method: 'POST', body: '{}' }), undefined)).status).toBe(503);
  });
});
