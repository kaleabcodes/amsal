import type { AvatarStateDefinition } from './motion.ts';

export type AvatarState = 'idle' | 'thinking' | 'working' | 'waiting' | 'blocked' | 'done'
  | 'listening' | 'reading' | 'speaking' | 'surprised' | 'stretching' | 'sleeping';

export const AVATAR_MOODS = ['neutral', 'happy', 'sad', 'angry', 'worried', 'curious', 'shy', 'excited', 'surprised', 'confused', 'calm', 'proud', 'loving', 'scared'] as const;
export type AvatarMood = (typeof AVATAR_MOODS)[number];

export interface AvatarMotionBlend {
  from: {
    state?: AvatarState | AvatarStateDefinition;
    mood?: AvatarMood;
    age?: number;
    blend?: AvatarMotionBlend;
  };
  t: number;
}

