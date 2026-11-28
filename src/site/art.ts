import { renderPersonSvg, type AvatarMood, type AvatarState, type PersonDefinition, type PersonMaterial } from '../core';

/**
 * Still portraits as image URLs. The marketing pages show the cast dozens of times over (marquees
 * repeat each row); an <img> of a cached data URL costs far less than that many inline SVGs, and
 * needs no unique ids.
 */
const cache = new WeakMap<PersonDefinition, Map<string, string>>();

export interface StillLook {
  material?: PersonMaterial;
  mood?: AvatarMood;
  state?: AvatarState;
  /** A viewBox crop of the 100×100 portrait. */
  crop?: string;
}

export function personImage(person: PersonDefinition, look: StillLook = {}): string {
  let images = cache.get(person);
  if (!images) {
    images = new Map();
    cache.set(person, images);
  }
  const key = `${look.material ?? 'flat'}|${look.mood ?? 'excited'}|${look.state ?? 'idle'}|${look.crop ?? ''}`;
  const hit = images.get(key);
  if (hit) return hit;
  let svg = renderPersonSvg(person, {
    material: look.material ?? 'flat',
    mood: look.mood ?? 'excited',
    state: look.state ?? 'idle',
    size: 256,
    time: 0,
    reducedMotion: true,
    idPrefix: `s-${person.id}-`,
  });
  if (look.crop) svg = svg.replace('viewBox="0 0 100 100"', `viewBox="${look.crop}"`);
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  images.set(key, url);
  return url;
}
