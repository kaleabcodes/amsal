export const VISEMES = ['sil', 'PP', 'FF', 'TH', 'DD', 'kk', 'CH', 'SS', 'nn', 'RR', 'aa', 'E', 'ih', 'oh', 'ou'] as const;
export type StandardViseme = (typeof VISEMES)[number];
export type Viseme = StandardViseme | 'closed' | 'wide' | 'round' | 'open';

export interface VisemeCue {
  start: number;
  end: number;
  shape: Viseme;
}

export interface VisemeShape {
  open: number;
  width: number;
  teeth?: boolean;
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

const AZURE: readonly StandardViseme[] = [
  'sil',
  'aa',
  'aa',
  'oh',
  'E',
  'RR',
  'ih',
  'ou',
  'oh',
  'aa',
  'oh',
  'aa',
  'kk',
  'RR',
  'nn',
  'SS',
  'CH',
  'TH',
  'FF',
  'DD',
  'kk',
  'PP',
];

export function visemesFromAzure(events: readonly { audioOffset: number; visemeId: number }[], tail = 0.12): VisemeCue[] {
  const sorted = events.filter((e) => Number.isFinite(e.audioOffset) && Number.isFinite(e.visemeId)).sort((a, b) => a.audioOffset - b.audioOffset);
  return toCues(sorted.map((e) => ({ at: e.audioOffset / 1e7, shape: AZURE[e.visemeId] ?? 'sil' })), tail);
}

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

function wordVisemes(word: string): StandardViseme[] {
  const w = word.toLowerCase().normalize('NFD').replace(/[^a-z]/g, '');
  const out: StandardViseme[] = [];
  for (let i = 0; i < w.length; i++) {
    const pair = DIGRAPHS[w.slice(i, i + 2)];
    const shape = pair ?? LETTERS[w[i]];
    if (pair) i++;
    if (!shape || (w[i] === 'e' && i === w.length - 1 && out.length > 0)) continue;
    if (out[out.length - 1] !== shape) out.push(shape);
  }
  return out;
}

const VOWELS = new Set<Viseme>(['aa', 'E', 'ih', 'oh', 'ou']);
const weightOf = (shape: Viseme) => (VOWELS.has(shape) ? 1.7 : shape === 'PP' ? 0.8 : shape === 'sil' ? 0.5 : 1);

export function visemesFromText(text: string, start: number, end: number): VisemeCue[] {
  const words = text.split(/\s+/).map(wordVisemes).filter((w) => w.length);
  if (!words.length || !(end > start)) return [];
  const sequence: Viseme[] = [];
  words.forEach((word, i) => {
    sequence.push(...word);
    if (i < words.length - 1) sequence.push('sil');
  });
  const total = sequence.reduce((n, shape) => n + weightOf(shape), 0);
  const unit = (end - start) / total;
  const marks: { at: number; shape: Viseme }[] = [];
  let at = start;
  for (const shape of sequence) {
    marks.push({ at, shape });
    at += weightOf(shape) * unit;
  }
  return toCues(marks, 0, end);
}

const OCULUS: Record<string, StandardViseme> = { I: 'ih', O: 'oh', U: 'ou' };

export function visemesFromHeadTTS(data: { visemes: readonly string[]; vtimes: readonly number[]; vdurations: readonly number[] }, offset = 0): VisemeCue[] {
  const cues: VisemeCue[] = [];
  data.visemes.forEach((id, i) => {
    const shape = OCULUS[id] ?? ((VISEMES as readonly string[]).includes(id) ? (id as StandardViseme) : undefined);
    const start = data.vtimes[i] / 1000 + offset;
    const end = start + data.vdurations[i] / 1000;
    if (!shape || !Number.isFinite(start) || !(end > start)) return;
    const last = cues[cues.length - 1];
    if (last && last.shape === shape && Math.abs(last.end - start) < 0.005) last.end = end;
    else cues.push({ start, end, shape });
  });
  return cues.sort((x, y) => x.start - y.start);
}

export function visemesFromWords(words: readonly { word: string; start: number; end: number }[]): VisemeCue[] {
  return words.flatMap((w) => visemesFromText(w.word, w.start, w.end));
}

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

function toCues(marks: readonly { at: number; shape: Viseme }[], tail: number, end?: number): VisemeCue[] {
  const cues: VisemeCue[] = [];
  marks.forEach((m, i) => {
    const stop = i + 1 < marks.length ? marks[i + 1].at : end ?? m.at + tail;
    if (stop > m.at && cues[cues.length - 1]?.shape !== m.shape) cues.push({ start: m.at, end: stop, shape: m.shape });
    else if (stop > m.at) cues[cues.length - 1].end = stop;
  });
  return cues;
}
