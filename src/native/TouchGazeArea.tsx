/**
 * Lets avatars with `followTouch` look at the finger. Wrap a screen (or the whole app) in it:
 *
 *   <TouchGazeArea style={{ flex: 1 }}>
 *     <PersonAvatar definition={kai} followTouch />
 *   </TouchGazeArea>
 *
 * It only watches touches as they bubble up; it never takes them, so buttons, scroll views and
 * gestures inside work as before. Lifting the finger sends the eyes back to rest.
 */
import type { ReactNode } from 'react';
import { View, type GestureResponderEvent, type StyleProp, type ViewStyle } from 'react-native';
import { setPointer } from '../core/dom/clock.ts';

export interface TouchGazeAreaProps {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

const follow = (event: GestureResponderEvent) => {
  const { pageX, pageY } = event.nativeEvent;
  setPointer({ x: pageX, y: pageY });
};
const release = (event: GestureResponderEvent) => {
  // Another finger may still be down.
  const [next] = event.nativeEvent.touches;
  setPointer(next ? { x: next.pageX, y: next.pageY } : null);
};

export function TouchGazeArea({ children, style }: TouchGazeAreaProps) {
  return (
    <View style={style} onTouchStart={follow} onTouchMove={follow} onTouchEnd={release} onTouchCancel={() => setPointer(null)}>
      {children}
    </View>
  );
}
