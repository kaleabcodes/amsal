import type { AvatarStateDefinition } from './motion.ts';

export type AvatarState = 'idle' | 'thinking' | 'working' | 'waiting' | 'blocked' | 'done'
  | 'listening' | 'reading' | 'speaking' | 'surprised' | 'stretching' | 'sleeping';

/** How the avatar feels. It shapes the eyes on top of any state; in `idle` a happy avatar also hops. */
export const AVATAR_MOODS = ['neutral', 'happy', 'sad', 'angry', 'worried', 'curious', 'shy', 'excited', 'surprised', 'confused', 'calm', 'proud', 'loving', 'scared'] as const;
export type AvatarMood = (typeof AVATAR_MOODS)[number];

/**
 * A change easing in over what was shown before it: a state and mood that may themselves have
 * been still easing in (their progress frozen where it was). `t` 0..1.
 */
export interface AvatarMotionBlend {
  from: {
    state?: AvatarState | AvatarStateDefinition;
    mood?: AvatarMood;
    /** Seconds that state had been showing when the change began (see RenderOptions.stateAge). */
    age?: number;
    blend?: AvatarMotionBlend;
  };
  t: number;
}

