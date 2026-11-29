export const HAIR_STYLES = [
  'none',
  'buzz',
  'short',
  'side-part',
  'quiff',
  'spiky',
  'curly',
  'afro',
  'puffs',
  'bun',
  'ponytail',
  'bob',
  'wavy',
  'long',
  'bangs',
  'mohawk',
  'pixie',
  'curtains',
  'undercut',
  'top-knot',
  'slick-back',
  'pigtails',
  'braids',
  'locs',
  'shuruba',
  'taper-fade',
  'high-top',
  'short-twists',
] as const;
export type HairStyle = (typeof HAIR_STYLES)[number];

export const EYE_SHAPES = ['almond', 'round', 'upturned', 'downturned', 'hooded', 'monolid'] as const;
export type EyeShape = (typeof EYE_SHAPES)[number];

export const BROW_STYLES = ['soft', 'thick', 'arched', 'none'] as const;
export type BrowStyle = (typeof BROW_STYLES)[number];

export const NOSE_STYLES = ['button', 'round', 'long', 'wide', 'narrow', 'hooked', 'upturned'] as const;
export type NoseStyle = (typeof NOSE_STYLES)[number];

export const MOUTH_STYLES = ['smile', 'soft', 'grin', 'open'] as const;

export const LIP_SHAPES = ['medium', 'full', 'thin', 'wide', 'heart'] as const;
export type LipShape = (typeof LIP_SHAPES)[number];
export type MouthStyle = (typeof MOUTH_STYLES)[number];

export const FACIAL_HAIR = ['none', 'stubble', 'mustache', 'beard'] as const;
export type FacialHair = (typeof FACIAL_HAIR)[number];

export const AGES = ['child', 'teen', 'adult', 'middle-aged', 'senior'] as const;
export type Age = (typeof AGES)[number];

export const OUTFIT_STYLES = ['tee', 'collar', 'jacket', 'hoodie', 'sweater', 'habesha-kemis', 'netela', 'embroidered-tunic', 'kuta', 'gabi', 'jano', 'kaba', 'zuria'] as const;
export type OutfitStyle = (typeof OUTFIT_STYLES)[number];

export const AUDIO_ACCESSORIES = ['headphones', 'headset', 'earbuds'] as const;
export const FACE_COVERINGS = ['face-mask', 'bandana'] as const;
export const ACCESSORY_KINDS = ['glasses-round', 'glasses-square', 'sunglasses', 'beanie', 'cap', ...AUDIO_ACCESSORIES, 'hearing-aids', ...FACE_COVERINGS, 'earrings'] as const;
export type AccessoryKind = (typeof ACCESSORY_KINDS)[number];

export interface PersonHair {
  style: HairStyle;
  color: string;
  tips?: string;
}

export const PORTRAIT_FEATURES = ['width', 'jaw', 'spacing', 'lids', 'bridge', 'lips'] as const;
export type PortraitFeature = (typeof PORTRAIT_FEATURES)[number];
export interface Portrait {
  preset: 'heart' | 'square' | 'round' | 'oblong' | 'hirut' | 'dawit' | 'bontu' | 'tesfaye';
  adjust?: Partial<Record<PortraitFeature, number>>;
}

export interface PersonFace {
  portrait?: Portrait;
  irisColor?: string;
  eyeShape?: EyeShape;
  brows?: BrowStyle;
  nose?: NoseStyle;
  lips?: LipShape;
  mouth?: MouthStyle;
  freckles?: boolean;
  moles?: boolean;
  vitiligo?: boolean;
  dimples?: boolean;
  makeup?: PersonMakeup;
  blush?: boolean;
  facialHair?: FacialHair;
  facialHairColor?: string;
  eyeColor?: string;
}

export interface PersonMakeup {
  eyeliner?: boolean;
  eyeshadow?: string;
  lipstick?: string;
  blush?: string;
}

export interface PersonOutfit {
  style: OutfitStyle;
  color: string;
  accent?: string;
}

export interface PersonAccessory {
  kind: AccessoryKind;
  color?: string;
}

export interface PersonDefinition {
  version: 1;
  kind: 'person';
  id: string;
  name: string;
  skin: string;
  age?: Age;
  hair: PersonHair;
  face?: PersonFace;
  outfit: PersonOutfit;
  accessories?: PersonAccessory[];
}

export type PersonValidationResult = { ok: true; value: PersonDefinition } | { ok: false; errors: string[] };
