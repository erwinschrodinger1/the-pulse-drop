import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Image, Pressable, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { FormScreen } from '@/components/FormScreen';
import { type LngLat, PinField } from '@/components/PinField';
import { TextField } from '@/components/TextField';
import { palette } from '@/constants/theme';
import { isNetworkError } from '@/lib/errors';
import {
  bannerUrl,
  createEvent,
  EVENT_RADIUS_KM,
  updateEvent,
  useEvent,
} from '@/lib/events';
import { useProfile } from '@/lib/profile';

// Default: next Saturday, 10 AM to 4 PM.
const nextSaturday = (hour: number) => {
  const d = new Date();
  d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7 || 7));
  d.setHours(hour, 0, 0, 0);
  return d;
};

// Copies the calendar day of `day` onto the time of `time`.
const onDay = (day: Date, time: Date) => {
  const d = new Date(day);
  d.setHours(time.getHours(), time.getMinutes(), 0, 0);
  return d;
};

export default function NewEventScreen() {
  const { t, i18n } = useTranslation();
  const { profile } = useProfile();
  // With an id this screen edits that drive instead of hosting a new one.
  const { id } = useLocalSearchParams<{ id?: string }>();
  const existing = useEvent(id).data;
  const [loaded, setLoaded] = useState(!id);
  const [banner, setBanner] = useState<string>();
  const [title, setTitle] = useState('');
  const [startsAt, setStartsAt] = useState(() => nextSaturday(10));
  const [endsAt, setEndsAt] = useState(() => nextSaturday(16));
  const [picking, setPicking] = useState<'date' | 'start' | 'end' | null>(null);
  const [venue, setVenue] = useState('');
  const [pin, setPin] = useState<LngLat>();
  const [address, setAddress] = useState<string | null>(null);
  const [goal, setGoal] = useState('');
  const [about, setAbout] = useState('');
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [formError, setFormError] = useState<string>();
  const [saving, setSaving] = useState(false);

  // Fill the form once; later focus refreshes must not overwrite edits in progress.
  useEffect(() => {
    if (!existing || loaded) return;
    setTitle(existing.title);
    setStartsAt(new Date(existing.starts_at));
    setEndsAt(new Date(existing.ends_at));
    setVenue(existing.venue);
    setPin([existing.venue_point.lng, existing.venue_point.lat]);
    setAddress(existing.venue_address);
    setGoal(existing.goal?.toString() ?? '');
    setAbout(existing.about ?? '');
    setLoaded(true);
  }, [existing, loaded]);

  const screenTitle = t(id ? 'newEvent.editTitle' : 'newEvent.title');

  if (!profile || !loaded) {
    return (
      <FormScreen title={screenTitle}>
        <ActivityIndicator color={palette.primary} />
      </FormScreen>
    );
  }

  if (!id && profile.kyc_status !== 'verified') {
    return (
      <FormScreen title={screenTitle}>
        <View className="gap-3 rounded-3xl bg-peri p-4">
          <Text className="font-body text-base text-ink">
            {t('newEvent.needVerified')}
          </Text>
          <Button
            label={t('profile.verification')}
            onPress={() => router.replace('/verification')}
          />
        </View>
      </FormScreen>
    );
  }

  const pickBanner = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [16, 9],
    });
    if (result.canceled) return;
    try {
      const image = await ImageManipulator.manipulate(result.assets[0].uri)
        .resize({ width: 1280 })
        .renderAsync();
      const { uri } = await image.saveAsync({ compress: 0.75, format: SaveFormat.JPEG });
      setBanner(uri);
    } catch {
      setErrors((e) => ({ ...e, banner: t('newEvent.errors.banner') }));
    }
  };

  const submit = async () => {
    const goalNumber = goal.trim() ? Number(goal) : null;
    const next = {
      title: title.trim() ? undefined : t('newEvent.errors.title'),
      // A drive already under way can still be edited, as long as it hasn't ended.
      when:
        (existing ? endsAt : startsAt) <= new Date()
          ? t('newEvent.errors.past')
          : endsAt <= startsAt
            ? t('newEvent.errors.endBeforeStart')
            : undefined,
      venue: venue.trim() ? undefined : t('newEvent.errors.venue'),
      goal:
        goalNumber !== null &&
        !(Number.isInteger(goalNumber) && goalNumber >= 1 && goalNumber <= 10000)
          ? t('newEvent.errors.goal')
          : undefined,
    };
    setErrors(next);
    if (Object.values(next).some(Boolean) || !pin) return;

    setSaving(true);
    setFormError(undefined);
    try {
      const changes = {
        title: title.trim(),
        about: about.trim() || null,
        starts_at: startsAt.toISOString(),
        ends_at: endsAt.toISOString(),
        venue: venue.trim(),
        venue_address: address,
        venue_location: `SRID=4326;POINT(${pin[0]} ${pin[1]})`,
        goal: goalNumber,
      };
      await (existing
        ? updateEvent(existing, changes, banner)
        : createEvent(profile.id, changes, banner));
      router.back();
    } catch (e) {
      setFormError(
        isNetworkError(e)
          ? t('errors.network')
          : t(existing ? 'newEvent.errors.update' : 'newEvent.errors.save'),
      );
      setSaving(false);
    }
  };

  const lang = i18n.language;
  const time = (d: Date) =>
    d.toLocaleTimeString(lang, { hour: 'numeric', minute: '2-digit' });
  const field = `h-12 justify-center rounded-xl border bg-surface px-4 ${errors.when ? 'border-coral' : 'border-line'}`;

  return (
    <FormScreen title={screenTitle} error={formError}>
      <View className="gap-1.5">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('newEvent.addBanner')}
          onPress={pickBanner}
          className="aspect-video w-full items-center justify-center overflow-hidden rounded-2xl border border-dashed border-line bg-surface"
        >
          {banner || existing?.banner_path ? (
            <Image
              source={{ uri: banner ?? bannerUrl(existing?.banner_path ?? null) }}
              className="h-full w-full"
              resizeMode="cover"
            />
          ) : (
            <View className="items-center gap-1">
              <Ionicons name="image-outline" size={28} color={palette.muted} />
              <Text className="font-body-semibold text-sm text-ink">
                {t('newEvent.addBanner')}
              </Text>
            </View>
          )}
        </Pressable>
        <Text
          className={`font-body text-xs ${errors.banner ? 'text-coral' : 'text-muted'}`}
        >
          {errors.banner ?? t('newEvent.bannerHint')}
        </Text>
      </View>

      <TextField
        label={t('newEvent.name')}
        value={title}
        onChangeText={setTitle}
        placeholder={t('newEvent.namePlaceholder')}
        error={errors.title}
      />

      <View className="gap-1.5">
        <Text className="font-body-semibold text-sm text-muted">
          {t('newEvent.when')}
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => setPicking('date')}
          className={field}
        >
          <Text className="font-body text-base text-ink">
            {startsAt.toLocaleDateString(lang, {
              weekday: 'short',
              day: 'numeric',
              month: 'short',
            })}
          </Text>
        </Pressable>
        <View className="flex-row items-center gap-2">
          <Pressable
            accessibilityRole="button"
            onPress={() => setPicking('start')}
            className={`flex-1 ${field}`}
          >
            <Text className="font-body text-base text-ink">{time(startsAt)}</Text>
          </Pressable>
          <Text className="font-body text-base text-muted">–</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setPicking('end')}
            className={`flex-1 ${field}`}
          >
            <Text className="font-body text-base text-ink">{time(endsAt)}</Text>
          </Pressable>
        </View>
        {errors.when ? (
          <Text className="font-body text-sm text-coral">{errors.when}</Text>
        ) : null}
      </View>
      {picking ? (
        <DateTimePicker
          mode={picking === 'date' ? 'date' : 'time'}
          value={picking === 'end' ? endsAt : startsAt}
          minimumDate={picking === 'date' ? new Date() : undefined}
          onChange={(event, d) => {
            setPicking(null);
            if (event.type !== 'set' || !d) return;
            if (picking === 'date') {
              // Moving the day keeps both times.
              setStartsAt(onDay(d, startsAt));
              setEndsAt(onDay(d, endsAt));
            } else if (picking === 'start') setStartsAt(onDay(startsAt, d));
            else setEndsAt(onDay(startsAt, d));
          }}
        />
      ) : null}

      <View className="gap-1.5">
        <TextField
          label={t('newEvent.venue')}
          value={venue}
          onChangeText={setVenue}
          placeholder={t('newEvent.venuePlaceholder')}
          error={errors.venue}
        />
        <PinField
          pin={pin}
          address={address}
          hint={t('newEvent.pinHint')}
          onChange={(p, a) => {
            setPin(p);
            setAddress(a);
          }}
        />
      </View>

      <View className="gap-1.5">
        <TextField
          label={t('newEvent.goal')}
          value={goal}
          onChangeText={(v) => setGoal(v.replace(/[^0-9]/g, ''))}
          keyboardType="number-pad"
          placeholder="100"
          error={errors.goal}
        />
        <Text className="font-body text-xs text-muted">{t('newEvent.goalHint')}</Text>
      </View>

      <TextField
        label={t('newEvent.about')}
        value={about}
        onChangeText={setAbout}
        placeholder={t('newEvent.aboutPlaceholder')}
        multiline
        maxLength={2000}
        className="min-h-28 rounded-xl border border-line bg-surface px-4 py-3 font-body text-base text-ink"
        textAlignVertical="top"
      />

      <View className="gap-2">
        <Button
          label={t(existing ? 'newEvent.saveChanges' : 'newEvent.submit')}
          onPress={submit}
          loading={saving}
        />
        <Text className="text-center font-body text-xs text-muted">
          {t('newEvent.submitHint', { km: EVENT_RADIUS_KM })}
        </Text>
      </View>
    </FormScreen>
  );
}
