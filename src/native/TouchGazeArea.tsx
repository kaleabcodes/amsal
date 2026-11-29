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
