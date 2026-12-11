import { useEffect, useRef } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';

import {
  ANATOMY,
  BLOB,
  HEART_PATCH,
  LOGO_COLORS,
  LOGO_HEIGHT,
  LOGO_WIDTH,
  SCRIBBLE,
  SCRIBBLE_LINE,
  SCRIBBLE_LINE_LENGTH,
  SCRIBBLE_LINE_WIDTH,
  WORDS,
} from '@/constants/logo';
import { palette } from '@/constants/theme';

const AnimatedPath = Animated.createAnimatedComponent(Path);

// Timeline in ms. The scribble draws as one pen line, then the exact outline takes over,
// the blob and heart fade in behind and under it, and the words follow one by one.
const DRAW = 1700;
const SWAP = [DRAW, DRAW + 150];
const BLOB_IN = [1250, 1750];
const HEART_IN = [1550, 1950];
const WORD_IN = [1800, 2100]; // first word; the next ones start 120 ms apart
const WORD_STAGGER = 120;
const END = WORD_IN[1] + WORD_STAGGER * (WORDS.length - 1) + 600; // hold to read it

// Shown once on launch, over the app; the native splash is a plain background in the same
// colour, so the hand-over is invisible. Reduce motion shows the finished logo and fades.
export function AnimatedSplash({ onDone }: { onDone: () => void }) {
  const { width } = useWindowDimensions();
  const w = Math.min(width - 64, 360);
  const t = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(1)).current;
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    let animation: Animated.CompositeAnimation | undefined;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduce) => {
        if (reduce) t.setValue(END);
        animation = Animated.sequence([
          Animated.timing(t, {
            toValue: END,
            duration: reduce ? 400 : END,
            easing: Easing.linear,
            useNativeDriver: false, // drives SVG props
          }),
          Animated.timing(fade, { toValue: 0, duration: 400, useNativeDriver: true }),
        ]);
        animation.start(() => done.current());
      });
    return () => animation?.stop();
  }, [t, fade]);

  const between = (
    [a, b]: number[],
    from = 0,
    to = 1,
    easing = Easing.out(Easing.quad),
  ) =>
    t.interpolate({
      inputRange: [a, b],
      outputRange: [from, to],
      extrapolate: 'clamp',
      easing,
    });

  return (
    <Animated.View
      accessible
      accessibilityLabel="the pulse drop"
      style={[StyleSheet.absoluteFill, { opacity: fade, backgroundColor: palette.bg }]}
      className="items-center justify-center"
    >
      <Svg
        width={w}
        height={(w * LOGO_HEIGHT) / LOGO_WIDTH}
        viewBox={`0 0 ${LOGO_WIDTH} ${LOGO_HEIGHT}`}
      >
        <AnimatedPath
          d={BLOB}
          fill={LOGO_COLORS.blob}
          fillRule="evenodd"
          fillOpacity={LOGO_COLORS.blobOpacity}
          opacity={between(BLOB_IN)}
        />
        {/* The traced centre line, drawn like a pen stroke... */}
        <AnimatedPath
          d={SCRIBBLE_LINE}
          fill="none"
          stroke={LOGO_COLORS.line}
          strokeWidth={SCRIBBLE_LINE_WIDTH}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={SCRIBBLE_LINE_LENGTH}
          strokeDashoffset={between(
            [0, DRAW],
            SCRIBBLE_LINE_LENGTH,
            0,
            Easing.inOut(Easing.cubic),
          )}
          opacity={between(SWAP, 1, 0, Easing.linear)}
        />
        {/* ...then the exact outlined scribble from the logo file takes its place. */}
        <AnimatedPath
          d={SCRIBBLE}
          fill={LOGO_COLORS.line}
          fillRule="evenodd"
          opacity={between(SWAP, 0, 1, Easing.linear)}
        />
        <AnimatedPath
          d={HEART_PATCH}
          fill={LOGO_COLORS.heart}
          fillRule="evenodd"
          opacity={between(HEART_IN)}
        />
        <AnimatedPath
          d={ANATOMY}
          fill={LOGO_COLORS.line}
          fillRule="evenodd"
          opacity={between(HEART_IN)}
        />
        {WORDS.map((d, i) => (
          <AnimatedPath
            key={i}
            d={d}
            fill={palette.ink}
            opacity={between([
              WORD_IN[0] + i * WORD_STAGGER,
              WORD_IN[1] + i * WORD_STAGGER,
            ])}
          />
        ))}
      </Svg>
    </Animated.View>
  );
}
