import { analyzeSpeech, type MouthPose } from './core/lipsync.ts';

export interface VoiceOptions {
  gain?: number;
  volume?: number;
}

export interface SayOptions {
  voice?: SpeechSynthesisVoice;
  lang?: string;
  rate?: number;
  pitch?: number;
}

export interface Voice {
  readonly level: () => number;
  readonly mouth?: () => MouthPose | undefined;
  readonly speaking: () => boolean;
  readonly time: () => number;
  play(source: string | Blob | HTMLMediaElement): Promise<void>;
  say(text: string, options?: SayOptions): Promise<void>;
  attachStream(stream: MediaStream): () => void;
  onChange(listener: (speaking: boolean) => void): () => void;
  stop(): void;
  destroy(): void;
}

export function canSay(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}

const sources = new WeakMap<HTMLMediaElement, MediaElementAudioSourceNode>();

export function createVoice(options: VoiceOptions = {}): Voice {
  const gain = options.gain ?? 1;
  let ctx: AudioContext | null = null;
  let analyser: AnalyserNode | null = null;
  let buffer: Float32Array<ArrayBuffer> | null = null;
  let streamNode: MediaStreamAudioSourceNode | null = null;
  let element: HTMLMediaElement | null = null;
  let ownedUrl: string | null = null;
  let finishPlay: (() => void) | null = null;
  let synth: { started: number; nudge: number; finish: () => void } | null = null;
  let live = false;
  let smoothed = 0;
  let sampledAt = -1;
  const listeners = new Set<(speaking: boolean) => void>();

  const notify = () => {
    const now = speaking();
    if (now === live) return;
    live = now;
    for (const l of listeners) l(now);
  };

  const audio = () => {
    if (!ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      ctx = new Ctor();
      analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.2;
      buffer = new Float32Array(analyser.fftSize);
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return { ctx, analyser: analyser! };
  };

  let heard: { at: number; level: number; mouth: MouthPose | undefined } = { at: -1, level: 0, mouth: undefined };
  const listen = (now: number) => {
    if (now - heard.at < 8) return heard;
    if (!analyser || !buffer || !ctx || !(element || streamNode)) heard = { at: now, level: 0, mouth: undefined };
    else {
      analyser.getFloatTimeDomainData(buffer);
      const frame = analyzeSpeech(buffer, ctx.sampleRate, gain);
      heard = { at: now, level: frame.level, mouth: frame.mouth };
    }
    return heard;
  };
  const clock = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

  const rhythm = (now: number): number => {
    if (!synth) return 0;
    const t = (now - synth.started) / 1000;
    const since = (now - synth.nudge) / 1000;
    const syllables = Math.abs(Math.sin(t * 10.5)) * (0.55 + 0.45 * Math.abs(Math.sin(t * 3.1 + 1)));
    const word = Math.max(0, 1 - since * 4);
    return Math.min(1, (0.15 + 0.6 * syllables + 0.3 * word) * gain);
  };

  const level = () => {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - sampledAt < 8) return smoothed;
    sampledAt = now;
    const raw = synth ? rhythm(now) : element || streamNode ? listen(now).level : 0;
    smoothed += (raw - smoothed) * (raw > smoothed ? 0.65 : 0.3);
    if (smoothed < 0.005) smoothed = 0;
    return smoothed;
  };

  const speaking = () => !!synth || !!streamNode || (!!element && !element.paused && !element.ended);

  const releaseElement = () => {
    if (element) {
      element.onended = element.onpause = element.onerror = null;
      if (!element.paused) element.pause();
    }
    element = null;
    if (ownedUrl) URL.revokeObjectURL(ownedUrl);
    ownedUrl = null;
    const done = finishPlay;
    finishPlay = null;
    done?.();
  };

  const stopSynth = () => {
    if (!synth) return;
    const done = synth.finish;
    synth = null;
    if (canSay()) window.speechSynthesis.cancel();
    done();
  };

  const stop = () => {
    releaseElement();
    stopSynth();
    notify();
  };

  const time = () => (element ? element.currentTime || 0 : synth ? Math.max(0, (performance.now() - synth.started) / 1000) : 0);

  const mouth = () => (synth ? undefined : listen(clock()).mouth);

  return {
    level,
    mouth,
    speaking,
    time,

    play(source) {
      stop();
      streamNode?.disconnect();
      streamNode = null;
      const { ctx, analyser } = audio();
      let el: HTMLMediaElement;
      if (typeof source === 'string' || source instanceof Blob) {
        el = new Audio();
        el.crossOrigin = 'anonymous';
        if (source instanceof Blob) el.src = ownedUrl = URL.createObjectURL(source);
        else el.src = source;
      } else el = source;
      el.volume = options.volume ?? 1;
      let node = sources.get(el);
      if (!node) {
        node = ctx.createMediaElementSource(el);
        sources.set(el, node);
      }
      node.disconnect();
      node.connect(analyser);
      analyser.disconnect();
      analyser.connect(ctx.destination);
      element = el;
      return new Promise<void>((resolve, reject) => {
        finishPlay = resolve;
        el.onended = () => stop();
        el.onerror = () => {
          const failed = finishPlay === resolve;
          stop();
          if (failed) reject(new Error('amsal/voice: the audio could not be played.'));
        };
        el.onpause = () => {
          if (!el.ended) notify();
        };
        el.play().then(notify, (error: unknown) => {
          stop();
          reject(error instanceof Error ? error : new Error(String(error)));
        });
      });
    },

    say(text, sayOptions = {}) {
      stop();
      if (!canSay() || !text.trim()) return Promise.resolve();
      return new Promise<void>((resolve) => {
        const u = new SpeechSynthesisUtterance(text);
        if (sayOptions.voice) u.voice = sayOptions.voice;
        if (sayOptions.lang) u.lang = sayOptions.lang;
        if (sayOptions.rate) u.rate = sayOptions.rate;
        if (sayOptions.pitch !== undefined) u.pitch = sayOptions.pitch;
        u.volume = options.volume ?? 1;
        const now = () => performance.now();
        const mine = { started: now(), nudge: now(), finish: resolve };
        synth = mine;
        u.onstart = () => {
          mine.started = mine.nudge = now();
        };
        u.onboundary = () => {
          mine.nudge = now();
        };
        u.onend = u.onerror = () => {
          if (synth === mine) {
            synth = null;
            notify();
          }
          resolve();
        };
        notify();
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(u);
      });
    },

    attachStream(stream) {
      const { ctx, analyser } = audio();
      streamNode?.disconnect();
      streamNode = ctx.createMediaStreamSource(stream);
      analyser.disconnect();
      streamNode.connect(analyser);
      notify();
      const mine = streamNode;
      return () => {
        if (streamNode !== mine) return;
        mine.disconnect();
        streamNode = null;
        notify();
      };
    },

    onChange(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },

    stop,

    destroy() {
      stop();
      streamNode?.disconnect();
      streamNode = null;
      listeners.clear();
      void ctx?.close();
      ctx = null;
      analyser = null;
      buffer = null;
    },
  };
}
