import type { Viseme } from '../person/viseme.ts';
import { createMouthMotion, createTalkGestures, mouthFromViseme, type MouthPose } from '../lipsync.ts';
import { createAnimator } from '../animator.ts';
import { pointerGaze } from '../follow.ts';
import { lookOf, type AvatarStateDefinition } from '../motion.ts';
import { personFrame, renderFrameSvg, type PersonRenderOptions, type PersonFrame, type PersonMaterial } from '../person/render.ts';
import type { FaceExpression } from '../person/expression.ts';
import type { PersonDefinition } from '../person/types.ts';
import type { AvatarMood, AvatarState } from '../types.ts';
import { currentPointer, isHighRefresh, subscribeMountFrames } from './clock.ts';
import { trackPointer } from './pointer.ts';
import { prefersReducedMotion } from './reduced.ts';

export interface PersonOptions {
  definition: PersonDefinition;
  yaw?: number;
  pitch?: number;
  state?: AvatarState | AvatarStateDefinition;
  mood?: AvatarMood;
  followPointer?: boolean;
  lookAt?: { x: number; y: number } | null | (() => { x: number; y: number } | null);
  holdGaze?: boolean;
  reducedMotion?: boolean | 'system';
  still?: boolean;
  label?: string;
  material?: PersonMaterial;
  speech?: number | (() => number);
  viseme?: Viseme | (() => Viseme | undefined);
  mouth?: MouthPose | (() => MouthPose | undefined);
  expression?: FaceExpression | (() => FaceExpression | undefined);
}

export interface MountedPerson {
  update(options: Partial<PersonOptions>): void;
  destroy(): void;
}

const EYES_ORIGIN = { x: 0.5, y: 0.47 };
const SMALL_SIZE = 128;
const LOW_DETAIL_SIZE = 80;
const SMALL_FPS = 30;
const MAX_FPS = 60;
const VIEW_MARGIN = 100;
let mounts = 0;

export function mountPerson(host: HTMLElement, initial: PersonOptions): MountedPerson {
  let opts: PersonOptions = { ...initial };
  const prefix = `obp${(mounts++).toString(36)}-`;
  const animator = createAnimator();
  const lips = createMouthMotion();
  const gestures = createTalkGestures(mounts);
  let lipsAt = 0;
  let rect: DOMRect | null = null;
  let dirty = true;
  let failed = false;
  let releasePointer: (() => void) | null = null;
  let mountedFor: PersonDefinition | null = null;
  let mountedMaterial: PersonMaterial | undefined;
  let mountedDetail: 'full' | 'low' | undefined;
  let mountedOrbit = false;
  let parts = new Map<string, Element>();
  let last: PersonFrame = {};
  let size = host.clientWidth;
  let visible = true;

  const resize = typeof ResizeObserver === 'undefined'
    ? null
    : new ResizeObserver(([entry]) => {
        size = entry.contentRect.width;
      });
  const intersect = typeof IntersectionObserver === 'undefined'
    ? null
    : new IntersectionObserver(
        (entries) => {
          visible = entries[entries.length - 1].isIntersecting;
          if (visible) frames.request();
        },
        { rootMargin: `${VIEW_MARGIN}px` },
      );

  if (getComputedStyle(host).position === 'static') host.style.position = 'relative';

  const syncHost = () => {
    if (opts.label === '') {
      host.removeAttribute('role');
      host.removeAttribute('aria-label');
      host.setAttribute('aria-hidden', 'true');
    } else {
      host.setAttribute('role', 'img');
      host.setAttribute('aria-label', opts.label ?? opts.definition?.name ?? 'Avatar');
      host.removeAttribute('aria-hidden');
    }
    const wantsPointer = !!opts.followPointer && !opts.still;
    if (wantsPointer && !releasePointer) releasePointer = trackPointer();
    else if (!wantsPointer && releasePointer) {
      releasePointer();
      releasePointer = null;
    }
  };

  const build = (frameOptions: PersonRenderOptions) => {
    const options = { ...frameOptions, idPrefix: prefix, material: opts.material };
    last = personFrame(opts.definition, options);
    host.innerHTML = renderFrameSvg(opts.definition, options, last);
    mountedMaterial = opts.material;
    mountedDetail = frameOptions.detail;
    mountedOrbit = (opts.yaw !== undefined || opts.pitch !== undefined);
    parts = new Map();
    host.querySelectorAll('[data-p]').forEach((el) => parts.set(el.getAttribute('data-p') as string, el));
    mountedFor = opts.definition;
  };

  const apply = (frame: PersonFrame) => {
    for (const part in frame) {
      const next = frame[part];
      const before = last[part];
      const el = parts.get(part);
      if (!el) continue;
      for (const key in next) {
        if (before?.[key] === next[key]) continue;
        if (key === 'html') el.innerHTML = next[key];
        else el.setAttribute(key, next[key]);
      }
    }
    last = frame;
  };

  const draw = (time: number, pointer: { x: number; y: number } | null): boolean => {
    const p = opts;
    const reducedMotion = p.still ? true : p.reducedMotion === 'system' || p.reducedMotion === undefined ? prefersReducedMotion() : p.reducedMotion;
    const look = lookOf({ state: p.state, mood: p.mood });
    try {
      const fixed = typeof p.lookAt === 'function' ? p.lookAt() : p.lookAt;
      const target = fixed ? fixed : p.followPointer && pointer && rect && rect.width > 0 ? pointerGaze(pointer, rect, EYES_ORIGIN) : null;
      const step = p.still
        ? { gaze: fixed ?? undefined, motionBlend: undefined, stateAge: undefined, moving: false }
        : animator.step({ now: performance.now(), state: look.state, mood: look.mood, target, hold: p.holdGaze, reducedMotion });
      const level = typeof p.speech === 'function' ? safeLevel(p.speech) : p.speech;
      const viseme = typeof p.viseme === 'function' ? p.viseme() : p.viseme;
      const given = typeof p.mouth === 'function' ? p.mouth() : p.mouth;
      const wanted = given ?? (viseme ? mouthFromViseme(viseme, level) : undefined);
      const now = performance.now();
      const dt = lipsAt ? (now - lipsAt) / 1000 : 1 / 60;
      const mouth = p.still || reducedMotion ? wanted : lips.step(wanted, dt);
      const gesture = p.still || reducedMotion ? undefined : gestures.step({ level: level ?? 0, pitch: wanted?.pitch, talking: !!wanted || (level ?? 0) > 0.04 }, dt);
      lipsAt = now;
      const frameOptions = {
        yaw: p.yaw,
        pitch: p.pitch,
        time: p.still ? 0 : time,
        state: look.state,
        mood: look.mood,
        stateAge: step.stateAge,
        motionBlend: step.motionBlend,
        gaze: step.gaze,
        reducedMotion,
        viseme,
        speech: level,
        mouth,
        gesture,
        expression: typeof p.expression === 'function' ? p.expression() : p.expression,
        detail: size > 0 && size < LOW_DETAIL_SIZE ? ('low' as const) : ('full' as const),
      };
      if (mountedFor !== p.definition || mountedDetail !== frameOptions.detail || mountedMaterial !== p.material || mountedOrbit !== (p.yaw !== undefined || p.pitch !== undefined) || !host.firstElementChild) build(frameOptions);
      else apply(personFrame(p.definition, { ...frameOptions, idPrefix: prefix }));
      failed = false;
      return !p.still && (!reducedMotion || step.moving || lips.moving || gestures.moving || typeof p.speech === 'function' || typeof p.viseme === 'function' || typeof p.mouth === 'function' || typeof p.expression === 'function' || typeof p.lookAt === 'function');
    } catch (error) {
      if (!failed) {
        host.textContent = '';
        mountedFor = null;
        console.error('amsal: person render failed', error);
        failed = true;
      }
      return false;
    }
  };

  syncHost();
  const frames = subscribeMountFrames(
    {
      measure: () => {
        rect = currentPointer() && visible && opts.followPointer && !opts.still && !opts.holdGaze && !opts.lookAt ? host.getBoundingClientRect() : null;
      },
      draw: (time, pointer) => {
        if ((opts.still || !visible) && !dirty) return false;
        dirty = false;
        const more = draw(time, pointer);
        if (!visible || !more) return false;
        if (size > 0 && size < SMALL_SIZE) return 1 / SMALL_FPS;
        return isHighRefresh() ? 1 / MAX_FPS : true;
      },
    },
    () => opts.still || !visible || (!failed && !opts.followPointer && typeof opts.state !== 'object' && typeof opts.speech !== 'function' && typeof opts.viseme !== 'function' && typeof opts.mouth !== 'function' && typeof opts.expression !== 'function' && typeof opts.lookAt !== 'function'),
  );
  resize?.observe(host);
  intersect?.observe(host);

  return {
    update(next) {
      opts = { ...opts, ...next };
      syncHost();
      dirty = true;
      frames.request();
    },
    destroy() {
      frames.unsubscribe();
      resize?.disconnect();
      intersect?.disconnect();
      releasePointer?.();
      releasePointer = null;
      host.textContent = '';
      mountedFor = null;
    },
  };
}

function safeLevel(read: () => number): number {
  try {
    const v = read();
    return Number.isFinite(v) ? v : 0;
  } catch {
    return 0;
  }
}
