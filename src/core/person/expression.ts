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
export type FaceExpression = Partial<Record<FaceControl, number>>;

export interface ExpressionExtras {
  closeL: number;
  closeR: number;
  pucker: number;
}

const NONE: ExpressionExtras = { closeL: 0, closeR: 0, pucker: 0 };

function read(expression: FaceExpression, control: FaceControl): number {
  const v = expression[control];
  return typeof v === 'number' && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0;
}

export function applyExpression(pose: Pose, expression: FaceExpression | undefined): ExpressionExtras {
  if (!expression || typeof expression !== 'object') return NONE;
  const c = (control: FaceControl) => read(expression, control);

  const inner = c('browInnerUp');
  const downR = c('browDownLeft');
  const downL = c('browDownRight');
  pose.browAngle += -20 * inner + 14 * ((downL + downR) / 2);
  pose.leftBrowLift += -1.6 * inner + 1.6 * downL - 2.6 * c('browOuterUpRight');
  pose.rightBrowLift += -1.6 * inner + 1.6 * downR - 2.6 * c('browOuterUpLeft');

  const wideL = c('eyeWideRight');
  const wideR = c('eyeWideLeft');
  pose.squintL += c('eyeSquintRight') - .4 * wideL;
  pose.squintR += c('eyeSquintLeft') - .4 * wideR;
  pose.leftBrowLift -= .9 * wideL;
  pose.rightBrowLift -= .9 * wideR;

  const smile = (c('mouthSmileLeft') + c('mouthSmileRight')) / 2;
  const frown = (c('mouthFrownLeft') + c('mouthFrownRight')) / 2;
  pose.smileOffset += 1.1 * smile - 1.5 * frown;
  pose.mouthOpen = Math.max(pose.mouthOpen, c('jawOpen'));
  if (smile > .4) pose.blushBoost += .3 * (smile - .4);

  return { closeL: c('eyeBlinkRight'), closeR: c('eyeBlinkLeft'), pucker: c('mouthPucker') };
}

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
