import { Ionicons } from '@expo/vector-icons';
import { Camera, Map, Marker } from '@maplibre/maplibre-react-native';
import * as Location from 'expo-location';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Modal, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { palette } from '@/constants/theme';
import { MAP_STYLE } from '@/lib/requests';

export type LngLat = [number, number];
export const KATHMANDU: LngLat = [85.324, 27.7172];

export async function currentPosition(): Promise<LngLat> {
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

export async function addressAt([longitude, latitude]: LngLat) {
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

type Props = {
  pin?: LngLat;
  address: string | null;
  hint: string;
  onChange: (pin: LngLat, address: string | null) => void;
};

// Map preview with a pin; tapping it opens a full-screen picker. Starts at the current location.
export function PinField({ pin, address, hint, onChange }: Props) {
  const { t } = useTranslation();
  const [adjusting, setAdjusting] = useState(false);
  const place = async (p: LngLat) => onChange(p, await addressAt(p));

  useEffect(() => {
    if (!pin) currentPosition().then(place);
    // Only on mount: later pins come from the picker.
  }, []);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('location.adjustPin')}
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
            {t('location.adjustPin')}
          </Text>
        </View>
      </Pressable>
      <Text className="font-body text-xs text-muted">{address ?? hint}</Text>
      {adjusting && pin ? (
        <PinPicker
          start={pin}
          onClose={() => setAdjusting(false)}
          onDone={(center) => {
            setAdjusting(false);
            place(center);
          }}
        />
      ) : null}
    </>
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
            {t('location.pinTitle')}
          </Text>
        </View>
        <View
          className="absolute inset-x-0 bottom-0 px-5"
          style={{ paddingBottom: bottom + 16 }}
        >
          <Button label={t('location.usePin')} onPress={() => onDone(center)} />
        </View>
      </View>
    </Modal>
  );
}
