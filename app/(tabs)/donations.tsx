import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LoadError } from '@/components/LoadError';
import { Button } from '@/components/Button';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { EventCard } from '@/components/EventCard';
import { RequestCard } from '@/components/RequestCard';
import { palette } from '@/constants/theme';
import { isNetworkError } from '@/lib/errors';
import { deleteDonation, type Donation, useDonationHistory } from '@/lib/donations';
import { useGoingEvents, useHostedHistory } from '@/lib/events';
import { toIsoDate } from '@/lib/profile';
import type { BloodRequest } from '@/lib/requests';

export default function DonationsScreen() {
  const { t, i18n } = useTranslation();
  const { top } = useSafeAreaInsets();
  const { data, failed, offline, reload } = useDonationHistory();
  const going = useGoingEvents();
  const hosted = useHostedHistory();
  const [removing, setRemoving] = useState<Donation>();
  const [error, setError] = useState<string>();

  const lang = i18n.language;
  const longDate = (iso: string) =>
    new Date(iso.length === 10 ? `${iso}T00:00:00` : iso).toLocaleDateString(lang, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

  if (!data) {
    return (
      <TabScreen top={top} title={t('donations.title')}>
        {failed ? (
          <LoadError offline={offline} onRetry={reload} />
        ) : (
          <ActivityIndicator color={palette.primary} />
        )}
      </TabScreen>
    );
  }

  const now = new Date();
  const isOpen = (e: { status: string; ends_at: string }) =>
    (e.status === 'pending' || e.status === 'approved') && new Date(e.ends_at) > now;
  // Hosted drives arrive newest first; the ones still to come read better soonest first.
  const hosting = (hosted.data ?? []).filter(isOpen).reverse();
  const hostedPast = (hosted.data ?? []).filter((e) => !isOpen(e));
  const loggedRequests = new Set(data.donations.map((d) => d.request_id));
  const upcoming = data.accepted.filter(
    (r) => r.status === 'approved' && new Date(r.needed_by) > now,
  );
  // Past requests the donor accepted but hasn't logged yet.
  const toConfirm = data.accepted.filter(
    (r) => new Date(r.needed_by) <= now && !loggedRequests.has(r.id),
  );

  const confirmDonated = (r: BloodRequest) =>
    router.push({
      pathname: '/log-donation',
      params: {
        requestId: r.id,
        place: r.hospital_name,
        date: toIsoDate(new Date(r.needed_by)),
      },
    });

  return (
    <TabScreen top={top} title={t('donations.title')} error={error}>
      <Button label={t('donations.log')} onPress={() => router.push('/log-donation')} />

      {upcoming.length ? (
        <Section title={t('donations.upcoming')}>
          {upcoming.map((r) => (
            <RequestCard key={r.id} request={r} />
          ))}
        </Section>
      ) : null}

      {going.data?.length ? (
        <Section title={t('donations.drives')}>
          {going.data.map((e) => (
            <EventCard key={e.id} event={e} />
          ))}
        </Section>
      ) : null}

      {hosting.length ? (
        <Section title={t('donations.hosting')}>
          {hosting.map((e) => (
            <EventCard
              key={e.id}
              event={e}
              status={
                e.status === 'approved' && new Date(e.starts_at) <= now
                  ? t('events.happeningNow')
                  : t(`events.status.${e.status}`)
              }
            />
          ))}
        </Section>
      ) : null}

      {toConfirm.length ? (
        <Section title={t('donations.toConfirm')}>
          {toConfirm.map((r) => (
            <View key={r.id} className="gap-3 rounded-3xl bg-peri p-4">
              <View>
                <Text className="font-display-bold text-base text-ink">
                  {r.hospital_name}
                </Text>
                <Text className="font-body text-sm text-muted">
                  {t('donations.acceptedFor', {
                    group: r.blood_group,
                    date: longDate(r.needed_by),
                  })}
                </Text>
              </View>
              <Button label={t('donations.iDonated')} onPress={() => confirmDonated(r)} />
            </View>
          ))}
        </Section>
      ) : null}

      <Section title={t('donations.history')}>
        {data.donations.length ? (
          <View className="overflow-hidden rounded-2xl border border-line bg-surface">
            {data.donations.map((d, i) => (
              <View
                key={d.id}
                className={`flex-row items-center gap-3 px-4 py-3 ${i ? 'border-t border-line' : ''}`}
              >
                <Ionicons name="water" size={22} color={palette.coral} />
                <View className="flex-1">
                  <Text className="font-body-semibold text-base text-ink">
                    {d.place_name}
                  </Text>
                  <Text className="font-body text-sm text-muted">
                    {longDate(d.donated_on)} · {t(`logDonation.places.${d.place_type}`)}
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('donations.delete')}
                  onPress={() => setRemoving(d)}
                  hitSlop={8}
                  className="h-11 w-11 items-center justify-center"
                >
                  <Ionicons name="trash-outline" size={20} color={palette.muted} />
                </Pressable>
              </View>
            ))}
          </View>
        ) : (
          <Text className="font-body text-base text-muted">{t('donations.empty')}</Text>
        )}
      </Section>

      {hostedPast.length ? (
        <Section title={t('donations.hosted')}>
          {hostedPast.map((e) => (
            <EventCard
              key={e.id}
              event={e}
              status={
                e.status === 'approved'
                  ? t('events.endedShort')
                  : t(`events.status.${e.status}`)
              }
            />
          ))}
        </Section>
      ) : null}

      <ConfirmSheet
        visible={!!removing}
        title={t('donations.deleteConfirm')}
        body={
          removing
            ? `${removing.place_name} · ${longDate(removing.donated_on)}`
            : undefined
        }
        confirmLabel={t('donations.delete')}
        onConfirm={async () => {
          if (!removing) return;
          setError(undefined);
          try {
            await deleteDonation(removing.id);
          } catch (e) {
            setError(
              isNetworkError(e) ? t('errors.network') : t('donations.deleteFailed'),
            );
          }
          reload();
        }}
        onClose={() => setRemoving(undefined)}
      />
    </TabScreen>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View className="gap-2.5">
      <Text className="font-display-bold text-lg text-ink">{title}</Text>
      {children}
    </View>
  );
}

function TabScreen({
  top,
  title,
  error,
  children,
}: {
  top: number;
  title: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <ScrollView
      className="flex-1 bg-bg"
      contentContainerClassName="gap-5 px-5 pb-8"
      contentContainerStyle={{ paddingTop: top + 12 }}
    >
      <Text className="font-display text-3xl text-ink">{title}</Text>
      {error ? (
        <Text
          accessibilityLiveRegion="polite"
          className="rounded-xl bg-coral-tint px-4 py-3 font-body text-sm text-coral"
        >
          {error}
        </Text>
      ) : null}
      {children}
    </ScrollView>
  );
}
