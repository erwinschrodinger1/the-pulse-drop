import { Text, View } from 'react-native';

// Small coloured pill. The colour sits on a View, not the Text, so Mukta's tall natural line
// height (needed for Devanagari) can't stretch the pill or push the label off centre.
export function Badge({
  label,
  bg,
  text,
  size = 'xs',
  caps,
}: {
  label: string;
  bg: string;
  text: string;
  size?: 'xs' | 'sm';
  caps?: boolean;
}) {
  return (
    <View className={`min-h-6 justify-center self-start rounded-md px-2 ${bg}`}>
      <Text
        numberOfLines={1}
        style={{ includeFontPadding: false }}
        className={`font-body-bold ${size === 'sm' ? 'text-sm' : 'text-xs'} ${caps ? 'uppercase tracking-wider' : ''} ${text}`}
      >
        {label}
      </Text>
    </View>
  );
}
