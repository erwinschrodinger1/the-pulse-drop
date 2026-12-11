import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { level } from '@/lib/achievements';

// Donor level from credits earned in total (spending never lowers it), with progress to the
// next one, next to the balance the user can spend.
export function LevelProgress({ earned, balance }: { earned: number; balance: number }) {
  const { t, i18n } = useTranslation();
  const { current, next } = level(earned);
  const progress = next ? (earned - current.at) / (next.at - current.at) : 1;
  return (
    <View className="gap-1.5">
      <View className="flex-row items-end justify-between gap-3">
        <Text className="font-display-bold text-base text-ink">
          {t(`home.levels.${current.key}`)}
        </Text>
        <Text className="font-display-bold text-base text-primary">
          {t('credits.amount', {
            count: balance,
            formatted: balance.toLocaleString(i18n.language),
          })}
        </Text>
      </View>
      <View className="h-2 overflow-hidden rounded-full bg-peri">
        <View
          className="h-2 rounded-full bg-primary"
          style={{ width: `${progress * 100}%` }}
        />
      </View>
      {next ? (
        <Text className="font-body text-sm text-muted">
          {t('credits.toNext', {
            count: next.at - earned,
            level: t(`home.levels.${next.key}`),
          })}
        </Text>
      ) : null}
    </View>
  );
}
