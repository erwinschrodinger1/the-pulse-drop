import { Ionicons } from '@expo/vector-icons';
import { Camera, Map, Marker } from '@maplibre/maplibre-react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Linking, Pressable, Share, Text, View } from 'react-native';

import { LoadError } from '@/components/LoadError';
import { Button } from '@/components/Button';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { EventBanner, GoingProgress } from '@/components/EventCard';
import { FormScreen } from '@/components/FormScreen';
import { ReportButton } from '@/components/ReportButton';
import { SwipeButton } from '@/components/SwipeButton';
import { palette } from '@/constants/theme';
import { isNetworkError } from '@/lib/errors';
import { useSession } from '@/lib/auth';
import { cancelEvent, eventWhen, joinEvent, leaveEvent, useEvent } from '@/lib/events';
import { MAP_STYLE } from '@/lib/requests';
import { eventLink } from '@/lib/share';

export default function EventDetailScreen() {
  const { t, i18n } = useTranslation();
  // `ref` arrives when the screen was opened from a shared link.
  const { id, ref } = useLocalSearchParams<{ id: string; ref?: string }>();
  const userId = useSession().session?.user.id;
  const { data: e, failed, offline, reload } = useEvent(id);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [confirming, setConfirming] = useState<'join' | 'leave' | 'cancel'>();

  if (!e) {
    return (
      <FormScreen title={t('events.detailTitle')}>
        {failed ? (
          <LoadError offline={offline} onRetry={reload} />
        ) : (
          <ActivityIndicator color={palette.primary} />
        )}
      </FormScreen>
    );
  }

  const mine = e.host_id === userId;
  const ended = new Date(e.ends_at) <= new Date();
  const live = e.status === 'approved' && !ended;
  const point: [number, number] = [e.venue_point.lng, e.venue_point.lat];

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(undefined);
    try {
      await action();
      await reload();
    } catch (e) {
      setError(isNetworkError(e) ? t('errors.network') : t('events.errors.generic'));
    } finally {
      setBusy(false);
    }
  };

  const share = () =>
    Share.share({
      message: [
        e.title,
        `${eventWhen(e, i18n.language)} · ${e.venue}`,
        eventLink(e.id, userId),
        t('share.footer'),
      ].join('\n'),
    });

  return (
    <FormScreen title={e.title} error={error}>
      <EventBanner event={e} rounded />

      <View className="gap-1">
        <Text className="font-display-bold text-lg text-ink">
          {eventWhen(e, i18n.language)}
        </Text>
        {!live ? (
          <Text className="font-body-semibold text-sm text-coral">
            {ended ? t('events.ended') : t(`events.status.${e.status}`)}
          </Text>
        ) : null}
      </View>

      <View className="overflow-hidden rounded-3xl bg-surface">
        <View className="h-36" pointerEvents="none">
          <Map mapStyle={MAP_STYLE} style={{ flex: 1 }} logo={false}>
            <Camera initialViewState={{ center: point, zoom: 14 }} />
            <Marker id="venue" lngLat={point} anchor="bottom">
              <Ionicons name="location" size={32} color={palette.coral} />
            </Marker>
          </Map>
        </View>
        <View className="flex-row items-center gap-3 p-4">
          <View className="flex-1">
            <Text className="font-display-bold text-base text-ink">{e.venue}</Text>
            <Text className="font-body text-sm text-muted">
              {[
                e.venue_address,
                e.km_away !== null
                  ? t('requestDetail.fromHome', { km: e.km_away })
                  : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          </View>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={t('requestDetail.directions')}
            onPress={() =>
              Linking.openURL(
                `https://www.google.com/maps/dir/?api=1&destination=${point[1]},${point[0]}`,
              )
            }
            className="h-11 w-11 items-center justify-center rounded-full bg-peri"
          >
            <Ionicons name="navigate" size={20} color={palette.primary} />
          </Pressable>
        </View>
      </View>

      {e.about ? (
        <View className="gap-1">
          <Text className="font-body-semibold text-sm text-muted">
            {t('events.about')}
          </Text>
          <Text className="font-body text-base text-ink">{e.about}</Text>
        </View>
      ) : null}

      <GoingProgress event={e} />

      {live && !mine ? (
        e.going ? (
          <Button
            variant="secondary"
            label={t('events.leave')}
            loading={busy}
            onPress={() => setConfirming('leave')}
          />
        ) : (
          // Same pattern as accepting a request: swipe, or tap and confirm.
          <View className="gap-1">
            <SwipeButton
              label={t('events.swipeToJoin')}
              loading={busy}
              onComplete={() => run(() => joinEvent(e.id, ref))}
            />
            <Button
              variant="link"
              label={t('events.tapToJoin')}
              onPress={() => setConfirming('join')}
            />
          </View>
        )
      ) : null}
      {live ? (
        <Button variant="secondary" label={t('events.share')} onPress={share} />
      ) : null}
      {mine && (e.status === 'pending' || e.status === 'approved') && !ended ? (
        <>
          <Button
            variant="secondary"
            label={t('events.edit')}
            onPress={() => router.push({ pathname: '/event/new', params: { id: e.id } })}
          />
          <Button
            variant="link"
            label={t('events.cancel')}
            onPress={() => setConfirming('cancel')}
          />
        </>
      ) : null}

      {!mine ? <ReportButton target={{ event_id: e.id }} kind="event" /> : null}

      <ConfirmSheet
        visible={!!confirming}
        title={
          confirming === 'join'
            ? t('events.joinConfirm')
            : confirming === 'leave'
              ? t('events.leaveConfirm')
              : t('events.cancelConfirm')
        }
        body={confirming === 'cancel' ? undefined : e.title}
        confirmLabel={
          confirming === 'join'
            ? t('events.imGoing')
            : confirming === 'leave'
              ? t('events.leaveAction')
              : t('events.cancel')
        }
        onConfirm={() =>
          run(async () => {
            if (confirming === 'join') await joinEvent(e.id, ref);
            else if (confirming === 'leave') {
              if (userId) await leaveEvent(e.id, userId);
            } else {
              await cancelEvent(e.id);
              router.back();
            }
          })
        }
        onClose={() => setConfirming(undefined)}
      />
    </FormScreen>
  );
}
