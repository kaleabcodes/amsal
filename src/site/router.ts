export type Route = 'home' | 'studio' | 'docs';

export const href = (route: Route, section?: string) =>
  route === 'home' ? (section ? `/#${section}` : '/') : route === 'docs' ? `/docs${section ? `#${section}` : ''}` : '/studio';

export const studioLink = (id: string, extra: Record<string, string> = {}) => `/studio?${new URLSearchParams({ person: id, ...extra })}`;

export function legacyPath(hash: string, search = ''): string | null {
  if (!hash.startsWith('#/')) return null;
  const [route = '', section] = hash.slice(2).split(/[?#]/)[0].split('/');
  const name = route.toLowerCase();
  if (name === 'studio' || name === 'people' || name === 'editor') return `/studio${search}`;
  if (name === 'docs') return `/docs${search}${section ? `#${section}` : ''}`;
  if (!name && /[?&](person|pdef)=/.test(search)) return `/studio${search}`;
  return `/${search}${name === 'home' && section ? `#${section}` : ''}`;
}

export const LEGACY_REDIRECT = `(function(){var h=location.hash;if(h.indexOf('#/')!==0)return;var f=${legacyPath.toString()};var to=f(h,location.search);if(to)location.replace(to);})();`;
