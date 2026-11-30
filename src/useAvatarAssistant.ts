import { useEffect, useMemo, useRef, useState } from 'react';
import { assistantLook, extractMood, moodSegments, speakable, speakingTime, type ChatStatus } from './assistant.ts';
import type { AvatarMood, AvatarState } from './core/types.ts';
import { canSay, createVoice, type SayOptions, type Voice, type VoiceOptions } from './voice.ts';
import { visemeAt, type Viseme, type VisemeCue } from './core/person/viseme.ts';
import type { MouthPose } from './core/lipsync.ts';

const LEAD = 0.04;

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

export interface SpokenAudio {
  audio: Blob | string | AudioBuffer | AsyncIterable<Uint8Array>;
  visemes?: VisemeCue[];
}

export type SpeakWith = 'browser' | ((text: string, signal: AbortSignal, mood?: AvatarMood) => Promise<Blob | string | AudioBuffer | SpokenAudio>);

const asSpoken = (clip: Blob | string | AudioBuffer | SpokenAudio): SpokenAudio =>
  clip && typeof clip === 'object' && 'audio' in clip ? clip : { audio: clip as Blob | string | AudioBuffer };

const isChunked = (audio: SpokenAudio['audio']): audio is AsyncIterable<Uint8Array> =>
  typeof audio === 'object' && audio !== null && Symbol.asyncIterator in audio;

export interface AvatarAssistantOptions {
  status: ChatStatus;
  reply?: string;
  listening?: boolean;
  voice?: Voice | null;
  speak?: SpeakWith | false;
  sayOptions?: SayOptions;
  defaultMood?: AvatarMood;
  doneFor?: number;
  speakWhileStreaming?: boolean;
  onSpeakError?: (error: unknown) => void;
}

export interface AvatarAssistant {
  avatarProps: { state: AvatarState; mood: AvatarMood; speech?: () => number; viseme?: () => Viseme | undefined; mouth?: () => MouthPose | undefined };
  state: AvatarState;
  mood: AvatarMood;
  text: string;
  speaking: boolean;
  stop: () => void;
  say: (text: string) => Promise<void>;
}

export function useAvatarAssistant(options: AvatarAssistantOptions): AvatarAssistant {
  const { status, reply = '', listening, voice, defaultMood = 'neutral', doneFor = 0 } = options;
  const speak = options.speak === undefined ? (voice ? 'browser' : false) : options.speak;
  const latest = useRef(options);
  latest.current = options;

  const extracted = useMemo(() => extractMood(reply), [reply]);
  const [mood, setMood] = useState<AvatarMood>(defaultMood);
  const [speaking, setSpeaking] = useState(false);
  const [mouthing, setMouthing] = useState(false);
  const mouthTimer = useRef<number | undefined>(undefined);
  const [justFinished, setJustFinished] = useState(false);
  const previous = useRef<ChatStatus>(status);
  const spoken = useRef<string | null>(null);
  const interrupted = useRef(false);
  const abort = useRef<AbortController | null>(null);
  const cues = useRef<VisemeCue[] | null>(null);

  useEffect(() => {
    if (extracted.mood) setMood(extracted.mood);
  }, [extracted.mood]);

  useEffect(() => (voice ? voice.onChange(setSpeaking) : undefined), [voice]);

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

  const sayInBrowser = async (words: string, controller: AbortController) => {
    if (!voice) return;
    const started = performance.now();
    if (canSay()) await voice.say(words, latest.current.sayOptions);
    if (!controller.signal.aborted && performance.now() - started < 400) await mouth(words, controller.signal);
  };

  const sayNow = async (raw: string) => {
    const parts = moodSegments(raw)
      .map((p) => ({ ...p, text: speakable(p.text) }))
      .filter((p) => p.text);
    if (!voice || !speak || !parts.length) return;
    abort.current?.abort();
    const controller = new AbortController();
    abort.current = controller;
    const audio =
      speak === 'browser'
        ? null
        : parts.map((p) => {
            const pending = speak(p.text, controller.signal, p.mood ?? mood);
            pending.catch(() => {});
            return pending;
          });
    try {
      for (const [i, part] of parts.entries()) {
        if (controller.signal.aborted) return;
        if (part.mood) setMood(part.mood);
        if (!audio) await sayInBrowser(part.text, controller);
        else {
          const clip = await audio[i];
          if (controller.signal.aborted) continue;
          const spoken = asSpoken(clip);
          cues.current = spoken.visemes?.length ? spoken.visemes : null;
          try {
            await (isChunked(spoken.audio) ? (voice.playChunks ? voice.playChunks(spoken.audio) : Promise.resolve()) : voice.play(spoken.audio));
          } finally {
            cues.current = null;
          }
        }
      }
    } catch (error) {
      if (!controller.signal.aborted) latest.current.onSpeakError?.(error);
    }
  };

  const streamed = useRef<{ controller: AbortController; offset: number; tail: Promise<void>; mood?: AvatarMood } | null>(null);

  const enqueue = (raw: string) => {
    const queue = streamed.current;
    if (!queue || !voice || !speak) return;
    const parts = moodSegments(raw)
      .map((p) => ({ ...p, text: speakable(p.text) }))
      .filter((p) => p.text);
    for (const part of parts) {
      const tone = part.mood ?? queue.mood ?? mood;
      if (part.mood) queue.mood = part.mood;
      const pending = speak === 'browser' ? null : speak(part.text, queue.controller.signal, tone);
      pending?.catch(() => {});
      queue.tail = queue.tail
        .then(async () => {
          if (queue.controller.signal.aborted) return;
          if (part.mood) setMood(part.mood);
          if (!pending) return sayInBrowser(part.text, queue.controller);
          const spoken = asSpoken(await pending);
          if (queue.controller.signal.aborted) return;
          cues.current = spoken.visemes?.length ? spoken.visemes : null;
          try {
            await (isChunked(spoken.audio) ? (voice.playChunks ? voice.playChunks(spoken.audio) : Promise.resolve()) : voice.play(spoken.audio));
          } finally {
            cues.current = null;
          }
        })
        .catch((error) => {
          if (!queue.controller.signal.aborted) latest.current.onSpeakError?.(error);
        });
    }
  };

  useEffect(() => {
    if (!latest.current.speakWhileStreaming || status !== 'streaming' || !voice || !speak || interrupted.current) return;
    if (!streamed.current) {
      abort.current?.abort();
      const controller = new AbortController();
      abort.current = controller;
      streamed.current = { controller, offset: 0, tail: Promise.resolve() };
    }
    const queue = streamed.current;
    if (queue.offset > 0) return;
    const rest = reply.slice(queue.offset);
    let cut = -1;
    const ends = /[.!?…]+(?=\s)/g;
    for (let m = ends.exec(rest); m; m = ends.exec(rest)) cut = m.index + m[0].length;
    if (cut > 0 && speakable(extractMood(rest.slice(0, cut)).text).length >= 12) {
      enqueue(rest.slice(0, cut));
      queue.offset += cut;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reply, status, voice]);

  useEffect(() => {
    const was = previous.current;
    previous.current = status;
    if (status === was) return;
    if (status === 'submitted') {
      streamed.current = null;
      interrupted.current = false;
      abort.current?.abort();
      voice?.stop();
      setJustFinished(false);
      setMood(latest.current.defaultMood ?? 'neutral');
      spoken.current = null;
      return;
    }
    if (interrupted.current || status !== 'ready' || (was !== 'streaming' && was !== 'submitted')) return;
    const raw = latest.current.reply ?? '';
    const text = extractMood(raw).text;
    if (spoken.current === text) return;
    spoken.current = text;
    const queue = streamed.current;
    if (queue && latest.current.speakWhileStreaming) {
      streamed.current = null;
      if (queue.controller.signal.aborted) return;
      streamed.current = queue;
      enqueue(raw.slice(queue.offset));
      streamed.current = null;
      void queue.tail.then(() => {
        if (abort.current === queue.controller && !queue.controller.signal.aborted && previous.current === 'ready' && doneFor > 0) setJustFinished(true);
      });
      return;
    }
    if (voice && speak && speakable(text)) {
      const playback = sayNow(raw);
      const controller = abort.current;
      void playback.then(() => {
        if (abort.current === controller && !controller?.signal.aborted && previous.current === 'ready' && doneFor > 0) setJustFinished(true);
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
  const viseme = useMemo(() => (voice ? () => (cues.current ? visemeAt(cues.current, voice.time() + LEAD) : undefined) : undefined), [voice]);
  const lipShape = useMemo(() => (voice?.mouth ? () => (cues.current ? undefined : voice.mouth?.()) : undefined), [voice]);
  const speech = speaking && voice ? voice.level : undefined;
  return {
    avatarProps: speech ? { state, mood, speech, ...(viseme ? { viseme } : {}), ...(lipShape ? { mouth: lipShape } : {}) } : { state, mood },
    state,
    mood,
    text: extracted.text,
    speaking: speaking || mouthing,
    stop: () => {
      interrupted.current = true;
      setJustFinished(false);
      abort.current?.abort();
      voice?.stop();
    },
    say: sayNow,
  };
}
