// @vitest-environment jsdom
import { act, StrictMode } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { PersonAvatar } from '../src/PersonAvatar.tsx';
import { people } from '../src/core/person/examples.ts';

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
