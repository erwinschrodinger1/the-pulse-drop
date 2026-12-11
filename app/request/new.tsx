import { Ionicons } from '@expo/vector-icons';
import { Camera, Map, Marker } from '@maplibre/maplibre-react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Image, Modal, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BloodGroupPicker } from '@/components/BloodGroupPicker';
import { Button } from '@/components/Button';
import { FormScreen } from '@/components/FormScreen';
import { TextField } from '@/components/TextField';
import { palette } from '@/constants/theme';
import { type BloodGroup, useProfile } from '@/lib/profile';
import { createRequest, MAP_STYLE, type Urgency, urgencies } from '@/lib/requests';

type LngLat = [number, number];
const KATHMANDU: LngLat = [85.324, 27.7172];

// Default deadline: six hours from now, on the hour.
const defaultNeededBy = () => {
  const d = new Date(Date.now() + 6 * 3_600_000);
  d.setMinutes(0, 0, 0);
  return d;
};

async function currentPosition(): Promise<LngLat> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return KATHMANDU;
    const { coords } = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    return [coords.longitude, coords.latitude];
  } catch {
    return KATHMANDU;
  }
}

async function addressAt([longitude, latitude]: LngLat) {
  try {
    const [place] = await Location.reverseGeocodeAsync({ latitude, longitude });
    if (!place) return null;
    return (
      [place.street ?? place.name, place.city ?? place.district ?? place.subregion]
        .filter(Boolean)
        .join(', ')
        .slice(0, 200) || null
    );
  } catch {
    return null;
  }
}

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
  const [adjusting, setAdjusting] = useState(false);
  const [urgency, setUrgency] = useState<Urgency>('urgent');
  const [photo, setPhoto] = useState<string>();
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [formError, setFormError] = useState<string>();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    currentPosition().then((p) => {
      setPin(p);
      addressAt(p).then(setAddress);
    });
  }, []);

  if (!profile) {
    return (
      <FormScreen title={t('newRequest.title')}>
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
  if (blocker) {
    return (
      <FormScreen title={t('newRequest.title')}>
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
      photo: photo ? undefined : t('newRequest.errors.photo'),
    };
    setErrors(next);
    if (Object.values(next).some(Boolean) || !bloodGroup || !photo || !pin) return;

    setSaving(true);
    setFormError(undefined);
    try {
      await createRequest(
        profile.id,
        {
          patient_name: patientName.trim(),
          blood_group: bloodGroup,
          units,
          needed_by: neededBy.toISOString(),
          hospital_name: hospitalName.trim(),
          hospital_address: address,
          hospital_location: `SRID=4326;POINT(${pin[0]} ${pin[1]})`,
          urgency,
        },
        photo,
      );
      router.back();
    } catch {
      setFormError(t('newRequest.errors.save'));
      setSaving(false);
    }
  };

  const lang = i18n.language;
  const fieldBox = 'h-12 justify-center rounded-xl border bg-surface px-4';

  return (
    <FormScreen title={t('newRequest.title')} error={formError}>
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
        <BloodGroupPicker value={bloodGroup} onChange={setBloodGroup} />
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
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('newRequest.adjustPin')}
          disabled={!pin}
          onPress={() => setAdjusting(true)}
          className="h-40 overflow-hidden rounded-2xl border border-line bg-peri"
        >
          {pin ? (
            // Preview only: touches pass to the page so scrolling isn't hijacked by the map.
            <View pointerEvents="none" className="flex-1">
              <Map
                mapStyle={MAP_STYLE}
                style={{ flex: 1 }}
                logo={false}
                attribution={false}
              >
                <Camera center={pin} zoom={15} duration={0} />
                <Marker id="pin" lngLat={pin} anchor="bottom">
                  <Ionicons name="location" size={36} color={palette.coral} />
                </Marker>
              </Map>
            </View>
          ) : (
            <ActivityIndicator className="flex-1" color={palette.primary} />
          )}
          <View className="absolute bottom-2 right-2 flex-row items-center gap-1 rounded-full bg-surface px-3 py-1.5">
            <Ionicons name="move" size={16} color={palette.primary} />
            <Text className="font-body-semibold text-sm text-primary">
              {t('newRequest.adjustPin')}
            </Text>
          </View>
        </Pressable>
        <Text className="font-body text-xs text-muted">
          {address ?? t('newRequest.movePin')}
        </Text>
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
            <Image source={{ uri: photo }} className="h-full w-full" resizeMode="cover" />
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

      <View className="gap-2">
        <Button label={t('newRequest.submit')} onPress={submit} loading={saving} />
        <Text className="text-center font-body text-xs text-muted">
          {t('newRequest.submitHint')}
        </Text>
      </View>
      {adjusting && pin ? (
        <PinPicker
          start={pin}
          onClose={() => setAdjusting(false)}
          onDone={(center) => {
            setAdjusting(false);
            setPin(center);
            addressAt(center).then(setAddress);
          }}
        />
      ) : null}
    </FormScreen>
  );
}

// Full-screen map: the pin stays centred and the map moves under it.
function PinPicker({
  start,
  onDone,
  onClose,
}: {
  start: LngLat;
  onDone: (center: LngLat) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const { top, bottom } = useSafeAreaInsets();
  const [center, setCenter] = useState(start);
  return (
    <Modal
      visible
      animationType="slide"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-bg">
        <Map
          mapStyle={MAP_STYLE}
          style={{ flex: 1 }}
          logo={false}
          onRegionDidChange={(e) => setCenter(e.nativeEvent.center)}
        >
          <Camera initialViewState={{ center: start, zoom: 16 }} />
        </Map>
        <View
          pointerEvents="none"
          className="absolute inset-0 items-center justify-center"
        >
          <View style={{ marginTop: -40 }}>
            <Ionicons name="location" size={40} color={palette.coral} />
          </View>
        </View>
        <View
          className="absolute inset-x-0 top-0 flex-row items-center gap-2 bg-bg px-3 pb-3"
          style={{ paddingTop: top + 8 }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.back')}
            onPress={onClose}
            className="h-11 w-11 items-center justify-center"
          >
            <Ionicons name="chevron-back" size={24} color={palette.ink} />
          </Pressable>
          <Text className="flex-1 font-body-semibold text-base text-ink">
            {t('newRequest.pinTitle')}
          </Text>
        </View>
        <View
          className="absolute inset-x-0 bottom-0 px-5"
          style={{ paddingBottom: bottom + 16 }}
        >
          <Button label={t('newRequest.usePin')} onPress={() => onDone(center)} />
        </View>
      </View>
    </Modal>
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
