export * from './person/types.ts';
export { personImageUrl, renderPersonSvg, personFrame, mouthForSpeech, PERSON_MATERIALS, ACCESSORY_COLORS, type PersonFrame, type PersonMaterial, type PersonRenderOptions } from './person/render.ts';
export * from './person/validate.ts';
export { isMood, isState } from './motion.ts';
export type { AvatarMood, AvatarState } from './types.ts';
export { parseSvg, type SvgNode } from './svgTree.ts';
export { createAnimator, type Animator, type AnimatorStep } from './animator.ts';
export { lookOf } from './motion.ts';

export { asPortrait, portraitGeometry, portraitPreset, PORTRAITS, LEGACY_PORTRAITS, type PortraitPreset } from './person/portrait.ts';
export * from './person/viseme.ts';
export { analyzeSpeech, createMouthMotion, createTalkGestures, mouthFromViseme, type MouthMotion, type MouthPose, type SpeechFrame, type TalkGesture, type TalkGestures } from './lipsync.ts';
export { FACE_CONTROLS, validateExpression, type FaceControl, type FaceExpression } from './person/expression.ts';
export { personFromId } from './person/generate.ts';
