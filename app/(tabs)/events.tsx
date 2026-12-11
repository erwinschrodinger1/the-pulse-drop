import { Ionicons } from '@expo/vector-icons';
import { router, useNavigation } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LoadError } from '@/components/LoadError';
import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { EventCard } from '@/components/EventCard';
import { MapPopup, PinsMap } from '@/components/PinsMap';
import { palette } from '@/constants/theme';
import { isNetworkError } from '@/lib/errors';
import { useSession } from '@/lib/auth';
import {
  type BloodEvent,
  EVENT_RADIUS_KM,
  eventWhen,
  joinEvent,
  leaveEvent,
  startsBy,
  useAllEvents,
  useNearbyEvents,
  type When,
} from '@/lib/events';
import { useProfile } from '@/lib/profile';
import { radiiKm } from '@/lib/requests';

export default function EventsScreen() {
  const { t, i18n } = useTranslation();
  const { top } = useSafeAreaInsets();
  const userId = useSession().session?.user.id;
  const { profile } = useProfile();
  const [mode, setMode] = useState<'list' | 'map'>('list');
  const [radius, setRadius] = useState<number | 'all'>(EVENT_RADIUS_KM);
  const [when, setWhen] = useState<When>('any');
  const [widenedFrom, setWidenedFrom] = useState<number | null>(null);
  // Widening only happens on arrival; a distance picked by hand stays, even if it's empty.
  const [autoWiden, setAutoWiden] = useState(true);
  const navigation = useNavigation();
  useEffect(
    () =>
      navigation.addListener('tabPress' as never, () => {
        setRadius(EVENT_RADIUS_KM);
        setWidenedFrom(null);
        setAutoWiden(true);
      }),
    [navigation],
  );
  const showAll = radius === 'all';
  const nearby = useNearbyEvents(showAll ? 0 : radius);
  const all = useAllEvents(showAll, when);
  const [asking, setAsking] = useState<BloodEvent>();
  const [busy, setBusy] = useState<string>();
  const [error, setError] = useState<string>();

  const toggle = async (e: BloodEvent) => {
    if (!userId) return;
    setBusy(e.id);
    setError(undefined);
    try {
      await (e.going ? leaveEvent(e.id, userId) : joinEvent(e.id));
      await (showAll ? all.reload() : nearby.reload());
    } catch (e) {
      setError(isNetworkError(e) ? t('errors.network') : t('events.errors.generic'));
    } finally {
      setBusy(undefined);
    }
  };

  const by = startsBy(when);
  const events = showAll
    ? all.items
    : (nearby.data ?? []).filter((e) => !by || new Date(e.starts_at) <= by);
  const noHome = profile && !profile.home_location && !showAll;
  const toggleWhen = (w: When) => setWhen(when === w ? 'any' : w);

  // On arrival, nothing within this distance: step out to the next one (5 → 10 → 30 km → All),
  // so the first view is never empty unless there are no upcoming drives anywhere.
  useEffect(() => {
    if (!autoWiden || showAll || noHome || !nearby.data || events.length) return;
    const next =
      radiiKm[radiiKm.indexOf(radius as (typeof radiiKm)[number]) + 1] ?? 'all';
    setWidenedFrom((from) => from ?? (radius as number));
    setRadius(next);
  }, [autoWiden, showAll, noHome, nearby.data, events.length, radius]);

  const chooseRadius = (r: number | 'all') => {
    setAutoWiden(false);
    setWidenedFrom(null);
    setRadius(r);
  };

  const header = (
    <View className="gap-3 px-5" style={{ paddingTop: top + 12 }}>
      <View className="flex-row items-center justify-between">
        <Text className="font-display text-3xl text-ink">{t('events.title')}</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/event/new')}
          className="h-10 flex-row items-center gap-1 rounded-full bg-primary px-4 active:opacity-80"
        >
          <Ionicons name="add" size={18} color={palette['on-primary']} />
          <Text className="font-body-semibold text-sm text-on-primary">
            {t('events.host')}
          </Text>
        </Pressable>
      </View>
      <Text className="font-body text-base text-muted">
        {showAll ? t('events.subtitleAll') : t('events.subtitle', { km: radius })}
      </Text>
      {widenedFrom !== null ? (
        <Text className="font-body text-sm text-primary">
          {t('events.widened', { km: widenedFrom })}
        </Text>
      ) : null}
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View className="flex-row gap-2">
          <Chip
            label={t(mode === 'list' ? 'requests.showMap' : 'requests.showList')}
            selected={false}
            onPress={() => setMode(mode === 'list' ? 'map' : 'list')}
          />
          {radiiKm.map((km) => (
            <Chip
              key={km}
              label={t('requests.km', { km })}
              selected={radius === km}
              onPress={() => chooseRadius(km)}
            />
          ))}
          <Chip
            label={t('requests.all')}
            selected={showAll}
            onPress={() => chooseRadius('all')}
          />
          <Chip
            label={t('requests.today')}
            selected={when === 'today'}
            onPress={() => toggleWhen('today')}
          />
          <Chip
            label={t('events.thisWeek')}
            selected={when === 'week'}
            onPress={() => toggleWhen('week')}
          />
        </View>
      </ScrollView>
      {error ? (
        <Text className="rounded-xl bg-coral-tint px-4 py-3 font-body text-sm text-coral">
          {error}
        </Text>
      ) : null}
    </View>
  );

  const confirm = (
    <ConfirmSheet
      visible={!!asking}
      title={asking?.going ? t('events.leaveConfirm') : t('events.joinConfirm')}
      body={asking ? asking.title : undefined}
      confirmLabel={asking?.going ? t('events.leaveAction') : t('events.imGoing')}
      onConfirm={() => asking && toggle(asking)}
      onClose={() => setAsking(undefined)}
    />
  );

  if (noHome) {
    return (
      <View className="flex-1 gap-4 bg-bg">
        {header}
        <View className="mx-5 gap-3 rounded-3xl bg-peri p-4">
          <Text className="font-body text-base text-ink">{t('events.needHome')}</Text>
          <Button
            label={t('profile.editProfile')}
            onPress={() => router.push('/edit-profile')}
          />
        </View>
      </View>
    );
  }

  if (mode === 'map') {
    return (
      <View className="flex-1 gap-3 bg-bg">
        {header}
        <PinsMap
          color={palette.primary}
          labelColor={palette['on-primary']}
          pins={events.map((e) => ({
            id: e.id,
            lngLat: [e.venue_point.lng, e.venue_point.lat],
            label: String(new Date(e.starts_at).getDate()),
            ring: e.going,
          }))}
          popup={(id, close) => {
            const e = events.find((x) => x.id === id)!;
            return (
              <MapPopup
                title={e.title}
                line={[
                  e.venue,
                  e.km_away !== null ? t('requests.km', { km: e.km_away }) : null,
                  eventWhen(e, i18n.language),
                ]
                  .filter(Boolean)
                  .join(' · ')}
                onMore={() =>
                  router.push({ pathname: '/event/[id]', params: { id: e.id } })
                }
                onClose={close}
              />
            );
          }}
        />
        {confirm}
      </View>
    );
  }

  const loadingFirst = showAll
    ? all.locating || (all.loading && !all.items.length)
    : !nearby.data && !nearby.failed;
  const failed = showAll ? all.failed && !all.items.length : nearby.failed;

  return (
    <>
      <FlatList
        className="flex-1 bg-bg"
        contentContainerClassName="gap-4 pb-8"
        data={events}
        keyExtractor={(e) => e.id}
        renderItem={({ item: e }) => (
          <View className="px-5">
            <EventCard
              event={e}
              busy={busy === e.id}
              onToggleGoing={e.host_id === userId ? undefined : () => setAsking(e)}
            />
          </View>
        )}
        // Infinite scroll for "All"; radius lists arrive in one go.
        onEndReached={showAll ? all.loadMore : undefined}
        onEndReachedThreshold={0.5}
        ListHeaderComponent={header}
        ListEmptyComponent={
          <View className="px-5">
            {loadingFirst ? (
              <ActivityIndicator color={palette.primary} />
            ) : failed ? (
              <LoadError
                offline={showAll ? all.offline : nearby.offline}
                onRetry={showAll ? all.reload : nearby.reload}
              />
            ) : (
              <Text className="py-6 text-center font-body text-base text-muted">
                {t('events.empty')}
              </Text>
            )}
          </View>
        }
        ListFooterComponent={
          <View className="gap-4">
            {showAll && all.loading && all.items.length ? (
              <ActivityIndicator color={palette.primary} />
            ) : null}
            {showAll && all.failed && all.items.length ? (
              <View className="px-5">
                <LoadError offline={all.offline} onRetry={all.loadMore} />
              </View>
            ) : null}
          </View>
        }
      />
      {confirm}
    </>
  );
}
