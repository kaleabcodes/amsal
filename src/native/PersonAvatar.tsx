import { createElement, memo, type ComponentRef, type ComponentType, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { AccessibilityInfo, AppState, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop, Mask, Use } from 'react-native-svg';
import { createAnimator } from '../core/animator.ts';
import { createMouthMotion, createTalkGestures, mouthFromViseme, type MouthPose, type TalkGesture } from '../core/lipsync.ts';
import { currentPointer, subscribeMountFrames } from '../core/dom/clock.ts';
import { pointerGaze } from '../core/follow.ts';
import { lookOf, type AvatarStateDefinition } from '../core/motion.ts';
import type { Viseme } from '../core/person/viseme.ts';
import type { FaceExpression } from '../core/person/expression.ts';
import { personFrame, renderFrameSvg, type PersonFrame, type PersonMaterial, type PersonRenderOptions } from '../core/person/render.ts';
import type { PersonDefinition } from '../core/person/types.ts';
import { parseSvg, type SvgNode } from '../core/svgTree.ts';
import type { AvatarMood, AvatarState } from '../core/types.ts';

export interface PersonAvatarProps {
  definition: PersonDefinition;
  state?: AvatarState | AvatarStateDefinition;
  mood?: AvatarMood;
  yaw?: number;
  pitch?: number;
  lookAt?: { x: number; y: number } | null;
  holdGaze?: boolean;
  followTouch?: boolean;
  reducedMotion?: boolean | 'system';
  still?: boolean;
  label?: string;
  material?: PersonMaterial;
  size?: number;
  fps?: number;
  viseme?: Viseme;
  speech?: number;
  mouth?: MouthPose;
  expression?: FaceExpression;
  style?: StyleProp<ViewStyle>;
}

const COMPONENTS: Record<string, ComponentType<Record<string, unknown>>> = {
  g: G,
  path: Path,
  circle: Circle,
  ellipse: Ellipse,
  rect: Rect,
  defs: Defs,
  clipPath: ClipPath,
  linearGradient: LinearGradient,
  radialGradient: RadialGradient,
  stop: Stop,
  use: Use,
  mask: Mask,
} as unknown as Record<string, ComponentType<Record<string, unknown>>>;

const EYES_ORIGIN = { x: 0.5, y: 0.47 };

const DROPPED = new Set(['data-p', 'xmlns', 'style', 'class', 'focusable', 'aria-hidden', 'filter']);

const camel = (name: string) => name.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());

function toProps(attrs: Record<string, string>): Record<string, string> {
  const props: Record<string, string> = {};
  for (const name in attrs) if (!DROPPED.has(name) && !name.startsWith('aria-')) props[camel(name)] = attrs[name];
  return props;
}

function createFrameStore() {
  let frame: PersonFrame = {};
  const listeners = new Map<string, Set<() => void>>();
  return {
    get: (part: string) => frame[part],
    reset(next: PersonFrame) {
      frame = next;
    },
    subscribe(part: string, listener: () => void) {
      let set = listeners.get(part);
      if (!set) listeners.set(part, (set = new Set()));
      set.add(listener);
      return () => set.delete(listener);
    },
    set(next: PersonFrame) {
      const before = frame;
      frame = next;
      for (const part in next) {
        const a = before[part];
        const b = next[part];
        let changed = !a;
        if (a) for (const key in b) if (a[key] !== b[key]) changed = true;
        if (changed) listeners.get(part)?.forEach((listener) => listener());
      }
    },
  };
}
type FrameStore = ReturnType<typeof createFrameStore>;

function renderNodes(nodes: SvgNode[], store: FrameStore): ReactNode[] {
  const out: ReactNode[] = [];
  nodes.forEach((node, i) => {
    if (!COMPONENTS[node.tag]) return;
    out.push(node.attrs['data-p'] ? <Part key={i} node={node} store={store} /> : renderNode(node, store, i));
  });
  return out;
}

function renderNode(node: SvgNode, store: FrameStore, key: number | string, attrs = node.attrs, children = node.children): ReactNode {
  return createElement(COMPONENTS[node.tag], { key, ...toProps(attrs) }, ...renderNodes(children, store));
}

const Part = memo(function Part({ node, store }: { node: SvgNode; store: FrameStore }) {
  const part = node.attrs['data-p'];
  const live = useSyncExternalStore(
    (listener) => store.subscribe(part, listener),
    () => store.get(part),
  );
  const { html, ...attrs } = live ?? {};
  const children = useMemo(() => (html === undefined ? node.children : parseSvg(html)), [html, node.children]);
  return renderNode(node, store, part, { ...node.attrs, ...attrs }, children);
});

function useSystemReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled().then((value) => alive && setReduced(value), () => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);
  return reduced;
}

function useAppActive(): boolean {
  const [active, setActive] = useState(AppState.currentState !== 'background');
  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => setActive(next === 'active'));
    return () => sub.remove();
  }, []);
  return active;
}

export function PersonAvatar({
  definition,
  state,
  mood,
  yaw,
  pitch,
  lookAt,
  holdGaze,
  followTouch = false,
  reducedMotion: reducedOption = 'system',
  still = false,
  label,
  size = 96,
  fps = 30,
  viseme,
  speech,
  mouth,
  expression,
  style,
}: PersonAvatarProps) {
  const prefix = `kp${useId().replace(/[^A-Za-z0-9]/g, '')}-`;
  const systemReduced = useSystemReducedMotion();
  const active = useAppActive();
  const reducedMotion = still || (reducedOption === 'system' ? systemReduced : reducedOption);
  const orbit = yaw !== undefined || pitch !== undefined;

  const store = useMemo(createFrameStore, []);
  const animator = useMemo(createAnimator, []);
  const lips = useMemo(createMouthMotion, []);
  const gestures = useMemo(() => createTalkGestures(), []);
  const gestureNow = useRef<TalkGesture | undefined>(undefined);
  const lipsAt = useRef(0);
  const view = useRef<ComponentRef<typeof View>>(null);
  const box = useRef<{ left: number; top: number; width: number; height: number } | null>(null);
  const props = { definition, state, mood, yaw, pitch, lookAt, holdGaze, followTouch, still, reducedMotion, active, fps, viseme, speech, mouth, expression };
  const latest = useRef(props);
  latest.current = props;

  const frameOptions = (time: number, touch: { x: number; y: number } | null): { options: PersonRenderOptions; moving: boolean } => {
    const p = latest.current;
    const look = lookOf({ state: p.state, mood: p.mood });
    const target = p.lookAt ? p.lookAt : p.followTouch && touch && box.current ? pointerGaze(touch, box.current, EYES_ORIGIN) : null;
    const step = p.still
      ? { gaze: p.lookAt ?? undefined, motionBlend: undefined, stateAge: undefined, moving: false }
      : animator.step({ now: performance.now(), state: look.state, mood: look.mood, target, hold: p.holdGaze, reducedMotion: p.reducedMotion });
    return {
      options: {
        yaw: p.yaw,
        pitch: p.pitch,
        speech: p.speech,
        viseme: p.viseme,
        mouth: (() => {
          const wanted = p.mouth ?? (p.viseme ? mouthFromViseme(p.viseme, p.speech) : undefined);
          if (p.still || p.reducedMotion) return wanted;
          const now = performance.now();
          const dt = lipsAt.current ? (now - lipsAt.current) / 1000 : 1 / 60;
          const pose = lips.step(wanted, dt);
          gestureNow.current = gestures.step({ level: p.speech ?? 0, pitch: wanted?.pitch, talking: !!wanted || (p.speech ?? 0) > 0.04 }, dt);
          lipsAt.current = now;
          return pose;
        })(),
        gesture: p.still || p.reducedMotion ? undefined : gestureNow.current,
        expression: p.expression,
        time: p.still ? 0 : time,
        state: look.state,
        mood: look.mood,
        stateAge: step.stateAge,
        motionBlend: step.motionBlend,
        gaze: step.gaze,
        reducedMotion: p.reducedMotion,
        idPrefix: prefix,
      },
      moving: step.moving,
    };
  };

  const tree = useMemo(() => {
    animator.reset();
    const { options } = frameOptions(0, null);
    const first = personFrame(definition, options);
    const markup = renderFrameSvg(definition, { ...options, material: 'flat' }, first);
    store.reset(first);
    return parseSvg(markup)[0];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [definition, orbit, prefix]);

  const frames = useRef<ReturnType<typeof subscribeMountFrames> | null>(null);
  useEffect(() => {
    let lastMeasure = -Infinity;
    let failed = false;
    const subscription = subscribeMountFrames(
      {
        measure() {
          const p = latest.current;
          if (!p.followTouch || p.lookAt || !currentPointer() || !view.current) return;
          const now = performance.now();
          if (now - lastMeasure < 250) return;
          lastMeasure = now;
          view.current.measureInWindow((left, top, width, height) => {
            box.current = { left, top, width, height };
          });
        },
        draw(time, touch) {
          const p = latest.current;
          if (!p.active) return false;
          const { options, moving } = frameOptions(time, touch);
          try {
            store.set(personFrame(p.definition, options));
            failed = false;
          } catch (error) {
            if (!failed) console.error('amsal: person render failed', error);
            failed = true;
            return false;
          }
          if (p.still || (p.reducedMotion && !moving && !lips.moving && !gestures.moving)) return false;
          return 1 / Math.min(60, Math.max(1, p.fps));
        },
      },
      () => {
        const p = latest.current;
        return p.still || !p.active || (!p.followTouch && typeof p.state !== 'object');
      },
    );
    frames.current = subscription;
    return () => {
      subscription.unsubscribe();
      frames.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    frames.current?.request();
  }, [tree, active, fps, state, mood, yaw, pitch, lookAt?.x, lookAt?.y, holdGaze, followTouch, still, reducedMotion, speech, viseme, mouth && JSON.stringify(mouth), expression && JSON.stringify(expression)]);

  const decorative = label === '';
  return (
    <View
      ref={view}
      onLayout={() => {
        box.current = null;
        if (latest.current.followTouch) view.current?.measureInWindow((left, top, width, height) => (box.current = { left, top, width, height }));
      }}
      style={[{ width: size, height: size }, style]}
      accessible={!decorative}
      accessibilityRole={decorative ? undefined : 'image'}
      accessibilityLabel={decorative ? undefined : (label ?? definition.name)}
      importantForAccessibility={decorative ? 'no-hide-descendants' : 'auto'}
    >
      {tree && (
        <Svg width={size} height={size} viewBox={tree.attrs.viewBox ?? '0 0 100 100'}>
          {renderNodes(tree.children, store)}
        </Svg>
      )}
    </View>
  );
}
