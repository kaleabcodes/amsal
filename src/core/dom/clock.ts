export interface Pointer {
  x: number;
  y: number;
}

export interface FrameSubscriber {
  measure?: () => void;
  draw: (time: number, pointer: Pointer | null) => boolean | number;
}

const subscribers = new Set<FrameSubscriber>();
const mayPark = new WeakMap<FrameSubscriber, () => boolean>();
const parked = new Set<FrameSubscriber>();
const ready: FrameSubscriber[] = [];
let frame = 0;
let visibilityBound = false;
const due = new WeakMap<FrameSubscriber, number>();
const DUE_TOLERANCE = 0.0015;
let pointer: Pointer | null = null;
const startedAt = typeof performance !== 'undefined' ? performance.now() : 0;
let lastTickNow = 0;
let highRefresh = false;

function isHidden(): boolean {
  return typeof document !== 'undefined' && document.hidden === true;
}

function onVisibilityChange() {
  if (isHidden()) {
    if (frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
    lastTickNow = 0;
  } else {
    requestFrame();
  }
}

function tick(now: number) {
  frame = 0;
  if (isHidden()) return;
  if (lastTickNow > 0) {
    const dt = now - lastTickNow;
    if (dt > 1 && dt < 100) highRefresh = dt < 9.5;
  }
  lastTickNow = now;
  const time = (now - startedAt) / 1000;
  let busy = false;
  ready.length = 0;
  for (const s of subscribers) {
    const at = due.get(s);
    if (at !== undefined && at - time > DUE_TOLERANCE) busy = true;
    else ready.push(s);
  }
  for (let i = 0; i < ready.length; i++) {
    const s = ready[i];
    if (subscribers.has(s)) s.measure?.();
  }
  for (let i = 0; i < ready.length; i++) {
    const s = ready[i];
    if (!subscribers.has(s)) continue;
    const prevDue = due.get(s);
    const next = s.draw(time, pointer);
    if (typeof next === 'number') {
      const carried = prevDue !== undefined ? prevDue + next : time + next;
      due.set(s, carried > time + DUE_TOLERANCE ? carried : time + next);
    } else {
      due.delete(s);
      if (next === false && !frame && mayPark.get(s)?.() && subscribers.delete(s)) parked.add(s);
    }
    busy = next !== false || busy;
  }
  ready.length = 0;
  if (busy) wake();
  else lastTickNow = 0;
}

function wake() {
  if (!frame && subscribers.size > 0 && !isHidden() && typeof requestAnimationFrame !== 'undefined') frame = requestAnimationFrame(tick);
}

export function subscribeFrames(subscriber: FrameSubscriber): () => void {
  if (!visibilityBound && typeof document !== 'undefined') {
    visibilityBound = true;
    document.addEventListener('visibilitychange', onVisibilityChange);
    if (typeof window !== 'undefined') {
      let dpr = window.devicePixelRatio;
      window.addEventListener('resize', () => {
        if (dpr === window.devicePixelRatio) return;
        dpr = window.devicePixelRatio;
        if (parked.size) requestFrame();
      });
    }
  }
  subscribers.add(subscriber);
  wake();
  return () => {
    subscribers.delete(subscriber);
    parked.delete(subscriber);
    if (subscribers.size === 0) {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
    }
  };
}

export function subscribeMountFrames(subscriber: FrameSubscriber, canPark: () => boolean) {
  mayPark.set(subscriber, canPark);
  const unsubscribe = subscribeFrames(subscriber);
  return {
    request() {
      if (parked.delete(subscriber)) subscribers.add(subscriber);
      wake();
    },
    unsubscribe,
  };
}

export function setPointer(next: Pointer | null) {
  pointer = next;
  wake();
}

export function isHighRefresh(): boolean {
  return highRefresh;
}

export function currentPointer(): Pointer | null {
  return pointer;
}

export function requestFrame() {
  for (const s of parked) subscribers.add(s);
  parked.clear();
  wake();
}
