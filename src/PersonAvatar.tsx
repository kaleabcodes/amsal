import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { mountPerson, type MountedPerson, type PersonOptions } from './core/dom/person.ts';
import { renderPersonSvg } from './core/person/render.ts';

export interface PersonAvatarProps extends PersonOptions {
  size?: number | string;
  className?: string;
  style?: CSSProperties;
}

/**
 * A live person for React and Next.js, the React wrapper around mountPerson.
 *
 * The first render (on the server too) draws the person as a still SVG, so the
 * page shows them before any JavaScript runs; once mounted, mountPerson takes
 * over and animates them. The still is drawn once, from the first props: later
 * changes go to the live avatar, so React never rewrites the SVG under it.
 */
export function PersonAvatar({ size, className, style, ...options }: PersonAvatarProps) {
  const host = useRef<HTMLDivElement>(null);
  const person = useRef<MountedPerson | null>(null);
  const latest = useRef(options);
  latest.current = options;

  const serverPrefix = `amsal-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}-`;
  const [still] = useState(() => {
    try {
      return renderPersonSvg(options.definition, {
        idPrefix: serverPrefix,
        state: typeof options.state === 'object' ? undefined : options.state,
        mood: options.mood,
        material: options.material,
        yaw: options.yaw,
        pitch: options.pitch,
        gaze: typeof options.lookAt === 'object' ? (options.lookAt ?? undefined) : undefined,
        viseme: typeof options.viseme === 'string' ? options.viseme : undefined,
        speech: typeof options.speech === 'number' ? options.speech : undefined,
        expression: typeof options.expression === 'object' ? options.expression : undefined,
        time: 0,
        reducedMotion: true,
      });
    } catch {
      return '';
    }
  });

  useEffect(() => {
    if (!host.current) return;
    const mounted = mountPerson(host.current, latest.current);
    person.current = mounted;
    return () => {
      mounted.destroy();
      person.current = null;
    };
  }, []);

  const { definition, state, mood, yaw, pitch, followPointer, lookAt, holdGaze, reducedMotion, still: holdStill, label, material, speech, viseme, expression } = options;
  // An inline expression object is new on every render: compare what it says, not which object it is.
  const expressionKey = typeof expression === 'object' ? JSON.stringify(expression) : expression;
  useEffect(() => {
    person.current?.update(latest.current);
  }, [definition, state, mood, yaw, pitch, followPointer, lookAt, holdGaze, reducedMotion, holdStill, label, material, speech, viseme, expressionKey]);

  // The same accessible name mountPerson gives the host, so server and client markup agree.
  const decorative = label === '';
  return (
    <div
      ref={host}
      className={className}
      style={{ aspectRatio: '1 / 1', width: size, position: 'relative', ...style }}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : (label ?? definition?.name ?? 'Avatar')}
      aria-hidden={decorative ? true : undefined}
      dangerouslySetInnerHTML={{ __html: still }}
      suppressHydrationWarning
    />
  );
}
