import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { palette } from '@/constants/theme';
import { pushPermission, registerForPush } from '@/lib/notifications';

type State = 'granted' | 'ask' | 'blocked';

// Asks for notification permission at a moment that explains why, instead of at launch.
// Hidden once alerts are on, unless `always` (the settings screen shows "Alerts are on").
export function AlertsCard({ always }: { always?: boolean }) {
  const { t } = useTranslation();
  const [state, setState] = useState<State>();
  const [busy, setBusy] = useState(false);

  const check = useCallback(async () => {
    const p = await pushPermission();
    setState(p.granted ? 'granted' : p.canAskAgain ? 'ask' : 'blocked');
  }, []);
  useFocusEffect(
    useCallback(() => {
      check();
    }, [check]),
  );

  if (!state || (state === 'granted' && !always)) return null;

  if (state === 'granted') {
    return (
      <View className="flex-row items-center gap-3 rounded-2xl bg-ok-tint p-4">
        <Ionicons name="notifications" size={22} color={palette.ok} />
        <Text className="flex-1 font-body-semibold text-base text-ok">
          {t('notifications.on')}
        </Text>
      </View>
    );
  }

  const turnOn = async () => {
    if (state === 'blocked') return Linking.openSettings(); // the system won't ask again
    setBusy(true);
    try {
      await registerForPush(true);
    } catch {
      // Permission may be granted even if saving the token failed; it's retried next launch.
    } finally {
      setBusy(false);
      check();
    }
  };

  return (
    <View className="gap-3 rounded-3xl bg-peri p-4">
      <View className="flex-row items-center gap-3">
        <Ionicons name="notifications-outline" size={24} color={palette.primary} />
        <Text className="flex-1 font-display-bold text-base text-ink">
          {t('notifications.cardTitle')}
        </Text>
      </View>
      <Text className="font-body text-sm text-muted">{t('notifications.cardBody')}</Text>
      <Button
        label={t(
          state === 'blocked' ? 'notifications.openSettings' : 'notifications.turnOn',
        )}
        onPress={turnOn}
        loading={busy}
      />
    </View>
  );
}
