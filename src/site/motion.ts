import { useLayoutEffect, type RefObject } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * The page's entrances, scoped to `root`:
 *   [data-intro]          the hero, in order of the attribute's number, once on load
 *   [data-reveal]         rises in as it scrolls into view; children marked [data-stagger] follow one by one
 *   .squiggle path        draws itself under the headline
 * Nothing moves for people who ask for reduced motion; everything is visible without JavaScript.
 */
export function usePageMotion(root: RefObject<HTMLElement | null>, deps: unknown[] = []) {
  useLayoutEffect(() => {
    const scope = root.current;
    if (!scope) return;
    const all = <T extends Element>(selector: string) => [...scope.querySelectorAll<T>(selector)];
    const mm = gsap.matchMedia(scope);
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const intro = all<HTMLElement>('[data-intro]').sort((a, b) => Number(a.dataset.intro) - Number(b.dataset.intro));
      if (intro.length) {
        gsap.from(intro, { y: 28, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08, delay: 0.05 });
      }
      for (const path of all<SVGPathElement>('.squiggle path')) {
        const length = path.getTotalLength();
        gsap.fromTo(path, { strokeDasharray: length, strokeDashoffset: length }, { strokeDashoffset: 0, duration: 1.1, ease: 'power2.inOut', delay: 0.55 });
      }
      for (const el of all<HTMLElement>('[data-reveal]')) {
        const items = el.querySelectorAll<HTMLElement>('[data-stagger]');
        const targets = items.length ? items : el;
        gsap.from(targets, {
          y: 36,
          opacity: 0,
          duration: 0.8,
          ease: 'power3.out',
          stagger: 0.07,
          scrollTrigger: { trigger: el, start: 'top 85%', once: true },
        });
      }
    });
    return () => mm.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
