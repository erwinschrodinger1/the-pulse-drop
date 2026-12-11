import DateTimePicker from '@react-native-community/datetimepicker';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { FormScreen } from '@/components/FormScreen';
import { TextField } from '@/components/TextField';
import { isNetworkError } from '@/lib/errors';
import {
  COOLDOWN_DAYS,
  type DonationPlace,
  donationPlaces,
  logDonation,
} from '@/lib/donations';
import { CREDIT_AMOUNTS } from '@/lib/credits';
import { toIsoDate, useProfile } from '@/lib/profile';

// Opened plain from Home/My donations, or prefilled from an accepted request ("I donated").
export default function LogDonationScreen() {
  const { t, i18n } = useTranslation();
  const params = useLocalSearchParams<{
    requestId?: string;
    place?: string;
    date?: string;
  }>();
  const [placeType, setPlaceType] = useState<DonationPlace>('hospital');
  const [placeName, setPlaceName] = useState(params.place ?? '');
  const [date, setDate] = useState(() => {
    const d = params.date ? new Date(params.date) : new Date();
    return d > new Date() ? new Date() : d;
  });
  const [picking, setPicking] = useState(false);
  const [nameError, setNameError] = useState<string>();
  const [formError, setFormError] = useState<string>();
  const [saving, setSaving] = useState(false);

  // Credits this donation should earn: none within 90 days of the last one (the database
  // decides; this only labels the button). A request's bonus comes from the family confirming.
  const { profile } = useProfile();
  const last = profile?.last_donated_at
    ? new Date(`${profile.last_donated_at}T00:00:00`)
    : null;
  const earns =
    !last || Math.abs(date.getTime() - last.getTime()) >= 90 * 86_400_000
      ? CREDIT_AMOUNTS.donation
      : 0;

  const lang = i18n.language;
  const nextEligible = new Date(date);
  nextEligible.setDate(nextEligible.getDate() + COOLDOWN_DAYS);
  const longDate = (d: Date) =>
    d.toLocaleDateString(lang, { day: 'numeric', month: 'long', year: 'numeric' });

  const save = async () => {
    if (!placeName.trim()) return setNameError(t('logDonation.errors.placeName'));
    setNameError(undefined);
    setSaving(true);
    setFormError(undefined);
    try {
      await logDonation({
        donated_on: toIsoDate(date),
        place_type: placeType,
        place_name: placeName.trim(),
        request_id: params.requestId ?? null,
      });
      router.back();
    } catch (error) {
      const duplicate = (error as { code?: string }).code === '23505';
      setFormError(
        isNetworkError(error)
          ? t('errors.network')
          : t(duplicate ? 'logDonation.errors.duplicate' : 'logDonation.errors.save'),
      );
      setSaving(false);
    }
  };

  return (
    <FormScreen
      title={t('logDonation.title')}
      subtitle={t('logDonation.subtitle')}
      error={formError}
    >
      <View className="gap-1.5">
        <Text className="font-body-semibold text-sm text-muted">
          {t('logDonation.where')}
        </Text>
        <View accessibilityRole="radiogroup" className="flex-row gap-2">
          {donationPlaces.map((p) => {
            const selected = p === placeType;
            return (
              <Pressable
                key={p}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                onPress={() => setPlaceType(p)}
                className={`h-11 flex-1 items-center justify-center rounded-xl px-1 ${selected ? 'bg-primary' : 'border border-line bg-surface'}`}
              >
                <Text
                  numberOfLines={1}
                  className={`font-body-semibold text-sm ${selected ? 'text-on-primary' : 'text-ink'}`}
                >
                  {t(`logDonation.places.${p}`)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <TextField
        label={t('logDonation.placeName')}
        value={placeName}
        onChangeText={setPlaceName}
        placeholder={t('logDonation.placeNamePlaceholder')}
        error={nameError}
      />

      <View className="gap-1.5">
        <Text className="font-body-semibold text-sm text-muted">
          {t('logDonation.date')}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('logDonation.date')}
          onPress={() => setPicking(true)}
          className="h-12 justify-center rounded-xl border border-line bg-surface px-4"
        >
          <Text className="font-body text-base text-ink">{longDate(date)}</Text>
        </Pressable>
      </View>
      {picking ? (
        <DateTimePicker
          mode="date"
          value={date}
          maximumDate={new Date()}
          onChange={(event, picked) => {
            setPicking(false);
            if (event.type === 'set' && picked) setDate(picked);
          }}
        />
      ) : null}

      <View className="flex-row items-center gap-3.5 rounded-3xl bg-peri p-4">
        <View className="h-14 w-14 items-center justify-center rounded-2xl bg-surface">
          <Text className="font-display text-xl leading-6 text-ink">
            {nextEligible.getDate()}
          </Text>
          <Text className="font-body-bold text-xs uppercase text-muted">
            {nextEligible.toLocaleDateString(lang, { month: 'short' })}
          </Text>
        </View>
        <View className="flex-1">
          <Text className="font-display-bold text-base text-ink">
            {t('logDonation.nextEligible', { date: longDate(nextEligible) })}
          </Text>
          <Text className="font-body text-sm text-muted">
            {t('logDonation.nextEligibleHint')}
          </Text>
        </View>
      </View>

      <Button
        label={
          earns
            ? t('logDonation.saveWithCredits', { count: earns })
            : t('logDonation.save')
        }
        onPress={save}
        loading={saving}
      />
    </FormScreen>
  );
}
