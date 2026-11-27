/**
 * amsal/assistant: turn an AI conversation into what an avatar shows. Framework-free and
 * provider-free: it never calls a model, it reads where the chat is and what the model wrote.
 *
 *   - `assistantLook(...)` says which state the avatar is in: listening while the user types,
 *     thinking while the request is out, speaking while the reply streams or is read aloud, and
 *     blocked on an error.
 *   - `extractMood(text)` reads the mood the model chose from tags like `[mood:happy]` and
 *     returns the text without them, safe to call on every streamed chunk.
 *   - `MOOD_INSTRUCTIONS` is the system prompt line that asks the model to write those tags.
 */
import { AVATAR_MOODS, type AvatarMood, type AvatarState } from './core/types.ts';

/**
 * Where the chat is, as the Vercel AI SDK's `useChat` reports it (`status`), which also suits
 * any chat: `ready` (nothing happening), `submitted` (waiting for the first token), `streaming`,
 * `error`.
 */
export type ChatStatus = 'ready' | 'submitted' | 'streaming' | 'error';

/** The system prompt line that teaches the model to choose a mood. */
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
/** A tag cut off at the end of a streamed chunk, e.g. `[mo` or `[mood:hap`. */
const PARTIAL = /\[(?:\s*m(?:o(?:o(?:d(?:\s*:\s*[a-z-]*)?)?)?)?)?\s*$/i;

export interface ExtractedMood {
  /** The text with every mood tag removed (and a half-written one at the end held back). */
  text: string;
  /** The last valid mood in the text, if any. */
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
  /** The mood this part is said in; absent before the first tag. */
  mood?: AvatarMood;
  text: string;
}

/**
 * The reply split where its mood changes, so a voice can read each part with the right face:
 * `[mood:scared] Oh no! [mood:calm] Breathe.` → scared "Oh no!", then calm "Breathe."
 */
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
  /** The user is typing or the microphone is open. */
  listening?: boolean;
  /** The reply is being read aloud (or, with no voice to read it, being "said" silently) right now. */
  voiceSpeaking?: boolean;
  /** The reply has been read aloud (or shown) within the last moment. */
  justFinished?: boolean;
}

/** The avatar's state for a moment in the conversation. */
export function assistantLook({ status, listening, voiceSpeaking, justFinished }: AssistantInput): AvatarState {
  if (voiceSpeaking) return 'speaking';
  if (status === 'error') return 'blocked';
  if (status === 'submitted') return 'thinking';
  // The words are arriving: the avatar is already answering, voice or not.
  if (status === 'streaming') return 'speaking';
  if (listening) return 'listening';
  if (justFinished) return 'done';
  return 'idle';
}

/** Text worth reading aloud: markdown and code stripped, since a voice would read the symbols. */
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

/** About how long a reply takes to say aloud, ms: for mouthing it when no voice can read it. */
export function speakingTime(text: string, rate = 1): number {
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  return Math.min(20000, Math.max(600, (words * 330) / (rate || 1)));
}
