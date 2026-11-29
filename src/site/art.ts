import { getPerson } from '../examples';
import { encode, readPersonShare } from '../peopleShare';
import { renderPersonSvg, type AvatarMood, type AvatarState, type PersonDefinition, type PersonMaterial } from '../core';

export interface StillLook {
  material?: PersonMaterial;
  mood?: AvatarMood;
  state?: AvatarState;
  crop?: string;
}

const CROP = /^-?\d+(\.\d+)? -?\d+(\.\d+)? \d+(\.\d+)? \d+(\.\d+)?$/;

export function personImage(person: PersonDefinition, look: StillLook = {}): string {
  const params = new URLSearchParams();
  const cast = getPerson(person.id);
  if (cast && JSON.stringify(cast) === JSON.stringify(person)) params.set('person', person.id);
  else params.set('pdef', encode(person));
  params.set('material', look.material ?? 'flat');
  params.set('mood', look.mood ?? 'excited');
  params.set('state', look.state ?? 'idle');
  if (look.crop) params.set('crop', look.crop);
  return `/still?${params}`;
}

export function stillSvg(search: string): string | null {
  const shared = readPersonShare(search);
  if (!shared.definition) return null;
  const crop = new URLSearchParams(search).get('crop');
  let svg = renderPersonSvg(shared.definition, {
    material: shared.material ?? 'flat',
    mood: shared.mood ?? 'excited',
    state: shared.state ?? 'idle',
    size: 256,
    time: 0,
    reducedMotion: true,
    idPrefix: 's-',
  });
  if (crop && CROP.test(crop)) svg = svg.replace('viewBox="0 0 100 100"', `viewBox="${crop}"`);
  return svg;
}
