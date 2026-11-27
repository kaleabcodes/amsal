import { mix, parseHex, oklch, toOklch, toHex, type Rgb } from './color.ts';
import { noise } from './motion.ts';

const DEFAULT_COLOR = '#ff6a1a';
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const RAMP_LIGHT = 0.09;
const RAMP_HUE = 14;
// Six steps wide: room for five besides the body's own, wherever it starts. Past it shades wash
// out toward white or sink toward black.
const RAMP_RANGE = [0.36, 0.9] as const;
const WARM = 100;
const palettes = new Map<string, Rgb[][]>();
/**
 * How far a ribbon's colour runs from its tail (its shade) to its head: further from the body's
 * lightness by GRADIENT_LIGHT, turning GRADIENT_HUE degrees with it (warmer as it lightens,
 * cooler as it darkens). GRADIENT_STOPS colours along the way.
 */
const GRADIENT_LIGHT = 0.13;
const GRADIENT_HUE = 25;
const GRADIENT_STOPS = 5;
/** Below this chroma a body counts as white, gray or black, and its ribbons are grays with this much tint. */
const NEUTRAL = 0.04;
const NEUTRAL_TINT = 0.025;
/**
 * Which shades (by their order along the ramp: +1, -1, +2, -2, +3 on most bodies) each band's lanes
 * take, a working avatar's band first. A celebration's two bands lean to the lighter shades, so the
 * cage stays bright against a dark page.
 */
const BAND_SHADES = [[0, 1, 2], [2, 0, 3], [1, 2, 0]] as const;

/** Turn hue `h` by up to `by` degrees toward hue `to`, never past it. */
function turnToward(h: number, to: number, by: number): number {
  const d = ((to - h + 540) % 360) - 180;
  return (h + Math.sign(d) * Math.min(Math.abs(d), by) + 360) % 360;
}

/**
 * The colors of the ribbons on a body this color, one per band and lane (see BAND_SHADES): five
 * steps along its own ramp (see RAMP_LIGHT), at least as vivid as the body. A white, gray or
 * black body gets grays: lighter or darker than it, with just a hint of a hue its seed picks.
 * A piece behind the body is a shade deeper than one in front of it.
 */
/** The colour `t` (0..1) of the way along a colour run, in sRGB between its stops. */
/** @internal A colour part way along a ribbon's run (also used by person/render.ts). */
export function runAt(run: Rgb[], t: number): string {
  const x = clamp(t, 0, 1) * (run.length - 1), n = Math.min(Math.floor(x), run.length - 2);
  return toHex(mix(run[n], run[n + 1], x - n));
}

/** @internal Each ribbon's colour run for a body colour (also used by person/render.ts). */
export function ribbonPalette(color: string | undefined, seed: number): Rgb[][] {
  const key = `${color}|${seed}`;
  let palette = palettes.get(key);
  if (palette) return palette;
  const [light, chroma, hue] = toOklch(parseHex(color) ?? (parseHex(DEFAULT_COLOR) as Rgb));
  // A seed's hue skips the yellows (80 to 130), whose darker steps turn olive.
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
    // Tail to head, away from the body's lightness: lighter and warmer, or darker and cooler.
    const away = step > 0 ? 1 : -1;
    const run = Array.from({ length: GRADIENT_STOPS }, (_, n) => {
      const t = n / (GRADIENT_STOPS - 1);
      const hue = turnToward(h, away > 0 ? WARM : WARM + 180, GRADIENT_HUE * t);
      return oklch(clamp(l + away * GRADIENT_LIGHT * t, 0.26, 0.9), c, hue);
    });
    return { step, run };
  });
  // Each band takes three of the shades, lightest on the inside lane to darkest on the outside.
  palette = BAND_SHADES.flatMap((pick) => pick.map((n) => shades[n]).sort((x, y) => y.step - x.step).map(({ run }) => run));
  if (palettes.size >= 64) palettes.clear();
  palettes.set(key, palette);
  return palette;
}
