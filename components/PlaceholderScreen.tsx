import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// Stand-in for tabs whose real screens arrive in later phases.
export function PlaceholderScreen({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  const { t } = useTranslation();
  const { top } = useSafeAreaInsets();

  return (
    <View className="flex-1 gap-2 bg-bg px-5" style={{ paddingTop: top + 16 }}>
      {children}
      <Text className="font-display text-3xl text-ink">{title}</Text>
      <Text className="font-body text-base text-muted">{t('common.comingSoon')}</Text>
    </View>
  );
}
