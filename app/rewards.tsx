import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Modal, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LoadError } from '@/components/LoadError';
import { Button } from '@/components/Button';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { CreditsNote } from '@/components/CreditsNote';
import { FormScreen } from '@/components/FormScreen';
import { palette } from '@/constants/theme';
import { isNetworkError } from '@/lib/errors';
import { useProfile } from '@/lib/profile';
import { type Offer, redeemOffer, useRewards } from '@/lib/rewards';

const categoryIcon: Record<Offer['category'], keyof typeof Ionicons.glyphMap> = {
  insurance: 'shield-checkmark',
  pharmacy: 'medkit',
  health_check: 'pulse',
  lab: 'flask',
  other: 'gift',
};

export default function RewardsScreen() {
  const { t, i18n } = useTranslation();
  const { bottom } = useSafeAreaInsets();
  const { profile, reload: reloadProfile } = useProfile();
  const rewards = useRewards();
  const [asking, setAsking] = useState<Offer>();
  const [busy, setBusy] = useState<string>();
  const [error, setError] = useState<string>();
  const [code, setCode] = useState<{ code: string; offer: Offer }>();
  const balance = profile?.credit_balance ?? 0;
  const fmt = (n: number) => n.toLocaleString(i18n.language);

  const redeem = async (offer: Offer) => {
    setBusy(offer.id);
    setError(undefined);
    try {
      const r = await redeemOffer(offer.id);
      setCode({ code: r.code, offer });
      await Promise.all([rewards.reload(), reloadProfile()]);
    } catch (e) {
      const hint = (e as { hint?: string }).hint;
      setError(
        isNetworkError(e)
          ? t('errors.network')
          : t(`rewards.errors.${hint}`, { defaultValue: t('rewards.errors.generic') }),
      );
    } finally {
      setBusy(undefined);
    }
  };

  return (
    <FormScreen title={t('rewards.title')} subtitle={t('rewards.subtitle')} error={error}>
      <View className="flex-row items-center justify-between rounded-3xl bg-peri p-4">
        <Text className="font-body-semibold text-base text-ink">
          {t('rewards.balance')}
        </Text>
        <Text className="font-display text-2xl text-primary">
          {t('credits.amount', { count: balance, formatted: fmt(balance) })}
        </Text>
      </View>

      <CreditsNote />

      {rewards.data?.redemptions.length ? (
        <View className="gap-2.5">
          <Text className="font-display-bold text-lg text-ink">{t('rewards.yours')}</Text>
          <View className="overflow-hidden rounded-2xl border border-line bg-surface">
            {rewards.data.redemptions.map((r, i) => (
              <View
                key={r.id}
                className={`gap-1 px-4 py-3 ${i ? 'border-t border-line' : ''}`}
              >
                <Text className="font-body-semibold text-base text-ink">
                  {r.offer?.title ?? ''}
                </Text>
                <Text className="font-body text-sm text-muted">
                  {[
                    r.offer?.partner,
                    new Date(r.created_at).toLocaleDateString(i18n.language, {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    }),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
                <Text
                  selectable
                  className="mt-1 self-start rounded-lg bg-peri px-3 py-1 font-display-bold text-lg tracking-widest text-ink"
                >
                  {r.code}
                </Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      <View className="gap-2.5">
        <Text className="font-display-bold text-lg text-ink">{t('rewards.offers')}</Text>
        {!rewards.data && !rewards.failed ? (
          <ActivityIndicator color={palette.primary} />
        ) : rewards.failed ? (
          <LoadError offline={rewards.offline} onRetry={rewards.reload} />
        ) : !rewards.data?.offers.length ? (
          <Text className="font-body text-base text-muted">{t('rewards.empty')}</Text>
        ) : (
          rewards.data.offers.map((o) => {
            const short = o.cost - balance;
            const soldOut = o.stock !== null && o.stock <= 0;
            return (
              <View key={o.id} className="gap-3 rounded-3xl bg-surface p-4">
                <View className="flex-row items-start gap-3">
                  <View className="h-11 w-11 items-center justify-center rounded-2xl bg-peri">
                    <Ionicons
                      name={categoryIcon[o.category]}
                      size={22}
                      color={palette.primary}
                    />
                  </View>
                  <View className="flex-1 gap-0.5">
                    <Text className="font-body-semibold text-sm text-muted">
                      {o.partner}
                    </Text>
                    <Text className="font-display-bold text-base text-ink">
                      {o.title}
                    </Text>
                    {o.description ? (
                      <Text className="font-body text-sm text-muted">
                        {o.description}
                      </Text>
                    ) : null}
                  </View>
                </View>
                <View className="flex-row items-center justify-between gap-3">
                  <Text className="font-display-bold text-base text-primary">
                    {t('credits.amount', { count: o.cost, formatted: fmt(o.cost) })}
                  </Text>
                  {soldOut ? (
                    <Text className="font-body-semibold text-sm text-muted">
                      {t('rewards.soldOut')}
                    </Text>
                  ) : short > 0 ? (
                    <Text className="font-body-semibold text-sm text-muted">
                      {t('rewards.needMore', { count: short, formatted: fmt(short) })}
                    </Text>
                  ) : (
                    <Pressable
                      accessibilityRole="button"
                      disabled={busy === o.id}
                      onPress={() => setAsking(o)}
                      className="h-10 items-center justify-center rounded-full bg-primary px-5 active:opacity-80"
                    >
                      {busy === o.id ? (
                        <ActivityIndicator color={palette['on-primary']} />
                      ) : (
                        <Text className="font-body-semibold text-sm text-on-primary">
                          {t('rewards.redeem')}
                        </Text>
                      )}
                    </Pressable>
                  )}
                </View>
              </View>
            );
          })
        )}
      </View>

      <ConfirmSheet
        visible={!!asking}
        title={
          asking
            ? t('rewards.confirm', {
                title: asking.title,
                count: asking.cost,
                formatted: fmt(asking.cost),
              })
            : ''
        }
        body={asking?.terms ?? undefined}
        confirmLabel={t('rewards.redeem')}
        onConfirm={() => asking && redeem(asking)}
        onClose={() => setAsking(undefined)}
      />

      {/* The code to show the partner, right after redeeming. */}
      <Modal
        visible={!!code}
        transparent
        animationType="fade"
        onRequestClose={() => setCode(undefined)}
      >
        <View className="flex-1 justify-end bg-black/30">
          <View
            className="gap-4 rounded-t-3xl bg-surface px-5 pt-6"
            style={{ paddingBottom: bottom + 16 }}
          >
            <View className="items-center gap-2">
              <Ionicons name="gift" size={36} color={palette.coral} />
              <Text className="text-center font-display-bold text-xl text-ink">
                {code?.offer.title}
              </Text>
              <Text className="text-center font-body text-base text-muted">
                {t('rewards.showCode', { partner: code?.offer.partner })}
              </Text>
              <Text
                selectable
                className="rounded-xl bg-peri px-5 py-2 font-display text-3xl tracking-widest text-ink"
              >
                {code?.code}
              </Text>
            </View>
            <Button label={t('rewards.done')} onPress={() => setCode(undefined)} />
          </View>
        </View>
      </Modal>
    </FormScreen>
  );
}
