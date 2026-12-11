import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { daysUntil, formatDate, type Profile } from '@/lib/profile';

const COOLDOWN_DAYS = 90; // matches public.eligibility_issues

export function EligibilityCard({ profile }: { profile: Profile }) {
  const { t, i18n } = useTranslation();
  const issues = profile.eligibility_issues ?? [];
  const lang = i18n.language;

  const chip = (
    <View className="h-14 w-14 items-center justify-center rounded-[22px] bg-coral">
      <Text className="font-display text-xl text-on-coral">
        {profile.blood_group ?? '?'}
      </Text>
    </View>
  );

  if (issues.includes('incomplete')) {
    return (
      <View className="gap-3 rounded-3xl bg-peri p-4">
        <Text className="font-body text-base text-ink">
          {t('eligibility.incomplete')}
        </Text>
        <Button
          label={t('eligibility.completeProfile')}
          onPress={() => router.push('/edit-profile')}
        />
      </View>
    );
  }

  if (
    issues.includes('recent_donation') &&
    profile.next_eligible_on &&
    profile.last_donated_at
  ) {
    const days = daysUntil(profile.next_eligible_on);
    const progress = Math.min(1, Math.max(0, (COOLDOWN_DAYS - days) / COOLDOWN_DAYS));
    return (
      <View className="gap-3 rounded-3xl bg-peri p-4">
        <View className="flex-row items-center gap-3.5">
          {chip}
          <View className="flex-1">
            <Text className="font-body-semibold text-sm text-muted">
              {t('eligibility.nextDonation')}
            </Text>
            <Text className="font-display text-xl text-ink">
              {formatDate(profile.next_eligible_on, lang)} ·{' '}
              {t('eligibility.inDays', { count: days })}
            </Text>
          </View>
        </View>
        <View className="h-2 overflow-hidden rounded-full bg-surface">
          <View
            className="h-2 rounded-full bg-primary"
            style={{ width: `${progress * 100}%` }}
          />
        </View>
        <Text className="font-body text-sm text-muted">
          {t('eligibility.lastDonated', {
            date: formatDate(profile.last_donated_at, lang),
          })}
        </Text>
      </View>
    );
  }

  // Age or weight rules out donating; unavailable is a pause the donor can undo.
  const blocking = issues.find(
    (i) => i === 'age' || i === 'weight' || i === 'unavailable',
  );
  if (blocking) {
    return (
      <View className="gap-3 rounded-3xl bg-peri p-4">
        <View className="flex-row items-center gap-3.5">
          {chip}
          <Text className="flex-1 font-body text-base text-ink">
            {t(`eligibility.${blocking}`)}
          </Text>
        </View>
        {blocking === 'unavailable' ? (
          <Button
            variant="secondary"
            label={t('profile.editProfile')}
            onPress={() => router.push('/edit-profile')}
          />
        ) : null}
      </View>
    );
  }

  return (
    <View className="flex-row items-center gap-3.5 rounded-3xl bg-ok-tint p-4">
      {chip}
      <Text className="flex-1 font-display-bold text-lg text-ok">
        {t('eligibility.eligibleNow')}
      </Text>
    </View>
  );
}
