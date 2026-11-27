import { useEffect, useRef, type CSSProperties } from 'react';
import { mountPerson, type MountedPerson, type PersonOptions } from './core/dom/person';

export interface PersonAvatarProps extends PersonOptions {
  size?: number | string;
  className?: string;
  style?: CSSProperties;
}

/** The site's React wrapper around mountPerson. */
export function PersonAvatar({ size, className, style, ...options }: PersonAvatarProps) {
  const host = useRef<HTMLDivElement>(null);
  const person = useRef<MountedPerson | null>(null);
  const latest = useRef(options);
  latest.current = options;

  useEffect(() => {
    if (!host.current) return;
    const mounted = mountPerson(host.current, latest.current);
    person.current = mounted;
    return () => {
      mounted.destroy();
      person.current = null;
    };
  }, []);

  const { definition, state, mood, yaw, pitch, followPointer, lookAt, holdGaze, reducedMotion, still, label, material } = options;
  useEffect(() => {
    person.current?.update(latest.current);
  }, [definition, state, mood, yaw, pitch, followPointer, lookAt, holdGaze, reducedMotion, still, label, material]);

  return <div ref={host} className={className} style={{ aspectRatio: '1 / 1', width: size, ...style }} />;
}
