import { Image, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { palette } from '@/constants/theme';

// One loose pen stroke around the photo: the approved hand-drawn ring.
const RING =
  'M14 57C9 31 33 9 57 11C80 13 93 33 90 54C87 77 66 92 45 89C24 86 10 69 13 50C15 36 25 24 39 18';

type Props = { name: string; uri?: string; size?: number };

export function Avatar({ name, uri, size = 76 }: Props) {
  const initials =
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join('') || '?';
  const inner = Math.round(size * 0.68);
  return (
    <View style={{ width: size, height: size }} className="items-center justify-center">
      <View
        style={{ width: inner, height: inner, borderRadius: inner / 2 }}
        className="items-center justify-center bg-blush"
      >
        {uri ? (
          <Image
            source={{ uri }}
            accessibilityIgnoresInvertColors
            style={{ width: inner, height: inner, borderRadius: inner / 2 }}
          />
        ) : (
          <Text className="font-display text-ink" style={{ fontSize: inner * 0.36 }}>
            {initials}
          </Text>
        )}
      </View>
      <Svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        style={{ position: 'absolute' }}
      >
        <Path
          d={RING}
          stroke={palette.ink}
          strokeOpacity={0.85}
          strokeWidth={1.6}
          strokeLinecap="round"
          fill="none"
        />
      </Svg>
    </View>
  );
}
