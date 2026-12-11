import { Ionicons } from '@expo/vector-icons';
import { useRef, useState } from 'react';
import { ActivityIndicator, Animated, PanResponder, Text, View } from 'react-native';

import { palette } from '@/constants/theme';

const THUMB = 56;
const PAD = 4;

type Props = { label: string; onComplete: () => void; loading?: boolean };

// Drag the thumb to the end to confirm; screen readers get a plain "activate" action instead.
export function SwipeButton({ label, onComplete, loading }: Props) {
  const [width, setWidth] = useState(0);
  const x = useRef(new Animated.Value(0)).current;
  const max = Math.max(0, width - THUMB - PAD * 2);
  const maxRef = useRef(max);
  maxRef.current = max;
  const complete = useRef(onComplete);
  complete.current = onComplete;

  const responder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 4,
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_, g) =>
        x.setValue(Math.min(Math.max(g.dx, 0), maxRef.current)),
      onPanResponderRelease: (_, g) => {
        const done = g.dx >= maxRef.current * 0.85;
        Animated.spring(x, {
          toValue: done ? maxRef.current : 0,
          useNativeDriver: true,
        }).start();
        if (done) {
          complete.current();
          setTimeout(() => x.setValue(0), 600);
        }
      },
    }),
  ).current;

  return (
    <View
      accessible
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityActions={[{ name: 'activate' }]}
      onAccessibilityAction={() => onComplete()}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      className="h-16 justify-center rounded-full bg-ok-tint"
    >
      <Text className="text-center font-body-bold text-base text-primary">{label}</Text>
      <Animated.View
        {...(loading ? {} : responder.panHandlers)}
        style={{ transform: [{ translateX: x }], left: PAD, width: THUMB, height: THUMB }}
        className="absolute items-center justify-center rounded-full bg-primary"
      >
        {loading ? (
          <ActivityIndicator color={palette['on-primary']} />
        ) : (
          <Ionicons name="arrow-forward" size={24} color={palette['on-primary']} />
        )}
      </Animated.View>
    </View>
  );
}
