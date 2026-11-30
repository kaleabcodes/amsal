import { VISEME_SHAPES, type Viseme } from './person/viseme.ts';

export interface MouthPose {
  open: number;
  width: number;
  teeth: number;
  tongue: number;
  weight?: number;
  seal?: boolean;
}

const clamp = (v: number, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

const SEALED = new Set<Viseme>(['PP', 'closed']);

export function mouthFromViseme(viseme: Viseme, level?: number): MouthPose {
  const shape = VISEME_SHAPES[viseme];
  const jaw = level === undefined ? 1 : 0.6 + 0.4 * smoothstep(0.02, 0.45, level);
  return {
    open: shape.open * jaw,
    width: shape.width,
    teeth: shape.teeth ? 1 : 0,
    tongue: shape.tongue ? 1 : 0,
    weight: 1,
    seal: SEALED.has(viseme),
  };
}

function fft(re: Float64Array, im: Float64Array) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const angle = (-2 * Math.PI) / len;
    const wr = Math.cos(angle), wi = Math.sin(angle);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const a = i + k, b = a + len / 2;
        const xr = re[b] * cr - im[b] * ci;
        const xi = re[b] * ci + im[b] * cr;
        re[b] = re[a] - xr;
        im[b] = im[a] - xi;
        re[a] += xr;
        im[a] += xi;
        const nr = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = nr;
      }
    }
  }
}

export interface SpeechFrame {
  level: number;
  mouth: MouthPose | undefined;
  f1: number;
  f2: number;
  hiss: number;
}

const scratch = new Map<number, { re: Float64Array; im: Float64Array; win: Float64Array }>();

function workspace(n: number) {
  let w = scratch.get(n);
  if (!w) {
    const win = new Float64Array(n);
    for (let i = 0; i < n; i++) win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1));
    w = { re: new Float64Array(n), im: new Float64Array(n), win };
    scratch.set(n, w);
  }
  return w;
}

function lpcEnvelope(samples: ArrayLike<number>, offset: number, n: number, sampleRate: number, order = 12, step = 10, top = 3400): { env: Float64Array; hz: number } {
  const factor = Math.max(1, Math.round(sampleRate / 12000));
  const rate = sampleRate / factor;
  const m = Math.floor(n / factor);
  const x = new Float64Array(m);
  for (let i = 0; i < m; i++) {
    let s = 0;
    for (let j = 0; j < factor; j++) s += samples[offset + i * factor + j] ?? 0;
    x[i] = s / factor;
  }
  for (let i = m - 1; i > 0; i--) x[i] -= 0.97 * x[i - 1];
  for (let i = 0; i < m; i++) x[i] *= 0.54 - 0.46 * Math.cos((2 * Math.PI * i) / (m - 1));
  const r = new Float64Array(order + 1);
  for (let k = 0; k <= order; k++) {
    let s = 0;
    for (let i = k; i < m; i++) s += x[i] * x[i - k];
    r[k] = s;
  }
  r[0] *= 1.0001;
  const a = new Float64Array(order + 1);
  a[0] = 1;
  let err = r[0] || 1e-12;
  for (let i = 1; i <= order; i++) {
    let acc = r[i];
    for (let j = 1; j < i; j++) acc += a[j] * r[i - j];
    const k = -acc / err;
    const prev = a.slice();
    for (let j = 1; j < i; j++) a[j] = prev[j] + k * prev[i - j];
    a[i] = k;
    err *= 1 - k * k;
    if (err <= 0) break;
  }
  const bins = Math.floor(top / step);
  const env = new Float64Array(bins);
  for (let b = 0; b < bins; b++) {
    const w = (2 * Math.PI * b * step) / rate;
    let re = 0, im = 0;
    for (let k = 0; k <= order; k++) {
      re += a[k] * Math.cos(w * k);
      im -= a[k] * Math.sin(w * k);
    }
    env[b] = -Math.log10(re * re + im * im + 1e-12);
  }
  return { env, hz: step };
}

function peaks(env: Float64Array, hz: number, from: number, to: number): number[] {
  const out: number[] = [];
  const a = Math.max(1, Math.floor(from / hz)), b = Math.min(env.length - 2, Math.ceil(to / hz));
  for (let k = a; k <= b; k++) {
    if (env[k] > env[k - 1] && env[k] >= env[k + 1]) {
      const y0 = env[k - 1], y1 = env[k], y2 = env[k + 1];
      const shift = (y0 - y2) / (2 * (y0 - 2 * y1 + y2) || 1);
      out.push((k + clamp(shift, -0.5, 0.5)) * hz);
    }
  }
  return out;
}

export function analyzeSpeech(samples: ArrayLike<number>, sampleRate: number, gain = 1): SpeechFrame {
  const n = 1 << Math.floor(Math.log2(Math.max(2, samples.length)));
  const { re, im, win } = workspace(n);
  let sum = 0;
  const offset = samples.length - n;
  for (let i = 0; i < n; i++) {
    const v = samples[offset + i] ?? 0;
    sum += v * v;
    re[i] = v * win[i];
    im[i] = 0;
  }
  const rms = Math.sqrt(sum / n);
  const level = clamp((rms - 0.012) * 7 * gain);
  if (level < 0.03) return { level, mouth: undefined, f1: 0, f2: 0, hiss: 0 };

  fft(re, im);
  const hz = sampleRate / n;
  const half = n / 2;
  const power = new Float64Array(half);
  for (let k = 0; k < half; k++) power[k] = re[k] * re[k] + im[k] * im[k];

  let speech = 0, hissPower = 0;
  for (let k = 0; k < half; k++) {
    const f = k * hz;
    if (f >= 150 && f < 3500) speech += power[k];
    else if (f >= 3500 && f < 9000) hissPower += power[k];
  }
  const hiss = hissPower / (speech + hissPower + 1e-12);

  const lpc = lpcEnvelope(samples, offset, n, sampleRate);
  const found = peaks(lpc.env, lpc.hz, 200, 3300);
  const f1 = found.find((f) => f <= 1000) ?? 0;
  const f2 = f1 ? (found.find((f) => f > f1 + 180) ?? 0) : 0;
  const merged = f1 > 600 && (!f2 || f2 > 2450);

  const openness = merged ? 0.25 + 0.4 * smoothstep(650, 950, f1) : f1 ? smoothstep(300, 760, f1) : 0.3;
  const front = merged ? 0 : f2 ? smoothstep(1050, 2150, f2) : 0.5;
  const round = (1 - front) * (1 - openness);
  let open = 0.32 + 0.68 * openness + 0.2 * round;
  let width = 1 + 0.18 * front - 0.5 * round;

  const fricative = smoothstep(0.25, 0.55, hiss);
  open = open + (0.12 - open) * fricative;
  width = width + (1.08 - width) * fricative;

  const jaw = 0.4 + 0.6 * smoothstep(0.03, 0.4, level);
  return {
    level,
    f1,
    f2,
    hiss,
    mouth: { open: clamp(open * jaw), width, teeth: fricative, tongue: 0, weight: 1 },
  };
}

export interface MouthMotion {
  step(target: MouthPose | undefined, dt: number): MouthPose | undefined;
  readonly moving: boolean;
  reset(): void;
}

const ease = (current: number, target: number, dt: number, tau: number) => current + (target - current) * (1 - Math.exp(-dt / tau));

export function createMouthMotion(): MouthMotion {
  let pose: MouthPose | undefined;
  let seal = 0;
  let moving = false;
  return {
    step(target, dt) {
      const step = clamp(dt, 0, 0.1);
      if (target?.seal) seal = 0.05;
      else seal = Math.max(0, seal - step);
      if (!pose) {
        if (!target) {
          moving = false;
          return undefined;
        }
        pose = { open: 0, width: target.width, teeth: 0, tongue: 0, weight: 0 };
      }
      const goal = target ?? { open: 0, width: 1, teeth: 0, tongue: 0, weight: 0 };
      const openGoal = seal > 0 ? 0 : goal.open;
      const tau = openGoal > pose.open ? 0.035 : openGoal < 0.06 ? 0.028 : 0.075;
      pose = {
        open: ease(pose.open, openGoal, step, tau),
        width: ease(pose.width, seal > 0 ? 0.92 : goal.width, step, 0.055),
        teeth: ease(pose.teeth, goal.teeth, step, 0.04),
        tongue: ease(pose.tongue, goal.tongue, step, 0.04),
        weight: ease(pose.weight ?? 0, goal.weight ?? 1, step, target ? 0.06 : 0.16),
      };
      moving = !!target || pose.open > 0.005 || (pose.weight ?? 0) > 0.01;
      if (!target && pose.open < 0.005 && (pose.weight ?? 0) < 0.01) {
        pose = undefined;
        moving = false;
        return undefined;
      }
      return pose;
    },
    get moving() {
      return moving;
    },
    reset() {
      pose = undefined;
      seal = 0;
      moving = false;
    },
  };
}
