'use client';

import { useEffect, useState } from 'react';
import { Brand, Glyph, NPM, REPO } from './parts';
import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { useSmoothScroll } from './smooth';
import { href, type Route } from './router';

const LINKS: { label: string; route: Route; section?: string }[] = [
  { label: 'Cast', route: 'home', section: 'cast' },
  { label: 'AI', route: 'home', section: 'assistant' },
  { label: 'Install', route: 'home', section: 'install' },
  { label: 'Docs', route: 'docs' },
];

export function Nav() {
  const route: Route = usePathname()?.startsWith('/docs') ? 'docs' : 'home';
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    const onHash = () => setOpen(false);
    window.addEventListener('keydown', onKey);
    window.addEventListener('hashchange', onHash);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('hashchange', onHash);
    };
  }, [open]);

  return (
    <header className={`nav${scrolled ? ' is-scrolled' : ''}${open ? ' is-open' : ''}`}>
      <div className="nav-inner">
        <Brand />
        <nav aria-label="Main" className="nav-links" id="nav-links">
          {LINKS.map((l) => (
            <a key={l.label} href={href(l.route, l.section)} aria-current={l.route === route && !l.section ? 'page' : undefined}>
              {l.label}
            </a>
          ))}
          <a className="nav-icon" href={REPO} target="_blank" rel="noreferrer" aria-label="Amsal on GitHub">
            <Glyph name="github" />
            <span className="nav-icon-label">GitHub</span>
          </a>
        </nav>
        <a className="btn btn-lime nav-cta" href={href('studio')}>
          Open Studio <Glyph name="arrow" size={16} />
        </a>
        <button type="button" className="nav-toggle" aria-expanded={open} aria-controls="nav-links" aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(!open)}>
          <Glyph name={open ? 'close' : 'menu'} />
        </button>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <Brand />
          <p>Animated, customizable people for the web, React, Next.js and React Native. Open source, MIT licensed.</p>
        </div>
        <div className="footer-cols">
          <div>
            <h3>Product</h3>
            <a href={href('studio')}>Studio</a>
            <a href={href('home', 'cast')}>The cast</a>
            <a href={href('home', 'assistant')}>AI assistant demo</a>
          </div>
          <div>
            <h3>Developers</h3>
            <a href={href('docs')}>Documentation</a>
            <a href={href('docs', 'install')}>Installation</a>
            <a href={href('docs', 'assistant')}>AI assistants</a>
            <a href={href('docs', 'contract')}>Person format</a>
          </div>
          <div>
            <h3>Open source</h3>
            <a href={REPO} target="_blank" rel="noreferrer">GitHub</a>
            <a href={NPM} target="_blank" rel="noreferrer">npm</a>
            <a href={`${REPO}/blob/main/CONTRIBUTING.md`} target="_blank" rel="noreferrer">Contributing</a>
            <a href={`${REPO}/blob/main/LICENSE`} target="_blank" rel="noreferrer">MIT License</a>
          </div>
        </div>
      </div>
      <div className="footer-base">
        <span>© {new Date().getFullYear()} Amsal. Open source under the MIT license.</span>
      </div>
    </footer>
  );
}

export function SiteFrame({ children }: { children: ReactNode }) {
  const smooth = usePathname() === '/';
  useSmoothScroll(smooth);
  return (
    <div className="site">
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); document.getElementById('main')?.scrollIntoView(); }}>
        Skip to content
      </a>
      <Nav />
      {children}
      <Footer />
    </div>
  );
}
