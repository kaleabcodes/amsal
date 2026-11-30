import { GIFEncoder, applyPalette, quantize } from 'gifenc';
import { analyzeSpeech, createMouthMotion, createTalkGestures, renderPersonSvg, type AvatarMood, type AvatarState, type PersonDefinition, type PersonMaterial } from '../core';

export interface ExportLook {
  state: AvatarState;
  mood: AvatarMood;
  material: PersonMaterial;
}

export interface ClipOptions {
  size: number;
  fps: number;
  seconds: number;
  background?: string;
}

export function clipSeconds(state: AvatarState): number {
  return state === 'done' || state === 'working' || state === 'stretching' ? 4 : 3;
}

export function frameTimes(fps: number, seconds: number): number[] {
  const count = Math.max(1, Math.round(fps * seconds));
  return Array.from({ length: count }, (_, i) => i / fps);
}

async function svgImage(svg: string): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function drawFrames(person: PersonDefinition, look: ExportLook, clip: ClipOptions, onFrame: (ctx: CanvasRenderingContext2D, index: number, total: number) => void | Promise<void>) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = clip.size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('This browser can’t draw to a canvas.');
  const times = frameTimes(clip.fps, clip.seconds);
  for (let i = 0; i < times.length; i++) {
    const t = times[i];
    const svg = renderPersonSvg(person, { ...look, time: t, stateAge: t, size: clip.size, idPrefix: `x${i}-` });
    const img = await svgImage(svg);
    ctx.clearRect(0, 0, clip.size, clip.size);
    if (clip.background) {
      ctx.fillStyle = clip.background;
      ctx.fillRect(0, 0, clip.size, clip.size);
    }
    ctx.drawImage(img, 0, 0, clip.size, clip.size);
    await onFrame(ctx, i, times.length);
  }
  return canvas;
}

export async function exportGif(person: PersonDefinition, look: ExportLook, clip: ClipOptions): Promise<Blob> {
  const gif = GIFEncoder();
  const delay = Math.round(1000 / clip.fps);
  await drawFrames(person, look, { ...clip, background: clip.background ?? '#ffffff' }, (ctx) => {
    const { data } = ctx.getImageData(0, 0, clip.size, clip.size);
    const palette = quantize(data, 256);
    gif.writeFrame(applyPalette(data, palette), clip.size, clip.size, { palette, delay, repeat: 0 });
  });
  gif.finish();
  return new Blob([gif.bytes() as Uint8Array<ArrayBuffer>], { type: 'image/gif' });
}

export function videoFormat(): { mime: string; extension: 'mp4' | 'webm' } | null {
  if (typeof MediaRecorder === 'undefined') return null;
  for (const mime of ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']) {
    if (MediaRecorder.isTypeSupported(mime)) return { mime, extension: mime.startsWith('video/mp4') ? 'mp4' : 'webm' };
  }
  return null;
}

export async function exportVideo(person: PersonDefinition, look: ExportLook, clip: ClipOptions): Promise<{ blob: Blob; extension: string }> {
  const format = videoFormat();
  if (!format) throw new Error('This browser can’t record video. Try Chrome, Edge, Firefox or Safari.');
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = clip.size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('This browser can’t draw to a canvas.');
  const stream = canvas.captureStream(clip.fps);
  try {
    const recorder = new MediaRecorder(stream, { mimeType: format.mime, videoBitsPerSecond: 4_000_000 });
    const chunks: Blob[] = [];
    recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
    let started = 0;
    const stopped = new Promise<void>(resolve => { recorder.onstop = () => resolve(); });
    const failed = new Promise<never>((_, reject) => {
      recorder.onerror = () => reject(new Error('The browser stopped recording the video.'));
    });
    const record = async () => {
      await drawFrames(person, look, { ...clip, background: clip.background ?? '#ffffff' }, async (frame, i) => {
        if (i > 0) {
          if (recorder.state === 'inactive') throw new Error('Recording ended early.');
          const delay = started + i * 1000 / clip.fps - performance.now();
          if (delay > 0) await new Promise(resolve => setTimeout(resolve, delay));
        }
        ctx.drawImage(frame.canvas, 0, 0);
        if (i === 0) { recorder.start(); started = performance.now(); }
      });
      await new Promise(resolve => setTimeout(resolve, 1000 / clip.fps));
      recorder.stop();
      await stopped;
    };
    await Promise.race([record(), failed]);
    return { blob: new Blob(chunks, { type: format.mime.split(';')[0] }), extension: format.extension };
  } finally {
    stream.getTracks().forEach(track => track.stop());
  }
}

export async function estimateClipSizes(person: PersonDefinition, look: ExportLook, seconds: number) {
  const gif = await exportGif(person, look, {size: 320, fps: 1, seconds: 1});
  const lottie = await exportLottie(person, look, {size: 256, fps: 1, seconds: 1});
  return {
    gif: gif.size * 20 * seconds,
    lottie: lottie.size * 15 * seconds,
    video: 4_000_000 / 8 * seconds,
  };
}

export function lottieFromFrames(frames: string[], clip: { size: number; fps: number; name: string }) {
  const { size, fps, name } = clip;
  const still = (k: number | number[]) => ({ a: 0, k });
  return {
    v: '5.7.4',
    nm: name,
    fr: fps,
    ip: 0,
    op: frames.length,
    w: size,
    h: size,
    ddd: 0,
    assets: frames.map((p, i) => ({ id: `frame_${i}`, w: size, h: size, u: '', p, e: 1 })),
    layers: frames.map((_, i) => ({
      ddd: 0,
      ind: i + 1,
      ty: 2,
      nm: `Frame ${i + 1}`,
      refId: `frame_${i}`,
      sr: 1,
      ks: { o: still(100), r: still(0), p: still([size / 2, size / 2, 0]), a: still([size / 2, size / 2, 0]), s: still([100, 100, 100]) },
      ao: 0,
      ip: i,
      op: i + 1,
      st: 0,
      bm: 0,
    })),
    markers: [],
  };
}

export async function exportLottie(person: PersonDefinition, look: ExportLook, clip: ClipOptions): Promise<Blob> {
  const frames: string[] = [];
  await drawFrames(person, look, clip, (ctx) => {
    frames.push(ctx.canvas.toDataURL('image/png'));
  });
  const json = lottieFromFrames(frames, { size: clip.size, fps: clip.fps, name: person.name });
  return new Blob([JSON.stringify(json)], { type: 'application/json' });
}

function talkingFormat(): { mime: string; extension: 'mp4' | 'webm' } | null {
  if (typeof MediaRecorder === 'undefined') return null;
  for (const mime of ['video/mp4;codecs=avc1,mp4a.40.2', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/mp4', 'video/webm']) {
    if (MediaRecorder.isTypeSupported(mime)) return { mime, extension: mime.startsWith('video/mp4') ? 'mp4' : 'webm' };
  }
  return null;
}

export async function exportTalkingVideo(
  person: PersonDefinition,
  look: Omit<ExportLook, 'state'>,
  audio: Blob,
  options: { size?: number; fps?: number; background?: string; onProgress?: (share: number) => void } = {},
): Promise<{ blob: Blob; extension: string }> {
  const format = talkingFormat();
  if (!format) throw new Error('This browser can’t record video. Try Chrome, Edge, Firefox or Safari.');
  const size = options.size ?? 720;
  const fps = options.fps ?? 30;
  const ac = new AudioContext();
  try {
    const buffer = await ac.decodeAudioData(await audio.arrayBuffer());
    const pcm = buffer.getChannelData(0);
    const rate = buffer.sampleRate;
    const seconds = buffer.duration + 0.35;
    const lips = createMouthMotion();
    const gestures = createTalkGestures(7);
    const tick = 1 / 60;
    const perFrame = Math.round(60 / fps);
    const images: HTMLImageElement[] = [];
    let level = 0;
    const steps = Math.ceil(seconds / tick);
    for (let i = 0; i < steps; i++) {
      const t = i * tick;
      const end = Math.min(pcm.length, Math.floor(t * rate));
      const heard = analyzeSpeech(pcm.subarray(Math.max(0, end - 2048), end), rate);
      level += (heard.level - level) * (heard.level > level ? 0.65 : 0.3);
      if (level < 0.005) level = 0;
      const mouth = lips.step(heard.mouth, tick);
      const gesture = gestures.step({ level, pitch: heard.pitch, talking: !!heard.mouth || level > 0.04 }, tick);
      if (i % perFrame) continue;
      const svg = renderPersonSvg(person, { ...look, state: 'speaking', time: t, stateAge: t, size, speech: level, mouth, gesture, idPrefix: `t${i}-` });
      images.push(await svgImage(svg));
      options.onProgress?.((i / steps) * 0.6);
    }

    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('This browser can’t draw to a canvas.');
    const paint = (index: number) => {
      ctx.fillStyle = options.background ?? '#ffffff';
      ctx.fillRect(0, 0, size, size);
      ctx.drawImage(images[Math.min(images.length - 1, index)], 0, 0, size, size);
    };
    paint(0);
    const destination = ac.createMediaStreamDestination();
    const source = ac.createBufferSource();
    source.buffer = buffer;
    source.connect(destination);
    const video = canvas.captureStream(fps);
    const stream = new MediaStream([...video.getVideoTracks(), ...destination.stream.getAudioTracks()]);
    try {
      const recorder = new MediaRecorder(stream, { mimeType: format.mime, videoBitsPerSecond: 4_000_000 });
      const chunks: Blob[] = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size) chunks.push(event.data);
      };
      const stopped = new Promise<void>((resolve, reject) => {
        recorder.onstop = () => resolve();
        recorder.onerror = () => reject(new Error('The browser stopped recording the video.'));
      });
      if (ac.state === 'suspended') await ac.resume();
      recorder.start();
      const started = ac.currentTime;
      source.start();
      await new Promise<void>((resolve) => {
        const frame = () => {
          const t = ac.currentTime - started;
          paint(Math.floor(t * fps));
          options.onProgress?.(0.6 + 0.4 * Math.min(1, t / seconds));
          if (t >= seconds) resolve();
          else requestAnimationFrame(frame);
        };
        requestAnimationFrame(frame);
      });
      recorder.stop();
      await stopped;
      return { blob: new Blob(chunks, { type: format.mime.split(';')[0] }), extension: format.extension };
    } finally {
      stream.getTracks().forEach((track) => track.stop());
    }
  } finally {
    void ac.close();
  }
}
