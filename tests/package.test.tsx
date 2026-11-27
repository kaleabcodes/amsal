// @vitest-environment jsdom
import { act, StrictMode } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { PersonAvatar } from '../src/PersonAvatar.tsx';
import { people } from '../src/core/person/examples.ts';
import '../src/element.ts';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const wait = (ms: number) => act(() => new Promise((resolve) => setTimeout(resolve, ms)));
const moving = (root: ParentNode) => [...root.querySelectorAll('[data-p]')].map((el) => el.getAttribute('transform') ?? el.getAttribute('d')).join('|');

afterEach(() => {
  document.body.innerHTML = '';
});

describe('React PersonAvatar on the server', () => {
  it('sends a still picture, then hydrates without complaint and animates', async () => {
    const html = renderToString(<PersonAvatar definition={people[2]} state="speaking" mood="happy" />);
    expect(html).toContain('<svg');
    expect(html).toContain(`aria-label="${people[2].name}"`);

    const host = document.createElement('div');
    host.innerHTML = html;
    document.body.append(host);
    const problems: unknown[] = [];
    const original = console.error;
    console.error = (...args: unknown[]) => problems.push(args);
    try {
      let root!: ReturnType<typeof hydrateRoot>;
      await act(async () => {
        root = hydrateRoot(host, (
          <StrictMode>
            <PersonAvatar definition={people[2]} state="speaking" mood="happy" />
          </StrictMode>
        ));
      });
      const before = moving(host);
      await wait(300);
      expect(moving(host)).not.toBe(before);
      act(() => root.unmount());
    } finally {
      console.error = original;
    }
    expect(problems).toEqual([]);
  });
});

describe('<amsal-person>', () => {
  it('shows a preset or inline JSON, follows attribute changes and reports bad input', async () => {
    document.body.innerHTML = `
      <amsal-person id="a" preset="senait" state="speaking"></amsal-person>
      <amsal-person id="b" person='{"version":1,"kind":"person","id":"kai","name":"Kai","skin":"#e8b48f","hair":{"style":"spiky","color":"#f87"},"outfit":{"style":"tee","color":"#25d"}}'></amsal-person>
      <amsal-person id="c" person="nope"></amsal-person>`;
    const c = document.getElementById('c')!;
    const errors: unknown[] = [];
    const quiet = console.error;
    console.error = () => {};
    c.addEventListener('amsal-error', (e) => errors.push((e as CustomEvent).detail));
    c.setAttribute('person', '{"kind":"person"}');
    await new Promise((r) => requestAnimationFrame(r));
    expect(document.querySelector('#a svg')).not.toBeNull();
    expect(document.getElementById('b')!.getAttribute('aria-label')).toBe('Kai');
    expect(document.querySelector('#c svg')).toBeNull();
    expect(errors).toHaveLength(1);

    const a = document.querySelector('amsal-person')!;
    a.definition = people[0];
    expect(a.getAttribute('aria-label')).toBe(people[0].name);
    a.setAttribute('label', '');
    await new Promise((r) => requestAnimationFrame(r));
    expect(a.getAttribute('aria-hidden')).toBe('true');
    console.error = quiet;
  });
});
