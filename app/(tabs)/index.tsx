import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { EligibilityCard } from '@/components/EligibilityCard';
import { RequestCard } from '@/components/RequestCard';
import { palette } from '@/constants/theme';
import { badges, level, LIVES_PER_DONATION, type Stats } from '@/lib/achievements';
import { useDonationHistory } from '@/lib/donations';
import {
  eventTimes,
  useGoingEvents,
  useHostedHistory,
  useNearbyEvents,
  EVENT_RADIUS_KM,
} from '@/lib/events';
import { useProfile } from '@/lib/profile';
import { neededByLabel, useNearbyRequests } from '@/lib/requests';

const NEARBY_REQUEST_KM = 10;

export default function HomeScreen() {
  const { t, i18n } = useTranslation();
  const { top } = useSafeAreaInsets();
  const { profile, failed, reload } = useProfile();
  const history = useDonationHistory();
  const going = useGoingEvents();
  const hosted = useHostedHistory();
  const requests = useNearbyRequests(NEARBY_REQUEST_KM);
  const drives = useNearbyEvents(EVENT_RADIUS_KM);
  const firstName = profile?.full_name.split(/\s+/)[0] ?? '';
  const lang = i18n.language;
  const now = new Date();

  // Requests the user is donating for and drives they're going to, soonest first.
  const comingUp = [
    ...(history.data?.accepted ?? [])
      .filter((r) => r.status === 'approved' && new Date(r.needed_by) > now)
      .map((r) => ({
        key: `r-${r.id}`,
        at: r.needed_by,
        title: r.hospital_name,
        line: t('home.donatingFor', {
          group: r.blood_group,
          when: neededByLabel(r.needed_by, t, lang),
        }),
        href: { pathname: '/request/[id]' as const, params: { id: r.id } },
      })),
    ...(going.data ?? []).map((e) => ({
      key: `e-${e.id}`,
      at: e.starts_at,
      title: e.title,
      line: `${e.venue} · ${eventTimes(e, lang)}`,
      href: { pathname: '/event/[id]' as const, params: { id: e.id } },
    })),
  ].sort((a, b) => a.at.localeCompare(b.at));

  const needed = (requests.data ?? [])
    .filter((r) => r.compatible && r.requester_id !== profile?.id && !r.accepted)
    .slice(0, 3);
  const nearDrives = (drives.data ?? [])
    .filter((e) => !e.going && e.host_id !== profile?.id)
    .slice(0, 2);

  const stats: Stats = {
    donations: history.data?.donations.length ?? 0,
    answered: history.data?.accepted.length ?? 0,
    drives: going.data?.length ?? 0,
    hosted: hosted.data?.length ?? 0,
  };

  return (
    <ScrollView
      className="flex-1 bg-bg"
      contentContainerClassName="gap-6 px-5 pb-8"
      contentContainerStyle={{ paddingTop: top + 12 }}
    >
      <View className="gap-4">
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
      </View>

      {comingUp.length ? (
        <Section title={t('home.comingUp')}>
          <View className="overflow-hidden rounded-3xl bg-surface">
            {comingUp.map((item, i) => (
              <DateRow
                key={item.key}
                at={item.at}
                title={item.title}
                line={item.line}
                first={i === 0}
                onPress={() => router.push(item.href)}
              />
            ))}
          </View>
        </Section>
      ) : null}

      {needed.length ? (
        <Section
          title={t('home.neededNearYou')}
          onSeeAll={() => router.navigate('/requests')}
        >
          {needed.map((r) => (
            <RequestCard key={r.id} request={r} />
          ))}
        </Section>
      ) : null}

      {nearDrives.length ? (
        <Section
          title={t('home.drivesNearYou')}
          onSeeAll={() => router.navigate('/events')}
        >
          <View className="overflow-hidden rounded-3xl bg-surface">
            {nearDrives.map((e, i) => (
              <DateRow
                key={e.id}
                at={e.starts_at}
                title={e.title}
                line={[
                  e.venue,
                  e.km_away !== null ? t('requests.km', { km: e.km_away }) : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
                first={i === 0}
                onPress={() =>
                  router.push({ pathname: '/event/[id]', params: { id: e.id } })
                }
              />
            ))}
          </View>
        </Section>
      ) : null}

      {history.data ? <Impact stats={stats} /> : null}
    </ScrollView>
  );
}

function Section({
  title,
  onSeeAll,
  children,
}: {
  title: string;
  onSeeAll?: () => void;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <View className="gap-3">
      <View className="flex-row items-center justify-between">
        <Text className="font-display-bold text-lg text-ink">{title}</Text>
        {onSeeAll ? (
          <Pressable accessibilityRole="button" onPress={onSeeAll} hitSlop={8}>
            <Text className="font-body-semibold text-sm text-primary">
              {t('home.seeAll')}
            </Text>
          </Pressable>
        ) : null}
      </View>
      {children}
    </View>
  );
}

// Calendar block (SAT / 4 / JAN) with a title and one line, as on the mockup's "Upcoming".
function DateRow({
  at,
  title,
  line,
  first,
  onPress,
}: {
  at: string;
  title: string;
  line: string;
  first: boolean;
  onPress: () => void;
}) {
  const { i18n } = useTranslation();
  const d = new Date(at);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className={`flex-row items-center gap-3.5 p-3.5 active:bg-bg ${first ? '' : 'border-t border-line'}`}
    >
      <View className="w-14 items-center rounded-2xl bg-peri py-1.5">
        <Text className="font-body-bold text-xs uppercase text-primary">
          {d.toLocaleDateString(i18n.language, { weekday: 'short' })}
        </Text>
        <Text className="font-display text-xl text-ink">{d.getDate()}</Text>
        <Text className="font-body-bold text-xs uppercase text-muted">
          {d.toLocaleDateString(i18n.language, { month: 'short' })}
        </Text>
      </View>
      <View className="flex-1 gap-0.5">
        <Text numberOfLines={1} className="font-display-bold text-base text-ink">
          {title}
        </Text>
        <Text numberOfLines={2} className="font-body text-sm text-muted">
          {line}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={palette.muted} />
    </Pressable>
  );
}

function Impact({ stats }: { stats: Stats }) {
  const { t } = useTranslation();
  const { current, next } = level(stats.donations);
  const progress = next ? (stats.donations - current.at) / (next.at - current.at) : 1;
  return (
    <View className="gap-3">
      <Text className="font-display-bold text-lg text-ink">{t('home.impact')}</Text>
      <View className="gap-4 rounded-3xl bg-surface p-4">
        <View className="flex-row">
          <Stat
            value={stats.donations}
            label={t('home.stats.donations', { count: stats.donations })}
          />
          <Stat
            value={stats.donations * LIVES_PER_DONATION}
            label={t('home.stats.lives')}
          />
          <Stat
            value={stats.answered}
            label={t('home.stats.answered', { count: stats.answered })}
          />
        </View>
        <View className="gap-1.5">
          <View className="flex-row items-center justify-between">
            <Text className="font-display-bold text-base text-ink">
              {t(`home.levels.${current.key}`)}
            </Text>
            {next ? (
              <Text className="font-body text-sm text-muted">
                {t('home.toNext', {
                  count: next.at - stats.donations,
                  level: t(`home.levels.${next.key}`),
                })}
              </Text>
            ) : null}
          </View>
          <View className="h-2 overflow-hidden rounded-full bg-peri">
            <View
              className="h-2 rounded-full bg-primary"
              style={{ width: `${progress * 100}%` }}
            />
          </View>
        </View>
      </View>

      <View className="flex-row flex-wrap gap-2">
        {badges.map((b) => {
          const earned = b.earned(stats);
          return (
            <View
              key={b.key}
              accessible
              accessibilityLabel={`${t(`home.badges.${b.key}.name`)}, ${t(earned ? 'home.earned' : 'home.locked')}`}
              className={`w-[23%] grow items-center gap-1 rounded-2xl p-2.5 ${earned ? 'bg-surface' : 'bg-peri opacity-60'}`}
            >
              <Ionicons
                name={earned ? b.icon : 'lock-closed-outline'}
                size={24}
                color={earned ? palette.coral : palette.muted}
              />
              <Text
                numberOfLines={2}
                className="text-center font-body-semibold text-xs text-ink"
              >
                {t(`home.badges.${b.key}.name`)}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <View className="flex-1 items-center gap-0.5">
      <Text className="font-display text-2xl text-ink">{value}</Text>
      <Text className="text-center font-body text-xs text-muted">{label}</Text>
    </View>
  );
}
