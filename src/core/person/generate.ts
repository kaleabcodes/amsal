import { BROW_STYLES, HAIR_STYLES, MOUTH_STYLES, type PersonDefinition } from './types.ts';
import { hashString, noise } from '../motion.ts';
import { SKINS, HAIR_COLORS, CLOTH } from './colors.ts';

/** Version 1. Persist the returned definition for a permanent snapshot. */
export function personFromId(key: string, name = 'Avatar'): PersonDefinition {
  if (!key.trim()) throw new TypeError('Amsal requires a nonempty identity key');
  const label = name.trim();
  if (!label || label.length > 48) throw new TypeError('Amsal requires a display name of 1 to 48 characters');
  const seed = hashString(key);
  return generatePerson(seed, label, `v1-${seed.toString(36)}`);
}

/**
 * The noses generated people pick from. Fixed at the original three: picks go by position, so
 * adding styles to the list would quietly give existing ids a different face.
 */
const GENERATED_NOSES = ['button', 'round', 'long'] as const;
/** The outfits generated people pick from, fixed at the original ten for the same reason. */
const GENERATED_OUTFITS = ['tee', 'collar', 'jacket', 'hoodie', 'sweater', 'habesha-kemis', 'netela', 'embroidered-tunic', 'kuta', 'gabi'] as const;

export function generatePerson(seed: number, name: string, id: string): PersonDefinition {
  const pick = <T,>(values: readonly T[], slot: number) => values[Math.floor(noise(seed, slot) * values.length)];
  return {
    version: 1,
    kind: 'person',
    id,
    name,
    skin: pick(SKINS, 0),
    hair: { style: pick(HAIR_STYLES, 1), color: pick(HAIR_COLORS, 2) },
    face: { brows: pick(BROW_STYLES, 3), mouth: pick(MOUTH_STYLES, 4), nose: pick(GENERATED_NOSES, 5), freckles: noise(seed, 6) < 0.3 },
    outfit: { style: pick(GENERATED_OUTFITS, 7), color: pick(CLOTH, 8), accent: pick(CLOTH, 9) },
  };
}
