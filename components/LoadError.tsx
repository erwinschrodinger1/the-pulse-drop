import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { palette } from '@/constants/theme';

// What a screen shows when loading failed: the connection message when that's the cause.
export function LoadError({
  offline,
  onRetry,
}: {
  offline?: boolean;
  onRetry: () => void;
}) {
  const { t } = useTranslation();
  return (
    <View className="items-center gap-3 py-4">
      <Ionicons
        name={offline ? 'cloud-offline-outline' : 'alert-circle-outline'}
        size={32}
        color={palette.muted}
      />
      <Text className="text-center font-body text-base text-muted">
        {t(offline ? 'errors.network' : 'errors.load')}
      </Text>
      <Button variant="secondary" label={t('errors.retry')} onPress={onRetry} />
    </View>
  );
}
