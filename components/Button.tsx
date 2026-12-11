import { ActivityIndicator, Pressable, Text } from 'react-native';

import { palette } from '@/constants/theme';

const styles = {
  primary: {
    box: 'h-14 rounded-full bg-primary',
    text: 'text-on-primary',
    spinner: palette['on-primary'],
  },
  secondary: {
    box: 'h-14 rounded-full border border-line bg-surface',
    text: 'text-ink',
    spinner: palette.ink,
  },
  link: { box: 'h-11', text: 'text-primary', spinner: palette.primary },
} as const;

type Props = {
  label: string;
  onPress: () => void;
  variant?: keyof typeof styles;
  loading?: boolean;
  disabled?: boolean;
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  loading,
  disabled,
}: Props) {
  const s = styles[variant];
  const inactive = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      onPress={onPress}
      disabled={inactive}
      className={`items-center justify-center px-6 ${s.box} ${inactive ? 'opacity-50' : 'active:opacity-80'}`}
    >
      {loading ? (
        <ActivityIndicator color={s.spinner} />
      ) : (
        <Text className={`font-body-semibold text-base ${s.text}`}>{label}</Text>
      )}
    </Pressable>
  );
}
