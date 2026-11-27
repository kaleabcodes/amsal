import { BROW_STYLES, HAIR_STYLES, MOUTH_STYLES, NOSE_STYLES, OUTFIT_STYLES, type PersonDefinition } from './core';
import { hashString, noise } from './core/motion';
import { CLOTH, HAIR_COLORS, SKINS } from './studio/look';

export function personFromName(input: string): PersonDefinition | null {
  const name = input.trim().replace(/\s+/gu, ' ').normalize('NFC');
  if (!name || name.length > 48) return null;

  const seed = hashString(name.toLowerCase());
  const pick = <T,>(values: readonly T[], slot: number) => values[Math.floor(noise(seed, slot) * values.length)];
  return {
    version: 1,
    kind: 'person',
    id: `name-${seed.toString(36)}`,
    name,
    skin: pick(SKINS, 0),
    hair: { style: pick(HAIR_STYLES, 1), color: pick(HAIR_COLORS, 2) },
    face: { brows: pick(BROW_STYLES, 3), mouth: pick(MOUTH_STYLES, 4), nose: pick(NOSE_STYLES, 5), freckles: noise(seed, 6) < 0.3 },
    outfit: { style: pick(OUTFIT_STYLES, 7), color: pick(CLOTH, 8), accent: pick(CLOTH, 9) },
  };
}
