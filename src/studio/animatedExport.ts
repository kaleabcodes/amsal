/**
 * Animated exports, for places the live avatar can't run: GIF (email, chat, READMEs), video
 * (MP4 or WebM, for social and slides) and Lottie (Flutter, native iOS and Android, After Effects).
 *
 * The renderer is a pure function of time ("same inputs, same SVG"), so frames are drawn at exact
 * moments instead of being recorded off the screen: renderPersonSvg at t, onto a canvas.
 */
import { GIFEncoder, applyPalette, quantize } from 'gifenc';
import { renderPersonSvg, type AvatarMood, type AvatarState, type PersonDefinition, type PersonMaterial } from '../core';

export interface ExportLook {
  state: AvatarState;
  mood: AvatarMood;
  material: PersonMaterial;
}

export interface ClipOptions {
  /** Width and height in pixels. */
  size: number;
  fps: number;
  seconds: number;
  /** A color behind the person, or none for transparent. */
  background?: string;
}

/** How long a clip of each state runs: long enough for one full beat of it. */
export function clipSeconds(state: AvatarState): number {
  return state === 'done' || state === 'working' || state === 'stretching' ? 4 : 3;
}

/** The moments to draw, in seconds. */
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

/** Draw each frame onto one canvas, calling `onFrame` after each. */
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

/** An animated GIF that loops forever. GIF has no soft transparency, so it needs a background. */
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

/** The video format this browser can record: MP4 where it can, WebM otherwise. */
export function videoFormat(): { mime: string; extension: 'mp4' | 'webm' } | null {
  if (typeof MediaRecorder === 'undefined') return null;
  for (const mime of ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']) {
    if (MediaRecorder.isTypeSupported(mime)) return { mime, extension: mime.startsWith('video/mp4') ? 'mp4' : 'webm' };
  }
  return null;
}

/** Paint into a capture canvas as frames become ready, retaining only the current frame. */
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

/** Estimate frame-based downloads from one actual encoded frame of this portrait. */
export async function estimateClipSizes(person: PersonDefinition, look: ExportLook, seconds: number) {
  const gif = await exportGif(person, look, {size: 320, fps: 1, seconds: 1});
  const lottie = await exportLottie(person, look, {size: 256, fps: 1, seconds: 1});
  return {
    gif: gif.size * 20 * seconds,
    lottie: lottie.size * 15 * seconds,
    video: 4_000_000 / 8 * seconds,
  };
}

/**
 * A Lottie animation made of the clip's frames (one image layer per frame), which every Lottie
 * player shows: lottie-web, lottie-ios, lottie-android, Flutter's lottie and After Effects.
 */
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

/** A Lottie JSON file of the clip, with a transparent background. */
export async function exportLottie(person: PersonDefinition, look: ExportLook, clip: ClipOptions): Promise<Blob> {
  const frames: string[] = [];
  await drawFrames(person, look, clip, (ctx) => {
    frames.push(ctx.canvas.toDataURL('image/png'));
  });
  const json = lottieFromFrames(frames, { size: clip.size, fps: clip.fps, name: person.name });
  return new Blob([JSON.stringify(json)], { type: 'application/json' });
}
