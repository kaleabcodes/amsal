import { useSyncExternalStore } from 'react';

export const DEFAULT_ASSISTANT = 'hirut';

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

export { voiceFor } from './voices';
