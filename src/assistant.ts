import { AVATAR_MOODS, type AvatarMood, type AvatarState } from './core/types.ts';

export type ChatStatus = 'ready' | 'submitted' | 'streaming' | 'error';

export const MOOD_INSTRUCTIONS =
  `You are shown as an animated avatar whose face shows your mood. Start every reply with a mood ` +
  `tag in square brackets, one of: ${AVATAR_MOODS.map((m) => `[mood:${m}]`).join(' ')}. ` +
  `Choose the mood your words express, as a person saying them would feel: happy or excited for ` +
  `good news and fun, loving or calm when comforting someone, sad when sharing bad news, worried ` +
  `about a risk, scared of something alarming, surprised by something unexpected, curious when ` +
  `asking or exploring, confused when something is unclear, proud of an achievement, shy when ` +
  `complimented, angry only at injustice, neutral for plain facts. In a long reply, add another ` +
  `tag where the feeling changes. Never mention or explain the tags.`;

const TAG = /\[\s*mood\s*:\s*([a-z-]+)\s*\]/gi;
const PARTIAL = /\[(?:\s*m(?:o(?:o(?:d(?:\s*:\s*[a-z-]*)?)?)?)?)?\s*$/i;

export interface ExtractedMood {
  text: string;
  mood?: AvatarMood;
}

export function extractMood(raw: string): ExtractedMood {
  let mood: AvatarMood | undefined;
  const text = raw
    .replace(TAG, (_, name: string) => {
      const m = name.toLowerCase() as AvatarMood;
      if ((AVATAR_MOODS as readonly string[]).includes(m)) mood = m;
      return '';
    })
    .replace(PARTIAL, '')
    .replace(/^[ \t]+/, '')
    .replace(/[ \t]{2,}/g, ' ');
  return mood ? { text, mood } : { text };
}

export interface MoodSegment {
  mood?: AvatarMood;
  text: string;
}

export function moodSegments(raw: string): MoodSegment[] {
  const out: MoodSegment[] = [];
  let mood: AvatarMood | undefined;
  let last = 0;
  const push = (end: number) => {
    const text = raw.slice(last, end).replace(PARTIAL, '').trim();
    if (text) out.push(mood ? { mood, text } : { text });
  };
  for (const m of raw.matchAll(TAG)) {
    push(m.index);
    const name = m[1].toLowerCase();
    if ((AVATAR_MOODS as readonly string[]).includes(name)) mood = name as AvatarMood;
    last = m.index + m[0].length;
  }
  push(raw.length);
  return out;
}

export interface AssistantInput {
  status: ChatStatus;
  listening?: boolean;
  voiceSpeaking?: boolean;
  justFinished?: boolean;
}

export function assistantLook({ status, listening, voiceSpeaking, justFinished }: AssistantInput): AvatarState {
  if (voiceSpeaking) return 'speaking';
  if (status === 'error') return 'blocked';
  if (status === 'submitted') return 'thinking';
  if (status === 'streaming') return 'speaking';
  if (listening) return 'listening';
  if (justFinished) return 'done';
  return 'idle';
}

export function speakable(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/(\*\*|__|\*|_|~~)(.+?)\1/g, '$2')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function speakingTime(text: string, rate = 1): number {
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  return Math.min(20000, Math.max(600, (words * 330) / (rate || 1)));
}
