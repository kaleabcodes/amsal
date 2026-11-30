import { describe, expect, it } from 'vitest';
import { analyzeSpeech, createMouthMotion, createTalkGestures, mouthFromViseme } from '../src/core/lipsync.ts';
import { visemesFromHeadTTS, visemesFromText } from '../src/core/person/viseme.ts';

const RATE = 48000;

function vowel(f1: number, f2: number, f0 = 140, seconds = 0.05, amp = 0.25): Float32Array {
  const n = Math.round(RATE * seconds);
  const out = new Float32Array(n);
  const formants = [[f1, 80], [f2, 110], [2800, 160]];
  for (let h = 1; h * f0 < 5000; h++) {
    const f = h * f0;
    let gain = 0;
    for (const [fc, bw] of formants) gain += 1 / (1 + ((f - fc) / (bw / 2)) ** 2);
    gain *= 1 / Math.sqrt(h);
    for (let i = 0; i < n; i++) out[i] += gain * Math.sin((2 * Math.PI * f * i) / RATE);
  }
  let peak = 0;
  for (const v of out) peak = Math.max(peak, Math.abs(v));
  return out.map((v) => (v / peak) * amp);
}

function hiss(seconds = 0.05, amp = 0.2): Float32Array {
  const n = Math.round(RATE * seconds);
  const out = new Float32Array(n);
  let seed = 7, prev = 0;
  for (let i = 0; i < n; i++) {
    seed = (seed * 16807) % 2147483647;
    const white = seed / 2147483647 - 0.5;
    out[i] = (white - prev) * amp * 2;
    prev = white;
  }
  return out;
}

const frame = (samples: Float32Array) => analyzeSpeech(samples.subarray(0, 2048), RATE);

describe('reading the mouth from audio', () => {
  const aa = frame(vowel(730, 1090));
  const ee = frame(vowel(270, 2290));
  const oo = frame(vowel(300, 870));
  const eh = frame(vowel(530, 1840));

  it('finds the formants of each vowel', () => {
    for (const [got, f1, f2] of [[aa, 730, 1090], [ee, 270, 2290], [oo, 300, 870], [eh, 530, 1840]] as const) {
      expect(Math.abs(got.f1 - f1)).toBeLessThan(120);
      expect(Math.abs(got.f2 - f2)).toBeLessThan(250);
    }
  });

  it('opens for "aa", spreads for "ee", rounds for "oo"', () => {
    expect(aa.mouth!.open).toBeGreaterThan(ee.mouth!.open + 0.3);
    expect(aa.mouth!.open).toBeGreaterThan(oo.mouth!.open + 0.2);
    expect(ee.mouth!.width).toBeGreaterThan(1.1);
    expect(oo.mouth!.width).toBeLessThan(0.75);
    expect(eh.mouth!.width).toBeGreaterThan(oo.mouth!.width + 0.3);
    expect(eh.mouth!.open).toBeGreaterThan(ee.mouth!.open);
  });

  it('brings the teeth together on a hiss, and rests on silence', () => {
    const s = frame(hiss());
    expect(s.mouth!.teeth).toBeGreaterThan(0.8);
    expect(s.mouth!.open).toBeLessThan(0.2);
    expect(frame(new Float32Array(2048)).mouth).toBeUndefined();
  });

  it('opens the jaw more for a louder voice', () => {
    const soft = frame(vowel(730, 1090, 140, 0.05, 0.08));
    expect(aa.mouth!.open).toBeGreaterThan(soft.mouth!.open);
  });
});

describe('mouth motion', () => {
  const at60 = 1 / 60;
  it('eases toward a shape instead of snapping', () => {
    const m = createMouthMotion();
    const first = m.step(mouthFromViseme('aa'), at60)!;
    expect(first.open).toBeGreaterThan(0.2);
    expect(first.open).toBeLessThan(0.9);
    let p = first;
    for (let i = 0; i < 12; i++) p = m.step(mouthFromViseme('aa'), at60)!;
    expect(p.open).toBeGreaterThan(0.9);
  });

  it('shuts quickly for m, b and p, and holds the seal briefly', () => {
    const m = createMouthMotion();
    for (let i = 0; i < 10; i++) m.step(mouthFromViseme('aa'), at60);
    const shut = [m.step(mouthFromViseme('PP'), at60)!, m.step(mouthFromViseme('PP'), at60)!];
    expect(shut[1].open).toBeLessThan(0.35);
    const held = m.step(mouthFromViseme('aa'), at60)!;
    expect(held.open).toBeLessThan(shut[1].open);
  });

  it('does not clap shut between fast syllables', () => {
    const m = createMouthMotion();
    let low = 1;
    for (let i = 0; i < 40; i++) {
      const p = m.step(i % 6 < 3 ? mouthFromViseme('aa') : { open: 0.1, width: 1, teeth: 0, tongue: 0, weight: 1 }, at60)!;
      if (i > 10) low = Math.min(low, p.open);
    }
    expect(low).toBeGreaterThan(0.15);
  });

  it('hands the mouth back to the face after speech ends', () => {
    const m = createMouthMotion();
    for (let i = 0; i < 10; i++) m.step(mouthFromViseme('aa'), at60);
    let p = m.step(undefined, at60);
    for (let i = 0; i < 120 && p; i++) p = m.step(undefined, at60);
    expect(p).toBeUndefined();
    expect(m.moving).toBe(false);
  });

  it('scales the jaw with loudness when given a viseme', () => {
    expect(mouthFromViseme('aa', 0.05).open).toBeLessThan(mouthFromViseme('aa', 0.9).open);
    expect(mouthFromViseme('PP').seal).toBe(true);
  });
});

describe('reading pitch', () => {
  it('finds the voice pitch for low and high voices', () => {
    for (const f0 of [110, 140, 210]) {
      const got = analyzeSpeech(vowel(530, 1840, f0).subarray(0, 2048), RATE).pitch;
      expect(Math.abs(got - f0) / f0).toBeLessThan(0.08);
    }
    expect(analyzeSpeech(hiss().subarray(0, 2048), RATE).pitch).toBe(0);
  });
});

describe('talking gestures', () => {
  const at60 = 1 / 60;
  it('nods on a stressed word, then settles', () => {
    const g = createTalkGestures();
    for (let i = 0; i < 30; i++) g.step({ level: 0.15, pitch: 140, talking: true }, at60);
    let deepest = 0;
    for (let i = 0; i < 20; i++) deepest = Math.max(deepest, g.step({ level: 0.8, pitch: 140, talking: true }, at60)!.nod);
    expect(deepest).toBeGreaterThan(0.1);
    let last = g.step({ level: 0, talking: false }, at60);
    for (let i = 0; i < 240 && last; i++) last = g.step({ level: 0, talking: false }, at60);
    expect(last).toBeUndefined();
  });

  it('raises the brows when the voice rises', () => {
    const g = createTalkGestures();
    let flat = 0;
    for (let i = 0; i < 90; i++) flat = g.step({ level: 0.3, pitch: 140, talking: true }, at60)!.brow;
    let raised = 0;
    for (let i = 0; i < 20; i++) raised = g.step({ level: 0.3, pitch: 185, talking: true }, at60)!.brow;
    expect(raised).toBeGreaterThan(flat + 0.3);
  });

  it('blinks at a pause after speech', () => {
    const g = createTalkGestures();
    for (let i = 0; i < 60; i++) g.step({ level: 0.3, pitch: 140, talking: true }, at60);
    let blink = 0;
    for (let i = 0; i < 30; i++) blink = Math.max(blink, g.step({ level: 0, talking: true }, at60)?.blink ?? 0);
    expect(blink).toBeGreaterThan(0.9);
  });
});

describe('timing adapters', () => {
  it('reads HeadTTS visemes in milliseconds, mapping its vowel names', () => {
    const cues = visemesFromHeadTTS({ visemes: ['TH', 'I', 'SS', 'O', 'U', 'PP'], vtimes: [440, 472, 562, 600, 650, 700], vdurations: [32, 90, 38, 50, 50, 70] });
    expect(cues.map((c) => c.shape)).toEqual(['TH', 'ih', 'SS', 'oh', 'ou', 'PP']);
    expect(cues[0].start).toBeCloseTo(0.44);
    expect(cues[5].end).toBeCloseTo(0.77);
  });

  it('gives vowels more time than consonants when timing from text', () => {
    const cues = visemesFromText('map', 0, 1);
    const length = (shape: string) => cues.filter((c) => c.shape === shape).reduce((n, c) => n + c.end - c.start, 0);
    const closures = cues.filter((c) => c.shape === 'PP').length;
    expect(length('aa')).toBeGreaterThan((length('PP') / closures) * 1.5);
  });
});
