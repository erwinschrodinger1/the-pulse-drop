import { Ionicons } from '@expo/vector-icons';
import { Camera, Map, Marker } from '@maplibre/maplibre-react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  Image,
  Linking,
  Modal,
  Pressable,
  Share,
  Text,
  View,
} from 'react-native';

import { LoadError } from '@/components/LoadError';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { FormScreen } from '@/components/FormScreen';
import { ReportButton } from '@/components/ReportButton';
import { GroupBlob, UrgencyBadge } from '@/components/RequestCard';
import { SwipeButton } from '@/components/SwipeButton';
import { palette } from '@/constants/theme';
import { isNetworkError } from '@/lib/errors';
import { formatDate, useProfile } from '@/lib/profile';
import {
  acceptRequest,
  cancelRequest,
  closeRequest,
  confirmDonation,
  type Contact,
  MAP_STYLE,
  neededByLabel,
  releaseRequest,
  requisitionUrl,
  useRequest,
} from '@/lib/requests';
import { requestLink } from '@/lib/share';

export default function RequestDetailScreen() {
  const { t, i18n } = useTranslation();
  // `ref` arrives when the screen was opened from a shared link.
  const { id, ref } = useLocalSearchParams<{ id: string; ref?: string }>();
  const { data, failed, offline, reload } = useRequest(id);
  const { profile } = useProfile();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [requisition, setRequisition] = useState<string>();
  const [asking, setAsking] = useState<{
    title: string;
    body?: string;
    label: string;
    action: () => Promise<void>;
  }>();

  if (!data || !profile) {
    return (
      <FormScreen title={t('requestDetail.title')}>
        {failed ? (
          <LoadError offline={offline} onRetry={reload} />
        ) : (
          <ActivityIndicator color={palette.primary} />
        )}
      </FormScreen>
    );
  }

  const { request: r, contacts } = data;
  const mine = r.requester_id === profile.id;
  const full = r.donor_count >= r.units;
  const issues = profile.eligibility_issues ?? [];

  // Runs an action, then refreshes; errors show in the banner.
  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(undefined);
    try {
      await action();
      await reload();
    } catch (e) {
      const hint = (e as { hint?: string }).hint;
      setError(
        isNetworkError(e)
          ? t('errors.network')
          : t(`requestDetail.errors.${hint}`, {
              defaultValue: t('requestDetail.errors.generic'),
            }),
      );
    } finally {
      setBusy(false);
    }
  };

  const openRequisition = async () => {
    try {
      setRequisition(await requisitionUrl(r.requisition_path));
    } catch (e) {
      setError(
        isNetworkError(e) ? t('errors.network') : t('requestDetail.errors.generic'),
      );
    }
  };

  const point: [number, number] = [r.hospital_point.lng, r.hospital_point.lat];
  const cannotAccept = !r.compatible || issues.length > 0 || full;

  // System share sheet: every messaging app on the phone.
  const share = () =>
    Share.share({
      message: [
        t('share.request', {
          group: r.blood_group,
          count: r.units,
          hospital: r.hospital_name,
          when: neededByLabel(r.needed_by, t, i18n.language),
        }),
        r.hospital_address,
        requestLink(r.id, profile.id),
        t('share.footer'),
      ]
        .filter(Boolean)
        .join('\n'),
    });

  return (
    <FormScreen title={t('requestDetail.title')} error={error}>
      <View className="flex-row items-center gap-4">
        <GroupBlob group={r.blood_group} size={72} />
        <View className="flex-1 gap-1.5">
          <Text className="font-display text-2xl text-ink">
            {t('requestDetail.unitsNeeded', { count: r.units })}
          </Text>
          <View className="flex-row flex-wrap items-center gap-2">
            <UrgencyBadge urgency={r.urgency} />
            <Text className="font-body-semibold text-sm text-ink">
              {neededByLabel(r.needed_by, t, i18n.language)}
            </Text>
          </View>
        </View>
      </View>

      <Badge
        size="sm"
        label={t(`requestDetail.status.${r.status}`)}
        {...(r.status === 'pending' || r.status === 'approved' || r.status === 'fulfilled'
          ? { bg: 'bg-ok-tint', text: 'text-ok' }
          : { bg: 'bg-peri', text: 'text-muted' })}
      />

      <View className="gap-3 rounded-3xl bg-surface p-4">
        <View>
          <Text className="font-body-semibold text-sm text-muted">
            {t('requestDetail.for')}
          </Text>
          <Text className="font-display-bold text-lg text-ink">{r.patient_name}</Text>
        </View>
        <Pressable accessibilityRole="button" onPress={openRequisition}>
          <Text className="font-body-semibold text-base text-primary">
            {t('requestDetail.viewRequisition')} ›
          </Text>
        </Pressable>
      </View>

      <View className="overflow-hidden rounded-3xl bg-surface">
        <View className="h-36">
          <Map
            mapStyle={MAP_STYLE}
            style={{ flex: 1 }}
            logo={false}
            dragPan={false}
            touchZoom={false}
          >
            <Camera initialViewState={{ center: point, zoom: 14 }} />
            <Marker id="hospital" lngLat={point}>
              <Ionicons name="location" size={32} color={palette.coral} />
            </Marker>
          </Map>
        </View>
        <View className="flex-row items-center gap-3 p-4">
          <View className="flex-1">
            <Text className="font-display-bold text-base text-ink">
              {r.hospital_name}
            </Text>
            <Text className="font-body text-sm text-muted">
              {[
                r.hospital_address,
                r.distance_km !== null
                  ? t('requestDetail.fromHome', { km: r.distance_km })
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

      <View className="gap-2">
        <Text className="font-body-semibold text-sm text-muted">
          {t('requestDetail.donors', { count: r.donor_count, units: r.units })}
        </Text>
        <View className="h-2 overflow-hidden rounded-full bg-peri">
          <View
            className="h-2 rounded-full bg-primary"
            style={{ width: `${Math.min(1, r.donor_count / r.units) * 100}%` }}
          />
        </View>
      </View>

      {mine ? (
        <>
          {contacts.map((c, i) => (
            <ContactCard
              key={i}
              contact={c}
              label={t('requestDetail.donor')}
              onConfirm={
                c.donor_id && !c.confirmed
                  ? () =>
                      setAsking({
                        title: t('requestDetail.confirmDonated', { name: c.name }),
                        body: t('requestDetail.confirmDonatedBody'),
                        label: t('requestDetail.markDonated'),
                        action: () => confirmDonation(r.id, c.donor_id!),
                      })
                  : undefined
              }
            />
          ))}
          {r.status === 'approved' ? (
            <Button
              label={t('requestDetail.markFulfilled')}
              loading={busy}
              onPress={() =>
                setAsking({
                  title: t('requestDetail.fulfilledConfirm'),
                  body: t('requestDetail.fulfilledConfirmBody'),
                  label: t('requestDetail.markFulfilled'),
                  action: () => closeRequest(r.id),
                })
              }
            />
          ) : null}
          {r.status === 'pending' || r.status === 'approved' ? (
            <>
              <Button
                variant="secondary"
                label={t('requestDetail.edit')}
                onPress={() =>
                  router.push({ pathname: '/request/new', params: { id: r.id } })
                }
              />
              <Button
                variant="secondary"
                label={t('share.requestButton')}
                onPress={share}
              />
              <Button
                variant="secondary"
                label={t('requestDetail.cancel')}
                loading={busy}
                onPress={() =>
                  setAsking({
                    title: t('requestDetail.cancelConfirm'),
                    label: t('requestDetail.cancel'),
                    action: async () => {
                      await cancelRequest(r.id);
                      router.back();
                    },
                  })
                }
              />
            </>
          ) : null}
        </>
      ) : r.accepted ? (
        <>
          {contacts.map((c, i) => (
            <ContactCard
              key={i}
              contact={c}
              label={t('requestDetail.family')}
              heading={t('requestDetail.thanks')}
            />
          ))}
          <Button
            variant="link"
            label={t('requestDetail.release')}
            loading={busy}
            onPress={() =>
              setAsking({
                title: t('requestDetail.releaseConfirm'),
                label: t('requestDetail.releaseAction'),
                action: () => releaseRequest(r.id),
              })
            }
          />
        </>
      ) : (
        <>
          <Text className="font-body text-sm text-muted">
            {t('requestDetail.privacy')}
          </Text>
          {!r.compatible ? (
            <Note
              text={t('requestDetail.incompatible', {
                group: profile.blood_group ?? '?',
              })}
            />
          ) : issues.length ? (
            <Note
              text={
                issues[0] === 'recent_donation' && profile.next_eligible_on
                  ? t('requestDetail.recentDonation', {
                      date: formatDate(profile.next_eligible_on, i18n.language),
                    })
                  : t(`eligibility.${issues[0]}`)
              }
            />
          ) : full ? (
            <Note text={t('requestDetail.errors.full')} />
          ) : (
            <View className="gap-1">
              <SwipeButton
                label={t('requestDetail.swipeToAccept')}
                loading={busy}
                onComplete={() => run(() => acceptRequest(r.id, ref))}
              />
              <Button
                variant="link"
                label={t('requestDetail.tapToAccept')}
                onPress={() =>
                  setAsking({
                    title: t('requestDetail.accept'),
                    body: t('requestDetail.acceptConfirm'),
                    label: t('requestDetail.accept'),
                    action: () => acceptRequest(r.id, ref),
                  })
                }
              />
            </View>
          )}
          {cannotAccept ? (
            <Button
              variant="secondary"
              label={t('share.requestButton')}
              onPress={share}
            />
          ) : null}
        </>
      )}

      {!mine ? <ReportButton target={{ request_id: r.id }} kind="request" /> : null}

      <ConfirmSheet
        visible={!!asking}
        title={asking?.title ?? ''}
        body={asking?.body}
        confirmLabel={asking?.label ?? ''}
        onConfirm={() => asking && run(asking.action)}
        onClose={() => setAsking(undefined)}
      />

      <Modal
        visible={!!requisition}
        transparent
        animationType="fade"
        onRequestClose={() => setRequisition(undefined)}
      >
        <Pressable
          accessibilityLabel={t('common.close')}
          onPress={() => setRequisition(undefined)}
          className="flex-1 items-center justify-center bg-black/80 p-4"
        >
          {requisition ? (
            <Image
              source={{ uri: requisition }}
              className="h-full w-full"
              resizeMode="contain"
            />
          ) : null}
        </Pressable>
      </Modal>
    </FormScreen>
  );
}

function Note({ text }: { text: string }) {
  return (
    <View className="rounded-2xl bg-peri p-4">
      <Text className="font-body text-base text-ink">{text}</Text>
    </View>
  );
}

function ContactCard({
  contact,
  label,
  heading,
  onConfirm,
}: {
  contact: Contact;
  label: string;
  heading?: string;
  onConfirm?: () => void;
}) {
  const { t } = useTranslation();
  const phone = contact.phone;
  return (
    <View className="gap-3">
      <View className="gap-2 rounded-2xl bg-peri p-4">
        {heading ? (
          <Text className="font-body-bold text-sm text-primary">{heading}</Text>
        ) : null}
        <View>
          <Text className="font-body text-sm text-muted">
            {label} · {contact.name}
          </Text>
          {phone ? (
            <Text className="font-display-bold text-lg text-ink">{phone}</Text>
          ) : null}
        </View>
        {contact.confirmed ? (
          <Text className="font-body-bold text-sm text-ok">
            {t('requestDetail.donated')}
          </Text>
        ) : onConfirm ? (
          <Pressable accessibilityRole="button" onPress={onConfirm} hitSlop={8}>
            <Text className="font-body-semibold text-sm text-primary">
              {t('requestDetail.markDonated')} ›
            </Text>
          </Pressable>
        ) : null}
      </View>
      {phone ? (
        <View className="flex-row gap-3">
          <ContactButton
            icon="call"
            label={t('requestDetail.call')}
            primary
            onPress={() => Linking.openURL(`tel:${phone}`)}
          />
          <ContactButton
            icon="logo-whatsapp"
            label="WhatsApp"
            onPress={() => Linking.openURL(`https://wa.me/${phone.replace('+', '')}`)}
          />
        </View>
      ) : null}
    </View>
  );
}

function ContactButton(props: {
  icon: 'call' | 'logo-whatsapp';
  label: string;
  primary?: boolean;
  onPress: () => void;
}) {
  const color = props.primary ? palette['on-primary'] : palette.ink;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={props.onPress}
      className={`h-14 flex-1 flex-row items-center justify-center gap-2 rounded-full active:opacity-80 ${props.primary ? 'bg-primary' : 'border border-line bg-surface'}`}
    >
      <Ionicons name={props.icon} size={20} color={color} />
      <Text
        className={`font-body-semibold text-base ${props.primary ? 'text-on-primary' : 'text-ink'}`}
      >
        {props.label}
      </Text>
    </Pressable>
  );
}
