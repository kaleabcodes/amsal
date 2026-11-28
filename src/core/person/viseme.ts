/**
 * Visemes: the mouth shapes of speech. The set is the 15 used by Meta's lip sync and many
 * text-to-speech services, so cues from them map straight on:
 *
 *   sil silence · PP p b m · FF f v · TH th · DD t d · kk k g · CH ch j sh · SS s z · nn n l
 *   RR r · aa a · E e · ih i · oh o · ou oo w
 *
 * The four older names still work: `closed` (as PP), `wide` (E), `round` (ou) and `open` (aa).
 * Turn speech data into timed cues with the adapters below, then show the cue for the moment the
 * audio has reached: `viseme={() => visemeAt(cues, voice.time())}`.
 */

export const VISEMES = ['sil', 'PP', 'FF', 'TH', 'DD', 'kk', 'CH', 'SS', 'nn', 'RR', 'aa', 'E', 'ih', 'oh', 'ou'] as const;
export type StandardViseme = (typeof VISEMES)[number];
/** A mouth shape: one of the 15 standard visemes, or an older name (closed, wide, round, open). */
export type Viseme = StandardViseme | 'closed' | 'wide' | 'round' | 'open';

export interface VisemeCue {
  /** Inclusive start and exclusive end, in seconds on the audio playback clock. */
  start: number;
  end: number;
  shape: Viseme;
}

/** How a viseme shapes the mouth. */
export interface VisemeShape {
  /** How far the mouth opens, 0..1. */
  open: number;
  /** Width against the resting mouth: under 1 rounds the lips, over 1 spreads them. */
  width: number;
  /** Upper teeth showing even when the mouth is barely open (f, s, th). */
  teeth?: boolean;
  /** The tongue raised to the teeth (th, l, n, t). */
  tongue?: boolean;
}

export const VISEME_SHAPES: Record<Viseme, VisemeShape> = {
  sil: { open: 0, width: 1 },
  PP: { open: 0, width: .92 },
  FF: { open: .14, width: 1.02, teeth: true },
  TH: { open: .24, width: 1, teeth: true, tongue: true },
  DD: { open: .3, width: 1.02, teeth: true, tongue: true },
  kk: { open: .4, width: 1 },
  CH: { open: .32, width: .74, teeth: true },
  SS: { open: .12, width: 1.12, teeth: true },
  nn: { open: .22, width: 1, tongue: true },
  RR: { open: .3, width: .78 },
  aa: { open: .98, width: 1.04 },
  E: { open: .48, width: 1.18 },
  ih: { open: .34, width: 1.1 },
  oh: { open: .72, width: .66 },
  ou: { open: .48, width: .5 },
  closed: { open: 0, width: .92 },
  wide: { open: .35, width: 1.19 },
  round: { open: .72, width: .55 },
  open: { open: .98, width: 1 },
};

/** Cues are ordered by start and non-overlapping. Gaps return to amplitude-driven speech. */
export function visemeAt(cues: readonly VisemeCue[], seconds: number): Viseme | undefined {
  if (!Number.isFinite(seconds)) return;
  let low = 0;
  let high = cues.length;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (cues[middle].start <= seconds) low = middle + 1;
    else high = middle;
  }
  const cue = cues[low - 1];
  return cue && seconds < cue.end ? cue.shape : undefined;
}

/* ------------------------------------------------------------------ Azure */

/**
 * Azure Speech's 22 viseme ids (0 silence … 21 p b m) as the standard set. The table follows
 * Azure's documented phoneme groups for each id.
 */
const AZURE: readonly StandardViseme[] = [
  'sil', // 0 silence
  'aa', // 1 æ ə ʌ
  'aa', // 2 ɑ
  'oh', // 3 ɔ
  'E', // 4 ɛ ʊ
  'RR', // 5 ɝ
  'ih', // 6 j i ɪ
  'ou', // 7 w u
  'oh', // 8 o
  'aa', // 9 aʊ
  'oh', // 10 ɔɪ
  'aa', // 11 aɪ
  'kk', // 12 h
  'RR', // 13 ɹ
  'nn', // 14 l
  'SS', // 15 s z
  'CH', // 16 ʃ tʃ dʒ ʒ
  'TH', // 17 ð
  'FF', // 18 f v
  'DD', // 19 d t n θ
  'kk', // 20 k g ŋ
  'PP', // 21 p b m
];

/**
 * Cues from Azure Speech's `visemeReceived` events. `audioOffset` is in 100-nanosecond ticks, as
 * the SDK gives it; each viseme lasts until the next one starts.
 */
export function visemesFromAzure(events: readonly { audioOffset: number; visemeId: number }[], tail = 0.12): VisemeCue[] {
  const sorted = events.filter((e) => Number.isFinite(e.audioOffset) && Number.isFinite(e.visemeId)).sort((a, b) => a.audioOffset - b.audioOffset);
  return toCues(sorted.map((e) => ({ at: e.audioOffset / 1e7, shape: AZURE[e.visemeId] ?? 'sil' })), tail);
}

/* ------------------------------------------------------------------ text */

/** Letter groups first (two-letter sounds), then single letters, as English spelling sounds. */
const DIGRAPHS: Record<string, StandardViseme> = {
  th: 'TH', sh: 'CH', ch: 'CH', ph: 'FF', ng: 'kk', ck: 'kk', qu: 'kk', wh: 'ou',
  oo: 'ou', ou: 'ou', ow: 'oh', oa: 'oh', ee: 'E', ea: 'E', ai: 'E', ay: 'E', oi: 'oh', au: 'aa', aw: 'aa',
};
const LETTERS: Record<string, StandardViseme> = {
  a: 'aa', e: 'E', i: 'ih', o: 'oh', u: 'ou', y: 'ih',
  b: 'PP', m: 'PP', p: 'PP', f: 'FF', v: 'FF',
  t: 'DD', d: 'DD', k: 'kk', g: 'kk', c: 'kk', q: 'kk', x: 'kk', h: 'kk',
  j: 'CH', s: 'SS', z: 'SS', n: 'nn', l: 'nn', r: 'RR', w: 'ou',
};

/** The visemes a written word makes, one per sound. Letters outside a–z make none. */
function wordVisemes(word: string): StandardViseme[] {
  const w = word.toLowerCase().normalize('NFD').replace(/[^a-z]/g, '');
  const out: StandardViseme[] = [];
  for (let i = 0; i < w.length; i++) {
    const pair = DIGRAPHS[w.slice(i, i + 2)];
    const shape = pair ?? LETTERS[w[i]];
    if (pair) i++;
    // A silent final e, and a letter repeating the shape just made, add nothing.
    if (!shape || (w[i] === 'e' && i === w.length - 1 && out.length > 0)) continue;
    if (out[out.length - 1] !== shape) out.push(shape);
  }
  return out;
}

/**
 * Cues estimated from text spoken between `start` and `end` seconds: for a voice that gives
 * timing but no visemes. Each word gets time for its letters, with a short rest between words.
 */
export function visemesFromText(text: string, start: number, end: number): VisemeCue[] {
  const words = text.split(/\s+/).map(wordVisemes).filter((w) => w.length);
  const total = words.reduce((n, w) => n + w.length + 1, 0);
  if (!total || !(end > start)) return [];
  const step = (end - start) / total;
  const marks: { at: number; shape: Viseme }[] = [];
  let at = start;
  for (const word of words) {
    for (const shape of word) {
      marks.push({ at, shape });
      at += step;
    }
    marks.push({ at, shape: 'sil' });
    at += step;
  }
  return toCues(marks, 0, end);
}

/** Cues from word timings (seconds), as many speech services return them. */
export function visemesFromWords(words: readonly { word: string; start: number; end: number }[]): VisemeCue[] {
  return words.flatMap((w) => visemesFromText(w.word, w.start, w.end));
}

/**
 * Cues from character timings, such as ElevenLabs' `alignment` (characters with start and end
 * seconds each). Characters are joined back into words, so spelling is read as sounds.
 */
export function visemesFromCharacters(alignment: {
  characters: readonly string[];
  character_start_times_seconds: readonly number[];
  character_end_times_seconds: readonly number[];
}): VisemeCue[] {
  const { characters: chars, character_start_times_seconds: starts, character_end_times_seconds: ends } = alignment;
  const words: { word: string; start: number; end: number }[] = [];
  let current: { word: string; start: number; end: number } | null = null;
  chars.forEach((ch, i) => {
    if (/\s/.test(ch)) {
      current = null;
      return;
    }
    if (!current) words.push((current = { word: '', start: starts[i], end: ends[i] }));
    current.word += ch;
    current.end = ends[i];
  });
  return visemesFromWords(words.filter((w) => Number.isFinite(w.start) && Number.isFinite(w.end)));
}

/** Marks (a shape starting at a time) into cues that run until the next mark. */
function toCues(marks: readonly { at: number; shape: Viseme }[], tail: number, end?: number): VisemeCue[] {
  const cues: VisemeCue[] = [];
  marks.forEach((m, i) => {
    const stop = i + 1 < marks.length ? marks[i + 1].at : end ?? m.at + tail;
    if (stop > m.at && cues[cues.length - 1]?.shape !== m.shape) cues.push({ start: m.at, end: stop, shape: m.shape });
    else if (stop > m.at) cues[cues.length - 1].end = stop;
  });
  return cues;
}
