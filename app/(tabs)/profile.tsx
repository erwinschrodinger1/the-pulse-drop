import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LoadError } from '@/components/LoadError';
import { Avatar } from '@/components/Avatar';
import { Badge } from '@/components/Badge';
import { ListGroup, ListRow } from '@/components/ListRow';
import { palette } from '@/constants/theme';
import { avatarUrl, useProfile } from '@/lib/profile';

export default function ProfileScreen() {
  const { t, i18n } = useTranslation();
  const { top } = useSafeAreaInsets();
  const { profile, failed, offline, reload } = useProfile();

  if (!profile) {
    return (
      <View className="flex-1 items-center justify-center gap-3 bg-bg px-5">
        {failed ? (
          <LoadError offline={offline} onRetry={reload} />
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

      {/* The whole card opens the donor card to share. */}
      <Pressable
        accessibilityRole="button"
        accessibilityHint={t('share.profileButton')}
        onPress={() => router.push('/share-card')}
        className="flex-row items-center gap-3 rounded-3xl bg-surface p-4 active:opacity-80"
      >
        <Avatar name={profile.full_name} uri={avatarUrl(profile.avatar_path)} />
        <View className="flex-1 gap-1.5">
          <Text className="font-display text-xl text-ink">{profile.full_name}</Text>
          <View className="flex-row flex-wrap gap-1.5">
            {profile.blood_group ? (
              <Badge label={profile.blood_group} bg="bg-coral" text="text-on-coral" />
            ) : null}
            <Badge
              label={`${verified ? '✓ ' : ''}${t(`profile.kyc.${profile.kyc_status}`)}`}
              {...(verified
                ? { bg: 'bg-ok-tint', text: 'text-ok' }
                : { bg: 'bg-peri', text: 'text-muted' })}
            />
          </View>
        </View>
        <Ionicons name="chevron-forward" size={20} color={palette.muted} />
      </Pressable>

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
        <ListRow
          label={t('credits.title')}
          value={(profile.credit_balance ?? 0).toLocaleString(i18n.language)}
          onPress={() => router.push('/credits')}
        />
        <ListRow label={t('rewards.title')} onPress={() => router.push('/rewards')} />
        <ListRow label={t('profile.settings')} onPress={() => router.push('/settings')} />
      </ListGroup>
    </ScrollView>
  );
}
