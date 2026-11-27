import { useEffect, useState } from 'react';
import { hasPersonShare } from '../peopleShare';

/**
 * Hash routes, so the site works from any static host (GitHub Pages, a CDN, a subfolder) with no
 * rewrite rules, and the editor's old share links (`?person=…#/people`) still open the studio.
 */
export type Route = 'home' | 'studio' | 'docs';

export function routeOf(hash: string, search = ''): Route {
  const path = hash.replace(/^#\/?/, '').split(/[?#]/)[0].toLowerCase();
  if (path === 'studio' || path === 'people' || path === 'editor') return 'studio';
  if (path === 'docs' || path.startsWith('docs/')) return 'docs';
  // A shared person with no route still means "open it in the studio".
  if (!path && hasPersonShare(search)) return 'studio';
  return 'home';
}

/** The fragment after the route, e.g. `install` in `#/docs/install`. */
export function sectionOf(hash: string): string | undefined {
  return hash.replace(/^#\/?/, '').split('/')[1] || undefined;
}

export const href = (route: Route, section?: string) =>
  route === 'home' ? (section ? `#/home/${section}` : '#/') : `#/${route}${section ? `/${section}` : ''}`;

export function useRoute() {
  const read = () => ({ route: routeOf(window.location.hash, window.location.search), section: sectionOf(window.location.hash) });
  const [where, setWhere] = useState(read);
  useEffect(() => {
    const onChange = () => setWhere(read());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return where;
}

/** Open a person from the cast in the studio. */
export const studioLink = (id: string, extra: Record<string, string> = {}) => `?${new URLSearchParams({ person: id, ...extra })}#/studio`;
