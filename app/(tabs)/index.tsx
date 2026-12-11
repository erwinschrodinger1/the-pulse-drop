import { useTranslation } from 'react-i18next';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { EligibilityCard } from '@/components/EligibilityCard';
import { palette } from '@/constants/theme';
import { useProfile } from '@/lib/profile';

export default function HomeScreen() {
  const { t } = useTranslation();
  const { top } = useSafeAreaInsets();
  const { profile, failed, reload } = useProfile();
  const firstName = profile?.full_name.split(/\s+/)[0] ?? '';

  return (
    <ScrollView
      className="flex-1 bg-bg"
      contentContainerClassName="gap-4 px-5 pb-8"
      contentContainerStyle={{ paddingTop: top + 12 }}
    >
      <View>
        <Text className="font-body text-base text-muted">{t('home.greeting')}</Text>
        <Text className="font-display text-3xl text-ink">{firstName}</Text>
      </View>
      {profile ? (
        <EligibilityCard profile={profile} />
      ) : failed ? (
        <View className="gap-3">
          <Text className="font-body text-base text-muted">
            {t('profile.loadFailed')}
          </Text>
          <Button variant="secondary" label={t('profile.retry')} onPress={reload} />
        </View>
      ) : (
        <ActivityIndicator color={palette.primary} />
      )}
    </ScrollView>
  );
}
