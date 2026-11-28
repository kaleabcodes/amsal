export type Viseme = 'closed' | 'wide' | 'round' | 'open';
export interface VisemeCue {
  /** Inclusive start and exclusive end, in seconds on the audio playback clock. */
  start: number;
  end: number;
  shape: Viseme;
}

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
