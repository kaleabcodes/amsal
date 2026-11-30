import { useSyncExternalStore } from 'react';

export const DEFAULT_ASSISTANT = 'selam';

let current = DEFAULT_ASSISTANT;
const listeners = new Set<() => void>();

export function pickAssistant(id: string) {
  if (id === current) return;
  current = id;
  listeners.forEach((l) => l());
}

export function useAssistantPick(): string {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
    () => DEFAULT_ASSISTANT,
  );
}

const DEEP = new Set(['tesfaye', 'haile', 'bekele', 'gus', 'otto', 'abebe', 'marcus', 'tariq', 'tadesse']);
const LOW = new Set(['dawit', 'biniam', 'fikru', 'abdi', 'nahom', 'yonas', 'amanuel', 'leo', 'finn', 'theo', 'rex', 'noah', 'jax', 'kofi', 'dev', 'sam', 'kai']);
const WARM = new Set(['almaz', 'hirut', 'ada', 'tigist']);

export function voiceFor(id: string): string {
  if (DEEP.has(id)) return 'Charon';
  if (LOW.has(id)) return 'Puck';
  if (WARM.has(id)) return 'Sulafat';
  return 'Kore';
}
