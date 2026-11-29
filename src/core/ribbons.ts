import { mix, parseHex, oklch, toOklch, toHex, type Rgb } from './color.ts';
import { noise } from './motion.ts';

const DEFAULT_COLOR = '#ff6a1a';
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const RAMP_LIGHT = 0.09;
const RAMP_HUE = 14;
const RAMP_RANGE = [0.36, 0.9] as const;
const WARM = 100;
const palettes = new Map<string, Rgb[][]>();
const GRADIENT_LIGHT = 0.13;
const GRADIENT_HUE = 25;
const GRADIENT_STOPS = 5;
const NEUTRAL = 0.04;
const NEUTRAL_TINT = 0.025;
const BAND_SHADES = [[0, 1, 2], [2, 0, 3], [1, 2, 0]] as const;

function turnToward(h: number, to: number, by: number): number {
  const d = ((to - h + 540) % 360) - 180;
  return (h + Math.sign(d) * Math.min(Math.abs(d), by) + 360) % 360;
}

export function runAt(run: Rgb[], t: number): string {
  const x = clamp(t, 0, 1) * (run.length - 1), n = Math.min(Math.floor(x), run.length - 2);
  return toHex(mix(run[n], run[n + 1], x - n));
}

export function ribbonPalette(color: string | undefined, seed: number): Rgb[][] {
  const key = `${color}|${seed}`;
  let palette = palettes.get(key);
  if (palette) return palette;
  const [light, chroma, hue] = toOklch(parseHex(color) ?? (parseHex(DEFAULT_COLOR) as Rgb));
  const neutral = chroma < NEUTRAL;
  const base = neutral ? (130 + noise(seed, 500) * 310) % 360 : hue;
  const c = neutral ? NEUTRAL_TINT : Math.max(chroma, 0.17);
  const from = Math.min(RAMP_RANGE[1], Math.max(RAMP_RANGE[0], light));
  const steps: number[] = [];
  for (let k = 1; steps.length < 5 && k < 10; k++) {
    for (const step of [k, -k]) {
      const l = from + step * RAMP_LIGHT;
      if (steps.length < 5 && l >= RAMP_RANGE[0] - 1e-9 && l <= RAMP_RANGE[1] + 1e-9) steps.push(step);
    }
  }
  while (steps.length < 5) steps.push(steps[steps.length - 1] ?? 1);
  const shades = steps.map((step) => {
    const l = from + step * RAMP_LIGHT;
    const h = turnToward(base, step > 0 ? WARM : WARM + 180, RAMP_HUE * Math.abs(step));
    const away = step > 0 ? 1 : -1;
    const run = Array.from({ length: GRADIENT_STOPS }, (_, n) => {
      const t = n / (GRADIENT_STOPS - 1);
      const hue = turnToward(h, away > 0 ? WARM : WARM + 180, GRADIENT_HUE * t);
      return oklch(clamp(l + away * GRADIENT_LIGHT * t, 0.26, 0.9), c, hue);
    });
    return { step, run };
  });
  palette = BAND_SHADES.flatMap((pick) => pick.map((n) => shades[n]).sort((x, y) => y.step - x.step).map(({ run }) => run));
  if (palettes.size >= 64) palettes.clear();
  palettes.set(key, palette);
  return palette;
}
