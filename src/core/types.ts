import type { AvatarStateDefinition } from './motion.ts';

export type AvatarState = 'idle' | 'thinking' | 'working' | 'waiting' | 'blocked' | 'done'
  | 'listening' | 'reading' | 'speaking' | 'surprised' | 'stretching' | 'sleeping';

/** How the avatar feels. It shapes the eyes on top of any state; in `idle` a happy avatar also hops. */
export const AVATAR_MOODS = ['neutral', 'happy', 'sad', 'angry', 'worried', 'curious', 'shy', 'excited'] as const;
export type AvatarMood = (typeof AVATAR_MOODS)[number];

/**
 * The single option that came before `state` and `mood`, still accepted: `idle` and `thinking`
 * are states, `happy` is the idle state in a happy mood.
 * @deprecated Use `state` and `mood`.
 */
export type AvatarMotion = 'idle' | 'thinking' | 'happy';

/**
 * A change easing in over what was shown before it: a plain legacy motion, or a state and mood
 * that were themselves still easing in (their progress frozen where it was). `t` 0..1.
 */
export interface AvatarMotionBlend {
  from:
    | AvatarMotion
    | {
        state?: AvatarState | AvatarStateDefinition;
        mood?: AvatarMood;
        /** @deprecated Use `state` and `mood`. */
        motion?: AvatarMotion;
        /** Seconds that state had been showing when the change began (see RenderOptions.stateAge). */
        age?: number;
        blend?: AvatarMotionBlend;
      };
  t: number;
}

