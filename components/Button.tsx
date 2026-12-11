import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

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
  icon?: ComponentProps<typeof Ionicons>['name'];
  // Brand marks keep their own colour; other icons follow the label.
  iconColor?: string;
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  loading,
  disabled,
  icon,
  iconColor,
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
        <View className="flex-row items-center gap-2.5">
          {icon ? (
            <Ionicons name={icon} size={20} color={iconColor ?? s.spinner} />
          ) : null}
          <Text className={`font-body-semibold text-base ${s.text}`}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}
