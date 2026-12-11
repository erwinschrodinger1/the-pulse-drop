import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { Badge } from '@/components/Badge';
import { type BloodRequest, neededByLabel, type Urgency } from '@/lib/requests';

const urgencyStyle: Record<Urgency, { bg: string; text: string }> = {
  critical: { bg: 'bg-coral', text: 'text-on-coral' },
  urgent: { bg: 'bg-coral-tint', text: 'text-coral' },
  planned: { bg: 'bg-peri', text: 'text-muted' },
};

export function UrgencyBadge({ urgency }: { urgency: Urgency }) {
  const { t } = useTranslation();
  return (
    <Badge label={t(`requests.urgency.${urgency}`)} caps {...urgencyStyle[urgency]} />
  );
}

// Soft blob from the style tile, holding the blood group.
export function GroupBlob({ group, size = 52 }: { group: string; size?: number }) {
  return (
    <View
      style={{ width: size, height: size, borderRadius: size * 0.4 }}
      className="items-center justify-center bg-coral"
    >
      <Text className="font-display text-lg text-on-coral">{group}</Text>
    </View>
  );
}

// "2 units · 3.2 km · today by 6:00 PM"
export function requestMeta(
  r: BloodRequest,
  t: ReturnType<typeof useTranslation>['t'],
  lang: string,
) {
  return [
    t('requests.units', { count: r.units }),
    r.distance_km !== null ? t('requests.km', { km: r.distance_km }) : null,
    neededByLabel(r.needed_by, t, lang),
  ]
    .filter(Boolean)
    .join(' · ');
}

export function RequestCard({
  request: r,
  status,
}: {
  request: BloodRequest;
  status?: string;
}) {
  const { t, i18n } = useTranslation();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/request/[id]', params: { id: r.id } })}
      className="flex-row items-center gap-3 rounded-3xl bg-surface p-3.5 active:opacity-80"
    >
      <GroupBlob group={r.blood_group} />
      <View className="flex-1 gap-0.5">
        <Text numberOfLines={1} className="font-display-bold text-base text-ink">
          {r.hospital_name}
        </Text>
        {r.hospital_address ? (
          <Text numberOfLines={1} className="font-body text-sm text-muted">
            {r.hospital_address}
          </Text>
        ) : null}
        <Text className="font-body-semibold text-sm text-ink">
          {requestMeta(r, t, i18n.language)}
        </Text>
      </View>
      <View className="items-end gap-1.5">
        <UrgencyBadge urgency={r.urgency} />
        {status ? (
          <Text className="font-body-semibold text-xs text-muted">{status}</Text>
        ) : null}
      </View>
    </Pressable>
  );
}
