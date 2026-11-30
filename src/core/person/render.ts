import { mix, parseHex, shade, tint, toHex, toOklch, type Rgb } from '../color.ts';
import { VISEME_SHAPES, type Viseme } from './viseme.ts';
import type { MouthPose, TalkGesture } from '../lipsync.ts';
import { portraitGeometry, portraitHead } from './portrait.ts';
import { applyExpression, type FaceExpression } from './expression.ts';
import { ribbonPieces, type Rim } from '../effects.ts';
import { BASE_PITCH, BASE_YAW, computePose, hashString, noise, type AvatarStateDefinition } from '../motion.ts';
import { ribbonPalette, runAt } from '../ribbons.ts';
import type { AvatarMood, AvatarMotionBlend, AvatarState } from '../types.ts';
import { AUDIO_ACCESSORIES, FACE_COVERINGS } from './types.ts';
import type { AccessoryKind, Age, HairStyle, MouthStyle, PersonDefinition } from './types.ts';

export interface PersonRenderOptions {
  yaw?: number;
  pitch?: number;
  time?: number;
  gaze?: { x: number; y: number; weight?: number };
  state?: AvatarState | AvatarStateDefinition;
  mood?: AvatarMood;
  stateAge?: number;
  motionBlend?: AvatarMotionBlend;
  reducedMotion?: boolean;
  size?: number;
  idPrefix?: string;
  material?: PersonMaterial;
  speech?: number;
  viseme?: Viseme;
  mouth?: MouthPose;
  gesture?: TalkGesture;
  expression?: FaceExpression;
  detail?: 'full' | 'low';
}

export function mouthForSpeech(level: number, reducedMotion = false): number {
  const v = Number.isFinite(level) ? clamp(level, 0, 1) : 0;
  const open = v < 0.04 ? 0 : 0.12 + 0.88 * Math.pow(v, 0.8);
  return reducedMotion ? open * 0.5 : open;
}

export const PERSON_MATERIALS = ['flat', 'porcelain', 'paper'] as const;
export type PersonMaterial = (typeof PERSON_MATERIALS)[number];

function paperFilter(id: string): string {
  return `<filter id="${id}" x="-15%" y="-15%" width="135%" height="140%" color-interpolation-filters="sRGB"><feDropShadow dx=".65" dy="1.1" stdDeviation=".35" flood-color="#352031" flood-opacity=".32"/></filter>`;
}

export type PersonFrame = Record<string, Record<string, string>>;

const prefixOf = (def: PersonDefinition, options: PersonRenderOptions) => options.idPrefix ?? `obp${hashString(JSON.stringify(def)).toString(36)}-`;

const HALO_CENTER = { x: 50, y: 23 };
const HALO_REACH = { x: 21, y: 8 };
const HEAD_BOUNDS = { minX: 29, maxX: 71, minY: 12, maxY: 34 };
const RIBBON_SCALE = 0.6;

function haloRim(lift: number): Rim {
  const a = HALO_REACH.x / RIBBON_SCALE, b = HALO_REACH.y / RIBBON_SCALE;
  return {
    cx: HALO_CENTER.x,
    cy: HALO_CENTER.y + lift / RIBBON_SCALE,
    at: (angle) => {
      const c = Math.cos(angle), s = Math.sin(angle);
      return 1 / Math.sqrt((c * c) / (a * a) + (s * s) / (b * b));
    },
    max: Math.max(a, b),
  };
}

const SPARKLES: [number, number, number][] = [[20, 30, 1], [81, 24, 0.8], [15, 55, 0.7], [86, 50, 1], [72, 8, 0.6], [27, 9, 0.75]];
const STAR = 'M0-1C.12-.3.3-.12 1 0C.3.12.12.3 0 1C-.12.3-.3.12-1 0C-.3-.12-.12-.3 0-1Z';

function sparklesMarkup(def: PersonDefinition, amount: number, time: number): string {
  if (amount <= 0.01) return '';
  const palette = ribbonPalette(ribbonColor(def), hashString(def.id));
  return SPARKLES.map(([x, y, size], i) => {
    const beat = Math.max(0, Math.sin(time * 3.1 + i * 2.3));
    const k = amount * (0.35 + 0.65 * beat) * size * 4.2;
    if (k < 0.05) return '';
    return `<path d="${STAR}" transform="translate(${f(x)} ${f(y)}) rotate(${f(time * 40 + i * 30)}) scale(${f(k)})" fill="${runAt(palette[i % palette.length], 0.15)}"/>`;
  }).join('');
}

function ribbonColor(def: PersonDefinition): string | undefined {
  const vivid = (c: string | undefined) => {
    const rgb = parseHex(c);
    return rgb !== null && toOklch(rgb)[1] >= 0.06;
  };
  return [def.hair?.tips, def.hair?.color, def.outfit?.color].find(vivid) ?? def.skin;
}

function ribbonsMarkup(def: PersonDefinition, presence: number, sweep: number, lift: number, time: number, front: boolean, p: string): string {
  if (presence <= 0.01) return '';
  const seed = hashString(def.id);
  const palette = ribbonPalette(ribbonColor(def), seed);
  let out = '';
  ribbonPieces(HEAD_BOUNDS, presence, seed, time, sweep, 0, haloRim(lift)).forEach((r, i) => {
    if (r.front !== front) return;
    const run = palette[r.ribbon] ?? palette[0];
    const [s0, s1] = r.along;
    const stops = [s0, (s0 + s1) / 2, s1].map((t) => runAt(run, t));
    const long = Math.hypot(r.to[0] - r.from[0], r.to[1] - r.from[1]) > 0.01;
    if (!long) {
      out += `<path d="${r.d}" fill="${stops[1]}"/>`;
      return;
    }
    const id = `${p}rb${front ? 'f' : 'b'}${i}`;
    out +=
      `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${f(r.from[0])}" y1="${f(r.from[1])}" x2="${f(r.to[0])}" y2="${f(r.to[1])}">` +
      stops.map((c, k) => `<stop offset="${k / 2}" stop-color="${c}"/>`).join('') +
      `</linearGradient><path d="${r.d}" fill="url(#${id})"/>`;
  });
  return out;
}

const f = (n: number) => {
  const r = Math.round(n * 100) / 100;
  return (Object.is(r, -0) ? 0 : r).toString();
};
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const smoothstep = (lo: number, hi: number, v: number) => {
  const x = clamp((v - lo) / (hi - lo), 0, 1);
  return x * x * (3 - 2 * x);
};

const NEAR_BLACK: Rgb = [29, 26, 31];
const DEFAULT_ACCENT: Rgb = [246, 243, 236];
export const ACCESSORY_COLORS: Record<AccessoryKind, string> = {
  'glasses-round': '#2b2b33',
  'glasses-square': '#2b2b33',
  sunglasses: '#1d1d24',
  beanie: '#e0504a',
  cap: '#2f6fde',
  headphones: '#2b2b33',
  headset: '#455880',
  earbuds: '#f7f2e7',
  'face-mask': '#70a5bc',
  bandana: '#b64d4f',
  earrings: '#f2c14e',
  'hearing-aids': '#c9b49e',
};

const EYE_Y = 46.4;
const SCLERA: Rgb = [248, 241, 232];
const IRIS_DEFAULT: Rgb = [122, 84, 54];
const SKIN_SHADOW: Rgb = [84, 30, 26];
const SKIN_LIGHT: Rgb = [255, 226, 198];
const LIP_PIGMENT: Rgb = [186, 74, 86];

const LIP_FORMS: Record<string, { upper: number; lower: number; width: number; dip: number }> = {
  medium: { upper: 1, lower: 1, width: 1, dip: .8 },
  full: { upper: 1.45, lower: 1.45, width: 1.03, dip: .9 },
  thin: { upper: .55, lower: .58, width: 1, dip: .45 },
  wide: { upper: .95, lower: .95, width: 1.16, dip: .8 },
  heart: { upper: 1.4, lower: .88, width: .93, dip: 1.25 },
};
const EYE_DX = 7.4;
const BROW_Y = 41.3;
const MOUTH_Y = 59.3;
const NECK = { x: 50, y: 72 };
const NECK_PATH = 'M42.3 58H57.7V68.6C57.7 72.6 59.5 75.4 63.4 77.6Q50 84.6 36.6 77.6C40.5 75.4 42.3 72.6 42.3 68.6Z';

const HEAD = 'M50 20C62.5 20 69 29 69 42C69 48 67.5 50.7 66.5 54.6C65.4 58.5 65.6 60.1 62.7 62.7C60 65.1 56.4 66.8 54.2 67.9C52.3 68.8 47.7 68.8 45.8 67.9C43.6 66.8 40 65.1 37.3 62.7C34.4 60.1 34.6 58.5 33.5 54.6C32.5 50.7 31 48 31 42C31 29 37.5 20 50 20Z';

interface AgeLook {
  eye: number;
  nose: number;
  mouth: number;
  body: number;
  blush: number;
  lines: number;
  facialHair: boolean;
}
const AGE_LOOKS: Record<Age, AgeLook> = {
  child: { eye: 1.13, nose: 0.76, mouth: 0.8, body: 0.82, blush: 0.18, lines: 0, facialHair: false },
  teen: { eye: 1.05, nose: 0.9, mouth: 0.92, body: 0.92, blush: 0.06, lines: 0, facialHair: true },
  adult: { eye: 1, nose: 1, mouth: 1, body: 1, blush: 0, lines: 0, facialHair: true },
  'middle-aged': { eye: 1, nose: 1.02, mouth: 1, body: 1, blush: -0.05, lines: 0.5, facialHair: true },
  senior: { eye: 0.95, nose: 1.06, mouth: 0.96, body: 0.97, blush: -0.15, lines: 1, facialHair: true },
};
const ageOf = (def: PersonDefinition): AgeLook => AGE_LOOKS[def.age ?? 'adult'] ?? AGE_LOOKS.adult;

function ageLinesMarkup(look: AgeLook, pal: Palette): string {
  if (!look.lines) return '';
  const deep = look.lines >= 1;
  const crease = toHex(shade(pal.skin, 0.42));
  const feet = [-1, 1].map((side) => {
    const x = (dx: number) => f(50 + side * dx);
    return `M${x(12.6)} 45.4L${x(14.6)} 44.2M${x(12.9)} 47.1L${x(15)} 47.3` + (deep ? `M${x(12.6)} 48.7L${x(14.4)} 49.9` : '');
  }).join('');
  const smile = `M45 53.6Q42.6 56.6 42.9 60.4M55 53.6Q57.4 56.6 57.1 60.4`;
  const bags = deep ? [-1, 1].map((side) => { const x = 50 + side * EYE_DX; return `M${f(x - 3.3)} 50.3Q${f(x)} 52 ${f(x + 3.3)} 50.3`; }).join('') : '';
  const forehead = deep ? 'M41.6 33.2Q50 31.4 58.4 33.2M43.4 36Q50 34.8 56.6 36' : 'M43.4 34.6Q50 33.4 56.6 34.6';
  return (
    `<g fill="none" stroke="${crease}" stroke-linecap="round">` +
    `<path d="${feet}" stroke-width=".38" opacity="${deep ? 0.6 : 0.4}"/>` +
    `<path d="${smile}" stroke-width="${deep ? 0.5 : 0.38}" opacity="${deep ? 0.5 : 0.3}"/>` +
    (bags ? `<path d="${bags}" stroke-width=".42" opacity=".45"/>` : '') +
    `<path d="${forehead}" stroke-width=".42" opacity="${deep ? 0.42 : 0.22}"/>` +
    `</g>`
  );
}

const MOUTHS: Record<MouthStyle, { s: number; o: number }> = {
  smile: { s: 0.64, o: 0.23 },
  soft: { s: 0.3, o: 0 },
  grin: { s: 0.7, o: 0.55 },
  open: { s: 0.45, o: 0.35 },
};

export function personFrame(def: PersonDefinition, options: PersonRenderOptions = {}): PersonFrame {
  const reducedMotion = options.reducedMotion ?? false;
  const time = Number.isFinite(options.time) ? (options.time as number) : 0;
  const pose = computePose({
    seed: hashString(def.id),
    time,
    state: options.state,
    mood: options.mood,
    stateAge: options.stateAge,
    gaze: options.gaze,
    reducedMotion,
    blend: options.motionBlend,
  });
  if (options.speech !== undefined) pose.mouthOpen = mouthForSpeech(options.speech, reducedMotion);
  if (options.gesture) {
    const g = options.gesture;
    pose.pitch += 0.05 * g.nod;
    pose.lift += 0.8 * g.nod;
    pose.roll += g.tilt;
    pose.leftBrowLift -= 1.6 * g.brow;
    pose.rightBrowLift -= 1.6 * g.brow;
    pose.blink = Math.max(pose.blink, g.blink);
  }
  const extras = applyExpression(pose, options.expression);

  const w = options.gaze && !reducedMotion ? clamp(Number.isFinite(options.gaze.weight) ? (options.gaze.weight as number) : 1, 0, 1) : 0;
  const dyaw = pose.yaw - BASE_YAW * (1 - w);
  const dpitch = pose.pitch - BASE_PITCH * (1 - w / 2);
  const celebrating = clamp(pose.cage, 0, 1) * clamp(pose.ribbons * 3, 0, 1);
  const fx = clamp(Math.sin(dyaw), -0.6, 0.6) * (1 - 0.8 * celebrating);
  const fy = clamp(-Math.sin(dpitch), -0.4, 0.4);

  const mark = (id: string) => pose.marks.find((m) => m.mark.id === id)?.weight ?? 0;
  const dots = mark('dots');
  const bang = mark('bang');
  const zzz = mark('zzz');
  const arc = Math.max(clamp(pose.eyes.arc, 0, 1), celebrating);
  const age = ageOf(def);
  const geometry = def.face?.portrait && portraitGeometry(def.face.portrait);
  const eyeSpacing = EYE_DX + (geometry?.spacing ?? 0) * 1.3;
  const slit = clamp(pose.eyes.slit, 0, 1);

  const head = `translate(${f(fx * 1.2)} ${f(pose.lift)}) rotate(${f(pose.roll * 0.6)} ${NECK.x} ${NECK.y}) translate(${NECK.x} ${NECK.y}) scale(${f(pose.sx)} ${f(pose.sy)}) translate(${-NECK.x} ${-NECK.y})`;
  const frame: PersonFrame = {
    back: { transform: head },
    torso: { transform: `translate(${f(fx * 0.5)} ${f(pose.lift * 0.35)})` },
    head: { transform: head },
    ears: { transform: `translate(${f(-fx * 1.4)} ${f(fy * 0.8)})` },
    face: { transform: `translate(${f(fx * 6)} ${f(fy * 5)})` },
    front: { transform: 'translate(0 0)' },
    blush: { opacity: f(clamp(0.55 + 0.4 * arc + pose.blushBoost + age.blush, 0, 1)) },
  };

  if (options.yaw !== undefined || options.pitch !== undefined) {
    const yaw = Number.isFinite(options.yaw) ? options.yaw! : 0;
    const pitch = clamp(Number.isFinite(options.pitch) ? options.pitch! : 0, -0.9, 0.9);
    const tilt = Math.sin(pitch);
    const headTilt = ` translate(50 ${f(66 - 2 * tilt)}) scale(1 ${f(1 - 0.16 * tilt * tilt)}) translate(-50 -66)`;
    frame.head.transform += headTilt;
    frame.back.transform += headTilt;
    const side = Math.sin(yaw);
    const front = Math.cos(yaw);
    const aroundCenter = (offset: number, width: number) =>
      `translate(${f(50 + offset)} 0) scale(${f(width)} 1) translate(-50 0)`;
    frame.torso.transform += ' ' + aroundCenter(0, Math.hypot(front, 0.55 * side));
    frame.outfitFront = {
      transform: aroundCenter(9 * side, Math.max(0, front)),
      opacity: front > 0 ? '1' : '0',
    };
    frame.face.transform = `translate(${f(fx * 3 * front)} ${f(fy * 2 - 9 * tilt * Math.max(0, front))}) ` +
      aroundCenter(12 * side, 0.55 + 0.45 * Math.max(0, front));
    frame.face.opacity = f(smoothstep(-0.28, -0.03, front));
    frame.nearEars = { opacity: f(smoothstep(0, 0.5, Math.abs(side))) };
    frame.outerEars = { opacity: f(1 - smoothstep(0, 0.5, Math.abs(side))) };
    frame.audioBand = { transform: aroundCenter(0, Math.hypot(front, 0.25 * side)) };
    frame.mic = { transform: aroundCenter(9 * side, Math.max(0.2, front)), opacity: f(smoothstep(0, 0.4, front)) };
    frame.brim = { transform: aroundCenter(6 * side, Math.max(0.3, Math.abs(front))), opacity: f(smoothstep(-0.35, 0, front)) };
    frame.front.transform = `translate(0 ${f(-2 * tilt)})`;
    frame.hairline = {
      transform: aroundCenter((geometry ? 4 : 9) * side, 0.54 + 0.46 * Math.max(0, front)),
      opacity: f(smoothstep(-0.48, -0.12, front)),
    };
    frame.hairShadow = { transform: frame.hairline.transform, opacity: frame.hairline.opacity };
    const style = def.hair?.style;
    const tied = style === 'bun' || style === 'ponytail' || style === 'top-knot';
    const rearDepth = tied ? 16 : 7;
    const rearWidth = Math.hypot(front, (tied ? 0.8 : 0.72) * side);
    const backHair = aroundCenter(-rearDepth * side, rearWidth) + ` translate(0 ${f(3 * tilt)})`;
    frame.backHair = { transform: backHair };
    const profile = side * side;
    const flank = -Math.sign(side || 1);
    const x = (offset: number) => f(50 + flank * offset);
    frame.skull = { d: `M50 20C${x(-12.5)} 20 ${x(-19)} 29 ${x(-19)} 42
      C${x(-19)} 46 ${x(-18.5 - 2 * profile)} 48 ${x(-17.8 - 4 * profile)} 50
      Q${x(-17.6 - 4 * profile)} 52 ${x(-17 - profile)} 52.5
      C${x(-14 - 3 * profile)} 62 ${x(-7 - 4 * profile)} 68 50 68
      C${x(11)} 68 ${x(19)} 56 ${x(19)} 42C${x(19)} 29 ${x(12.5)} 20 50 20Z` };
    if (geometry) frame.skull.d = portraitHead(geometry, yaw);
    const temple = 28 * front;
    const nape = temple + 3 * profile;
    frame.skinWindow = { d: `M${x(-40)} 0H${x(temple)}V30
      C${x(temple - 2 * profile)} 37 ${x(temple - 4 * profile)} 42 ${x(temple)} 47
      C${x(temple + 2 * profile)} 51 ${x(nape)} 55 ${x(nape)} 59
      Q${x(nape)} 66 ${x(nape - 4 * profile)} 74V90H${x(-40)}Z` };
    if (style === 'bangs' || style === 'long') {
      const width = 1 - 0.2 * profile;
      const hem = (offset: number) => x(6 * Math.abs(side) + width * offset);
      frame.hairShell = { d: `M50 12C${x(-17)} 12 ${x(-22)} 24 ${x(-23)} 38
        C${x(-24)} 50 ${hem(-25)} 77 ${hem(-23)} 85Q${hem(-20)} 90 ${hem(-15)} 86
        Q50 82 ${hem(15)} 86Q${hem(20)} 90 ${hem(23)} 85
        C${hem(25)} 74 ${x(24)} 48 ${x(23)} 38C${x(22)} 23 ${x(16)} 12 50 12Z` };
      const center = -(20 * Math.abs(side) + 55 * Math.max(0, -front));
      const opening = (offset: number) => x(center + offset);
      const part = style === 'long' ? 21 : 34;
      frame.hairOpening = { d: `M${opening(-20)} 102
        C${opening(-13)} 75 ${opening(-22)} 44 ${opening(-16)} 32
        Q${opening(-8)} ${part + 1} ${opening(0)} ${part}
        Q${opening(9)} ${part + 1} ${opening(16)} 32
        C${opening(20 + 4 * profile)} 40 ${opening(14 + 12 * profile)} 63 ${opening(16 + 8 * profile)} 82
        Q${opening(17 + 8 * profile)} 89 ${opening(21 + 8 * profile)} 102Z` };
    }
    frame.rearLocks = { transform: backHair, opacity: f(smoothstep(0, 0.72, -front)) };
    for (const [i, direction] of [-1, 1].entries()) {
      const root = direction * 19;
      const lockShift = root * (front - 1) + 3 * side;
      frame[`lock${i}`] = {
        transform: `translate(${f(lockShift)} ${f(-tilt * direction * side * 3)})`,
        opacity: f(1 - smoothstep(0.15, 0.8, direction * side)),
      };
      frame[`eyeSurface${i}`] = { opacity: f(1 - smoothstep(0.67, 0.97, direction * side)) };
      frame[`browSurface${i}`] = frame[`eyeSurface${i}`];
      frame[`audioEar${i}`] = {
        transform: `translate(${f(direction * 21 * (front - 1))} 0)`,
        opacity: f(1 - smoothstep(0.12, 0.65, direction * side)),
      };
      frame[`ear${i}`] = {
        transform: `translate(${f(direction * 19 * (front - 1))} 0)`,
        opacity: f(1 - smoothstep(0, 0.65, direction * side)),
      };
    }
  }

  const gx = pose.gazeX * 1.4;
  const gy = pose.gazeY * 1.1;
  [-1, 1].forEach((side, i) => {
    const squint = i === 0 ? pose.squintL : pose.squintR;
    const close = i === 0 ? extras.closeL : extras.closeR;
    const open = Math.max(0.08, (1 - Math.min(1, pose.blink + close) * 0.92 - squint * 0.45 - slit * 0.75) * (1 - 0.92 * smoothstep(0, 0.7, arc)));
    frame[`eye${i}`] = { transform: `translate(${f(50 + side * eyeSpacing)} ${f(EYE_Y)}) scale(${f(age.eye)} ${f(age.eye * (geometry ? 1 : open))})` };
    if (geometry) {
      const aperture = (1 + .32 * geometry.lids) * open;
      const upper = `M-4.65 .2C-2.9 ${f(.2 - 3 * aperture)} 1.2 ${f(.2 - 3.3 * aperture)} 4.65 .2`;
      frame[`lid${i}`] = { d: upper };
      frame[`aperture${i}`] = { d: upper + `Q.3 ${f(.2 + 3.6 * aperture)} -4.65 .2Z` };
    }
    frame[`iris${i}`] = { transform: `translate(${f(gx)} ${f(gy * 0.6)})` };
    frame[`pill${i}`] = { opacity: f(1 - smoothstep(0.55, 0.8, arc)) };
    frame[`arc${i}`] = { opacity: f(smoothstep(0.45, 0.8, arc)), transform: `translate(${f(50 + side * eyeSpacing)} ${f(EYE_Y + 0.6)}) scale(${f(age.eye)})` };
  });

  const lift = -0.7 * arc - 1.1 * dots + 0.4 * slit;
  frame.browL = { transform: `translate(${f(50 - eyeSpacing)} ${f(BROW_Y + lift + pose.leftBrowLift + 0.6 * bang)}) rotate(${f(-11 * bang + 3 * slit + pose.browAngle)})` };
  frame.browR = { transform: `translate(${f(50 + eyeSpacing)} ${f(BROW_Y + lift + pose.rightBrowLift - 0.9 * dots + 0.6 * bang)}) scale(-1 1) rotate(${f(-11 * bang + 3 * slit + pose.browAngle)})` };

  const rest = MOUTHS[def.face?.mouth ?? 'smile'] ?? MOUTHS.smile;
  let s = lerp(rest.s, 0.95, arc);
  let o = lerp(rest.o, 0.75, arc);
  s = lerp(s, 0.05, dots);
  o = lerp(o, 0.28, dots);
  s = lerp(s, -0.45, bang);
  o = lerp(o, 0.12, bang);
  s = lerp(s, 0.15, slit);
  o = Math.max(lerp(o, 0, slit), pose.mouthOpen);
  s = clamp(s + pose.smileOffset, -1, 1);
  o = clamp(o, 0, 1);
  const shape = options.viseme ? VISEME_SHAPES[options.viseme] : undefined;
  const talk = options.mouth ?? (shape ? { open: shape.open, width: shape.width, teeth: shape.teeth ? 1 : 0, tongue: shape.tongue ? 1 : 0, weight: 1 } : undefined);
  const talking = talk ? clamp(Number.isFinite(talk.weight) ? (talk.weight as number) : 1, 0, 1) : 0;
  if (talk) {
    o = lerp(o, clamp(talk.open, 0, 1), talking);
    s *= 1 - (options.mouth ? .45 + .5 * smoothstep(0.9, 0.6, clamp(talk.width, 0.4, 1.3)) : .76) * talking;
  }
  s *= 1 - .75 * extras.pucker;
  const narrow = lerp(1, 0.5, dots) * (talk ? lerp(1, clamp(talk.width, 0.4, 1.3), talking) : 1) * (1 - .42 * extras.pucker);
  const mx = 50 + 1.6 * dots;
  const lips = LIP_FORMS[def.face?.lips ?? 'medium'] ?? LIP_FORMS.medium;
  const half = (4.3 + 1.95 * Math.max(s, 0) + 0.7 * o) * narrow * age.mouth * lips.width;
  const cy = MOUTH_Y - s * 1.2;
  const top = cy + s * 3.4 - o * 1.1;
  const bottom = cy + s * 3.4 + o * 5.4;
  const d = `M${f(mx - half)} ${f(cy)}Q${f(mx)} ${f(top)} ${f(mx + half)} ${f(cy)}Q${f(mx)} ${f(bottom)} ${f(mx - half)} ${f(cy)}Z`;
  const left = f(mx - half), right = f(mx + half), center = f(mx);
  const bow = (cy + top) / 2 - (1.25 + (geometry?.lips ?? 0) * .7) * lips.upper;
  const lowerDepth = (3.3 + (geometry?.lips ?? 0) * 1.6) * lips.lower;
  frame.upperLip = { d: `M${left} ${f(cy)}Q${f(mx - half * .35)} ${f(bow)} ${f(mx - .95)} ${f(bow)}Q${center} ${f(bow + lips.dip)} ${f(mx + .95)} ${f(bow)}Q${f(mx + half * .45)} ${f(bow)} ${right} ${f(cy)}Q${center} ${f(top)} ${left} ${f(cy)}Z` };
  frame.lowerLip = { d: `M${left} ${f(cy)}Q${center} ${f(bottom)} ${right} ${f(cy)}Q${center} ${f(bottom + lowerDepth)} ${left} ${f(cy)}Z` };
  frame.mouth = { d };
  frame.mouthclip = { d };
  const lowerMid = (cy + bottom) / 2 + lowerDepth / 4;
  frame.lipShine = { cx: f(mx - .5), cy: f(lowerMid + .1), rx: f(half * .36), ry: '.62' };
  frame.lipShadow = { cx: f(mx), cy: f(lowerMid + 2.15), rx: f(half * .52), ry: '1' };
  const show = Math.max(smoothstep(0.14, 0.34, o), (talk ? clamp(talk.teeth, 0, 1) * talking : 0) * smoothstep(0.02, 0.1, o));
  const topMid = (cy + top) / 2;
  const bottomMid = (cy + bottom) / 2;
  frame.teeth = { cx: f(mx), cy: f(topMid + 0.3), rx: f(half * 0.89), ry: f(1.15), opacity: f(show * (1 - dots)) };
  frame.tongue = talk && talk.tongue * talking > 0.5
    ? { cx: f(mx), cy: f(topMid + 1.1), rx: f(half * 0.42), ry: f(Math.max(0.5, o * 1.6)), opacity: f(Math.max(show, smoothstep(0.1, 0.2, o))) }
    : { cx: f(mx), cy: f(bottomMid + 0.2), rx: f(half * 0.5), ry: f(Math.max(0.1, o * 1.7)), opacity: f(show) };

  const t = reducedMotion ? 0 : time;
  frame.dots = { opacity: f(dots), transform: `translate(77 13) scale(${f(0.6 + 0.4 * dots)}) translate(-77 -13)` };
  [0, 1, 2].forEach((i) => {
    frame[`dot${i}`] = { cy: f(13 - 1.1 * Math.max(0, Math.sin(t * 6 - i * 0.9))) };
  });
  frame.zzz = { opacity: f(zzz), transform: `translate(70 26) scale(${f(0.6 + 0.4 * zzz)}) translate(-70 -26)` };
  [0, 1, 2].forEach((i) => {
    const p = reducedMotion ? 0.5 : (((t / 3 + i / 3) % 1) + 1) % 1;
    const fade = reducedMotion ? 1 : Math.sin(Math.PI * p);
    frame[`z${i}`] = { opacity: f(fade), transform: `translate(${f(1.5 * p)} ${f(-3 * p)})` };
  });
  frame.bang = { opacity: f(bang), transform: `translate(80 17) scale(${f(0.4 + 0.6 * bang)}) rotate(${f(8 * Math.sin(t * 9) * bang)}) translate(-80 -17)` };
  const p = prefixOf(def, options);
  const ribbonTime = reducedMotion ? 0 : time;
  frame.ringBack = { html: ribbonsMarkup(def, pose.ribbons, pose.sweep, pose.lift, ribbonTime, false, p) };
  frame.ringFront = { html: ribbonsMarkup(def, pose.ribbons, pose.sweep, pose.lift, ribbonTime, true, p) };
  frame.sparkles = { html: sparklesMarkup(def, celebrating, ribbonTime) };
  return frame;
}

interface Palette {
  skin: Rgb;
  hair: Rgb;
  tips: Rgb | null;
  brow: Rgb;
  beard: Rgb;
  outfit: Rgb;
  accent: Rgb;
  ink: Rgb;
}

function paletteOf(def: PersonDefinition): Palette {
  const hair = parseHex(def.hair?.color) ?? [60, 40, 30];
  const skin = parseHex(def.skin) ?? [232, 180, 143];
  const brow = mix(shade(hair, 0.25), [70, 46, 34], 0.25);
  return {
    skin,
    hair,
    tips: parseHex(def.hair?.tips),
    brow,
    beard: parseHex(def.face?.facialHairColor) ?? hair,
    outfit: parseHex(def.outfit?.color) ?? [42, 79, 176],
    accent: parseHex(def.outfit?.accent) ?? DEFAULT_ACCENT,
    ink: parseHex(def.face?.eyeColor) ?? NEAR_BLACK,
  };
}

function porcelainGradient(id: string, c: Rgb, light = .16, dark = .24) {
  const lit = toHex(mix(c, [255, 224, 189], light * .64));
  const shadow = toHex(mix(shade(c, dark * .66), [87, 57, 66], .09));
  return `<linearGradient id="${id}" x1="24%" y1="0%" x2="70%" y2="100%"><stop stop-color="${lit}"/><stop offset=".48" stop-color="${toHex(c)}"/><stop offset="1" stop-color="${shadow}"/></linearGradient>`;
}

function paperGradient(id: string, c: Rgb, light = 0.16, dark = 0.24) {
  return `<linearGradient id="${id}" x2="42%" y2="100%"><stop stop-color="${toHex(tint(c, light * .65))}"/><stop offset="1" stop-color="${toHex(shade(c, dark * .32))}"/></linearGradient>`;
}

function clay(id: string, c: Rgb, light = 0.16, dark = 0.24, at = { cx: 0.38, cy: 0.3, r: 0.8 }) {
  return `<radialGradient id="${id}" cx="${at.cx}" cy="${at.cy}" r="${at.r}"><stop offset="0" stop-color="${toHex(tint(c, light))}"/><stop offset=".55" stop-color="${toHex(c)}"/><stop offset="1" stop-color="${toHex(shade(c, dark))}"/></radialGradient>`;
}

const HAIR_END: Record<HairStyle, number> = {
  none: 30, buzz: 38, short: 42, 'side-part': 44, quiff: 42, spiky: 42, curly: 46, afro: 52, puffs: 30,
  bun: 40, ponytail: 62, bob: 60, wavy: 56, long: 86, bangs: 86, mohawk: 28,
  pixie: 40, curtains: 54, undercut: 32, 'top-knot': 30, 'slick-back': 40, pigtails: 64, braids: 88, locs: 84, shuruba: 82,
  'taper-fade': 43, 'high-top': 38, 'short-twists': 41,
};

const SHINY = new Set<HairStyle>(['short', 'side-part', 'quiff', 'bob', 'wavy', 'long', 'bangs', 'bun', 'ponytail', 'puffs', 'pixie', 'curtains', 'slick-back', 'pigtails', 'braids']);

interface HairLayers {
  back: string;
  side: string;
  front: string;
  shadow?: string;
}

const FRONT_SHORT = 'M30.2 45C27.6 30 35 15.5 50 15.5C65 15.5 72.4 30 69.8 45L68.4 45C68 38 66.4 33.4 63 30.6C57.6 32.6 49 32.4 42.6 29.4C38 32 34 36.8 32 45Z';
const FRONT_BANGS = 'M29 46C27.4 28 35 14.6 50 14.6C65 14.6 72.6 28 71 46L68.6 46C68 38 67 34.4 66 33.4C61 35.2 39 35.2 34 33.4C33 34.4 32 38 31.4 46Z';
const FRONT_PART = 'M29.4 50C27.4 30 36 14 50 14C64 14 72.6 30 70.6 50C69.6 41 67 34 62 29.6C57 27 53 24.4 50 21.6C47 24.4 43 27 38 29.6C33 34 30.4 41 29.4 50Z';
const BACK_LONG = 'M26 86C22 70 24 44 26 34C28 18 38 12.6 50 12.6C62 12.6 72 18 74 34C76 44 78 70 74 86C70 89 62 89 60 84L40 84C38 89 30 89 26 86Z';
const LOCKS = 'M26.6 44C26 58 27 72 29.6 86C32.4 88 35.6 87.4 37.4 84C34.4 74 33.4 62 32.6 50ZM73.4 44C74 58 73 72 70.4 86C67.6 88 64.4 87.4 62.6 84C65.6 74 66.6 62 67.4 50Z';

function hairLayers(style: HairStyle, seed: number, fill: string, dark: string): HairLayers {
  const path = (d: string, extra = '') => `<path d="${d}" fill="${fill}"${extra}/>`;
  const ball = (x: number, y: number, r: number) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${fill}"/>`;
  const jitter = (n: number, amount: number) => (noise(seed, n) * 2 - 1) * amount;
  const curls = (cx: number, cy: number, rx: number, ry: number, from: number, to: number, count: number, r: number, salt: number) => {
    let out = '';
    for (let i = 0; i < count; i++) {
      const a = ((from + ((to - from) * i) / Math.max(1, count - 1)) * Math.PI) / 180;
      out += ball(cx + rx * Math.cos(a) + jitter(salt + i * 2, 0.8), cy - ry * Math.sin(a) + jitter(salt + i * 2 + 1, 0.8), r + jitter(salt + i + 50, r * 0.12));
    }
    return out;
  };

  switch (style) {
    case 'none':
      return { back: '', side: '', front: '' };
    case 'buzz': {
      const d = 'M31.6 40C30.6 27 38.4 18.6 50 18.6C61.6 18.6 69.4 27 68.4 40C66.8 33 62 28.6 50 28.6C38 28.6 33.2 33 31.6 40Z';
      return { back: '', side: '', front: path(d, ' opacity=".88"') };
    }
    case 'short':
      return { back: '', side: '', front: path(FRONT_SHORT), shadow: FRONT_SHORT };
    case 'side-part': {
      const d = 'M29.8 46C27 30 34 14 51 13.6C64 13.4 72.8 24 70.2 46L68.4 46C68 39 66.6 34 64 31.4C60 27 54 25.8 48.6 26.6C43 27.4 39.6 30.4 37.6 33.6C35 36.8 33.4 40.6 32.2 46Z';
      return { back: '', side: '', front: path(d) + `<path d="M41 15.6Q39.4 19 38.6 22.6" fill="none" stroke="${dark}" stroke-width=".8" stroke-linecap="round" opacity=".5"/>`, shadow: d };
    }
    case 'quiff': {
      const d = 'M30 45C28 30 32 20 39 15.6C44 10 56 8.4 63.2 12.6C70.6 17 72.6 29 70 45L68.4 45C68 37.6 66 32.8 62.6 30.2C56.2 31.6 48 31 42.4 28.8C38.2 31.8 34 36.8 32 45Z';
      return { back: '', side: '', front: path(d) + `<path d="M43 17Q50 12.6 58.6 15.4" fill="none" stroke="${dark}" stroke-width=".8" stroke-linecap="round" opacity=".45"/>`, shadow: d };
    }
    case 'spiky': {
      const d = 'M30.2 45C28.8 33 31 26 34 22L31.6 15L39 18L40.4 10.4L46.4 15.8L50.8 8.4L55 15.6L61.6 10.2L62 18L69.6 15.6L66.8 23C70.6 28 71.4 36 69.8 45L68.4 45C68 38 66.4 33.4 63 30.6C57.6 32.6 49 32.4 42.6 29.4C38 32 34 36.8 32 45Z';
      return { back: '', side: '', front: path(d, ' stroke-linejoin="round"'), shadow: d };
    }
    case 'taper-fade': {
      const sides = 'M30 46C28 26 36 17 50 17S72 27 70 46L66 39Q66 28 59 28H40Q34 29 34 39Z';
      const top = 'M31 35Q29 16 45 15Q61 12 67 22Q70 28 69 35L64 30Q62 28 58 28H41Q35 28 31 35Z';
      return { back: '', side: '', front: path(sides, ' opacity=".42"') + path(top) + curls(50, 26, 16, 9.5, 163, 17, 15, 2.3, 410) };
    }
    case 'high-top': {
      const top = 'M31 38L29 20Q28 12 34 11Q49 8 65 10Q71 11 71 17L69 38L64 30Q50 28 36 30Z';
      return { back: '', side: '', front: path(top) + curls(50, 14, 17, 3, 170, 10, 16, 2.2, 455), shadow: top };
    }
    case 'short-twists': {
      const twists = Array.from({ length: 13 }, (_, i) => {
        const x = 32 + i * 3;
        const y = 18 + 14 * ((x - 50) / 19) ** 2 + jitter(i + 520, 1.6);
        const strand = `M${f(x)} ${f(y + 5)}q-2.7-2.5-.2-5t-.4-4.8`;
        return `<path d="${strand}" fill="none" stroke="${fill}" stroke-width="4.3" stroke-linecap="round"/><path d="${strand}" fill="none" stroke="${dark}" stroke-width=".8" stroke-dasharray="1.5 2" opacity=".65"/>`;
      }).join('');
      return { back: '', side: '', front: path(FRONT_SHORT) + twists, shadow: FRONT_SHORT };
    }
    case 'curly':
      return {
        back: curls(50, 40, 20, 8, 170, 190, 2, 6, 10) + curls(50, 40, 20, 8, -10, 10, 2, 6, 20),
        side: '',
        front: path(FRONT_SHORT) + curls(50, 36, 19.5, 19.5, 168, 12, 9, 5.6, 30) + curls(50, 33, 13, 7, 160, 20, 5, 4.6, 60),
      };
    case 'afro':
      return {
        back: `<ellipse cx="50" cy="34" rx="25" ry="22" fill="${fill}"/>` + curls(50, 34, 25, 22, -20, 200, 14, 7, 80),
        side: '',
        front: path(FRONT_SHORT) + curls(50, 31, 15, 6, 165, 15, 6, 5, 120),
        shadow: FRONT_SHORT,
      };
    case 'puffs': {
      const puff = (x: number, salt: number) => ball(x, 17, 7.5) + curls(x, 17, 6, 6, 0, 330, 8, 3.8, salt);
      const d = 'M31 42C29.8 27 38 17.4 50 17.4C62 17.4 70.2 27 69 42C67.6 34 63 29.6 57 28.2C53 29.8 47 29.8 43 28.2C37 29.6 32.4 34 31 42Z';
      return { back: puff(32, 140) + puff(68, 170), side: '', front: path(d), shadow: d };
    }
    case 'bun': {
      const d = 'M30.6 44C29 28 37 16.4 50 16.4C63 16.4 71 28 69.4 44C68 35 64 29.4 57 27.4C54 26.6 52 25 50 23C48 25 46 26.6 43 27.4C36 29.4 32 35 30.6 44Z';
      return { back: ball(50, 11.5, 7.6) + curls(50, 11.5, 6, 5.4, 20, 160, 4, 3.2, 200), side: '', front: path(d), shadow: d };
    }
    case 'ponytail': {
      const d = 'M30.6 44C29 28 37 16.4 50 16.4C63 16.4 71 28 69.4 44C68 35 64 29.4 57 27.4C51 26 44 27 40 29.6C35 32.8 32 37.4 30.6 44Z';
      const tail = 'M63 20C72 18 80 26 80 38C80 50 76 58 72 64C70.4 58 71.6 50 71 42C70.4 34 67.6 28 63 25Z';
      return { back: path(tail), side: '', front: path(d), shadow: d };
    }
    case 'bob': {
      const back = 'M27 60C24 42 27 14 50 13.5C73 14 76 42 73 60C71 63.2 66 63.6 64 61L36 61C34 63.6 29 63.2 27 60Z';
      return { back: path(back), side: '', front: path(FRONT_BANGS), shadow: FRONT_BANGS };
    }
    case 'wavy': {
      const back = 'M28 56C24 40 28 14 50 13C72 14 76 40 72 56C70 59 66 58.6 65.4 55L34.6 55C34 58.6 30 59 28 56Z';
      const d = 'M29 48C26.4 30 34 13.6 51 13.6C66 13.6 73.6 28 71 48C69.6 42 68.4 37 66 33C64 36.6 60 38 56 37.6C58.4 35.4 59.2 32.4 58.8 30C53.4 33.4 44 34 38.8 31.2C36 35 33.6 40 32 48Z';
      const waves = `<path d="M36 22Q41 18.6 46 21.4M55 18.6Q60 17.4 64.6 21" fill="none" stroke="${dark}" stroke-width=".8" stroke-linecap="round" opacity=".45"/>`;
      return { back: path(back), side: '', front: path(d) + waves, shadow: d };
    }
    case 'long':
      return { back: path(BACK_LONG), side: path(LOCKS), front: path(FRONT_PART), shadow: FRONT_PART };
    case 'bangs':
      return { back: path(BACK_LONG), side: path(LOCKS), front: path(FRONT_BANGS), shadow: FRONT_BANGS };
    case 'mohawk': {
      const sides = 'M31.6 40C30.6 27 38.4 18.6 50 18.6C61.6 18.6 69.4 27 68.4 40C66.8 33 62 28.6 50 28.6C38 28.6 33.2 33 31.6 40Z';
      const strip = 'M44.6 30C43 22 44 12 50 7.6C56 12 57 22 55.4 30C53 28.6 47 28.6 44.6 30Z';
      return { back: '', side: '', front: path(sides, ' opacity=".3"') + path(strip), shadow: strip };
    }
    case 'pixie': {
      const d = 'M30 45C27.6 29 35.6 15 50 15C64.4 15 72.4 29 70 45L68.6 45C68 39 66.6 34 64 30.8C58 32 50 34 44 36.6C40.4 38 37 38.8 34.6 38.2C33 40 32 42.4 31.6 45Z';
      return { back: '', side: '', front: path(d) + `<path d="M58 21Q50 26 42 33" fill="none" stroke="${dark}" stroke-width=".8" stroke-linecap="round" opacity=".4"/>`, shadow: d };
    }
    case 'curtains': {
      const back = 'M28.4 55C26 40 30 15 50 14C70 15 74 40 71.6 55C69 57 66 56.4 65.6 54L34.4 54C34 56.4 31 57 28.4 55Z';
      const d = 'M29.6 50C27.4 30 36 14.6 50 14.6C64 14.6 72.6 30 70.4 50C69.6 44 68 39 65.4 35.2C62 33 56 31 52.4 26C51.6 24.8 50.8 23.6 50 22.8C49.2 23.6 48.4 24.8 47.6 26C44 31 38 33 34.6 35.2C32 39 30.4 44 29.6 50Z';
      return { back: path(back), side: '', front: path(d), shadow: d };
    }
    case 'undercut': {
      const sides = 'M31.6 42C30.6 27 38.4 18.6 50 18.6C61.6 18.6 69.4 27 68.4 42C66.8 33 62 28.6 50 28.6C38 28.6 33.2 33 31.6 42Z';
      const top = 'M32.4 32.6C31 21 39.4 12 51 12C62.6 12 70.4 19.6 68.6 30.6C64 27.2 58 26.6 52 27.6C45 28.8 38.4 30.4 32.4 32.6Z';
      return { back: '', side: '', front: path(sides, ' opacity=".32"') + path(top) + `<path d="M40 17Q50 13.4 61 16.6" fill="none" stroke="${dark}" stroke-width=".8" stroke-linecap="round" opacity=".4"/>`, shadow: top };
    }
    case 'top-knot': {
      const sides = 'M31.6 42C30.6 27 38.4 18.6 50 18.6C61.6 18.6 69.4 27 68.4 42C66.8 33 62 28.6 50 28.6C38 28.6 33.2 33 31.6 42Z';
      const top = 'M33 33C32.6 23 40.4 16.4 50 16.4C59.6 16.4 67.4 23 67 33C61 29.4 39 29.4 33 33Z';
      return { back: ball(50, 12, 5.4) + ball(48, 10.6, 3), side: '', front: path(sides, ' opacity=".35"') + path(top) + `<rect x="46.4" y="15.4" width="7.2" height="2.2" rx="1.1" fill="${dark}"/>`, shadow: top };
    }
    case 'slick-back': {
      const d = 'M30.6 43C29.4 27 37.4 15.6 50 15.6C62.6 15.6 70.6 27 69.4 43C68 34 63 26.4 50 25.6C37 26.4 32 34 30.6 43Z';
      const comb = `<path d="M40 24Q44 18.6 52 17.4M46 25.6Q50 20.4 58 19.4M54 26Q58 22 64 22.4" fill="none" stroke="${dark}" stroke-width=".7" stroke-linecap="round" opacity=".45"/>`;
      return { back: '', side: '', front: path(d) + comb, shadow: d };
    }
    case 'pigtails': {
      const tail = (x: number, dir: number, salt: number) =>
        ball(x, 46, 6.2) + curls(x, 46, 4.6, 6, dir > 0 ? -70 : 110, dir > 0 ? 70 : 250, 5, 3.4, salt) + `<circle cx="${f(x - dir * 4.4)}" cy="40.4" r="1.6" fill="${dark}"/>`;
      return { back: tail(22.6, -1, 230) + tail(77.4, 1, 260), side: '', front: path(FRONT_PART), shadow: FRONT_PART };
    }
    case 'braids': {
      const back = 'M27.4 52C25 38 30 13 50 13C70 13 75 38 72.6 52Z';
      const braid = (x: number, dir: number) => {
        let out = '';
        for (let i = 0; i < 7; i++) out += `<ellipse cx="${f(x + dir * (i % 2 ? 0.7 : -0.7) - dir * i * 0.25)}" cy="${f(50 + i * 5)}" rx="3.4" ry="3.3" fill="${fill}"/>`;
        return out + `<rect x="${f(x - dir * 1.75 - 2)}" y="84.4" width="4" height="1.8" rx=".9" fill="${dark}"/><path d="M${f(x - dir * 1.75)} 86Q${f(x - dir * 1.75 - 1.6)} 90 ${f(x - dir * 1.75)} 92Q${f(x - dir * 1.75 + 1.6)} 90 ${f(x - dir * 1.75)} 86Z" fill="${fill}"/>`;
      };
      return { back: path(back), side: braid(29.4, 1) + braid(70.6, -1), front: path(FRONT_PART), shadow: FRONT_PART };
    }
    case 'shuruba': {
      const strand = dark;
      const plait = (a: [number, number], c: [number, number], b: [number, number], w: number) => {
        let out =
          `<path d="M${f(a[0])} ${f(a[1])}Q${f(c[0])} ${f(c[1])} ${f(b[0])} ${f(b[1])}" fill="none" stroke="${fill}" stroke-width="${f(w)}" stroke-linecap="round"/>` +
          `<path d="M${f(a[0] - w * 0.16)} ${f(a[1] - w * 0.1)}Q${f(c[0] - w * 0.16)} ${f(c[1] - w * 0.1)} ${f(b[0] - w * 0.16)} ${f(b[1] - w * 0.1)}" fill="none" stroke="#fff" stroke-opacity=".13" stroke-width="${f(w * 0.3)}" stroke-linecap="round"/>`;
        const len = Math.hypot(c[0] - a[0], c[1] - a[1]) + Math.hypot(b[0] - c[0], b[1] - c[1]);
        const n = Math.max(3, Math.round(len / (w * 0.62)));
        let ticks = '';
        for (let i = 0; i <= n; i++) {
          const t = i / n, u = 1 - t;
          const x = u * u * a[0] + 2 * u * t * c[0] + t * t * b[0];
          const y = u * u * a[1] + 2 * u * t * c[1] + t * t * b[1];
          let tx = 2 * u * (c[0] - a[0]) + 2 * t * (b[0] - c[0]);
          let ty = 2 * u * (c[1] - a[1]) + 2 * t * (b[1] - c[1]);
          const m = Math.hypot(tx, ty) || 1;
          tx /= m;
          ty /= m;
          const nx = -ty, ny = tx, r = w * 0.42, back = w * 0.34;
          ticks += `M${f(x + nx * r - tx * back)} ${f(y + ny * r - ty * back)}L${f(x)} ${f(y)}L${f(x - nx * r - tx * back)} ${f(y - ny * r - ty * back)}`;
        }
        return out + `<path d="${ticks}" fill="none" stroke="${strand}" stroke-width="${f(w * 0.13)}" stroke-linecap="round" stroke-linejoin="round" opacity=".75"/>`;
      };
      const cap = 'M30.4 45C28.8 27 37.4 15.2 50 15.2C62.6 15.2 71.2 27 69.6 45C68.4 37 65 31.4 59 29.2C53 27.8 47 27.8 41 29.2C35 31.4 31.6 37 30.4 45Z';
      let rows = '';
      for (let k = -4; k <= 4; k++) {
        const x0 = 50 + k * 3.35;
        const y0 = 27.8 + k * k * 0.3;
        rows += plait([x0, y0], [50 + k * 3.7, 21.4], [50 + k * 3.9, 16.6 + k * k * 0.42], 2.7);
      }
      rows += plait([32.2, 42.6], [30.8, 33.4], [34.6, 23.6], 2.6) + plait([67.8, 42.6], [69.2, 33.4], [65.4, 23.6], 2.6);
      const hanging = (x: number, sway: number, end: number) =>
        plait([x, 38], [x + sway, (38 + end) / 2], [x - sway * 0.4, end], 2.7) +
        ball(x - sway * 0.4, end + 1.6, 1.7) + ball(x - sway * 0.4 - 0.9, end + 2.6, 1.2) + ball(x - sway * 0.4 + 0.9, end + 2.7, 1.2);
      const back =
        `<path d="M28.4 50C25.4 34 32 14.6 50 14.6C68 14.6 74.6 34 71.6 50Z" fill="${dark}"/>` +
        hanging(26.6, -1.2, 72 + jitter(1, 2)) + hanging(29.4, -0.6, 78 + jitter(2, 2)) + hanging(32.2, 0.5, 75 + jitter(3, 2)) +
        hanging(73.4, 1.2, 72 + jitter(4, 2)) + hanging(70.6, 0.6, 78 + jitter(5, 2)) + hanging(67.8, -0.5, 75 + jitter(6, 2));
      return { back, side: '', front: `<path d="${cap}" fill="${dark}"/>` + rows, shadow: cap };
    }
    case 'locs': {
      const strand = (x0: number, x1: number, y1: number, w = 4.2) =>
        `<path d="M${f(x0)} 30Q${f((x0 + x1) / 2 + (x1 - x0) * 0.4)} ${f((30 + y1) / 2)} ${f(x1)} ${f(y1)}" fill="none" stroke="${fill}" stroke-width="${w}" stroke-linecap="round"/>`;
      const back = `<path d="M27 50C24 36 30 13 50 13C70 13 76 36 73 50Z" fill="${fill}"/>` +
        [[30, 26, 80], [34, 31, 84], [66, 69, 84], [70, 74, 80], [40, 38, 70], [60, 62, 70]].map(([a, b, y]) => strand(a, b, y)).join('');
      const side = [[29, 27.6, 78], [32.4, 32, 84], [71, 72.4, 78], [67.6, 68, 84]].map(([a, b, y]) => strand(a, b, y, 3.8)).join('');
      const front = path(FRONT_SHORT) + strand(38, 34.4, 42, 3.6) + strand(62, 65.6, 42, 3.6) +
        curls(50, 36, 18, 18, 160, 20, 8, 3.2, 300);
      return { back, side, front, shadow: FRONT_SHORT };
    }
  }
}

const SHOULDERS = 'M10 104L10 98C10 88 20 81.5 36 80C40 79.6 44 79.5 50 79.5C56 79.5 60 79.6 64 80C80 81.5 90 88 90 98L90 104Z';

function outfitMarkup(def: PersonDefinition, p: string, pal: Palette, torso: string): string {
  const dark = toHex(shade(pal.outfit, 0.3));
  const light = toHex(tint(pal.outfit, 0.14));
  const accent = toHex(pal.accent);
  const accentDark = toHex(shade(pal.accent, 0.18));
  const neckline = (color: string) =>
    `<path d="M42.4 79.4C43.4 85.2 56.6 85.2 57.6 79.4Z" fill="url(#${p}skinDeep)"/><path d="M42.4 79.4C43.4 85.2 56.6 85.2 57.6 79.4" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round"/>`;
  switch (def.outfit.style) {
    case 'tee':
      return torso + neckline(dark);
    case 'sweater':
      return torso + neckline(light) + `<path d="M42.4 79.4C43.4 85.2 56.6 85.2 57.6 79.4" fill="none" stroke="${dark}" stroke-width="2.8" stroke-dasharray=".5 .9" opacity=".35"/><path d="M22 92Q24 98 23.4 104M78 92Q76 98 76.6 104" fill="none" stroke="${dark}" stroke-width=".8" opacity=".35"/>`;
    case 'collar':
      return (
        torso +
        neckline(dark) +
        `<path d="M50 85.4V104" stroke="${dark}" stroke-width=".7" opacity=".5"/><circle cx="50" cy="90" r=".7" fill="${dark}"/><circle cx="50" cy="96" r=".7" fill="${dark}"/>` +
        `<path d="M42.2 78.6L39 86.4L48.6 85Z" fill="${accent}" stroke="${accentDark}" stroke-width=".5" stroke-linejoin="round"/><path d="M57.8 78.6L61 86.4L51.4 85Z" fill="${accent}" stroke="${accentDark}" stroke-width=".5" stroke-linejoin="round"/>`
      );
    case 'jacket':
      return (
        torso +
        `<path d="M40 79.6L50 97L60 79.6Z" fill="${accent}"/>` +
        `<path d="M43 79.4C44 84 56 84 57 79.4Z" fill="url(#${p}skinDeep)"/><path d="M43 79.4C44 84 56 84 57 79.4" fill="none" stroke="${accentDark}" stroke-width="1.2"/>` +
        `<path d="M40.6 79.4L50 97.6L45.4 98L35.8 84.6L38.2 78.6Z" fill="${light}" stroke="${dark}" stroke-width=".5" stroke-linejoin="round"/>` +
        `<path d="M59.4 79.4L50 97.6L54.6 98L64.2 84.6L61.8 78.6Z" fill="${light}" stroke="${dark}" stroke-width=".5" stroke-linejoin="round"/>` +
        `<path d="M50 98V104" stroke="${dark}" stroke-width=".7" opacity=".6"/>`
      );
    case 'hoodie':
      return (
        torso +
        `<path d="M33 81.6C35 73.6 42 73.6 44 79L56 79C58 73.6 65 73.6 67 81.6C62 88.6 38 88.6 33 81.6Z" fill="${dark}"/>` +
        `<path d="M35.4 81.4C37 76.6 41.4 76.4 43.2 80.4C46 86 54 86 56.8 80.4C58.6 76.4 63 76.6 64.6 81.4C60 86.4 40 86.4 35.4 81.4Z" fill="${light}"/>` +
        neckline(dark) +
        `<path d="M46.2 84.6L45.4 95M53.8 84.6L54.6 95" stroke="${accent}" stroke-width="1" stroke-linecap="round"/><circle cx="45.4" cy="95.6" r="1" fill="${accent}"/><circle cx="54.6" cy="95.6" r="1" fill="${accent}"/>`
      );
    case 'embroidered-tunic': {
      const trim = tibebOf(def, pal);
      const stitching = [85, 89, 93, 97, 101].map((y) => diamond(50, y, 1.5, 1.6, TIBEB_GOLD)).join('');
      return torso + `<path d="M41.5 79.8L42 76.8Q46 79 50 80Q54 79 58 76.8L58.5 79.8L52 83.5V104H48V83.5Z" fill="${trim.base}" stroke="${trim.dark}" stroke-width=".65"/>` + stitching;
    }
    case 'kuta': {
      const trim = tibebOf(def, pal);
      const edge = 'M60 80Q55 89 23 103';
      return torso + neckline(dark) +
        `<path d="M61 78Q69 78 74 82Q61 94 40 104H19Q42 92 61 78Z" fill="${light}" stroke="${dark}" stroke-width=".55"/>` +
        `<path d="${edge}" fill="none" stroke="${trim.base}" stroke-width="2.8"/><path d="${edge}" fill="none" stroke="${TIBEB_GOLD}" stroke-width=".65" stroke-dasharray="1 1.4"/>`;
    }
    case 'gabi': {
      const trim = tibebOf(def, pal);
      return torso +
        `<path d="M38 77Q48 82 65 77L76 82Q70 92 52 96L32 103L17 94Q30 87 38 77Z" fill="${light}" stroke="${dark}" stroke-width=".7"/>` +
        `<path d="M33 82Q47 88 71 80M28 88Q47 94 69 84" fill="none" stroke="${dark}" stroke-width="1.1" opacity=".55"/>` +
        `<path d="M20 96Q49 95 73 82" fill="none" stroke="${trim.base}" stroke-width="2.1"/>`;
    }
    case 'habesha-kemis':
      return torso + habeshaNeck(p, tibebOf(def, pal)) + tibebPanel(tibebOf(def, pal), light);
    case 'netela':
      return torso + habeshaNeck(p, tibebOf(def, pal)) + netela(pal, tibebOf(def, pal));
    case 'jano':
      return torso + habeshaNeck(p, tibebOf(def, pal)) + jano(def, pal);
    case 'kaba':
      return kaba(p, pal);
    case 'zuria':
      return torso + zuriaYoke(p, tibebOf(def, pal), light);
  }
}

function jano(def: PersonDefinition, pal: Palette): string {
  const cloth = '#f6f1e6';
  const fold = '#d9d0bd';
  const red = def.outfit.accent ? toHex(pal.accent) : '#c0392b';
  const redDark = def.outfit.accent ? toHex(shade(pal.accent, .3)) : '#8e2a1f';
  const left = 'M37 79.2C29 80.6 18 86 14.4 104L30.6 104C31.6 95 36.4 87.6 43.2 82.4C41.6 81 39.6 79.8 37 79.2Z';
  const right = 'M63 79.2C71 80.6 82 86 85.6 104L69.4 104C68.4 95 63.6 87.6 56.8 82.4C58.4 81 60.4 79.8 63 79.2Z';
  const bands = ['M27.2 104C28.4 94.6 33.2 86.6 40.2 81.2', 'M72.8 104C71.6 94.6 66.8 86.6 59.8 81.2'];
  return (
    `<g transform="translate(.8 1.2)" fill="${toHex(shade(pal.outfit, 0.3))}" opacity=".25"><path d="${left}"/><path d="${right}"/></g>` +
    `<path d="${left}" fill="${cloth}"/><path d="${right}" fill="${cloth}"/>` +
    bands.map((d) => `<path d="${d}" fill="none" stroke="${redDark}" stroke-width="4.6"/><path d="${d}" fill="none" stroke="${red}" stroke-width="3.6"/><path d="${d}" fill="none" stroke="${TIBEB_GOLD}" stroke-width=".5" stroke-dasharray="1.4 1.2" opacity=".85"/>`).join('') +
    `<path d="M22 92Q25.4 97.6 24.2 104M78 92Q74.6 97.6 75.8 104" fill="none" stroke="${fold}" stroke-width=".6" stroke-linecap="round"/>`
  );
}

function kaba(p: string, pal: Palette): string {
  const velvet = toHex(pal.outfit);
  const deep = toHex(shade(pal.outfit, .45));
  const sheen = toHex(tint(pal.outfit, .22));
  const shirt = '#f4efe4';
  const gold = TIBEB_GOLD;
  const goldDark = '#a8781f';
  const cape = 'M10 104L10 98C10 88 20 81.5 36 80C40 79.6 44 79.5 50 79.5C56 79.5 60 79.6 64 80C80 81.5 90 88 90 98L90 104Z';
  const opening = 'M43.4 80.6L50 104L56.6 80.6Z';
  const edges = ['M43.4 80.6L49.4 104', 'M56.6 80.6L50.6 104'];
  let flowers = '';
  for (const [x, y] of [[44.6, 85.6], [46.2, 91.6], [47.8, 97.6], [55.4, 85.6], [53.8, 91.6], [52.2, 97.6]]) flowers += diamond(x, y, 1.1, 1.1, gold);
  return (
    `<path d="${cape}" fill="${velvet}"/>` +
    `<path d="M22 86Q28 80.6 36 80M78 86Q72 80.6 64 80" fill="none" stroke="${sheen}" stroke-width="2.4" stroke-linecap="round" opacity=".6"/>` +
    `<path d="M18 92Q22 98 21.4 104M82 92Q78 98 78.6 104" fill="none" stroke="${deep}" stroke-width=".9" opacity=".6"/>` +
    `<path d="${opening}" fill="${shirt}"/><path d="M50 84V104" stroke="#d9d0bd" stroke-width=".5"/>` +
    edges.map((d) => `<path d="${d}" fill="none" stroke="${goldDark}" stroke-width="3"/><path d="${d}" fill="none" stroke="${gold}" stroke-width="2"/>`).join('') +
    flowers +
    `<path d="M41.6 80.6C42.2 77.6 44 76.6 45 76.8L45.4 80.4M58.4 80.6C57.8 77.6 56 76.6 55 76.8L54.6 80.4" fill="${velvet}" stroke="${gold}" stroke-width=".9" stroke-linejoin="round"/>` +
    `<path d="M42.6 79.4C43.6 85.2 56.4 85.2 57.4 79.4Z" fill="url(#${p}skinDeep)" opacity=".001"/>`
  );
}

function zuriaYoke(p: string, t: Tibeb, cloth: string): string {
  const yoke = 'M30 82Q50 99 70 82L66 80Q50 92 34 80Z';
  let pattern = '';
  for (let i = 0; i <= 8; i++) {
    const u = i / 8;
    const x = 32 + u * 36;
    const y = 81 + 4.2 * Math.sin(u * Math.PI) + 2.6 * Math.sin(u * Math.PI);
    pattern += diamond(x, y, 1.3, 1.1, TIBEB_GOLD);
    if (i < 8) pattern += `<path d="M${f(x + 2.25)} ${f(y + 1.2)}v1.2M${f(x + 1.65)} ${f(y + 1.8)}h1.2" stroke="${cloth}" stroke-width=".45" stroke-linecap="round"/>`;
  }
  return (
    `<path d="M42.6 79.4C43.6 85.2 56.4 85.2 57.4 79.4Z" fill="url(#${p}skinDeep)"/>` +
    `<path d="${yoke}" fill="${t.base}" stroke="${t.dark}" stroke-width=".8" stroke-linejoin="round"/>` +
    `<path d="M32.4 82.6Q50 96.6 67.6 82.6" fill="none" stroke="${TIBEB_GOLD}" stroke-width=".45"/>` +
    pattern +
    `<path d="M48.4 92.6H51.6V104H48.4Z" fill="${t.base}"/>` +
    [95.4, 99.4, 103].map((y) => diamond(50, y, 1.2, 1.2, TIBEB_GOLD)).join('')
  );
}

const TIBEB_GOLD = '#e2b13c';
const TIBEB_DEFAULT: Rgb = [47, 143, 90];

interface Tibeb {
  base: string;
  dark: string;
}

function tibebOf(def: PersonDefinition, pal: Palette): Tibeb {
  const c = def.outfit.accent ? pal.accent : TIBEB_DEFAULT;
  return { base: toHex(c), dark: toHex(shade(c, 0.35)) };
}

const diamond = (x: number, y: number, rx: number, ry: number, fill: string) =>
  `<path d="M${f(x)} ${f(y - ry)}L${f(x + rx)} ${f(y)}L${f(x)} ${f(y + ry)}L${f(x - rx)} ${f(y)}Z" fill="${fill}"/>`;

function habeshaNeck(p: string, t: Tibeb): string {
  const edge = 'M41.4 79.2C42.6 86.8 57.4 86.8 58.6 79.2';
  let dots = '';
  for (let i = 1; i < 10; i++) {
    const u = i / 10, v = 1 - u;
    const x = v * v * v * 41.4 + 3 * v * v * u * 42.6 + 3 * v * u * u * 57.4 + u * u * u * 58.6;
    const y = v * v * v * 79.2 + 3 * v * v * u * 86.8 + 3 * v * u * u * 86.8 + u * u * u * 79.2;
    dots += diamond(x, y, 0.75, 0.75, TIBEB_GOLD);
  }
  return (
    `<path d="M42.6 79.4C43.6 85.2 56.4 85.2 57.4 79.4Z" fill="url(#${p}skinDeep)"/>` +
    `<path d="${edge}" fill="none" stroke="${t.dark}" stroke-width="3.2" stroke-linecap="round"/>` +
    `<path d="${edge}" fill="none" stroke="${t.base}" stroke-width="2.2" stroke-linecap="round"/>` +
    dots
  );
}

function tibebPanel(t: Tibeb, cloth: string): string {
  let out = `<path d="M45.2 86.2H54.8V104H45.2Z" fill="${t.base}"/><path d="M45.2 86.2V104M54.8 86.2V104" stroke="${t.dark}" stroke-width=".9"/>`;
  out += `<path d="M46.4 86.6V104M53.6 86.6V104" stroke="${TIBEB_GOLD}" stroke-width=".45"/>`;
  for (let y = 89; y < 104; y += 4) {
    out += diamond(50, y, 2.2, 1.8, TIBEB_GOLD) + diamond(50, y, 1, 0.8, t.dark);
    out += `<path d="M50 ${f(y + 1.4)}V${f(y + 2.6)}M49.4 ${f(y + 2)}H50.6" stroke="${cloth}" stroke-width=".45" stroke-linecap="round"/>`;
  }
  return out;
}

function netela(pal: Palette, t: Tibeb): string {
  const cloth = toHex(tint(pal.outfit, 0.5));
  const fold = toHex(shade(pal.outfit, 0.2));
  const left = 'M37 79.2C29 80.6 18 86 14.4 104L30.6 104C31.6 95 36.4 87.6 43.2 82.4C41.6 81 39.6 79.8 37 79.2Z';
  const right = 'M63 79.2C71 80.6 82 86 85.6 104L69.4 104C68.4 95 63.6 87.6 56.8 82.4C58.4 81 60.4 79.8 63 79.2Z';
  const edges = ['M30.6 104C31.6 95 36.4 87.6 43.2 82.4', 'M69.4 104C68.4 95 63.6 87.6 56.8 82.4'];
  return (
    `<g transform="translate(.8 1.2)" fill="${toHex(shade(pal.outfit, 0.3))}" opacity=".28"><path d="${left}"/><path d="${right}"/></g>` +
    `<path d="${left}" fill="${cloth}"/><path d="${right}" fill="${cloth}"/>` +
    `<path d="M22 92Q25.4 97.6 24.2 104M78 92Q74.6 97.6 75.8 104M28 86Q30 92 27.6 98M72 86Q70 92 72.4 98" fill="none" stroke="${fold}" stroke-width=".55" stroke-linecap="round" opacity=".5"/>` +
    edges
      .map(
        (d) =>
          `<path d="${d}" fill="none" stroke="${t.dark}" stroke-width="3.4" stroke-linecap="round"/>` +
          `<path d="${d}" fill="none" stroke="${t.base}" stroke-width="2.4" stroke-linecap="round"/>` +
          `<path d="${d}" fill="none" stroke="${TIBEB_GOLD}" stroke-width=".8" stroke-dasharray="1.2 1.4"/>`,
      )
      .join('')
  );
}

function browMarkup(style: string, color: string): string {
  switch (style) {
    case 'none':
      return '';
    case 'thick':
      return `<path d="M-4.8 1.25Q-3.2-1.8-.6-1.65L3.8-.95Q4.3-.55 3.85 1L-.65.45Q-3.2.15-4.8 1.25Z" fill="${color}"/>`;
    case 'arched':
      return `<path d="M-4.8 1.35Q-2.8-2.3-.7-1.8L3.9-.65Q4.4-.15 3.7.55L-.7-.4Q-2.8-.95-4.8 1.35Z" fill="${color}"/>`;
    default:
      return `<path d="M-4.6 1Q-2.6-1.35-.3-1.2L3.7-.65Q4.3-.15 3.8.75L-.4.25Q-2.6-.2-4.6 1Z" fill="${color}"/>`;
  }
}

const NOSE_FORMS: Record<string, { width: number; length: number; tip: number; nostrils: number; hook?: boolean }> = {
  button: { width: 1, length: 1, tip: 0, nostrils: 1 },
  round: { width: 1.22, length: 1, tip: 0, nostrils: 1 },
  long: { width: .88, length: 1.14, tip: .6, nostrils: 1 },
  wide: { width: 1.36, length: .98, tip: .1, nostrils: 1.32 },
  narrow: { width: .8, length: 1.06, tip: .2, nostrils: .78 },
  hooked: { width: .96, length: 1.12, tip: .55, nostrils: .92, hook: true },
  upturned: { width: 1.02, length: .9, tip: -.45, nostrils: 1.28 },
};

function noseMarkup(style: string, p: string, pal: Palette, bridge?: number): string {
  const form = NOSE_FORMS[style] ?? NOSE_FORMS.button;
  const width = form.width * (1 + (bridge ?? 0) * .26);
  const length = form.length;
  const nostrilsAt = (y: number) => `translate(0 ${f(form.tip)}) translate(0 ${y}) scale(${form.nostrils}) translate(0 ${-y})`;
  const hook = form.hook
    ? `<ellipse cx="-.2" cy="4.6" rx="1" ry="1.5" fill="url(#${p}planeLight)"/><path d="M1 2.4Q2.3 4.6 1.3 7" fill="none" stroke="${toHex(mix(pal.skin, SKIN_SHADOW, .5))}" stroke-width=".55" stroke-linecap="round" opacity=".38"/>`
    : '';
  if (bridge !== undefined) {
    const wing = 2.9 + .55 * bridge;
    const tip = 8.7 + form.tip;
    const deep = toHex(mix(pal.skin, SKIN_SHADOW, .52));
    const nostril = toHex(mix(pal.skin, SKIN_SHADOW, .8));
    return `<g transform="translate(50 44) scale(${width} ${length})">
      <path d="M.5 1.6Q.9 5.6 2.1 7.3Q3.8 8.8 ${wing} 9.8Q1.9 10.6 .45 10.1Q1.8 9.7 1.5 8.3Z" fill="${deep}" opacity=".34"/>
      <ellipse cx=".7" cy="11.5" rx="2.9" ry="1" fill="url(#${p}planeShade)"/>
      <ellipse cx="${f(-wing * .74)}" cy="9.05" rx="1.35" ry="1.2" fill="url(#${p}planeShade)" opacity=".6"/>
      <ellipse cx="${f(wing * .74)}" cy="9.1" rx="1.45" ry="1.25" fill="url(#${p}planeShade)"/>
      <ellipse cx="0" cy="${f(tip + .75)}" rx="1.5" ry=".7" fill="url(#${p}planeShade)" opacity=".7"/>
      ${hook}<g transform="${nostrilsAt(10)}">
      <ellipse cx="-1.2" cy="10.05" rx=".66" ry=".34" transform="rotate(-16 -1.2 10.05)" fill="${nostril}" opacity=".82"/>
      <ellipse cx="1.2" cy="10.05" rx=".66" ry=".34" transform="rotate(16 1.2 10.05)" fill="${nostril}" opacity=".88"/>
      <path d="M${-wing} 9.5Q-2.5 8.7-1.2 9.6M1.15 9.65Q2.2 8.8 ${wing} 9.4" fill="none" stroke="${deep}" stroke-width=".4" stroke-linecap="round" opacity=".55"/></g>
      <ellipse cx="-.45" cy="${f(tip)}" rx="1.65" ry="1.1" fill="url(#${p}noseTip)" opacity=".7"/>
    </g>`;
  }
  return `<g transform="translate(50 44) scale(${width} ${length})">
    <ellipse cx="1.05" cy="5.4" rx="1.65" ry="4.5" fill="url(#${p}socket)" opacity=".47"/>
    <ellipse cx="-.55" cy="4.6" rx="1.65" ry="5.9" fill="url(#${p}faceLight)"/>
    <ellipse cx="0" cy="9.45" rx="3.75" ry="1.65" fill="url(#${p}socket)"/>
    <ellipse cx=".6" cy="11.6" rx="2.8" ry=".95" fill="url(#${p}planeShade)"/>
    ${hook}<ellipse cx="-.25" cy="${f(8.35 + form.tip)}" rx="2.35" ry="1.8" fill="url(#${p}noseTip)"/>
    <path transform="${nostrilsAt(9.7)}" d="M-2.82 9.72C-2.75 8.97-1.65 8.99-1.2 9.85Q-2.05 9.52-2.82 9.72ZM2.82 9.72C2.75 8.97 1.65 8.99 1.2 9.85Q2.05 9.52 2.82 9.72Z" fill="${toHex(shade(pal.skin,.52))}"/>
  </g>`;
}

const MOLE_SPOTS: readonly [number, number][] = [[40.6, 55.2], [58.8, 52.6], [55.4, 63.4], [44.2, 49.8], [61.8, 58.4], [47.2, 33.6], [37.4, 46.2], [53.6, 57.6]];

function molesMarkup(seed: number): string {
  const count = 2 + Math.floor(noise(seed, 3100) * 2);
  const order = MOLE_SPOTS.map((spot, i) => ({ spot, key: noise(seed, 3110 + i) })).sort((a, b) => a.key - b.key);
  return order.slice(0, count).map(({ spot: [x, y] }, i) => `<circle cx="${x}" cy="${y}" r="${f(.36 + noise(seed, 3130 + i) * .18)}"/>`).join('');
}

const VITILIGO_SPOTS: readonly [number, number, number][] = [[40, 46.6, 4.6], [60.4, 46.4, 4.2], [61.4, 55.4, 4.4], [44.6, 60.8, 3.2], [51.6, 65.4, 3.6], [45, 32.4, 4.8], [37.4, 53.4, 3.4]];

function vitiligoMarkup(seed: number): string {
  const count = 2 + Math.floor(noise(seed, 3200) * 3);
  const order = VITILIGO_SPOTS.map((spot, i) => ({ spot, key: noise(seed, 3210 + i) })).sort((a, b) => a.key - b.key);
  return order.slice(0, count).map(({ spot: [cx, cy, r] }, k) => {
    const points = Array.from({ length: 8 }, (_, j) => {
      const a = (j / 8) * Math.PI * 2;
      const d = r * (.62 + noise(seed, 3300 + k * 10 + j) * .55);
      return [cx + Math.cos(a) * d, cy + Math.sin(a) * d * .8];
    });
    const mid = (a: number[], b: number[]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const start = mid(points[7], points[0]);
    let d = `M${f(start[0])} ${f(start[1])}`;
    points.forEach((pt, j) => {
      const next = mid(pt, points[(j + 1) % 8]);
      d += `Q${f(pt[0])} ${f(pt[1])} ${f(next[0])} ${f(next[1])}`;
    });
    return `<path d="${d}Z"/>`;
  }).join('');
}

function mustacheMarkup(p: string): string {
  return `<path d="M43.1 58.7C44.6 56.3 46.7 55.1 48.6 55.8Q49.4 56.3 50 56.25Q50.7 56.25 51.4 55.8C53.4 55.15 55.5 56.5 56.9 58.7C54.4 57.65 52.5 57.65 50 57.2C47.6 57.65 45.7 57.7 43.1 58.7Z" fill="url(#${p}beard)"/>`;
}

function beardMarkup(kind: string, p: string, pal: Palette): string {
  const whisker = toHex(shade(pal.beard, .18));
  if (kind !== 'beard' && kind !== 'stubble') return '';

  const full = kind === 'beard';
  const edge = 'M30 47C33.5 48.6 33.5 53.2 37.6 55.5C40.4 57 41.8 59.2 44 61.2Q46.1 63.3 48.4 62.8Q50 61.7 51.6 62.8Q54 63.3 56 61.2C58.2 59.2 59.6 57 62.4 55.5C66.5 53.2 66.5 48.6 70 47V72H30Z';
  const strokes = Array.from({ length: full ? 670 : 460 }, (_, i) => {
    const x = 30 + noise(17, i) * 40;
    const y = 48 + noise(23, i) * 21;
    const dx = (50 - x) * .023;
    const dy = (full ? .65 : .22) + noise(31, i) * .35;
    return `M${f(x)} ${f(y)}q${f(dx * .2)} ${f(dy * .55)} ${f(dx)} ${f(dy)}`;
  }).join('');
  return `<clipPath id="${p}whiskers"><path d="${edge}"/></clipPath>
    <g clip-path="url(#${p}whiskers)">
      <path d="${edge}" fill="url(#${p}beardShade)" opacity="${full ? 1 : .32}"/>
      <path d="${strokes}" fill="none" stroke="${whisker}" stroke-width="${full ? .19 : .13}" opacity="${full ? .62 : .55}" stroke-linecap="round"/>
    </g>`;
}

function hatMarkup(kind: AccessoryKind, color: Rgb, p: string, brimAttrs: string): string {
  const base = toHex(color);
  const dark = toHex(shade(color, 0.28));
  const light = toHex(tint(color, 0.3));
  if (kind === 'beanie') {
    return (
      `<circle cx="50" cy="10.6" r="4.6" fill="url(#${p}hat)"/>` +
      `<path d="M28.6 38C27.6 22 37 11.6 50 11.6C63 11.6 72.4 22 71.4 38Z" fill="url(#${p}hat)"/>` +
      `<path d="M38 16.6Q36.6 26 37 34M50 12V34M62 16.6Q63.4 26 63 34" fill="none" stroke="${dark}" stroke-width=".7" opacity=".4"/>` +
      `<path d="M27.6 39.4C27 34.6 28 31.4 29.4 30.2C42 27.6 58 27.6 70.6 30.2C72 31.4 73 34.6 72.4 39.4C58 37 42 37 27.6 39.4Z" fill="${light}"/>` +
      `<path d="M27.6 39.4C42 37 58 37 72.4 39.4" fill="none" stroke="${dark}" stroke-width=".6" opacity=".4"/>`
    );
  }
  return (
    `<path d="M29.6 37C29 22 38 13.6 50 13.6C62 13.6 71 22 70.4 37C58 34.6 42 34.6 29.6 37Z" fill="url(#${p}hat)"/>` +
    `<path d="M50 13.8V35.2" stroke="${dark}" stroke-width=".6" opacity=".4"/><circle cx="50" cy="14.2" r="1.5" fill="${base}"/>` +
    `<path${brimAttrs} d="M26.6 38C38 33.6 62 33.6 73.4 38C75 41 70.4 41.8 62 40.8C54 39.8 46 39.8 38 40.8C29.6 41.8 25 41 26.6 38Z" fill="${dark}"/>`
  );
}

function glassesMarkup(kind: AccessoryKind, color: Rgb): string {
  const c = toHex(color);
  const temples = `<path d="M37.6 46.4L31.4 45.2M62.4 46.4L68.6 45.2" stroke="${c}" stroke-width="1" stroke-linecap="round"/>`;
  const bridge = `<path d="M47.6 46.6Q50 45.2 52.4 46.6" fill="none" stroke="${c}" stroke-width="1" stroke-linecap="round"/>`;
  if (kind === 'glasses-round') {
    const lens = (x: number) => `<circle cx="${x}" cy="47.4" r="5.2" fill="#fff" fill-opacity=".14" stroke="${c}" stroke-width="1.1"/>`;
    return temples + lens(50 - EYE_DX) + lens(50 + EYE_DX) + bridge;
  }
  if (kind === 'glasses-square') {
    const lens = (x: number) => `<rect x="${f(x - 5.4)}" y="43.2" width="10.8" height="8.4" rx="2" fill="#fff" fill-opacity=".14" stroke="${c}" stroke-width="1.1"/>`;
    return temples + lens(50 - EYE_DX) + lens(50 + EYE_DX) + bridge;
  }
  const lens = (x: number) =>
    `<path d="M${f(x - 5.8)} 43.6H${f(x + 5.8)}Q${f(x + 6)} 51.6 ${f(x)} 51.8Q${f(x - 6)} 51.6 ${f(x - 5.8)} 43.6Z" fill="${c}" stroke="${c}" stroke-width=".8" stroke-linejoin="round"/><path d="M${f(x - 3.6)} 45.4L${f(x - 1)} 45.4" stroke="#fff" stroke-width=".8" stroke-linecap="round" opacity=".45"/>`;
  return temples + lens(50 - EYE_DX) + lens(50 + EYE_DX) + `<path d="M44 44.2H56" stroke="${c}" stroke-width="1.1"/>`;
}

function attrs(frame: PersonFrame, part: string): string {
  const a = frame[part] ?? {};
  return ` data-p="${part}"` + Object.entries(a).filter(([k]) => k !== 'html').map(([k, v]) => ` ${k}="${v}"`).join('');
}

export function personImageUrl(def: PersonDefinition, options: PersonRenderOptions = {}): string {
  const svg = renderPersonSvg(def, { reducedMotion: true, ...options });
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function renderPersonSvg(def: PersonDefinition, options: PersonRenderOptions = {}): string {
  return renderFrameSvg(def, options, personFrame(def, options));
}

export function renderFrameSvg(def: PersonDefinition, options: PersonRenderOptions, frame: PersonFrame): string {
  const p = prefixOf(def, options);
  const A = (part: string) => attrs(frame, part);
  const fine = options.detail !== 'low';
  const ifFine = (markup: string) => (fine ? markup : '');
  const pal = paletteOf(def);
  const face = def.face ?? {};
  const geometry = face.portrait && portraitGeometry(face.portrait);
  const iris = parseHex(face.irisColor);
  const accessories = new Map((def.accessories ?? []).map((a) => [a.kind, parseHex(a.color) ?? parseHex(ACCESSORY_COLORS[a.kind]) ?? NEAR_BLACK] as const));
  const hat = accessories.has('beanie') ? 'beanie' : accessories.has('cap') ? 'cap' : null;
  const glasses = (['glasses-round', 'glasses-square', 'sunglasses'] as const).find((k) => accessories.has(k));
  const style = def.hair?.style ?? 'short';
  const seed = hashString(def.id);

  const shading = { flat: clay, porcelain: porcelainGradient, paper: paperGradient }[options.material ?? 'flat'] ?? clay;
  const hairEnd = HAIR_END[style] ?? 44;
  const hairFill = `url(#${p}hair)`;
  const hairDark = toHex(shade(pal.hair, 0.35));
  const layers = hairLayers(style, seed, hairFill, hairDark);
  const skinDeep = shade(pal.skin, 0.3);
  const makeup = face.makeup ?? {};
  const lipstick = parseHex(makeup.lipstick);
  const lidColor = parseHex(makeup.eyeshadow);
  const cheekColor = parseHex(makeup.blush);
  const naturalLip = mix(mix(pal.skin, SKIN_SHADOW, .3), LIP_PIGMENT, .3);
  const lip = lipstick ? mix(naturalLip, lipstick, .82) : naturalLip;
  const upperLip = mix(lip, SKIN_SHADOW, .2);
  const ink = toHex(pal.ink);

  const hairGradient = pal.tips
    ? `<linearGradient id="${p}hair" gradientUnits="userSpaceOnUse" x1="0" y1="12" x2="0" y2="${hairEnd}"><stop offset="0" stop-color="${toHex(tint(pal.hair, 0.12))}"/><stop offset=".45" stop-color="${toHex(pal.hair)}"/><stop offset=".9" stop-color="${toHex(pal.tips)}"/></linearGradient>`
    : shading(`${p}hair`, pal.hair, 0.22, 0.38, { cx: 0.4, cy: 0.25, r: 0.9 });
  const hatColor = hat ? accessories.get(hat)! : NEAR_BLACK;

  const porcelain = options.material === 'porcelain';
  const paper = options.material === 'paper';
  const finishAttr = paper ? ` filter="url(#${p}finish)"` : '';
  const torso = `<path d="${SHOULDERS}" fill="url(#${p}outfit)"/>` +
    (porcelain ? `<path d="${SHOULDERS}" fill="url(#${p}sprigs)"/>` : '');
  const orbit = options.yaw !== undefined || options.pitch !== undefined;
  const skull = orbit ? `<use href="#${p}skull"/>` : `<path d="${geometry ? portraitHead(geometry) : HEAD}"/>`;
  const mantle = orbit && (style === 'bangs' || style === 'long');
  const hasBackCurtain = ['bangs', 'long', 'bob', 'wavy'].includes(style);
  const defs =
    `<defs>` +
    shading(`${p}skin`, pal.skin, 0.22, 0.34, { cx: 0.4, cy: 0.32, r: 0.78 }) +
    `<linearGradient id="${p}skinDeep" x1="0" y1="0" x2="0%" y2="100%"><stop offset="0" stop-color="${toHex(mix(pal.skin, SKIN_SHADOW, .56))}"/><stop offset=".34" stop-color="${toHex(mix(pal.skin, SKIN_SHADOW, .26))}"/><stop offset="1" stop-color="${toHex(mix(pal.skin, SKIN_SHADOW, .1))}"/></linearGradient>` +
    `<clipPath id="${p}neckclip"><path d="${NECK_PATH}"/></clipPath>` +
    `<radialGradient id="${p}faceLight"><stop stop-color="${toHex(tint(pal.skin,.52))}" stop-opacity="${porcelain || geometry ? .12 : .4}"/><stop offset="1" stop-color="${toHex(tint(pal.skin,.28))}" stop-opacity="0"/></radialGradient>
    <radialGradient id="${p}socket"><stop stop-color="${toHex(shade(pal.skin,.48))}" stop-opacity=".7"/><stop offset="1" stop-color="${toHex(skinDeep)}" stop-opacity="0"/></radialGradient>
    <radialGradient id="${p}planeShade"><stop stop-color="${toHex(mix(pal.skin, SKIN_SHADOW, .46))}" stop-opacity=".5"/><stop offset=".55" stop-color="${toHex(mix(pal.skin, SKIN_SHADOW, .38))}" stop-opacity=".22"/><stop offset="1" stop-color="${toHex(mix(pal.skin, SKIN_SHADOW, .3))}" stop-opacity="0"/></radialGradient>
    <radialGradient id="${p}planeLight"><stop stop-color="${toHex(mix(pal.skin, SKIN_LIGHT, .5))}" stop-opacity=".55"/><stop offset="1" stop-color="${toHex(mix(pal.skin, SKIN_LIGHT, .3))}" stop-opacity="0"/></radialGradient>
    <linearGradient id="${p}sclera" x1="0" y1="0" x2="0" y2="1"><stop offset=".08" stop-color="${toHex(mix(SCLERA, pal.skin, .34))}"/><stop offset=".5" stop-color="${toHex(mix(SCLERA, pal.skin, .1))}"/><stop offset="1" stop-color="${toHex(mix(SCLERA, pal.skin, .2))}"/></linearGradient>
    <radialGradient id="${p}iris" cy=".62" r=".7"><stop offset=".18" stop-color="${toHex(tint(iris ?? IRIS_DEFAULT, .16))}"/><stop offset=".62" stop-color="${toHex(iris ?? IRIS_DEFAULT)}"/><stop offset="1" stop-color="${toHex(shade(iris ?? IRIS_DEFAULT, .58))}"/></radialGradient>
    <radialGradient id="${p}noseTip" cx=".45" cy=".34" r=".63"><stop stop-color="${toHex(tint(pal.skin,.36))}"/><stop offset="1" stop-color="${toHex(pal.skin)}" stop-opacity="0"/></radialGradient>
    <linearGradient id="${p}beardShade" x2="0%" y2="100%"><stop stop-color="${toHex(pal.beard)}" stop-opacity=".48"/><stop offset=".5" stop-color="${toHex(pal.beard)}" stop-opacity=".76"/><stop offset="1" stop-color="${toHex(shade(pal.beard,.3))}"/></linearGradient>
    <radialGradient id="${p}lipGloss"><stop stop-color="${toHex(mix(lip, SKIN_LIGHT, .7))}" stop-opacity=".5"/><stop offset="1" stop-color="${toHex(mix(lip, SKIN_LIGHT, .4))}" stop-opacity="0"/></radialGradient>
    <linearGradient id="${p}lipShade" x2="0%" y2="100%"><stop stop-color="${toHex(mix(lip, SKIN_SHADOW, .12))}"/><stop offset=".5" stop-color="${toHex(mix(lip, SKIN_LIGHT, .14))}"/><stop offset="1" stop-color="${toHex(mix(lip, pal.skin, .28))}"/></linearGradient>
    <clipPath id="${p}almond"><path d="M-4.65 .2C-2.95-2.75 1.2-3.1 4.65 .2Q.3 3.8-4.65 .2Z"/></clipPath>` +
    (geometry ? [0, 1].map(i => `<clipPath id="${p}aperture${i}"><path${A('aperture' + i)}/></clipPath>`).join('') : '') +
    hairGradient +
    shading(`${p}beard`, pal.beard, 0.15, 0.35) +
    shading(`${p}outfit`, pal.outfit, 0.14, 0.32, { cx: 0.45, cy: 0.05, r: 1 }) +
    shading(`${p}hat`, hatColor, 0.2, 0.3) +
    `<radialGradient id="${p}blush"><stop offset="0" stop-color="${cheekColor ? toHex(cheekColor) : '#e87c70'}" stop-opacity="${cheekColor ? .42 : .25}"/><stop offset="1" stop-color="${cheekColor ? toHex(cheekColor) : '#ff6f6f'}" stop-opacity="0"/></radialGradient>` +
    (layers.shadow ? `<clipPath id="${p}hairShape"><path d="${layers.shadow}"/></clipPath>` : '') +
    `<radialGradient id="${p}hairSheen"><stop stop-color="${toHex(mix(pal.tips ?? pal.hair, [255, 244, 228], .55))}" stop-opacity=".7"/><stop offset="1" stop-color="${toHex(mix(pal.hair, [255, 244, 228], .3))}" stop-opacity="0"/></radialGradient>` +
    (mantle ? `<path id="${p}mantle"${A('hairShell')} fill="${hairFill}"/><mask id="${p}opening" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100"><rect width="100" height="100" fill="white"/><path${A('hairOpening')} fill="black"/></mask>` : '') +
    (orbit && !mantle && layers.side ? `<clipPath id="${p}leftLocks"><rect width="50" height="100"/></clipPath><clipPath id="${p}rightLocks"><rect x="50" width="50" height="100"/></clipPath><g id="${p}locks">${layers.side}</g>` : '') +
    (orbit ? `<path id="${p}skull"${A('skull')}/><clipPath id="${p}skinWindow"><path${A('skinWindow')}/></clipPath>` : '') +
    `<clipPath id="${p}headclip">${skull}</clipPath>` +
    `<clipPath id="${p}mouthclip"><path${A('mouthclip')}/></clipPath>` +
    (hat ? `<clipPath id="${p}underhat"><rect x="0" y="${hat === 'cap' ? 36 : 37}" width="100" height="100"/></clipPath>` : '') +
    (paper ? paperFilter(`${p}finish`) : '') +
    (porcelain ? `<pattern id="${p}sprigs" patternUnits="userSpaceOnUse" width="12" height="12" patternTransform="rotate(-18)"><g fill="${toHex(mix(pal.accent, [48, 71, 94], .4))}" opacity=".55"><path d="M4 8Q4.6 5.6 7 3.5M5.1 6.3Q2.7 6.1 3 4.2Q5 4.4 5.1 6.3ZM5.9 5.1Q6.2 2.8 8.2 2.8Q8 4.6 5.9 5.1ZM4.4 7.5Q6 5.8 7.4 6.4Q6.3 8.1 4.4 7.5Z" stroke="currentColor" stroke-width=".16" color="${toHex(pal.accent)}"/><circle cx="10" cy="10" r=".36"/></g></pattern>` : '') +
    `</defs>`;
  const underHat = hat ? ` clip-path="url(#${p}underhat)"` : '';

  const ribbons = (part: string) =>
    `<g transform="translate(${HALO_CENTER.x} ${HALO_CENTER.y}) scale(${RIBBON_SCALE}) translate(${-HALO_CENTER.x} ${-HALO_CENTER.y})"><g${A(part)}>${frame[part]?.html ?? ''}</g></g>`;

  const earShapes =
    [-1, 1]
      .map((side) => {
        const x = 50 + side * 19;
        const X = (dx: number) => f(x + side * dx);
        const ear = `<path d="M${X(-1.6)} 42.2C${X(1.4)} 40.6 ${X(3.6)} 42 ${X(3.5)} 45.2C${X(3.4)} 48 ${X(2.6)} 49.6 ${X(1.9)} 51.4C${X(1.4)} 53.2 ${X(.2)} 53.6 ${X(-.8)} 52.4C${X(-1.6)} 51.4 ${X(-1.8)} 46 ${X(-1.6)} 42.2Z" fill="url(#${p}skin)"/>` +
          `<ellipse cx="${X(1)}" cy="47.2" rx="1.25" ry="2.3" fill="url(#${p}planeShade)"/>` +
          `<path d="M${X(-.2)} 43.4C${X(1.6)} 42.6 ${X(2.6)} 43.8 ${X(2.4)} 45.8C${X(2.2)} 47.8 ${X(1.4)} 48.6 ${X(1.2)} 50" fill="none" stroke="${toHex(mix(pal.skin, SKIN_SHADOW, .45))}" stroke-width=".55" stroke-linecap="round" opacity=".5"/>` +
          `<path d="M${X(.4)} 41.9C${X(2.4)} 41.6 ${X(3.5)} 43 ${X(3.3)} 45.4" fill="none" stroke="${toHex(mix(pal.skin, SKIN_LIGHT, .4))}" stroke-width=".5" stroke-linecap="round" opacity=".45"/>`;
        const stud = accessories.get('earrings');
        const jewelry = stud ? `<circle cx="${x}" cy="53.8" r="1.25" fill="${toHex(stud)}" stroke="${toHex(shade(stud, 0.3))}" stroke-width=".3"/>` : '';
        return ear + jewelry;
      });
  const aids = accessories.get('hearing-aids');
  const withAids = aids
    ? earShapes.map((ear, i) => {
        const side = i === 0 ? -1 : 1;
        const X = (dx: number) => f(50 + side * (19 + dx));
        const body = toHex(aids), edge = toHex(shade(aids, .35)), shine = toHex(tint(aids, .45));
        return ear +
          `<path d="M${X(-.2)} 41.4C${X(2.2)} 39.4 ${X(4.8)} 41.2 ${X(4.5)} 45.2C${X(4.3)} 47.4 ${X(3.4)} 48.4 ${X(2.6)} 48" fill="none" stroke="${edge}" stroke-width="2.3" stroke-linecap="round"/>` +
          `<path d="M${X(-.2)} 41.4C${X(2.2)} 39.4 ${X(4.8)} 41.2 ${X(4.5)} 45.2C${X(4.3)} 47.4 ${X(3.4)} 48.4 ${X(2.6)} 48" fill="none" stroke="${body}" stroke-width="1.6" stroke-linecap="round"/>` +
          `<path d="M${X(.6)} 41C${X(2.4)} 40.2 ${X(3.8)} 41 ${X(4)} 42.6" fill="none" stroke="${shine}" stroke-width=".45" stroke-linecap="round" opacity=".7"/>` +
          `<path d="M${X(-.1)} 41.6Q${X(-.6)} 44 ${X(.7)} 46.4" fill="none" stroke="${edge}" stroke-width=".35"/><circle cx="${X(.8)}" cy="46.6" r=".55" fill="${edge}"/>`;
      })
    : earShapes;
  const ears = withAids.join('');
  const nearEars = orbit ? withAids.map((ear, i) => `<g${A(`ear${i}`)}>${ear}</g>`).join('') : '';

  const lashColor = toHex(mix(pal.ink, pal.brow, .35));
  const eyeShape = face.eyeShape ?? 'almond';
  const crease = eyeShape === 'monolid'
    ? ''
    : eyeShape === 'hooded'
      ? `<path d="M-4.7-.55Q-.6-3.2 4.5-.65" fill="none" stroke="${toHex(skinDeep)}" opacity=".78" stroke-width=".62" stroke-linecap="round"/>`
      : `<path d="M-4.2-.95Q-.7-4.8 3.95-1.4" fill="none" stroke="${toHex(skinDeep)}" opacity=".62" stroke-width=".45"/>`;
  const eyes = [0, 1].map((i) => {
    const out = i === 0 ? -1 : 1;
    const shapeTransform = {
      almond: '',
      round: 'scale(.95 1.16)',
      upturned: `rotate(${-out * 11})`,
      downturned: `rotate(${out * 9})`,
      hooded: 'translate(0 .25) scale(1 .88)',
      monolid: 'scale(1.04 .86)',
    }[eyeShape] ?? '';
    return (
    `<g${orbit ? A(`eyeSurface${i}`) : ''}><g${A(`eye${i}`)}><g${A(`pill${i}`)}>${shapeTransform ? `<g transform="${shapeTransform}">` : '<g>'}
      <ellipse cy="-.8" rx="6.25" ry="3.8" fill="url(#${p}socket)"/>
      <g clip-path="url(#${p}${geometry ? `aperture${i}` : 'almond'})"><rect x="-5" y="-3.4" width="10" height="7" fill="url(#${p}sclera)"/>
        ${ifFine(`<ellipse cx="${-out * 4.5}" cy=".45" rx="1.05" ry=".8" fill="${toHex(mix(pal.skin, [214, 112, 112], .5))}" opacity=".7"/>`)}
        <g${A(`iris${i}`)}><g transform="translate(0 .34)"><circle r="2.5" fill="url(#${p}iris)"/><circle r="2.43" fill="none" stroke="${toHex(shade(iris ?? IRIS_DEFAULT, .72))}" stroke-width=".34" opacity=".85"/><circle r="1.02" fill="#16100f"/>
          <ellipse cx="-.78" cy="-.86" rx=".62" ry=".55" fill="#fff" opacity=".95"/><circle cx=".9" cy=".78" r=".22" fill="#fff" opacity=".7"/></g></g>
        <path d="M-5 -3.4H5V-.4Q0-1.6-5-.4Z" fill="${toHex(shade(pal.skin, .55))}" opacity=".16"/>
      </g>
      ${lidColor ? `<path d="M-4.9 .3C-3-3 1.3-3.3 4.9 .25C3.9-2.3 1-4.9-.9-4.6C-3.2-4.2-4.6-2-4.9 .3Z" fill="${toHex(lidColor)}" opacity=".5"/>` : ''}
      <path${geometry ? A('lid' + i) : ' d="M-4.7 .25C-2.9-2.8 1.2-3.1 4.65 .2"'} fill="none" stroke="${lashColor}" stroke-width="${makeup.eyeliner ? 1.08 : .72}" stroke-linecap="round"/>
      ${makeup.eyeliner
        ? `<path d="M${out * 4.2} .05q${out * 1.1}-.35 ${out * 1.85}-1.35" fill="none" stroke="${lashColor}" stroke-width=".7" stroke-linecap="round"/>`
        : `<path d="M${out * 4.35} .1q${out * .5}-.2 ${out * .8}-.6" fill="none" stroke="${lashColor}" stroke-width=".42" stroke-linecap="round" opacity=".75"/>`}
      ${crease}
      ${ifFine(`<path d="M${-out * 3.9} .95Q0 3.05 ${out * 4.3} .55" fill="none" stroke="${toHex(skinDeep)}" opacity=".32" stroke-width=".34" stroke-linecap="round"/>`)}
    </g></g></g><path${A(`arc${i}`)} d="M-4.25 .8Q0-2.8 4.25 .8" fill="none" stroke="${ink}" stroke-width=".9" stroke-linecap="round"/></g>`
    );
  }).join('');

  const brow = browMarkup(face.brows ?? 'soft', toHex(pal.brow));
  const freckles = face.freckles
    ? [[-11, 52.6], [-9, 54.4], [-12.4, 54.8], [-7.6, 52.2]].flatMap(([dx, y]) => [`<circle cx="${f(50 + dx)}" cy="${y}" r=".45"/>`, `<circle cx="${f(50 - dx)}" cy="${y}" r=".45"/>`]).join('')
    : '';

  const audio = AUDIO_ACCESSORIES.find((kind) => accessories.has(kind));
  const covering = FACE_COVERINGS.find((kind) => accessories.has(kind));
  const audioArt = audio ? (() => {
    const color = accessories.get(audio)!;
    const shell = toHex(color), pad = toHex(shade(color, 0.45)), rim = toHex(tint(color, 0.32));
    const earpieces = [-1, 1].map((side, i) => {
      const x = 50 + side * 21;
      const piece = audio === 'earbuds'
        ? `<ellipse cx="${x}" cy="46.6" rx="2.3" ry="2" fill="${shell}" stroke="${pad}" stroke-width=".45"/><path d="M${x + side} 47v5" stroke="${shell}" stroke-width="1.8" stroke-linecap="round"/><circle cx="${x}" cy="46.6" r=".65" fill="${pad}"/>`
        : `<rect x="${x-3.8}" y="40" width="7.6" height="14" rx="3.6" fill="${pad}"/><rect x="${x-2.8}" y="40.8" width="5.6" height="11.8" rx="2.7" fill="${shell}" stroke="${rim}" stroke-width=".55"/>`;
      return `<g${orbit ? A(`audioEar${i}`) : ''}>${piece}</g>`;
    }).join('');
    const band = audio === 'earbuds' ? '' : `<g${orbit ? A('audioBand') : ''}><path d="M29 44C26 21 37 10.6 50 10.6S74 21 71 44" fill="none" stroke="${shell}" stroke-width="3" stroke-linecap="round"/></g>`;
    const mic = audio === 'headset' ? `<g${orbit ? A('mic') : ''}><path d="M70 50Q69 58 58 58" fill="none" stroke="${pad}" stroke-width="1.2"/><rect x="54.5" y="56.6" width="5" height="2.8" rx="1.4" fill="${shell}"/></g>` : '';
    return band + earpieces + mic;
  })() : '';

  const coveringArt = covering ? (() => {
    const color = accessories.get(covering)!;
    const cloth = toHex(color), seam = toHex(shade(color, 0.28)), stitch = toHex(tint(color, 0.38));
    if (covering === 'bandana') {
      return `<path d="M32 50Q42 52 50 49Q58 52 68 50L63 58L51 70Q49 71 48 69L36 59Z" fill="${cloth}" stroke="${seam}" stroke-width=".65"/><path d="M36 54Q50 59 64 54M40 58L50 66L60 58" fill="none" stroke="${stitch}" stroke-width=".8" stroke-dasharray="1.2 1.2"/>`;
    }
    return `<path d="M36 53L30 47M36 59L30 50M64 53L70 47M64 59L70 50" fill="none" stroke="${seam}" stroke-width="1"/><path d="M34 52Q43 51 50 49Q57 51 66 52L64 60Q50 70 36 60Z" fill="${cloth}" stroke="${seam}" stroke-width=".7"/><path d="M38 54Q50 58 62 54M38 57Q50 61 62 57M40 60Q50 64 60 60" fill="none" stroke="${stitch}" stroke-width=".7"/>`;
  })() : '';

  const age = ageOf(def);
  const facialHair = age.facialHair ? face.facialHair : undefined;
  const jawHair = facialHair === 'beard' || facialHair === 'stubble'
    ? `<g clip-path="url(#${p}headclip)"><g${finishAttr}>${beardMarkup(facialHair, p, pal)}</g></g>`
    : '';
  const size = options.size ? ` width="${options.size}" height="${options.size}"` : '';
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"${size} style="display:block;width:100%;height:100%;overflow:visible" aria-hidden="true" focusable="false">` +
    defs +
    `<g transform="translate(50 60) scale(1.1) translate(-50 -60)">` +
    `<g${A('back')}><g${finishAttr}><g${underHat}>${mantle ? `<use href="#${p}mantle"/>` : orbit ? `<g${A('backHair')}>${layers.back}</g>` : layers.back}</g></g></g>` +
    `<g${A('torso')}>` +
    (age.body !== 1 ? `<g transform="translate(50 74) scale(${f(age.body)} 1) translate(-50 -74)">` : '') +
    `<g${finishAttr}><path d="${NECK_PATH}" fill="url(#${p}skinDeep)"/>` +
    ifFine(`<g clip-path="url(#${p}neckclip)"><ellipse cx="56.4" cy="69" rx="3.4" ry="10" fill="url(#${p}planeShade)" opacity=".75"/>` +
    `<path d="M44.4 61.5Q46.6 70 48.9 76.6M55.6 61.5Q53.4 70 51.1 76.6" fill="none" stroke="${toHex(mix(pal.skin, SKIN_SHADOW, .45))}" stroke-width=".55" stroke-linecap="round" opacity=".09"/>` +
    `<ellipse cx="50" cy="77.4" rx="1.8" ry="1" fill="url(#${p}planeShade)"/></g>`) + `</g>` +
    `<g${finishAttr}><g transform="translate(0 -3)">${orbit ? `${torso}<g${A('outfitFront')}>${outfitMarkup(def, p, pal, '')}</g>` : outfitMarkup(def, p, pal, torso)}</g></g>` +
    (age.body !== 1 ? '</g>' : '') +
    `</g>` +
    ribbons('ringBack') +
    `<g${A('head')}>` +
    (layers.side && !orbit ? `<g${finishAttr}>${layers.side}</g>` : '') +
    `<g${finishAttr}>` +
    `<g${A('ears')}><g${orbit ? A('outerEars') : ''}>${ears}</g></g>` +
    (orbit && style !== 'none' && !hasBackCurtain ? `<g fill="${hairFill}">${skull}</g>` : '') +
    (orbit && !mantle && style !== 'none' ? `<g clip-path="url(#${p}skinWindow)">` : '') +
    `<g fill="url(#${p}skin)">${skull}</g>` +
    `<g clip-path="url(#${p}headclip)" fill="url(#${p}faceLight)"><ellipse cx="46" cy="32" rx="13" ry="10"/><ellipse cx="38.4" cy="51.2" rx="8.9" ry="5.7"/><ellipse cx="61.4" cy="51.2" rx="8.9" ry="5.7"/><ellipse cx="50" cy="64.8" rx="6.4" ry="3.4"/></g>` +
    (fine ? `<g clip-path="url(#${p}headclip)"><g fill="url(#${p}planeShade)"><ellipse cx="32.6" cy="39" rx="4.2" ry="9"/><ellipse cx="67.4" cy="40" rx="5.2" ry="10"/><ellipse cx="68.6" cy="54" rx="5.4" ry="12"/><ellipse cx="37" cy="59.6" rx="3.6" ry="4.4" opacity=".7"/><ellipse cx="63.4" cy="59.6" rx="4" ry="4.8"/><ellipse cx="50" cy="70.4" rx="13" ry="3.8"/></g>` +
    `<g fill="url(#${p}planeLight)"><ellipse cx="49.2" cy="49" rx="1.3" ry="5.6"/><ellipse cx="39.2" cy="50.2" rx="5.2" ry="2.3"/><ellipse cx="60.4" cy="50.4" rx="4" ry="1.9" opacity=".6"/><ellipse cx="44" cy="29.6" rx="8" ry="4.6" opacity=".8"/></g></g>` : '') +
    (layers.shadow && !mantle ? `<g clip-path="url(#${p}headclip)"><g${orbit ? A('hairShadow') : ''}><path d="${layers.shadow}" transform="translate(0 1.8)" fill="${toHex(shade(pal.skin, 0.5))}" opacity=".22"/><path d="${layers.shadow}" fill="none" stroke="${toHex(mix(pal.hair, pal.skin, .45))}" stroke-width="1.3" stroke-linejoin="round" opacity=".4"/></g></g>` : '') +
    (orbit && !mantle && style !== 'none' ? '</g>' : '') +
    `</g>` +
    (orbit ? `<g clip-path="url(#${p}headclip)">` : '') +
    (orbit ? '' : jawHair) +
    `<g${A('face')}>` +
    (orbit ? jawHair : '') +
    (face.blush === false ? '' : `<g${A('blush')}><ellipse cx="39.4" cy="54.6" rx="4.4" ry="2.8" fill="url(#${p}blush)"/><ellipse cx="60.6" cy="54.6" rx="4.4" ry="2.8" fill="url(#${p}blush)"/></g>`) +
    (freckles ? `<g fill="${toHex(shade(pal.skin, 0.4))}" opacity=".6">${freckles}</g>` : '') +
    (face.vitiligo ? (() => {
      const patches = vitiligoMarkup(seed);
      const pale = toHex(mix(pal.skin, [244, 220, 206], .7));
      return `<g clip-path="url(#${p}headclip)"><g fill="${pale}" stroke="${pale}" stroke-width="1.4" stroke-linejoin="round" opacity=".32">${patches}</g><g fill="${pale}" stroke="${pale}" stroke-width=".5" stroke-linejoin="round" opacity=".62">${patches}</g><g fill="${pale}" opacity=".5">${patches}</g></g>`;
    })() : '') +
    (face.moles ? `<g fill="${toHex(mix(pal.skin, SKIN_SHADOW, .72))}">${molesMarkup(seed)}</g>` : '') +
    (face.dimples ? `<path d="M41.4 58.6q-.7 1.3.1 2.6M58.6 58.6q.7 1.3-.1 2.6" fill="none" stroke="${toHex(mix(pal.skin, SKIN_SHADOW, .45))}" stroke-width=".5" stroke-linecap="round" opacity=".5"/>` : '') +
    ageLinesMarkup(age, pal) +
    eyes +
    `<g${orbit ? A('browSurface0') : ''}><g${A('browL')}>${brow}</g></g><g${orbit ? A('browSurface1') : ''}><g${A('browR')}>${brow}</g></g>` +
    (age.nose !== 1 ? `<g transform="translate(50 52) scale(${f(age.nose)}) translate(-50 -52)">${noseMarkup(face.nose ?? 'button', p, pal, geometry?.bridge)}</g>` : noseMarkup(face.nose ?? 'button', p, pal, geometry?.bridge)) +
    (facialHair === 'mustache' || facialHair === 'beard' ? `<g${finishAttr}>${mustacheMarkup(p)}</g>` : '') +
    ifFine(`<ellipse cx="50.4" cy="56.3" rx=".85" ry="1.35" fill="url(#${p}planeShade)" opacity=".55"/><ellipse${A('lipShadow')} fill="url(#${p}planeShade)" opacity=".7"/>`) +
    `<path${A('upperLip')} fill="${toHex(upperLip)}"/><path${A('lowerLip')} fill="url(#${p}lipShade)"/>${ifFine(`<ellipse${A('lipShine')} fill="url(#${p}lipGloss)"/>`)}<path${A('mouth')} fill="#58272b" stroke="${toHex(shade(lip,.18))}" stroke-width=".22" stroke-linejoin="round" stroke-linecap="round"/>` +
    `<g clip-path="url(#${p}mouthclip)"><ellipse${A('teeth')} fill="#f3ede3"/><ellipse${A('tongue')} fill="${toHex(mix(lip, [204, 96, 104], .55))}"/></g>` +
    coveringArt +
    (glasses ? glassesMarkup(glasses, accessories.get(glasses)!) : '') +
    `</g>` +
    (orbit ? '</g>' : '') +
    (orbit && !mantle && style !== 'none' ? `<g${underHat}><g${finishAttr}><g${A('rearLocks')}>${layers.back}${layers.side}</g></g></g>` : '') +
    `<g${A('front')}><g${finishAttr}>` +
    (mantle ? `<g${underHat}><use href="#${p}mantle" mask="url(#${p}opening)"/><g${A('hairline')}><path d="M37.4 23Q44 17.8 52.6 18.4" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".22"/></g></g>` :
      `<g${underHat}${orbit ? A('hairline') : ''}>${layers.front}${layers.shadow && fine ? `<g clip-path="url(#${p}hairShape)">${SHINY.has(style)
        ? `<ellipse cx="45.5" cy="21.5" rx="14" ry="3.4" transform="rotate(-9 45.5 21.5)" fill="url(#${p}hairSheen)"/>`
        : `<ellipse cx="44" cy="22" rx="13" ry="9" fill="url(#${p}hairSheen)" opacity=".55"/>`}</g>` : ''}</g>`) +
    (orbit && !mantle && layers.side ? ['leftLocks', 'rightLocks'].map((clip, i) =>
      `<g${A(`lock${i}`)}><g clip-path="url(#${p}${clip})"><use href="#${p}locks"/></g></g>`).join('') : '') +
    (orbit ? `<g${A('nearEars')}>${nearEars}</g>` : '') +
    (hat ? hatMarkup(hat, hatColor, p, orbit ? A('brim') : '') : '') +
    audioArt +
    `</g></g>` +
    `</g>` +
    ribbons('ringFront') +
    `<g${A('sparkles')}>${frame.sparkles?.html ?? ''}</g>` +
    `</g>` +
    `<g${A('dots')}><rect x="66" y="7" width="22" height="12" rx="6" fill="#fff" stroke="#000" stroke-opacity=".08" stroke-width=".6"/>` +
    [0, 1, 2].map((i) => `<circle${A(`dot${i}`)} cx="${71 + i * 6}" r="1.6" fill="${ink}"/>`).join('') +
    `</g>` +
    `<g${A('zzz')}>` +
    [[62, 33, 5], [69.5, 26, 6.6], [78, 18.5, 8.2]].map(([x, y, s], i) =>
      `<g${A(`z${i}`)}><path d="M${x - s / 2} ${y - s / 2}H${x + s / 2}L${x - s / 2} ${y + s / 2}H${x + s / 2}" fill="none" stroke="#fff" stroke-width="${(s * 0.55).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="M${x - s / 2} ${y - s / 2}H${x + s / 2}L${x - s / 2} ${y + s / 2}H${x + s / 2}" fill="none" stroke="${ink}" stroke-width="${(s * 0.24).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/></g>`).join('') +
    `</g>` +
    `<g${A('bang')}><circle cx="80" cy="17" r="6.2" fill="#ff4d4f"/><path d="M80 13.4V17.8" stroke="#fff" stroke-width="2" stroke-linecap="round"/><circle cx="80" cy="20.6" r="1.1" fill="#fff"/></g>` +
    `</svg>`
  );
}
