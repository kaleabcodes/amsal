import { useEffect } from 'react';
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const easeOutExpo = (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t));

let active: Lenis | null = null;

const NAV_HEIGHT = 72;

export function scrollToCenter(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const rect = el.getBoundingClientRect();
  const room = window.innerHeight - NAV_HEIGHT;
  const top = rect.top + window.scrollY - NAV_HEIGHT;
  const target = Math.max(0, rect.height <= room ? top - (room - rect.height) / 2 : top - 12);
  if (active) active.scrollTo(target, { duration: 1.4, easing: easeOutExpo });
  else window.scrollTo({ top: target, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}

export function useSmoothScroll(enabled: boolean) {
  useEffect(() => {
    if (!enabled || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.registerPlugin(ScrollTrigger);
    const lenis = new Lenis({
      duration: 1.25,
      easing: easeOutExpo,
      wheelMultiplier: 1,
      anchors: { duration: 1.4, easing: easeOutExpo },
      stopInertiaOnNavigate: true,
    });
    active = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    if (window.location.hash) {
      const el = document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
      if (el) requestAnimationFrame(() => lenis.scrollTo(el, { immediate: true }));
    }
    return () => {
      gsap.ticker.remove(tick);
      gsap.ticker.lagSmoothing(500, 33);
      if (active === lenis) active = null;
      lenis.destroy();
    };
  }, [enabled]);
}
