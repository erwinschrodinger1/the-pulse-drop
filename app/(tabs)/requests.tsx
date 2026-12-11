import { Ionicons } from '@expo/vector-icons';
import { Camera, GeoJSONSource, Layer, Map } from '@maplibre/maplibre-react-native';
import { router } from 'expo-router';
import { useState } from 'react';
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
import { RequestCard, requestMeta, UrgencyBadge } from '@/components/RequestCard';
import { palette } from '@/constants/theme';
import { useProfile } from '@/lib/profile';
import {
  type BloodRequest,
  isToday,
  MAP_STYLE,
  radiiKm,
  useAllRequests,
  useMyRequests,
  useNearbyRequests,
} from '@/lib/requests';

const KATHMANDU: [number, number] = [85.324, 27.7172];

function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      className={`h-10 justify-center rounded-full px-4 ${selected ? 'bg-ink' : 'border border-line bg-surface'}`}
    >
      <Text
        className={`font-body-semibold text-sm ${selected ? 'text-surface' : 'text-ink'}`}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export default function RequestsScreen() {
  const { t } = useTranslation();
  const { top } = useSafeAreaInsets();
  const { profile } = useProfile();
  const [mode, setMode] = useState<'list' | 'map'>('list');
  const [radius, setRadius] = useState<number | 'all'>(10);
  const [compatibleOnly, setCompatibleOnly] = useState(true);
  const [todayOnly, setTodayOnly] = useState(false);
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
              onPress={() => setRadius(km)}
            />
          ))}
          <Chip
            label={t('requests.all')}
            selected={showAll}
            onPress={() => setRadius('all')}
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
  const [selected, setSelected] = useState<BloodRequest>();
  const points = requests.map((r): [number, number] => [
    r.hospital_point.lng,
    r.hospital_point.lat,
  ]);
  const lngs = points.map((p) => p[0]);
  const lats = points.map((p) => p[1]);
  // Pins are native map layers: taps on them are reliable, unlike views inside markers.
  const pins: GeoJSON.FeatureCollection = {
    type: 'FeatureCollection',
    features: requests.map((r, i) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: points[i] },
      properties: {
        id: r.id,
        group: r.blood_group,
        critical: r.urgency === 'critical',
        selected: r.id === selected?.id,
      },
    })),
  };

  return (
    <View className="flex-1">
      <Map
        mapStyle={MAP_STYLE}
        style={{ flex: 1 }}
        logo={false}
        onPress={() => setSelected(undefined)}
      >
        <Camera
          initialViewState={
            points.length > 1
              ? {
                  bounds: [
                    Math.min(...lngs),
                    Math.min(...lats),
                    Math.max(...lngs),
                    Math.max(...lats),
                  ],
                  padding: { top: 60, right: 60, bottom: 200, left: 60 },
                }
              : { center: points[0] ?? KATHMANDU, zoom: 12 }
          }
        />
        <GeoJSONSource
          id="requests"
          data={pins}
          onPress={(e) => {
            e.stopPropagation();
            const id = e.nativeEvent.features[0]?.properties?.id;
            setSelected(requests.find((r) => r.id === id));
          }}
        >
          <Layer
            type="circle"
            id="request-pins"
            paint={{
              'circle-radius': ['case', ['get', 'selected'], 24, 20],
              'circle-color': palette.coral,
              'circle-stroke-width': ['case', ['get', 'critical'], 3, 2],
              'circle-stroke-color': [
                'case',
                ['get', 'critical'],
                palette.ink,
                palette.surface,
              ],
            }}
          />
          <Layer
            type="symbol"
            id="request-labels"
            layout={{
              'text-field': ['get', 'group'],
              'text-font': ['Noto Sans Bold'],
              'text-size': 13,
              'text-allow-overlap': true,
              'text-ignore-placement': true,
            }}
            paint={{ 'text-color': palette['on-coral'] }}
          />
        </GeoJSONSource>
      </Map>
      {selected ? (
        <View className="absolute inset-x-4 bottom-4">
          <MarkerPopup request={selected} onClose={() => setSelected(undefined)} />
        </View>
      ) : null}
    </View>
  );
}

function MarkerPopup({
  request: r,
  onClose,
}: {
  request: BloodRequest;
  onClose: () => void;
}) {
  const { t, i18n } = useTranslation();
  return (
    <View className="gap-1.5 rounded-3xl bg-surface p-4 shadow-md">
      <View className="flex-row items-center justify-between gap-2">
        <Text numberOfLines={1} className="flex-1 font-display-bold text-base text-ink">
          {r.hospital_name}
        </Text>
        <UrgencyBadge urgency={r.urgency} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          onPress={onClose}
          hitSlop={8}
        >
          <Ionicons name="close" size={20} color={palette.muted} />
        </Pressable>
      </View>
      <Text className="font-body-semibold text-sm text-ink">
        {r.blood_group} · {requestMeta(r, t, i18n.language)}
      </Text>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push({ pathname: '/request/[id]', params: { id: r.id } })}
        className="mt-1 h-10 items-center justify-center rounded-full bg-primary active:opacity-80"
      >
        <Text className="font-body-semibold text-sm text-on-primary">
          {t('requests.moreDetails')}
        </Text>
      </Pressable>
    </View>
  );
}
