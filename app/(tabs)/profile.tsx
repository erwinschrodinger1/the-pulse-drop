import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { ListGroup, ListRow } from '@/components/ListRow';
import { palette } from '@/constants/theme';
import { avatarUrl, useProfile } from '@/lib/profile';

export default function ProfileScreen() {
  const { t } = useTranslation();
  const { top } = useSafeAreaInsets();
  const { profile, failed, reload } = useProfile();

  if (!profile) {
    return (
      <View className="flex-1 items-center justify-center gap-3 bg-bg px-5">
        {failed ? (
          <>
            <Text className="font-body text-base text-muted">
              {t('profile.loadFailed')}
            </Text>
            <Button variant="secondary" label={t('profile.retry')} onPress={reload} />
          </>
        ) : (
          <ActivityIndicator color={palette.primary} />
        )}
      </View>
    );
  }

  const verified = profile.kyc_status === 'verified';

  return (
    <ScrollView
      className="flex-1 bg-bg"
      contentContainerClassName="gap-5 px-5 pb-8"
      contentContainerStyle={{ paddingTop: top + 12 }}
    >
      <Text className="font-display text-3xl text-ink">{t('tabs.profile')}</Text>

      <View className="flex-row items-center gap-3 rounded-3xl bg-surface p-4">
        <Avatar name={profile.full_name} uri={avatarUrl(profile.avatar_path)} />
        <View className="flex-1 gap-1">
          <Text className="font-display text-xl text-ink">{profile.full_name}</Text>
          <View className="flex-row flex-wrap gap-1.5">
            {profile.blood_group ? (
              <Text className="overflow-hidden rounded-md bg-coral px-2 font-body-bold text-xs text-on-coral">
                {profile.blood_group}
              </Text>
            ) : null}
            <Text
              className={`overflow-hidden rounded-md px-2 font-body-bold text-xs ${verified ? 'bg-ok-tint text-ok' : 'bg-peri text-muted'}`}
            >
              {verified ? '✓ ' : ''}
              {t(`profile.kyc.${profile.kyc_status}`)}
            </Text>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('share.profileButton')}
          onPress={() => router.push('/share-card')}
          className="h-11 w-11 items-center justify-center rounded-full bg-peri active:opacity-80"
        >
          <Ionicons name="share-social-outline" size={20} color={palette.primary} />
        </Pressable>
      </View>

      <ListGroup>
        <ListRow
          first
          label={t('profile.editProfile')}
          onPress={() => router.push('/edit-profile')}
        />
        <ListRow
          label={t('profile.verification')}
          value={t(`profile.kyc.${profile.kyc_status}`)}
          onPress={() => router.push('/verification')}
        />
        <ListRow label={t('profile.settings')} onPress={() => router.push('/settings')} />
      </ListGroup>
    </ScrollView>
  );
}
