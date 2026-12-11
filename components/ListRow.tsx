import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { palette } from '@/constants/theme';

type Props = {
  label: string;
  value?: ReactNode;
  onPress?: () => void;
  tone?: 'default' | 'danger';
  first?: boolean;
};

export function ListRow({ label, value, onPress, tone = 'default', first }: Props) {
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      onPress={onPress}
      disabled={!onPress}
      className={`min-h-12 flex-row items-center gap-3 px-4 py-2 active:bg-bg ${first ? '' : 'border-t border-line'}`}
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
      {onPress && tone !== 'danger' ? (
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
