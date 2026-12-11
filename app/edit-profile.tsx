import DateTimePicker from '@react-native-community/datetimepicker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { parsePhoneNumberFromString } from 'libphonenumber-js';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, Switch, Text, View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { BloodGroupPicker } from '@/components/BloodGroupPicker';
import { Button } from '@/components/Button';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { FormScreen } from '@/components/FormScreen';
import { TextField } from '@/components/TextField';
import { palette } from '@/constants/theme';
import { deleteAccount } from '@/lib/account';
import { isNetworkError } from '@/lib/errors';
import {
  avatarUrl,
  type BloodGroup,
  formatDate,
  toIsoDate,
  updateProfile,
  uploadAvatar,
  useProfile,
} from '@/lib/profile';

export default function EditProfileScreen() {
  const { t, i18n } = useTranslation();
  const { profile } = useProfile();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [bloodGroup, setBloodGroup] = useState<BloodGroup | null>(null);
  const [dateOfBirth, setDateOfBirth] = useState<string | null>(null);
  const [weight, setWeight] = useState('');
  const [location, setLocation] = useState<string | null>(null); // EWKT, only when changed
  const [available, setAvailable] = useState(true);
  const [pickingDate, setPickingDate] = useState(false);
  const [locating, setLocating] = useState(false);
  const [avatarPath, setAvatarPath] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [formError, setFormError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<'ask' | 'busy'>();
  const [loaded, setLoaded] = useState(false);

  // Fill the form once; later focus refreshes must not overwrite what the user is typing.
  useEffect(() => {
    if (!profile || loaded) return;
    setFullName(profile.full_name);
    setPhone(profile.phone ?? '');
    setBloodGroup(profile.blood_group);
    setDateOfBirth(profile.date_of_birth);
    setWeight(profile.weight_kg?.toString() ?? '');
    setAvailable(profile.available);
    setAvatarPath(profile.avatar_path);
    setLoaded(true);
  }, [profile, loaded]);

  if (!profile || !loaded) {
    return (
      <FormScreen title={t('editProfile.title')}>
        <ActivityIndicator color={palette.primary} />
      </FormScreen>
    );
  }

  const locked = profile.kyc_status === 'verified';
  const hasLocation = !!location || !!profile.home_location;

  const useCurrentLocation = async () => {
    setLocating(true);
    setErrors((e) => ({ ...e, location: undefined }));
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') throw new Error('denied');
      const { coords } = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      setLocation(`SRID=4326;POINT(${coords.longitude} ${coords.latitude})`);
    } catch {
      setErrors((e) => ({ ...e, location: t('editProfile.errors.locationDenied') }));
    } finally {
      setLocating(false);
    }
  };

  // Saved right away, separate from the form's Save button.
  const changePhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
    });
    if (result.canceled) return;
    setUploadingPhoto(true);
    setErrors((e) => ({ ...e, photo: undefined }));
    try {
      const image = await ImageManipulator.manipulate(result.assets[0].uri)
        .resize({ width: 512 })
        .renderAsync();
      const { uri } = await image.saveAsync({ compress: 0.7, format: SaveFormat.JPEG });
      setAvatarPath(await uploadAvatar(profile.id, avatarPath, uri));
    } catch (err) {
      setErrors((e) => ({
        ...e,
        photo: isNetworkError(err) ? t('errors.network') : t('editProfile.errors.photo'),
      }));
    } finally {
      setUploadingPhoto(false);
    }
  };

  const save = async () => {
    const parsedPhone = phone.trim()
      ? parsePhoneNumberFromString(phone.trim(), 'NP')
      : undefined;
    const weightKg = weight.trim() ? Number(weight) : null;
    const next = {
      fullName: fullName.trim() ? undefined : t('auth.validation.fullName'),
      phone:
        phone.trim() && !parsedPhone?.isValid()
          ? t('editProfile.errors.phone')
          : undefined,
      weight:
        weightKg !== null && !(weightKg >= 20 && weightKg <= 300)
          ? t('editProfile.errors.weight')
          : undefined,
    };
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;

    setSaving(true);
    setFormError(undefined);
    try {
      await updateProfile(profile.id, {
        full_name: fullName.trim(),
        phone: parsedPhone?.number ?? null,
        blood_group: bloodGroup,
        date_of_birth: dateOfBirth,
        weight_kg: weightKg,
        available,
        ...(location ? { home_location: location } : {}),
      });
      router.back();
    } catch (error) {
      const duplicatePhone = (error as { code?: string }).code === '23505';
      setFormError(
        isNetworkError(error)
          ? t('errors.network')
          : t(
              duplicatePhone
                ? 'editProfile.errors.phoneTaken'
                : 'editProfile.errors.save',
            ),
      );
      setSaving(false);
    }
  };

  return (
    <FormScreen title={t('editProfile.title')} error={formError}>
      <View className="flex-row items-center gap-4">
        <Avatar name={fullName} uri={avatarUrl(avatarPath)} size={88} />
        <View className="flex-1 gap-1.5">
          <Button
            variant="secondary"
            label={t(avatarPath ? 'editProfile.changePhoto' : 'editProfile.addPhoto')}
            onPress={changePhoto}
            loading={uploadingPhoto}
          />
          {errors.photo ? (
            <Text className="font-body text-xs text-coral">{errors.photo}</Text>
          ) : null}
        </View>
      </View>

      <TextField
        label={t('auth.fields.fullName')}
        value={fullName}
        onChangeText={setFullName}
        autoComplete="name"
        error={errors.fullName}
      />

      <View className="gap-1.5">
        <TextField
          label={t('editProfile.phone')}
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          autoComplete="tel"
          placeholder="98XXXXXXXX"
          error={errors.phone}
        />
        <Text className="font-body text-xs text-muted">{t('editProfile.phoneHint')}</Text>
      </View>

      <View className="gap-1.5">
        <View className="flex-row justify-between">
          <Text className="font-body-semibold text-sm text-muted">
            {t('editProfile.bloodGroup')}
          </Text>
          {locked ? (
            <Text className="font-body text-xs text-muted">
              {t('editProfile.locked')}
            </Text>
          ) : null}
        </View>
        <BloodGroupPicker value={bloodGroup} onChange={setBloodGroup} disabled={locked} />
      </View>

      <View className="flex-row gap-3">
        <View className="flex-1 gap-1.5">
          <Text className="font-body-semibold text-sm text-muted">
            {t('editProfile.dateOfBirth')}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('editProfile.dateOfBirth')}
            disabled={locked}
            onPress={() => setPickingDate(true)}
            className={`h-12 justify-center rounded-xl border border-line bg-surface px-4 ${locked ? 'opacity-50' : ''}`}
          >
            <Text className="font-body text-base text-ink">
              {dateOfBirth
                ? `${formatDate(dateOfBirth, i18n.language)} ${dateOfBirth.slice(0, 4)}`
                : '—'}
            </Text>
          </Pressable>
        </View>
        <View className="flex-1">
          <TextField
            label={t('editProfile.weight')}
            value={weight}
            onChangeText={(v) => setWeight(v.replace(/[^0-9.]/g, ''))}
            keyboardType="decimal-pad"
            error={errors.weight}
          />
        </View>
      </View>
      {pickingDate ? (
        <DateTimePicker
          mode="date"
          value={dateOfBirth ? new Date(`${dateOfBirth}T00:00:00`) : new Date(2000, 0, 1)}
          maximumDate={new Date()}
          onChange={(event, date) => {
            setPickingDate(false);
            if (event.type === 'set' && date) setDateOfBirth(toIsoDate(date));
          }}
        />
      ) : null}

      <View className="gap-1.5">
        <View className="flex-row justify-between">
          <Text className="font-body-semibold text-sm text-muted">
            {t('editProfile.homeLocation')}
          </Text>
          <Text
            className={`font-body-semibold text-sm ${hasLocation ? 'text-ok' : 'text-muted'}`}
          >
            {hasLocation
              ? t('editProfile.locationSet')
              : t('editProfile.locationMissing')}
          </Text>
        </View>
        <Button
          variant="secondary"
          label={t('editProfile.useCurrentLocation')}
          onPress={useCurrentLocation}
          loading={locating}
        />
        <Text
          className={`font-body text-xs ${errors.location ? 'text-coral' : 'text-muted'}`}
        >
          {errors.location ?? t('editProfile.homeLocationHint')}
        </Text>
      </View>

      <View className="flex-row items-center gap-3 rounded-2xl border border-line bg-surface p-4">
        <View className="flex-1">
          <Text className="font-body-semibold text-base text-ink">
            {t('editProfile.available')}
          </Text>
          <Text className="font-body text-sm text-muted">
            {t('editProfile.availableHint')}
          </Text>
        </View>
        <Switch
          accessibilityLabel={t('editProfile.available')}
          value={available}
          onValueChange={setAvailable}
          trackColor={{ true: palette.primary, false: palette.line }}
          thumbColor={palette.surface}
        />
      </View>

      <Button label={t('editProfile.save')} onPress={save} loading={saving} />

      <Pressable
        accessibilityRole="button"
        disabled={deleting === 'busy'}
        onPress={() => setDeleting('ask')}
        className="h-12 items-center justify-center"
      >
        <Text className="font-body-semibold text-base text-coral">
          {deleting === 'busy' ? t('account.deleting') : t('account.delete')}
        </Text>
      </Pressable>
      <ConfirmSheet
        visible={deleting === 'ask'}
        title={t('account.deleteTitle')}
        body={t('account.deleteBody')}
        confirmLabel={t('account.deleteConfirm')}
        onConfirm={async () => {
          setDeleting('busy');
          setFormError(undefined);
          try {
            // Signing out moves the app to the welcome screen by itself.
            await deleteAccount(profile.id);
          } catch (e) {
            setFormError(
              isNetworkError(e) ? t('errors.network') : t('account.deleteFailed'),
            );
            setDeleting(undefined);
          }
        }}
        onClose={() => setDeleting((d) => (d === 'ask' ? undefined : d))}
      />
    </FormScreen>
  );
}
