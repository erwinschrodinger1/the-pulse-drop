import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Image, Pressable, Text, View } from 'react-native';

import { palette } from '@/constants/theme';
import { bannerUrl, type BloodEvent, eventWhen } from '@/lib/events';

// Poster if the host added one, otherwise a calm date block.
export function EventBanner({
  event: e,
  rounded,
}: {
  event: BloodEvent;
  rounded?: boolean;
}) {
  const { i18n } = useTranslation();
  const uri = bannerUrl(e.banner_path);
  const start = new Date(e.starts_at);
  const box = `aspect-video w-full overflow-hidden ${rounded ? 'rounded-3xl' : ''}`;
  if (uri) {
    return (
      <View className={box}>
        <Image source={{ uri }} className="h-full w-full" resizeMode="cover" />
      </View>
    );
  }
  return (
    <View className={`${box} items-center justify-center gap-1 bg-peri`}>
      <Text className="font-body-bold text-sm uppercase tracking-widest text-primary">
        {start.toLocaleDateString(i18n.language, { weekday: 'short' })}
      </Text>
      <Text className="font-display text-3xl text-ink">{start.getDate()}</Text>
      <Text className="font-body-bold text-sm uppercase tracking-widest text-muted">
        {start.toLocaleDateString(i18n.language, { month: 'short' })}
      </Text>
    </View>
  );
}

export function GoingProgress({ event: e }: { event: BloodEvent }) {
  const { t } = useTranslation();
  return (
    <View className="gap-1.5">
      <Text className="font-body-semibold text-sm text-muted">
        {e.goal
          ? t('events.goingGoal', { count: e.going_count, goal: e.goal })
          : t('events.goingCount', { count: e.going_count })}
      </Text>
      {e.goal ? (
        <View className="h-1.5 overflow-hidden rounded-full bg-line">
          <View
            className="h-1.5 rounded-full bg-primary"
            style={{ width: `${Math.min(1, e.going_count / e.goal) * 100}%` }}
          />
        </View>
      ) : null}
    </View>
  );
}

export function GoingButton({
  going,
  busy,
  onPress,
}: {
  going: boolean;
  busy?: boolean;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: going, busy }}
      disabled={busy}
      onPress={onPress}
      className={`h-11 items-center justify-center rounded-full px-5 active:opacity-80 ${going ? 'bg-ok-tint' : 'bg-primary'}`}
    >
      {busy ? (
        <ActivityIndicator color={going ? palette.ok : palette['on-primary']} />
      ) : (
        <Text
          className={`font-body-semibold text-sm ${going ? 'text-ok' : 'text-on-primary'}`}
        >
          {going ? `✓ ${t('events.going')}` : t('events.imGoing')}
        </Text>
      )}
    </Pressable>
  );
}

export function EventCard({
  event: e,
  busy,
  onToggleGoing,
  status,
}: {
  event: BloodEvent;
  busy?: boolean;
  onToggleGoing?: () => void;
  status?: string;
}) {
  const { t, i18n } = useTranslation();
  const where = [
    e.venue,
    e.km_away !== null ? t('requests.km', { km: e.km_away }) : null,
    eventWhen(e, i18n.language),
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/event/[id]', params: { id: e.id } })}
      className="overflow-hidden rounded-3xl bg-surface active:opacity-90"
    >
      <EventBanner event={e} />
      <View className="gap-3 p-4">
        <View className="gap-0.5">
          <Text className="font-display-bold text-lg text-ink">{e.title}</Text>
          <Text className="font-body text-sm text-muted">{where}</Text>
        </View>
        <View className="flex-row items-end gap-4">
          <View className="flex-1">
            <GoingProgress event={e} />
          </View>
          {status ? (
            <Text className="font-body-semibold text-sm text-muted">{status}</Text>
          ) : onToggleGoing ? (
            <GoingButton going={e.going} busy={busy} onPress={onToggleGoing} />
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}
