// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { mountPerson } from '../src/core/dom/person.ts';
import { getPerson } from '../src/core/person/examples.ts';

describe('live avatars read functions every frame', () => {
  it('follows an expression function and a lookAt function', async () => {
    const el = document.createElement('div');
    document.body.append(el);
    let wink = 0;
    let reads = 0;
    const person = mountPerson(el, {
      definition: getPerson('kai')!,
      reducedMotion: true,
      expression: () => ({ eyeBlinkLeft: wink }),
      lookAt: () => (reads++, { x: 0.5, y: 0 }),
    });
    const frame = () => new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));
    await frame();
    const open = el.querySelector('[data-p="eye1"]')!.getAttribute('transform');
    wink = 1;
    await frame();
    await frame();
    expect(el.querySelector('[data-p="eye1"]')!.getAttribute('transform')).not.toBe(open);
    expect(reads).toBeGreaterThan(1);
    person.destroy();
    el.remove();
  });
});
