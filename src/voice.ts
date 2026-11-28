/**
 * amsal/voice: what moves a person's lips. A Voice plays speech and reports how loud it is right
 * now, 0..1, as `level()`; pass that function as an avatar's `speech` and the mouth follows it
 * on every frame.
 *
 *   const voice = createVoice();
 *   <PersonAvatar definition={kai} state="speaking" speech={voice.level} />
 *   await voice.play(await fetch('/api/tts', { method: 'POST', body: text }).then((r) => r.blob()));
 *   await voice.say('Hello!');            // the browser's own voice, no server needed
 *   voice.attachStream(remoteStream);     // a live call, e.g. a realtime voice API over WebRTC
 *
 * Audio from any text-to-speech service works: the level is measured from the sound itself with
 * the Web Audio API. The browser's built-in speech can't be measured, so `say` moves the mouth in
 * a talking rhythm, nudged on each word.
 */

export interface VoiceOptions {
  /** Loudness to mouth gain: raise it for quiet voices. Default 1. */
  gain?: number;
  /** Volume of played audio, 0..1. Default 1. */
  volume?: number;
}

export interface SayOptions {
  /** One of `speechSynthesis.getVoices()`. */
  voice?: SpeechSynthesisVoice;
  /** BCP 47 language, e.g. "en-US". */
  lang?: string;
  /** 0.1..10, default 1. */
  rate?: number;
  /** 0..2, default 1. */
  pitch?: number;
}

export interface Voice {
  /** How loud the voice is now, 0..1. A stable function: pass it as an avatar's `speech`. */
  readonly level: () => number;
  /** True while something is being spoken. */
  readonly speaking: () => boolean;
  /**
   * How far the current speech has played, in seconds (0 when nothing plays). A stable function:
   * with viseme cues, `viseme={() => visemeAt(cues, voice.time())}` keeps the mouth on the sound.
   */
  readonly time: () => number;
  /** Play audio (a URL, a Blob, or an <audio>/<video> element); resolves when it ends or is stopped. */
  play(source: string | Blob | HTMLMediaElement): Promise<void>;
  /** Speak text with the browser's built-in voice; resolves when it's done or stopped. */
  say(text: string, options?: SayOptions): Promise<void>;
  /** Follow a live MediaStream (it isn't played, only measured). Returns a function that detaches it. */
  attachStream(stream: MediaStream): () => void;
  /** Subscribe to speaking starting and stopping. Returns an unsubscribe function. */
  onChange(listener: (speaking: boolean) => void): () => void;
  /** Stop whatever is being spoken. */
  stop(): void;
  /** Stop and release the audio graph. */
  destroy(): void;
}

/** True where the browser can speak text itself. */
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
      analyser.fftSize = 1024;
      analyser.smoothingTimeConstant = 0.2;
      buffer = new Float32Array(analyser.fftSize);
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return { ctx, analyser: analyser! };
  };

  /** Root-mean-square loudness of the last few milliseconds, shaped so speech spans most of 0..1. */
  const measure = (): number => {
    if (!analyser || !buffer) return 0;
    analyser.getFloatTimeDomainData(buffer);
    let sum = 0;
    for (let i = 0; i < buffer.length; i++) sum += buffer[i] * buffer[i];
    const rms = Math.sqrt(sum / buffer.length);
    return Math.min(1, Math.max(0, (rms - 0.012) * 7 * gain));
  };

  /** The browser's voice can't be measured: a syllable rhythm, with a lift on each new word. */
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
    // Several avatars may read one voice in the same frame: measure once per frame.
    if (now - sampledAt < 8) return smoothed;
    sampledAt = now;
    const raw = synth ? rhythm(now) : element || streamNode ? measure() : 0;
    // Open quickly, close a little slower, as lips do.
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

  return {
    level,
    speaking,
    time,

    play(source) {
      stop();
      // Playback goes to the speakers through the analyser: a measured-only stream must leave it first.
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
      // Measured only: the page plays the stream itself, so it isn't heard twice.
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
