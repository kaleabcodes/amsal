import { hashString, noise } from '../motion.ts';
import { PORTRAIT_FEATURES, type PersonDefinition, type Portrait, type PortraitFeature } from './types.ts';

export type PortraitGeometry = Record<PortraitFeature, number>;

// Shared landmarks stay in the avatar's 100-unit coordinate system. The editor
// stores normalized offsets so a definition survives changes in display size.
/**
 * Face shapes, named for their shape: heart (narrow, a soft tapered jaw), square (wide, a strong
 * jaw), round (wide and soft) and oblong (narrow and long).
 */
export const PORTRAITS = {
  heart: { width: -.35, jaw: -.68, spacing: .22, lids: -.35, bridge: -.28, lips: .42 },
  square: { width: .35, jaw: .88, spacing: -.34, lids: -.58, bridge: .4, lips: -.34 },
  round: { width: .78, jaw: -.15, spacing: .65, lids: .52, bridge: .8, lips: .78 },
  oblong: { width: -.66, jaw: .27, spacing: -.22, lids: -.72, bridge: .16, lips: -.66 },
} satisfies Record<string, PortraitGeometry>;
export type PortraitPreset = keyof typeof PORTRAITS;

/**
 * The shapes' earlier names, from the cast members they were first drawn for. Still accepted, and
 * each cast member keeps their own shape.
 */
export const LEGACY_PORTRAITS = { hirut: 'heart', dawit: 'square', bontu: 'round', tesfaye: 'oblong' } as const satisfies Record<string, PortraitPreset>;

/** A preset by its shape name, or by its earlier name. */
export function portraitPreset(name: Portrait['preset']): PortraitPreset {
  return (LEGACY_PORTRAITS as Record<string, PortraitPreset>)[name] ?? (name as PortraitPreset);
}

export function portraitGeometry(portrait: Portrait): PortraitGeometry {
  return { ...PORTRAITS[portraitPreset(portrait.preset)], ...portrait.adjust };
}

/** Opt a cast member or custom definition into the portrait renderer. */
export function asPortrait(person: PersonDefinition): PersonDefinition {
  if (person.face?.portrait) return person;
  const seed = hashString(person.id);
  const presets = Object.keys(PORTRAITS) as PortraitPreset[];
  // A cast member a shape was first drawn for keeps it exactly; anyone else gets a seeded variation.
  const own = (LEGACY_PORTRAITS as Record<string, PortraitPreset>)[person.id];
  const preset = own ?? presets[seed % presets.length];
  const adjust: Partial<PortraitGeometry> = {};
  if (!own) {
    PORTRAIT_FEATURES.forEach((feature, i) => {
      adjust[feature] = Math.round((PORTRAITS[preset][feature] * .55 + (noise(seed, i) - .5) * .85) * 100) / 100 || 0;
    });
  }
  return { ...person, face: { ...person.face, portrait: { preset, adjust } } };
}

export function portraitHead(g: PortraitGeometry, yaw = 0): string {
  const side = Math.sin(yaw);
  const profile = side * side;
  const nose = 4.1 + g.bridge * 1.2;
  const rightNose = Math.max(0, side) * profile * nose;
  const leftNose = Math.min(0, side) * profile * nose;
  const cheek = 18 + 1.7 * g.width;
  const jaw = 13.4 + 2.9 * g.jaw;
  const chin = 67.7 - g.width + .65 * g.jaw;
  const x = (offset: number, depth = 0) => (50 + offset + side * depth).toFixed(2);
  return `M50 20C${x(12)} 20 ${x(19)} 29 ${x(19)} 41
    C${x(cheek + .8, 1)} 46 ${x(cheek + rightNose, 2)} 49 ${x(cheek + rightNose, 2)} 51
    Q${x(cheek + rightNose, 2)} 52 ${x(cheek - 1, 1)} 54
    Q${x(jaw + 1)} 61 ${x(jaw - 2, 1)} 63
    C${x(6 + g.jaw, 2)} ${chin} ${x(3, 2)} ${chin + .6} ${x(0, 2)} ${chin + .6}
    C${x(-3, 2)} ${chin + .6} ${x(-6 - g.jaw, 2)} ${chin} ${x(2 - jaw, 1)} 63
    Q${x(-jaw - 1)} 61 ${x(1 - cheek, 1)} 54
    Q${x(-cheek + leftNose, 2)} 52 ${x(-cheek + leftNose, 2)} 51
    C${x(-cheek + leftNose, 2)} 49 ${x(-cheek - .8, 1)} 46 ${x(-19)} 41
    C${x(-19)} 29 ${x(-12)} 20 50 20Z`;
}
