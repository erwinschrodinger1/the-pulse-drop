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

import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { MapPopup, PinsMap } from '@/components/PinsMap';
import { RequestCard, requestMeta, UrgencyBadge } from '@/components/RequestCard';
import { palette } from '@/constants/theme';
import { useProfile } from '@/lib/profile';
import {
  type BloodRequest,
  isToday,
  radiiKm,
  useAllRequests,
  useMyRequests,
  useNearbyRequests,
} from '@/lib/requests';

const DEFAULT_RADIUS = 10;

export default function RequestsScreen() {
  const { t } = useTranslation();
  const { top } = useSafeAreaInsets();
  const { profile } = useProfile();
  const [mode, setMode] = useState<'list' | 'map'>('list');
  const [radius, setRadius] = useState<number | 'all'>(DEFAULT_RADIUS);
  const [compatibleOnly, setCompatibleOnly] = useState(true);
  const [todayOnly, setTodayOnly] = useState(false);
  const [widenedFrom, setWidenedFrom] = useState<number | null>(null);
  // Widening only happens on arrival; a distance picked by hand stays, even if it's empty.
  const [autoWiden, setAutoWiden] = useState(true);
  const navigation = useNavigation();
  useEffect(
    () =>
      navigation.addListener('tabPress' as never, () => {
        setRadius(DEFAULT_RADIUS);
        setWidenedFrom(null);
        setAutoWiden(true);
      }),
    [navigation],
  );
  const showAll = radius === 'all';
  const nearby = useNearbyRequests(showAll ? 0 : radius);
  const all = useAllRequests(showAll, {
    compatibleOnly,
    todayOnly,
    excludeRequester: profile?.id,
  });
  const mine = useMyRequests();

  const nearbyRequests = (nearby.data ?? []).filter(
    (r) =>
      (!compatibleOnly || r.compatible) &&
      (!todayOnly || isToday(r.needed_by)) &&
      r.requester_id !== profile?.id,
  );
  const requests = showAll ? all.items : nearbyRequests;
  const noHome = profile && !profile.home_location && !showAll;

  // On arrival, nothing within this distance: step out to the next one (5 → 10 → 30 km → All),
  // so the first view is never empty unless there are no open requests anywhere.
  useEffect(() => {
    if (!autoWiden || showAll || noHome || !nearby.data || nearbyRequests.length) return;
    const next =
      radiiKm[radiiKm.indexOf(radius as (typeof radiiKm)[number]) + 1] ?? 'all';
    setWidenedFrom((from) => from ?? (radius as number));
    setRadius(next);
  }, [autoWiden, showAll, noHome, nearby.data, nearbyRequests.length, radius]);

  const chooseRadius = (r: number | 'all') => {
    setAutoWiden(false);
    setWidenedFrom(null);
    setRadius(r);
  };

  const header = (
    <View className="gap-3 px-5" style={{ paddingTop: top + 12 }}>
      <View className="flex-row items-center justify-between">
        <Text className="font-display text-3xl text-ink">{t('requests.title')}</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/request/new')}
          className="h-10 flex-row items-center gap-1 rounded-full bg-primary px-4 active:opacity-80"
        >
          <Ionicons name="add" size={18} color={palette['on-primary']} />
          <Text className="font-body-semibold text-sm text-on-primary">
            {t('requests.new')}
          </Text>
        </Pressable>
      </View>
      <Text className="font-body text-base text-muted">{t('requests.subtitle')}</Text>
      {widenedFrom !== null ? (
        <Text className="font-body text-sm text-primary">
          {t('requests.widened', { km: widenedFrom })}
        </Text>
      ) : null}
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View className="flex-row gap-2">
          <Chip
            label={t(mode === 'list' ? 'requests.showMap' : 'requests.showList')}
            selected={false}
            onPress={() => setMode(mode === 'list' ? 'map' : 'list')}
          />
          {profile?.blood_group ? (
            <Chip
              label={t('requests.compatibleWith', { group: profile.blood_group })}
              selected={compatibleOnly}
              onPress={() => setCompatibleOnly(!compatibleOnly)}
            />
          ) : null}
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
            selected={todayOnly}
            onPress={() => setTodayOnly(!todayOnly)}
          />
        </View>
      </ScrollView>
    </View>
  );

  if (noHome) {
    return (
      <View className="flex-1 gap-4 bg-bg">
        {header}
        <View className="mx-5 gap-3 rounded-3xl bg-peri p-4">
          <Text className="font-body text-base text-ink">{t('requests.needHome')}</Text>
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
        <RequestsMap requests={requests} />
      </View>
    );
  }

  const loadingFirst = showAll
    ? all.locating || (all.loading && !all.items.length)
    : !nearby.data && !nearby.failed;
  const failed = showAll ? all.failed && !all.items.length : nearby.failed;

  return (
    <FlatList
      className="flex-1 bg-bg"
      contentContainerClassName="gap-3 pb-8"
      data={requests}
      keyExtractor={(r) => r.id}
      renderItem={({ item }) => (
        <View className="px-5">
          <RequestCard request={item} />
        </View>
      )}
      // Infinite scroll for "All"; radius lists arrive in one go.
      onEndReached={showAll ? all.loadMore : undefined}
      onEndReachedThreshold={0.5}
      ListHeaderComponent={
        <View className="gap-3 pb-1">
          {header}
          {showAll && !all.locating ? (
            <Text className="px-5 font-body text-sm text-muted">
              {t('requests.allHint')}
            </Text>
          ) : null}
        </View>
      }
      ListEmptyComponent={
        <View className="px-5">
          {loadingFirst ? (
            <ActivityIndicator color={palette.primary} />
          ) : failed ? (
            <Button
              variant="secondary"
              label={t('profile.retry')}
              onPress={showAll ? all.reload : nearby.reload}
            />
          ) : (
            <Text className="py-6 text-center font-body text-base text-muted">
              {t(showAll ? 'requests.emptyAll' : 'requests.empty')}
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
              <Button
                variant="secondary"
                label={t('profile.retry')}
                onPress={all.loadMore}
              />
            </View>
          ) : null}
          <Text className="px-5 text-center font-body text-xs text-muted">
            {t('requests.checkedNote')}
          </Text>
          {mine.data?.length ? (
            <View className="gap-3 px-5">
              <Text className="font-display-bold text-lg text-ink">
                {t('requests.yours')}
              </Text>
              {mine.data.map((r) => (
                <RequestCard
                  key={r.id}
                  request={r}
                  status={t(`requests.status.${r.status}`)}
                />
              ))}
            </View>
          ) : null}
        </View>
      }
    />
  );
}

function RequestsMap({ requests }: { requests: BloodRequest[] }) {
  const { t, i18n } = useTranslation();
  return (
    <PinsMap
      color={palette.coral}
      labelColor={palette['on-coral']}
      pins={requests.map((r) => ({
        id: r.id,
        lngLat: [r.hospital_point.lng, r.hospital_point.lat],
        label: r.blood_group,
        ring: r.urgency === 'critical',
      }))}
      popup={(id, close) => {
        const r = requests.find((x) => x.id === id)!;
        return (
          <MapPopup
            title={r.hospital_name}
            badge={<UrgencyBadge urgency={r.urgency} />}
            line={`${r.blood_group} · ${requestMeta(r, t, i18n.language)}`}
            onMore={() =>
              router.push({ pathname: '/request/[id]', params: { id: r.id } })
            }
            onClose={close}
          />
        );
      }}
    />
  );
}
