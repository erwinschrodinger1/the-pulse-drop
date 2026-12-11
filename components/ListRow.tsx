import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { palette } from '@/constants/theme';

type Props = {
  label: string;
  value?: ReactNode;
  onPress?: () => void;
  tone?: 'default' | 'danger';
  first?: boolean;
  // Shows a spinner and ignores taps until the action finishes.
  loading?: boolean;
};

export function ListRow({
  label,
  value,
  onPress,
  tone = 'default',
  first,
  loading,
}: Props) {
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityState={{ busy: !!loading, disabled: !onPress || !!loading }}
      onPress={onPress}
      disabled={!onPress || loading}
      className={`min-h-12 flex-row items-center gap-3 px-4 py-2 active:bg-bg ${first ? '' : 'border-t border-line'} ${loading ? 'opacity-60' : ''}`}
    >
      <Text
        className={`flex-1 font-body-semibold text-base ${tone === 'danger' ? 'text-coral' : 'text-ink'}`}
      >
        {label}
      </Text>
      {typeof value === 'string' ? (
        <Text className="font-body text-sm text-muted">{value}</Text>
      ) : (
        value
      )}
      {loading ? (
        <ActivityIndicator
          size="small"
          color={tone === 'danger' ? palette.coral : palette.muted}
        />
      ) : onPress && tone !== 'danger' ? (
        <Ionicons name="chevron-forward" size={18} color={palette.muted} />
      ) : null}
    </Pressable>
  );
}

export function ListGroup({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <View className="gap-1.5">
      {title ? (
        <Text className="px-1 font-body-bold text-xs uppercase tracking-widest text-muted">
          {title}
        </Text>
      ) : null}
      <View className="overflow-hidden rounded-2xl border border-line bg-surface">
        {children}
      </View>
    </View>
  );
}
