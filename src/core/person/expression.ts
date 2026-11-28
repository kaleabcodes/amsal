/**
 * Face controls: an expression set muscle by muscle, 0..1 each, on top of the mood. The names are
 * Apple ARKit's blend shapes (the same names MediaPipe's face tracker outputs), so values from a
 * face tracker, an animation tool or a model can drive an avatar directly.
 *
 *   <PersonAvatar definition={kai} mood="happy" expression={{ eyeBlinkRight: 1 }} />   // a wink
 *
 * Left and right are the person's own, as in ARKit: `eyeBlinkLeft` closes the eye on the viewer's
 * right. Controls add to what the state and mood already show; leave one out (or 0) for no change.
 */
import type { Pose } from '../motion.ts';

export const FACE_CONTROLS = [
  'browInnerUp',
  'browDownLeft',
  'browDownRight',
  'browOuterUpLeft',
  'browOuterUpRight',
  'eyeBlinkLeft',
  'eyeBlinkRight',
  'eyeSquintLeft',
  'eyeSquintRight',
  'eyeWideLeft',
  'eyeWideRight',
  'jawOpen',
  'mouthSmileLeft',
  'mouthSmileRight',
  'mouthFrownLeft',
  'mouthFrownRight',
  'mouthPucker',
] as const;
export type FaceControl = (typeof FACE_CONTROLS)[number];
/** An expression: any of the face controls, each 0..1. */
export type FaceExpression = Partial<Record<FaceControl, number>>;

/** What the controls change beyond the shared pose: each eye's own closing and the lips' pucker. */
export interface ExpressionExtras {
  /** Extra closing of the eye on the viewer's left / right, 0..1. */
  closeL: number;
  closeR: number;
  /** How far the lips push forward into a small round mouth, 0..1. */
  pucker: number;
}

const NONE: ExpressionExtras = { closeL: 0, closeR: 0, pucker: 0 };

/** A control's value, clamped to 0..1; anything that is not a finite number counts as 0. */
function read(expression: FaceExpression, control: FaceControl): number {
  const v = expression[control];
  return typeof v === 'number' && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0;
}

/**
 * Lays the expression over a pose (changing it in place) and returns what the pose has no field
 * for. The viewer's left is the person's right, so the person's left controls move the viewer's
 * right side (`rightBrowLift`, `squintR`, `closeR`).
 */
export function applyExpression(pose: Pose, expression: FaceExpression | undefined): ExpressionExtras {
  if (!expression || typeof expression !== 'object') return NONE;
  const c = (control: FaceControl) => read(expression, control);

  // Brows. A lift is negative (up the page). Inner brows up tilt them into a worried slant; brows
  // down lower and knit them; an outer brow up raises that side alone.
  const inner = c('browInnerUp');
  const downR = c('browDownLeft'); // the person's left is the viewer's right
  const downL = c('browDownRight');
  pose.browAngle += -20 * inner + 14 * ((downL + downR) / 2);
  pose.leftBrowLift += -1.6 * inner + 1.6 * downL - 2.6 * c('browOuterUpRight');
  pose.rightBrowLift += -1.6 * inner + 1.6 * downR - 2.6 * c('browOuterUpLeft');

  // Eyes. A squint narrows the lids; wide eyes open them past rest (a negative squint) and lift
  // the brow a touch. Blinks close each eye on its own, so a wink is one control.
  const wideL = c('eyeWideRight');
  const wideR = c('eyeWideLeft');
  pose.squintL += c('eyeSquintRight') - .4 * wideL;
  pose.squintR += c('eyeSquintLeft') - .4 * wideR;
  pose.leftBrowLift -= .9 * wideL;
  pose.rightBrowLift -= .9 * wideR;

  // Mouth. The face draws one smile, so the two sides' average sets it; a frown pulls it down
  // harder than a smile lifts it, as the corners drop. The jaw opens the mouth.
  const smile = (c('mouthSmileLeft') + c('mouthSmileRight')) / 2;
  const frown = (c('mouthFrownLeft') + c('mouthFrownRight')) / 2;
  pose.smileOffset += 1.1 * smile - 1.5 * frown;
  pose.mouthOpen = Math.max(pose.mouthOpen, c('jawOpen'));
  if (smile > .4) pose.blushBoost += .3 * (smile - .4);

  return { closeL: c('eyeBlinkRight'), closeR: c('eyeBlinkLeft'), pucker: c('mouthPucker') };
}

/**
 * The expression with only known controls, each a finite number clamped to 0..1, or a list of
 * what is wrong with it.
 */
export function validateExpression(value: unknown): { ok: true; value: FaceExpression } | { ok: false; errors: string[] } {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return { ok: false, errors: ['expression must be an object'] };
  const errors: string[] = [];
  const out: FaceExpression = {};
  for (const [key, v] of Object.entries(value)) {
    if (!(FACE_CONTROLS as readonly string[]).includes(key)) errors.push(`expression.${key} is not a face control`);
    else if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > 1) errors.push(`expression.${key} must be a number from 0 to 1`);
    else out[key as FaceControl] = v;
  }
  return errors.length ? { ok: false, errors } : { ok: true, value: out };
}
