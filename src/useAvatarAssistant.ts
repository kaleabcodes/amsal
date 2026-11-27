import { useEffect, useMemo, useRef, useState } from 'react';
import { assistantLook, extractMood, moodSegments, speakable, speakingTime, type ChatStatus } from './assistant.ts';
import type { AvatarMood, AvatarState } from './core/types.ts';
import { canSay, createVoice, type SayOptions, type Voice, type VoiceOptions } from './voice.ts';

/** A Voice for this component's lifetime (see `amsal/voice`). Null during server rendering. */
export function useVoice(options?: VoiceOptions): Voice | null {
  const [voice, setVoice] = useState<Voice | null>(null);
  const opts = useRef(options);
  useEffect(() => {
    const v = createVoice(opts.current);
    setVoice(v);
    return () => v.destroy();
  }, []);
  return voice;
}

/**
 * How a finished reply is read aloud: `'browser'` for the browser's built-in voice, or a function
 * that turns text into audio (a Blob or URL), e.g. by calling your own text-to-speech route.
 */
export type SpeakWith = 'browser' | ((text: string, signal: AbortSignal) => Promise<Blob | string>);

export interface AvatarAssistantOptions {
  /** Where the chat is: `useChat().status` from the AI SDK, or your own. */
  status: ChatStatus;
  /** The latest assistant reply as the model wrote it, mood tags and all. */
  reply?: string;
  /** The user is typing or talking. */
  listening?: boolean;
  /** The Voice that reads replies aloud (from `useVoice()`). Omit for a silent assistant. */
  voice?: Voice | null;
  /** How replies are read aloud. Default `'browser'` when a voice is given. */
  speak?: SpeakWith | false;
  /** Options for the browser's voice. */
  sayOptions?: SayOptions;
  /** The mood before the model picks one. Default `neutral`. */
  defaultMood?: AvatarMood;
  /**
   * How long the avatar shows `done` (a little celebration) after a reply, ms. Default 0: in a
   * chat, the mood the model picked should stay on the face. Use it for task-style assistants.
   */
  doneFor?: number;
  /** Called when reading a reply aloud fails (e.g. the TTS route errors); the avatar carries on. */
  onSpeakError?: (error: unknown) => void;
}

export interface AvatarAssistant {
  /** Spread onto `<PersonAvatar />`: state, mood and, while talking, the voice level. */
  avatarProps: { state: AvatarState; mood: AvatarMood; speech?: () => number };
  state: AvatarState;
  mood: AvatarMood;
  /** The reply with its mood tags removed, ready to show. */
  text: string;
  /** True while the reply is being read aloud. */
  speaking: boolean;
  /** Stop reading aloud. */
  stop: () => void;
  /** Read any text aloud now, the same way replies are (mood tags in it change the face). */
  say: (text: string) => Promise<void>;
}

/**
 * An avatar that takes part in an AI conversation:
 *
 *   const { messages, sendMessage, status } = useChat();
 *   const voice = useVoice();
 *   const assistant = useAvatarAssistant({ status, reply: lastAssistantText(messages), voice });
 *   <PersonAvatar definition={selam} {...assistant.avatarProps} />
 *
 * Put `MOOD_INSTRUCTIONS` (from `amsal/assistant`) in the system prompt so the model picks moods.
 */
export function useAvatarAssistant(options: AvatarAssistantOptions): AvatarAssistant {
  const { status, reply = '', listening, voice, defaultMood = 'neutral', doneFor = 0 } = options;
  const speak = options.speak === undefined ? (voice ? 'browser' : false) : options.speak;
  const latest = useRef(options);
  latest.current = options;

  const extracted = useMemo(() => extractMood(reply), [reply]);
  const [mood, setMood] = useState<AvatarMood>(defaultMood);
  const [speaking, setSpeaking] = useState(false);
  // When no voice can actually read the reply (none installed, or speech blocked), the avatar
  // mouths it silently for about as long as it would take to say.
  const [mouthing, setMouthing] = useState(false);
  const mouthTimer = useRef<number | undefined>(undefined);
  const [justFinished, setJustFinished] = useState(false);
  const previous = useRef<ChatStatus>(status);
  const spoken = useRef<string | null>(null);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => {
    if (extracted.mood) setMood(extracted.mood);
  }, [extracted.mood]);

  useEffect(() => (voice ? voice.onChange(setSpeaking) : undefined), [voice]);

  // A moment of `done` after each reply, then back to idle.
  useEffect(() => {
    if (!justFinished) return;
    const timer = window.setTimeout(() => setJustFinished(false), doneFor);
    return () => window.clearTimeout(timer);
  }, [justFinished, doneFor]);

  const mouth = (words: string, signal: AbortSignal) =>
    new Promise<void>((resolve) => {
      window.clearTimeout(mouthTimer.current);
      setMouthing(true);
      const end = () => {
        window.clearTimeout(mouthTimer.current);
        setMouthing(false);
        resolve();
      };
      mouthTimer.current = window.setTimeout(end, speakingTime(words, latest.current.sayOptions?.rate));
      signal.addEventListener('abort', end, { once: true });
    });

  /** Read one part aloud: the browser's voice, your TTS, or silent mouthing when no voice can. */
  const sayPart = async (words: string, controller: AbortController) => {
    if (!voice || !speak) return;
    if (speak === 'browser') {
      const started = performance.now();
      if (canSay()) await voice.say(words, latest.current.sayOptions);
      // Over almost at once: the browser has no voice to read with. Mouth the words instead.
      if (!controller.signal.aborted && performance.now() - started < 400) await mouth(words, controller.signal);
    } else {
      const audio = await speak(words, controller.signal);
      if (!controller.signal.aborted) await voice.play(audio);
    }
  };

  /** Read a reply aloud part by part, the face taking each part's mood as it's said. */
  const sayNow = async (raw: string) => {
    const parts = moodSegments(raw)
      .map((p) => ({ ...p, text: speakable(p.text) }))
      .filter((p) => p.text);
    if (!voice || !speak || !parts.length) return;
    abort.current?.abort();
    const controller = new AbortController();
    abort.current = controller;
    try {
      for (const part of parts) {
        if (controller.signal.aborted) return;
        if (part.mood) setMood(part.mood);
        await sayPart(part.text, controller);
      }
    } catch (error) {
      if (!controller.signal.aborted) latest.current.onSpeakError?.(error);
    }
  };

  useEffect(() => {
    const was = previous.current;
    previous.current = status;
    if (status === was) return;
    if (status === 'submitted') {
      // A new question: whatever was being said stops, and the old mood fades.
      abort.current?.abort();
      voice?.stop();
      setJustFinished(false);
      setMood(latest.current.defaultMood ?? 'neutral');
      spoken.current = null;
      return;
    }
    if (status !== 'ready' || (was !== 'streaming' && was !== 'submitted')) return;
    const raw = latest.current.reply ?? '';
    const text = extractMood(raw).text;
    // StrictMode runs effects twice: read each reply once.
    if (spoken.current === text) return;
    spoken.current = text;
    if (voice && speak && speakable(text)) {
      void sayNow(raw).then(() => {
        if (previous.current === 'ready' && doneFor > 0) setJustFinished(true);
      });
    } else if (doneFor > 0) setJustFinished(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  useEffect(
    () => () => {
      abort.current?.abort();
      window.clearTimeout(mouthTimer.current);
    },
    [],
  );

  const state = assistantLook({ status, listening, voiceSpeaking: speaking || mouthing, justFinished });
  // Lip-sync only while real audio plays; mouthing uses the speaking state's own talking loop.
  const speech = speaking && voice ? voice.level : undefined;
  return {
    avatarProps: speech ? { state, mood, speech } : { state, mood },
    state,
    mood,
    text: extracted.text,
    speaking: speaking || mouthing,
    stop: () => {
      abort.current?.abort();
      voice?.stop();
    },
    say: sayNow,
  };
}
