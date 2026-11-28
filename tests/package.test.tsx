// @vitest-environment jsdom
import { act, StrictMode } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { PersonAvatar } from '../src/PersonAvatar.tsx';
import { people } from '../src/core/person/examples.ts';
import { frameTimes, lottieFromFrames } from '../src/studio/animatedExport.ts';
import { snippet, type SnippetTarget } from '../src/studio/snippets.ts';
import '../src/element.ts';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const wait = (ms: number) => act(() => new Promise((resolve) => setTimeout(resolve, ms)));
const moving = (root: ParentNode) => [...root.querySelectorAll('[data-p]')].map((el) => el.getAttribute('transform') ?? el.getAttribute('d')).join('|');

afterEach(() => {
  document.body.innerHTML = '';
});

describe('React PersonAvatar on the server', () => {
  it('gives repeated portraits independent SVG clip and gradient IDs before hydration', () => {
    const markup = renderToString(<><PersonAvatar definition={people[0]} /><PersonAvatar definition={people[0]} /></>);
    const ids = [...new DOMParser().parseFromString(markup, 'text/html').querySelectorAll('[id]')].map(node => node.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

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

describe('code snippets', () => {
  const look = { state: 'working', mood: 'happy', material: 'paper' } as const;
  it('carries the person and look into each target', () => {
    const tricky = { ...people[0], name: `Ama 'A' <b>` };
    for (const target of ['react', 'next', 'native', 'html'] as SnippetTarget[]) {
      const s = snippet(target, tricky, look);
      expect(s.code).toMatch(/working/);
      expect(s.code).toMatch(/happy/);
      expect(s.install).toBeTruthy();
    }
    expect(snippet('next', tricky, look).code.startsWith(`'use client';`)).toBe(true);
    expect(snippet('react', tricky, look).code).toContain('material="paper"');
    expect(snippet('native', tricky, look).code).not.toContain('material=');
    expect(snippet('native', tricky, look).note).toContain('paper finish is web-only');

    const html = snippet('html', tricky, look).code;
    const attr = /person='([^']*)'/.exec(html)![1];
    const parsed = new DOMParser().parseFromString(`<div data-x='${attr}'></div>`, 'text/html').body.firstElementChild!.getAttribute('data-x')!;
    expect(JSON.parse(parsed).name).toBe(tricky.name);
  });
});

describe('animated export', () => {
  it('times frames evenly and builds a Lottie file with one layer per frame', () => {
    expect(frameTimes(10, 0.5)).toEqual([0, 0.1, 0.2, 0.3, 0.4]);
    const lottie = lottieFromFrames(['data:a', 'data:b', 'data:c'], { size: 64, fps: 12, name: 'Kai' });
    expect(lottie).toMatchObject({ fr: 12, ip: 0, op: 3, w: 64, h: 64, nm: 'Kai' });
    expect(lottie.assets.map((a) => a.p)).toEqual(['data:a', 'data:b', 'data:c']);
    expect(lottie.layers.map((l) => [l.refId, l.ip, l.op])).toEqual([['frame_0', 0, 1], ['frame_1', 1, 2], ['frame_2', 2, 3]]);
  });
});
