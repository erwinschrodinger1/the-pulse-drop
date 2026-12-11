import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Text, View } from 'react-native';

import { LoadError } from '@/components/LoadError';
import { Button } from '@/components/Button';
import { CreditsNote } from '@/components/CreditsNote';
import { FormScreen } from '@/components/FormScreen';
import { LevelProgress } from '@/components/LevelProgress';
import { palette } from '@/constants/theme';
import {
  CREDIT_AMOUNTS,
  type CreditReason,
  creditSubject,
  useCreditHistory,
} from '@/lib/credits';
import { useProfile } from '@/lib/profile';

const icons: Record<CreditReason, keyof typeof Ionicons.glyphMap> = {
  donation: 'water',
  request_donation: 'heart',
  referral_accept: 'share-social',
  drive_join: 'people',
  drive_enrolment: 'megaphone',
  drive_referral: 'share-social',
  redemption: 'gift',
  verification: 'shield-checkmark',
};

// The order "How to earn" lists them in.
const earnOrder: Exclude<CreditReason, 'redemption'>[] = [
  'donation',
  'request_donation',
  'verification',
  'referral_accept',
  'drive_enrolment',
  'drive_join',
  'drive_referral',
];

export default function CreditsScreen() {
  const { t, i18n } = useTranslation();
  const { profile } = useProfile();
  const history = useCreditHistory();
  const credits = profile?.credit_balance ?? 0;

  return (
    <FormScreen title={t('credits.title')}>
      <View className="gap-4 rounded-3xl bg-surface p-4">
        {profile ? (
          <LevelProgress earned={profile.credits_earned ?? 0} balance={credits} />
        ) : (
          <ActivityIndicator color={palette.primary} />
        )}
        <Button label={t('rewards.open')} onPress={() => router.push('/rewards')} />
      </View>

      <CreditsNote />

      <View className="gap-2.5">
        <Text className="font-display-bold text-lg text-ink">
          {t('credits.howToEarn')}
        </Text>
        <View className="overflow-hidden rounded-2xl border border-line bg-surface">
          {earnOrder.map((reason, i) => (
            <View
              key={reason}
              className={`flex-row items-center gap-3 px-4 py-3 ${i ? 'border-t border-line' : ''}`}
            >
              <Ionicons name={icons[reason]} size={20} color={palette.coral} />
              <Text className="flex-1 font-body text-base text-ink">
                {t(`credits.earn.${reason}`)}
              </Text>
              <Text className="font-display-bold text-base text-primary">
                +{CREDIT_AMOUNTS[reason]}
              </Text>
            </View>
          ))}
        </View>
      </View>

      <View className="gap-2.5">
        <Text className="font-display-bold text-lg text-ink">{t('credits.history')}</Text>
        {!history.data && !history.failed ? (
          <ActivityIndicator color={palette.primary} />
        ) : history.failed ? (
          <LoadError offline={history.offline} onRetry={history.reload} />
        ) : !history.data?.length ? (
          <Text className="font-body text-base text-muted">{t('credits.empty')}</Text>
        ) : (
          <View className="overflow-hidden rounded-2xl border border-line bg-surface">
            {history.data.map((e, i) => {
              const subject = creditSubject(e);
              return (
                <View
                  key={e.id}
                  className={`flex-row items-center gap-3 px-4 py-3 ${i ? 'border-t border-line' : ''}`}
                >
                  <Ionicons name={icons[e.reason]} size={20} color={palette.coral} />
                  <View className="flex-1">
                    <Text className="font-body-semibold text-base text-ink">
                      {t(`credits.reasons.${e.reason}`)}
                    </Text>
                    <Text numberOfLines={1} className="font-body text-sm text-muted">
                      {[
                        subject,
                        new Date(e.created_at).toLocaleDateString(i18n.language, {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        }),
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </Text>
                  </View>
                  <Text
                    className={`font-display-bold text-base ${e.amount > 0 ? 'text-ok' : 'text-coral'}`}
                  >
                    {e.amount > 0 ? `+${e.amount}` : e.amount}
                  </Text>
                </View>
              );
            })}
          </View>
        )}
      </View>
    </FormScreen>
  );
}
