import { useCallback, useEffect, useRef, useState } from "react";

export function usePrefersReducedMotion(): boolean {
  const query = "(prefers-reduced-motion: reduce)";
  const [reduced, setReduced] = useState(() => typeof matchMedia !== "undefined" && matchMedia(query).matches);
  useEffect(() => {
    const mql = matchMedia(query);
    const onChange = () => setReduced(mql.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

/** useState mirrored to localStorage. `revive` may reject stored data by returning undefined. */
/**
 * The project was called Kinfigure before Amsal: carry its saved settings over once, so returning
 * visitors keep their finish and code target. Runs before the first read.
 */
export function migrateStoredSettings() {
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const old = localStorage.key(i);
      if (!old?.startsWith('kinfigure:')) continue;
      const key = `amsal:${old.slice('kinfigure:'.length)}`;
      if (localStorage.getItem(key) === null) localStorage.setItem(key, localStorage.getItem(old)!);
      localStorage.removeItem(old);
    }
  } catch {
    // Storage may be disabled; there's nothing to carry over then.
  }
}

export function useStoredState<T>(key: string, initial: T, revive?: (raw: unknown) => T | undefined) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return initial;
      const parsed: unknown = JSON.parse(raw);
      const revived = revive ? revive(parsed) : (parsed as T);
      return revived === undefined ? initial : revived;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage may be full or disabled; the studio still works for this session.
    }
  }, [key, value]);
  return [value, setValue] as const;
}

/** Returns a flash flag that turns on for a moment after `trigger()`. */
export function useFlash(ms = 1600) {
  const [on, setOn] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const trigger = useCallback(() => {
    setOn(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setOn(false), ms);
  }, [ms]);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return [on, trigger] as const;
}
