import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Image, Pressable, Text, View } from 'react-native';

import { BloodGroupPicker } from '@/components/BloodGroupPicker';
import { Button } from '@/components/Button';
import { FormScreen } from '@/components/FormScreen';
import { type LngLat, PinField } from '@/components/PinField';
import { TextField } from '@/components/TextField';
import { palette } from '@/constants/theme';
import { isNetworkError } from '@/lib/errors';
import { type BloodGroup, useProfile } from '@/lib/profile';
import {
  createRequest,
  updateRequest,
  type Urgency,
  urgencies,
  useRequest,
} from '@/lib/requests';

// Default deadline: six hours from now, on the hour.
const defaultNeededBy = () => {
  const d = new Date(Date.now() + 6 * 3_600_000);
  d.setMinutes(0, 0, 0);
  return d;
};

export default function NewRequestScreen() {
  const { t, i18n } = useTranslation();
  const { profile } = useProfile();

  const [patientName, setPatientName] = useState('');
  const [bloodGroup, setBloodGroup] = useState<BloodGroup | null>(null);
  const [units, setUnits] = useState(1);
  const [neededBy, setNeededBy] = useState(defaultNeededBy);
  const [picking, setPicking] = useState<'date' | 'time' | null>(null);
  const [hospitalName, setHospitalName] = useState('');
  const [address, setAddress] = useState<string | null>(null);
  const [pin, setPin] = useState<LngLat>();
  const [urgency, setUrgency] = useState<Urgency>('urgent');
  const [photo, setPhoto] = useState<string>();
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [formError, setFormError] = useState<string>();
  const [saving, setSaving] = useState(false);
  // With an id this screen edits that request instead of posting a new one.
  const { id } = useLocalSearchParams<{ id?: string }>();
  const existing = useRequest(id).data?.request;
  const [loaded, setLoaded] = useState(!id);

  // Fill the form once; later focus refreshes must not overwrite edits in progress.
  useEffect(() => {
    if (!existing || loaded) return;
    setPatientName(existing.patient_name);
    setBloodGroup(existing.blood_group);
    setUnits(existing.units);
    setNeededBy(new Date(existing.needed_by));
    setHospitalName(existing.hospital_name);
    setAddress(existing.hospital_address);
    setPin([existing.hospital_point.lng, existing.hospital_point.lat]);
    setUrgency(existing.urgency);
    setLoaded(true);
  }, [existing, loaded]);
  const screenTitle = t(id ? 'newRequest.editTitle' : 'newRequest.title');

  if (!profile || !loaded) {
    return (
      <FormScreen title={screenTitle}>
        <ActivityIndicator color={palette.primary} />
      </FormScreen>
    );
  }

  // Requests carry the requester's phone to donors, and only verified people may post.
  const blocker =
    profile.kyc_status !== 'verified'
      ? {
          text: t('newRequest.needVerified'),
          action: t('profile.verification'),
          to: '/verification' as const,
        }
      : !profile.phone
        ? {
            text: t('newRequest.needPhone'),
            action: t('profile.editProfile'),
            to: '/edit-profile' as const,
          }
        : null;
  if (blocker && !existing) {
    return (
      <FormScreen title={screenTitle}>
        <View className="gap-3 rounded-3xl bg-peri p-4">
          <Text className="font-body text-base text-ink">{blocker.text}</Text>
          <Button label={blocker.action} onPress={() => router.replace(blocker.to)} />
        </View>
      </FormScreen>
    );
  }

  const takePhoto = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      return setErrors((e) => ({ ...e, photo: t('verification.errors.camera') }));
    }
    const result = await ImagePicker.launchCameraAsync({ quality: 0.6 });
    if (!result.canceled) {
      setPhoto(result.assets[0].uri);
      setErrors((e) => ({ ...e, photo: undefined }));
    }
  };

  const submit = async () => {
    const next = {
      patientName: patientName.trim() ? undefined : t('newRequest.errors.patientName'),
      bloodGroup: bloodGroup ? undefined : t('newRequest.errors.bloodGroup'),
      neededBy: neededBy > new Date() ? undefined : t('newRequest.errors.neededBy'),
      hospitalName: hospitalName.trim() ? undefined : t('newRequest.errors.hospitalName'),
      photo: photo || existing ? undefined : t('newRequest.errors.photo'),
    };
    setErrors(next);
    if (Object.values(next).some(Boolean) || !bloodGroup || !pin) return;

    setSaving(true);
    setFormError(undefined);
    try {
      const details = {
        patient_name: patientName.trim(),
        units,
        needed_by: neededBy.toISOString(),
        hospital_name: hospitalName.trim(),
        hospital_address: address,
        hospital_location: `SRID=4326;POINT(${pin[0]} ${pin[1]})`,
        urgency,
      };
      if (existing) await updateRequest(existing.id, details);
      else if (photo)
        await createRequest(profile.id, { ...details, blood_group: bloodGroup }, photo);
      router.back();
    } catch (e) {
      const hint = (e as { hint?: string }).hint;
      setFormError(
        t(
          isNetworkError(e)
            ? 'errors.network'
            : hint === 'units_below_donors'
              ? 'newRequest.errors.unitsBelowDonors'
              : existing
                ? 'newRequest.errors.update'
                : 'newRequest.errors.save',
        ),
      );
      setSaving(false);
    }
  };

  const lang = i18n.language;
  const fieldBox = 'h-12 justify-center rounded-xl border bg-surface px-4';

  return (
    <FormScreen title={screenTitle} error={formError}>
      <View className="gap-1.5">
        <TextField
          label={t('newRequest.patientName')}
          value={patientName}
          onChangeText={setPatientName}
          autoCapitalize="words"
          error={errors.patientName}
        />
        <Text className="font-body text-xs text-muted">
          {t('newRequest.patientHint')}
        </Text>
      </View>

      <View className="gap-1.5">
        <Text className="font-body-semibold text-sm text-muted">
          {t('newRequest.bloodGroup')}
        </Text>
        <BloodGroupPicker
          value={bloodGroup}
          onChange={setBloodGroup}
          disabled={!!existing}
        />
        {errors.bloodGroup ? (
          <Text className="font-body text-sm text-coral">{errors.bloodGroup}</Text>
        ) : null}
      </View>

      <View className="flex-row items-center justify-between rounded-2xl border border-line bg-surface p-3">
        <Text className="font-body-semibold text-base text-ink">
          {t('newRequest.units')}
        </Text>
        <View className="flex-row items-center gap-4">
          <StepButton
            icon="remove"
            label={t('newRequest.fewer')}
            disabled={units <= 1}
            onPress={() => setUnits(units - 1)}
          />
          <Text className="w-6 text-center font-display text-xl text-ink">{units}</Text>
          <StepButton
            icon="add"
            label={t('newRequest.more')}
            disabled={units >= 10}
            onPress={() => setUnits(units + 1)}
          />
        </View>
      </View>

      <View className="gap-1.5">
        <Text className="font-body-semibold text-sm text-muted">
          {t('newRequest.neededBy')}
        </Text>
        <View className="flex-row gap-3">
          <Pressable
            accessibilityRole="button"
            onPress={() => setPicking('date')}
            className={`flex-1 ${fieldBox} ${errors.neededBy ? 'border-coral' : 'border-line'}`}
          >
            <Text className="font-body text-base text-ink">
              {neededBy.toLocaleDateString(lang, {
                weekday: 'short',
                day: 'numeric',
                month: 'short',
              })}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => setPicking('time')}
            className={`flex-1 ${fieldBox} ${errors.neededBy ? 'border-coral' : 'border-line'}`}
          >
            <Text className="font-body text-base text-ink">
              {neededBy.toLocaleTimeString(lang, { hour: 'numeric', minute: '2-digit' })}
            </Text>
          </Pressable>
        </View>
        {errors.neededBy ? (
          <Text className="font-body text-sm text-coral">{errors.neededBy}</Text>
        ) : null}
      </View>
      {picking ? (
        <DateTimePicker
          mode={picking}
          value={neededBy}
          minimumDate={new Date()}
          onChange={(event, date) => {
            setPicking(null);
            if (event.type === 'set' && date) setNeededBy(date);
          }}
        />
      ) : null}

      <View className="gap-1.5">
        <TextField
          label={t('newRequest.hospital')}
          value={hospitalName}
          onChangeText={setHospitalName}
          placeholder={t('newRequest.hospitalPlaceholder')}
          error={errors.hospitalName}
        />
        <PinField
          pin={pin}
          address={address}
          hint={t('newRequest.movePin')}
          onChange={(p, a) => {
            setPin(p);
            setAddress(a);
          }}
        />
      </View>

      <View className="gap-1.5">
        <Text className="font-body-semibold text-sm text-muted">
          {t('newRequest.urgency')}
        </Text>
        <View accessibilityRole="radiogroup" className="flex-row gap-2">
          {urgencies.map((u) => {
            const selected = u === urgency;
            return (
              <Pressable
                key={u}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                onPress={() => setUrgency(u)}
                className={`h-11 flex-1 items-center justify-center rounded-xl ${selected ? (u === 'planned' ? 'bg-ink' : 'bg-coral') : 'border border-line bg-surface'}`}
              >
                <Text
                  className={`font-body-semibold text-sm ${selected ? 'text-surface' : 'text-ink'}`}
                >
                  {t(`requests.urgency.${u}`)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {existing ? null : (
        <View className="gap-1.5">
          <Text className="font-body-semibold text-sm text-muted">
            {t('newRequest.requisition')}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={takePhoto}
            className={`h-32 items-center justify-center overflow-hidden rounded-2xl border border-dashed bg-surface ${errors.photo ? 'border-coral' : 'border-line'}`}
          >
            {photo ? (
              <Image
                source={{ uri: photo }}
                className="h-full w-full"
                resizeMode="cover"
              />
            ) : (
              <View className="items-center gap-1">
                <Ionicons name="camera-outline" size={28} color={palette.muted} />
                <Text className="font-body-semibold text-sm text-ink">
                  {t('newRequest.takePhoto')}
                </Text>
              </View>
            )}
          </Pressable>
          <Text
            className={`font-body text-xs ${errors.photo ? 'text-coral' : 'text-muted'}`}
          >
            {errors.photo ?? t('newRequest.requisitionHint')}
          </Text>
        </View>
      )}

      <View className="gap-2">
        <Button
          label={t(existing ? 'newRequest.saveChanges' : 'newRequest.submit')}
          onPress={submit}
          loading={saving}
        />
        <Text className="text-center font-body text-xs text-muted">
          {t('newRequest.submitHint')}
        </Text>
      </View>
    </FormScreen>
  );
}

function StepButton(props: {
  icon: 'add' | 'remove';
  label: string;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={props.label}
      disabled={props.disabled}
      onPress={props.onPress}
      className={`h-11 w-11 items-center justify-center rounded-full bg-peri ${props.disabled ? 'opacity-40' : 'active:opacity-80'}`}
    >
      <Ionicons name={props.icon} size={20} color={palette.ink} />
    </Pressable>
  );
}
