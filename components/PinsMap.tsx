import { Ionicons } from '@expo/vector-icons';
import { Camera, GeoJSONSource, Layer, Map } from '@maplibre/maplibre-react-native';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { palette } from '@/constants/theme';
import { MAP_STYLE } from '@/lib/requests';

const KATHMANDU: [number, number] = [85.324, 27.7172];

export type Pin = { id: string; lngLat: [number, number]; label: string; ring?: boolean };

// Labelled pins drawn as native map layers (taps on them are reliable, unlike views inside
// markers). Tapping a pin shows `popup` over the bottom of the map; tapping the map closes it.
export function PinsMap({
  pins,
  color,
  labelColor,
  popup,
}: {
  pins: Pin[];
  color: string;
  labelColor: string;
  popup: (id: string, close: () => void) => ReactNode;
}) {
  const [selected, setSelected] = useState<string>();
  const lngs = pins.map((p) => p.lngLat[0]);
  const lats = pins.map((p) => p.lngLat[1]);
  const data: GeoJSON.FeatureCollection = {
    type: 'FeatureCollection',
    features: pins.map((p) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: p.lngLat },
      properties: {
        id: p.id,
        label: p.label,
        ring: !!p.ring,
        selected: p.id === selected,
      },
    })),
  };
  const close = () => setSelected(undefined);

  return (
    <View className="flex-1">
      <Map mapStyle={MAP_STYLE} style={{ flex: 1 }} logo={false} onPress={close}>
        <Camera
          initialViewState={
            pins.length > 1
              ? {
                  bounds: [
                    Math.min(...lngs),
                    Math.min(...lats),
                    Math.max(...lngs),
                    Math.max(...lats),
                  ],
                  padding: { top: 60, right: 60, bottom: 200, left: 60 },
                }
              : { center: pins[0]?.lngLat ?? KATHMANDU, zoom: 12 }
          }
        />
        <GeoJSONSource
          id="pins"
          data={data}
          onPress={(e) => {
            e.stopPropagation();
            setSelected(e.nativeEvent.features[0]?.properties?.id);
          }}
        >
          <Layer
            type="circle"
            id="pin-circles"
            paint={{
              'circle-radius': ['case', ['get', 'selected'], 24, 20],
              'circle-color': color,
              'circle-stroke-width': ['case', ['get', 'ring'], 3, 2],
              'circle-stroke-color': [
                'case',
                ['get', 'ring'],
                palette.ink,
                palette.surface,
              ],
            }}
          />
          <Layer
            type="symbol"
            id="pin-labels"
            layout={{
              'text-field': ['get', 'label'],
              'text-font': ['Noto Sans Bold'],
              'text-size': 13,
              'text-allow-overlap': true,
              'text-ignore-placement': true,
            }}
            paint={{ 'text-color': labelColor }}
          />
        </GeoJSONSource>
      </Map>
      {selected && pins.some((p) => p.id === selected) ? (
        <View className="absolute inset-x-4 bottom-4">{popup(selected, close)}</View>
      ) : null}
    </View>
  );
}

export function MapPopup({
  title,
  badge,
  line,
  onMore,
  onClose,
}: {
  title: string;
  badge?: ReactNode;
  line: string;
  onMore: () => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  return (
    <View className="gap-1.5 rounded-3xl bg-surface p-4 shadow-md">
      <View className="flex-row items-center justify-between gap-2">
        <Text numberOfLines={1} className="flex-1 font-display-bold text-base text-ink">
          {title}
        </Text>
        {badge}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          onPress={onClose}
          hitSlop={8}
        >
          <Ionicons name="close" size={20} color={palette.muted} />
        </Pressable>
      </View>
      <Text className="font-body-semibold text-sm text-ink">{line}</Text>
      <Pressable
        accessibilityRole="button"
        onPress={onMore}
        className="mt-1 h-10 items-center justify-center rounded-full bg-primary active:opacity-80"
      >
        <Text className="font-body-semibold text-sm text-on-primary">
          {t('requests.moreDetails')}
        </Text>
      </Pressable>
    </View>
  );
}
