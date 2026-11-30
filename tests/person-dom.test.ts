// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { mountPerson } from '../src/core/dom/person.ts';
import { people } from '../src/core/person/examples.ts';

const frame = () => new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));

describe('mountPerson', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('mounts once, updates parts in place, rebuilds for a new person and cleans up', async () => {
    const el = document.createElement('div');
    document.body.append(el);
    const person = mountPerson(el, { definition: people[0], reducedMotion: true });
    await frame();
    const svg = el.querySelector('svg');
    expect(svg).not.toBeNull();
    expect(el.getAttribute('aria-label')).toBe(people[0].name);
    expect(el.querySelector('[data-p="arc0"]')?.getAttribute('opacity')).toBe('0');

    const restingMouth = el.querySelector('[data-p="mouth"]')?.getAttribute('d');
    person.update({ mood: 'happy' });
    await frame();
    expect(el.querySelector('svg')).toBe(svg);
    expect(el.querySelector('[data-p="arc0"]')?.getAttribute('opacity')).toBe('0');
    expect(el.querySelector('[data-p="mouth"]')?.getAttribute('d')).not.toBe(restingMouth);

    person.update({ material: 'porcelain' });
    await frame();
    expect(el.querySelector('pattern')).not.toBeNull();
    const porcelainSvg = el.querySelector('svg');

    person.update({ definition: people[1], label: '', material: undefined });
    await frame();
    expect(el.querySelector('svg')).not.toBe(porcelainSvg);
    expect(el.querySelector('pattern')).toBeNull();
    expect(el.getAttribute('aria-hidden')).toBe('true');

    person.destroy();
    expect(el.innerHTML).toBe('');
  });

  it('gives each mount its own ids', async () => {
    const a = document.createElement('div');
    const b = document.createElement('div');
    document.body.append(a, b);
    mountPerson(a, { definition: people[0], still: true });
    mountPerson(b, { definition: people[0], still: true });
    await frame();
    const id = (el: Element) => el.querySelector('radialGradient')?.id;
    expect(id(a)).toBeTruthy();
    expect(id(a)).not.toBe(id(b));
  });
});
