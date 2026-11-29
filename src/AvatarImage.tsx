import { useMemo, useState, type CSSProperties } from 'react';
import { personImageUrl } from './core/person/render.ts';
import type { PersonDefinition } from './core/person/types.ts';
import type { AvatarMood, AvatarState } from './core/types.ts';
import type { PersonMaterial } from './core/person/render.ts';
import { PersonAvatar, type PersonAvatarProps } from './PersonAvatar.tsx';

export interface AvatarImageProps {
  definition: PersonDefinition;
  state?: AvatarState;
  mood?: AvatarMood;
  material?: PersonMaterial;
  size?: number | string;
  label?: string;
  live?: 'hover' | 'always' | 'never';
  liveProps?: Partial<PersonAvatarProps>;
  className?: string;
  style?: CSSProperties;
}

export function AvatarImage({ definition, state, mood, material, size = 64, label, live = 'hover', liveProps, className, style }: AvatarImageProps) {
  const [active, setActive] = useState(live === 'always');
  const detail = typeof size === 'number' && size < 80 ? 'low' : 'full';
  const src = useMemo(() => personImageUrl(definition, { state, mood, material, reducedMotion: true, time: 0, detail }), [definition, state, mood, material, detail]);
  const name = label ?? definition.name;
  const box: CSSProperties = { display: 'inline-block', width: size, aspectRatio: '1 / 1', position: 'relative', ...style };
  const wake = live === 'hover' ? () => setActive(true) : undefined;
  const sleep = live === 'hover' ? () => setActive(false) : undefined;

  return (
    <span className={className} style={box} onPointerEnter={wake} onPointerLeave={sleep} onFocus={wake} onBlur={sleep} tabIndex={live === 'hover' ? 0 : undefined}>
      {active && live !== 'never' ? (
        <PersonAvatar definition={definition} state={state} mood={mood} material={material} label={name} {...liveProps} style={{ width: '100%', height: '100%' }} />
      ) : (
        <img src={src} alt={name} width="100%" height="100%" decoding="async" loading="lazy" style={{ display: 'block', width: '100%', height: '100%' }} aria-hidden={name === '' ? true : undefined} />
      )}
    </span>
  );
}
