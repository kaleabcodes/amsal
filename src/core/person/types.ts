/**
 * Person definition contract v1 (see docs/person-contract.md).
 *
 * A person is a head-and-shoulders character assembled from named parts: a
 * skin tone, a hairstyle, a face, an outfit and a few accessories, with its
 * own colors. The runtime owns shading, gaze, blinking, expressions and
 * motion.
 */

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

/**
 * The shape of the eyes: `almond` (default); `round`, taller and more open; `upturned` and
 * `downturned`, the outer corners lifted or lowered; `hooded`, a heavy fold low over the lid;
 * `monolid`, a smooth lid with no crease.
 */
export const EYE_SHAPES = ['almond', 'round', 'upturned', 'downturned', 'hooded', 'monolid'] as const;
export type EyeShape = (typeof EYE_SHAPES)[number];

export const BROW_STYLES = ['soft', 'thick', 'arched', 'none'] as const;
export type BrowStyle = (typeof BROW_STYLES)[number];

export const NOSE_STYLES = ['button', 'round', 'long', 'wide', 'narrow', 'hooked', 'upturned'] as const;
export type NoseStyle = (typeof NOSE_STYLES)[number];

export const MOUTH_STYLES = ['smile', 'soft', 'grin', 'open'] as const;

/**
 * The lips themselves, apart from the resting expression: `medium` (default), `full`, `thin`,
 * `wide`, or `heart` (a fuller upper lip with a deeper bow).
 */
export const LIP_SHAPES = ['medium', 'full', 'thin', 'wide', 'heart'] as const;
export type LipShape = (typeof LIP_SHAPES)[number];
export type MouthStyle = (typeof MOUTH_STYLES)[number];

export const FACIAL_HAIR = ['none', 'stubble', 'mustache', 'beard'] as const;
export type FacialHair = (typeof FACIAL_HAIR)[number];

/** How old the person looks: proportions for the young, lines for the older. Default `adult`. */
export const AGES = ['child', 'teen', 'adult', 'middle-aged', 'senior'] as const;
export type Age = (typeof AGES)[number];

/**
 * Everyday clothes, then Ethiopian traditional dress: the habesha kemis, the netela shawl, an
 * embroidered tunic, the kuta and gabi shawls, the jano (a white shawl with a broad red band), the
 * kaba (a ceremonial velvet cape embroidered in gold) and the zuria (a white dress with a wide
 * tibeb yoke).
 */
export const OUTFIT_STYLES = ['tee', 'collar', 'jacket', 'hoodie', 'sweater', 'habesha-kemis', 'netela', 'embroidered-tunic', 'kuta', 'gabi', 'jano', 'kaba', 'zuria'] as const;
export type OutfitStyle = (typeof OUTFIT_STYLES)[number];

export const AUDIO_ACCESSORIES = ['headphones', 'headset', 'earbuds'] as const;
export const FACE_COVERINGS = ['face-mask', 'bandana'] as const;
export const ACCESSORY_KINDS = ['glasses-round', 'glasses-square', 'sunglasses', 'beanie', 'cap', ...AUDIO_ACCESSORIES, 'hearing-aids', ...FACE_COVERINGS, 'earrings'] as const;
export type AccessoryKind = (typeof ACCESSORY_KINDS)[number];

export interface PersonHair {
  style: HairStyle;
  /** #rgb or #rrggbb. */
  color: string;
  /** Dyed tips the hair fades into toward its ends, #rgb or #rrggbb. */
  tips?: string;
}

export const PORTRAIT_FEATURES = ['width', 'jaw', 'spacing', 'lids', 'bridge', 'lips'] as const;
export type PortraitFeature = (typeof PORTRAIT_FEATURES)[number];
export interface Portrait {
  /** `heart`, `square`, `round` or `oblong`. The earlier names hirut, dawit, bontu and tesfaye still work. */
  preset: 'heart' | 'square' | 'round' | 'oblong' | 'hirut' | 'dawit' | 'bontu' | 'tesfaye';
  adjust?: Partial<Record<PortraitFeature, number>>;
}

export interface PersonFace {
  portrait?: Portrait;
  irisColor?: string;
  /** Default `almond`. */
  eyeShape?: EyeShape;
  /** Default `soft`. */
  brows?: BrowStyle;
  /** Default `button`. */
  nose?: NoseStyle;
  /** Default `medium`. */
  lips?: LipShape;
  /** The resting mouth; moods and states change it. Default `smile`. */
  mouth?: MouthStyle;
  /** Default false. */
  freckles?: boolean;
  /** A few small moles, placed for this person. Default false. */
  moles?: boolean;
  /** Lighter patches where the skin has lost its color, placed for this person. Default false. */
  vitiligo?: boolean;
  /** Dimples at the corners of the mouth. Default false. */
  dimples?: boolean;
  /** Makeup, each part optional. */
  makeup?: PersonMakeup;
  /** Rosy cheeks. Default true. */
  blush?: boolean;
  /** Default `none`. */
  facialHair?: FacialHair;
  /** Defaults to the hair color. */
  facialHairColor?: string;
  /** Expression ink, default a soft near-black. Use irisColor for the iris. */
  eyeColor?: string;
}

export interface PersonMakeup {
  /** A bolder lash line with a small wing. */
  eyeliner?: boolean;
  /** Lid color, #rgb or #rrggbb. */
  eyeshadow?: string;
  /** Lip color, #rgb or #rrggbb. */
  lipstick?: string;
  /** Cheek color, #rgb or #rrggbb. */
  blush?: string;
}

export interface PersonOutfit {
  style: OutfitStyle;
  color: string;
  /**
   * The inner shirt of a jacket, a collar's trim, a hoodie's strings (default off-white), or the
   * woven tibeb border of a habesha kemis or netela (default green).
   */
  accent?: string;
}

export interface PersonAccessory {
  kind: AccessoryKind;
  /** Frame, hat or headphone color. Each kind has its own default. */
  color?: string;
}

export interface PersonDefinition {
  version: 1;
  kind: 'person';
  /** Lowercase slug, e.g. "maya". */
  id: string;
  /** Display name. */
  name: string;
  /** Skin tone, #rgb or #rrggbb. */
  skin: string;
  /** Default `adult`. Hair keeps its own color: pick gray hair for gray hair. */
  age?: Age;
  hair: PersonHair;
  face?: PersonFace;
  outfit: PersonOutfit;
  /** At most one of each kind. */
  accessories?: PersonAccessory[];
}

export type PersonValidationResult = { ok: true; value: PersonDefinition } | { ok: false; errors: string[] };
