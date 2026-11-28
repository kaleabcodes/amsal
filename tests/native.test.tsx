// @vitest-environment jsdom
import { act, createElement, StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { people } from '../src/core/person/examples.ts';
import { renderPersonSvg } from '../src/core/person/render.ts';
import { parseSvg } from '../src/core/svgTree.ts';

// Stand-ins for the native views: each draws a DOM element named after the SVG tag, with its props as attributes.
vi.mock('react-native-svg', () => {
  const as = (tag: string) => ({ children, ...props }: { children?: ReactNode }) =>
    createElement(`rn-${tag}`, Object.fromEntries(Object.entries(props).map(([k, v]) => [k.toLowerCase(), String(v)])), children);
  return {
    default: as('svg'), Use: as('use'), Mask: as('mask'),
    G: as('g'), Path: as('path'), Circle: as('circle'), Ellipse: as('ellipse'), Rect: as('rect'), Defs: as('defs'),
    ClipPath: as('clippath'), LinearGradient: as('lineargradient'), RadialGradient: as('radialgradient'), Stop: as('stop'),
  };
});
const touch: { start?: (e: unknown) => void; end?: (e: unknown) => void } = {};
vi.mock('react-native', async () => {
  const { useImperativeHandle } = await import('react');
  type ViewProps = { children?: ReactNode; accessibilityLabel?: string; ref?: unknown; onTouchStart?: (e: unknown) => void; onTouchEnd?: (e: unknown) => void };
  return {
    View: ({ children, accessibilityLabel, ref, onTouchStart, onTouchEnd }: ViewProps) => {
      useImperativeHandle(ref as never, () => ({ measureInWindow: (cb: (x: number, y: number, w: number, h: number) => void) => cb(100, 100, 80, 80) }));
      if (onTouchStart) Object.assign(touch, { start: onTouchStart, end: onTouchEnd });
      return createElement('rn-view', { 'aria-label': accessibilityLabel }, children);
    },
    AccessibilityInfo: { isReduceMotionEnabled: () => Promise.resolve(false), addEventListener: () => ({ remove() {} }) },
    AppState: { currentState: 'active', addEventListener: () => ({ remove() {} }) },
  };
});

const { PersonAvatar } = await import('../src/native/PersonAvatar.tsx');
const { TouchGazeArea } = await import('../src/native/TouchGazeArea.tsx');
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const wait = (ms: number) => act(() => new Promise((resolve) => setTimeout(resolve, ms)));

describe('parseSvg', () => {
  it('reads the renderer output into a tree with decoded attributes', () => {
    const [svg] = parseSvg(renderPersonSvg(people[0]));
    expect(svg.tag).toBe('svg');
    expect(svg.attrs.viewBox).toBe('0 0 100 100');
    expect(svg.children.some((n) => n.tag === 'defs')).toBe(true);
    const [node] = parseSvg(`<!-- c --><g a="x &amp; &quot;y&quot;"><path d='M0 0'/><circle r="1"></circle></g>`);
    expect(node.attrs.a).toBe('x & "y"');
    expect(node.children.map((n) => n.tag)).toEqual(['path', 'circle']);
  });
});

describe('native PersonAvatar', () => {
  let host: HTMLDivElement;
  afterEach(() => host.remove());

  it('draws the person, animates its parts and drops filters', async () => {
    host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    await act(async () => root.render(<PersonAvatar definition={people[0]} state="speaking" material="porcelain" size={80} />));

    expect(host.querySelector('rn-view')?.getAttribute('aria-label')).toBe(people[0].name);
    expect(host.querySelector('rn-svg')?.getAttribute('width')).toBe('80');
    expect(host.querySelectorAll('rn-path').length).toBeGreaterThan(10);
    expect(host.innerHTML).not.toContain('filter');

    const snapshot = () => [...host.querySelectorAll('[transform], [d]')].map((el) => el.getAttribute('transform') ?? el.getAttribute('d')).join('|');
    const before = snapshot();
    await wait(400);
    expect(snapshot()).not.toBe(before);

    await act(async () => root.render(<PersonAvatar definition={people[1]} label="" still />));
    expect(host.querySelector('rn-view')?.getAttribute('aria-label')).toBeNull();
    act(() => root.unmount());
  });

  it('keeps animating under StrictMode, with several avatars on one loop', async () => {
    host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    await act(async () =>
      root.render(
        <StrictMode>
          <PersonAvatar definition={people[0]} state="speaking" />
          <PersonAvatar definition={people[1]} state="speaking" />
        </StrictMode>,
      ),
    );
    const svgs = () => [...host.querySelectorAll('rn-svg')].map((svg) => [...svg.querySelectorAll('[transform], [d]')].map((el) => el.getAttribute('transform') ?? el.getAttribute('d')).join('|'));
    const before = svgs();
    await wait(300);
    const after = svgs();
    expect(after).toHaveLength(2);
    expect(after[0]).not.toBe(before[0]);
    expect(after[1]).not.toBe(before[1]);
    act(() => root.unmount());
  });

  it('looks toward a finger inside a TouchGazeArea and back when it lifts', async () => {
    host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    await act(async () =>
      root.render(
        <TouchGazeArea>
          <PersonAvatar definition={people[0]} followTouch reducedMotion />
        </TouchGazeArea>,
      ),
    );
    const look = () => [...host.querySelectorAll('[transform]')].map((el) => el.getAttribute('transform')).join('|');
    const press = async (x: number) => {
      await act(async () => touch.start!({ nativeEvent: { pageX: x, pageY: 140, touches: [] } }));
      await wait(80);
      return look();
    };
    const rest = look();
    const left = await press(-2000);
    const right = await press(2000);
    expect(left).not.toBe(rest);
    expect(right).not.toBe(left);
    expect(await press(-2000)).toBe(left);
    await act(async () => touch.end!({ nativeEvent: { touches: [] } }));
    await wait(80);
    expect(look()).toBe(rest);
    act(() => root.unmount());
  });
});
