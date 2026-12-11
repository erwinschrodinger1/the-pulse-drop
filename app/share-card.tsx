import * as Sharing from 'expo-sharing';
import { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  Image,
  Share,
  Switch,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { captureRef } from 'react-native-view-shot';

import { Button } from '@/components/Button';
import { FormScreen } from '@/components/FormScreen';
import { palette } from '@/constants/theme';
import { useSession } from '@/lib/auth';
import { avatarUrl, type Profile, useProfile } from '@/lib/profile';
import { useFocusLoad } from '@/lib/requests';
import { SHARE_URL } from '@/lib/share';
import { supabase } from '@/lib/supabase';

const W = 360; // design width; the card keeps the 9:16 story shape

export default function ShareCardScreen() {
  const { t } = useTranslation();
  const { profile } = useProfile();
  const userId = useSession().session?.user.id;
  const donations = useFocusLoad(
    useCallback(async () => {
      if (!userId) return 0;
      const { count, error } = await supabase
        .from('donations')
        .select('*', { count: 'exact', head: true })
        .eq('donor_id', userId);
      if (error) throw error;
      return count ?? 0;
    }, [userId]),
  );
  const { width } = useWindowDimensions();
  const card = useRef<View>(null);
  const [showGroup, setShowGroup] = useState(true);
  const [sharing, setSharing] = useState(false);
  const [error, setError] = useState<string>();

  if (!profile || donations.data === undefined) {
    return (
      <FormScreen title={t('shareCard.title')}>
        <ActivityIndicator color={palette.primary} />
      </FormScreen>
    );
  }

  const shareImage = async () => {
    setSharing(true);
    setError(undefined);
    try {
      const uri = await captureRef(card, { format: 'png', quality: 1 });
      await Sharing.shareAsync(uri, {
        mimeType: 'image/png',
        dialogTitle: t('shareCard.title'),
      });
    } catch {
      setError(t('shareCard.failed'));
    } finally {
      setSharing(false);
    }
  };

  const shareText = () =>
    Share.share({
      message: [
        t(profile.blood_group && showGroup ? 'share.profile' : 'share.profileNoGroup', {
          group: profile.blood_group,
        }),
        profile.kyc_status === 'verified' ? t('share.verified') : null,
        SHARE_URL,
      ]
        .filter(Boolean)
        .join('\n'),
    });

  return (
    <FormScreen title={t('shareCard.title')} error={error}>
      <View className="items-center">
        <View ref={card} collapsable={false}>
          <DonorCard
            profile={profile}
            donations={donations.data}
            showGroup={showGroup}
            u={Math.min(1, (width - 40) / W)}
          />
        </View>
      </View>

      <View className="flex-row items-center gap-3 rounded-2xl border border-line bg-surface p-4">
        <Text className="flex-1 font-body-semibold text-base text-ink">
          {t('shareCard.showGroup')}
        </Text>
        <Switch
          accessibilityLabel={t('shareCard.showGroup')}
          value={showGroup}
          onValueChange={setShowGroup}
          trackColor={{ true: palette.primary, false: palette.line }}
          thumbColor={palette.surface}
        />
      </View>

      <Button label={t('shareCard.shareImage')} onPress={shareImage} loading={sharing} />
      <Button variant="secondary" label={t('shareCard.shareText')} onPress={shareText} />
    </FormScreen>
  );
}

// The shared story card (ShareStory mockup). Sizes are in design pixels times `u`, and
// text ignores the app/OS text size so the image always looks the same.
function DonorCard({
  profile,
  donations,
  showGroup,
  u,
}: {
  profile: Profile;
  donations: number;
  showGroup: boolean;
  u: number;
}) {
  const { t } = useTranslation();
  const photo = avatarUrl(profile.avatar_path);
  const initials = profile.full_name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');
  const text = (size: number, family: string, color: string = palette.ink) => ({
    fontSize: size * u,
    fontFamily: family,
    color,
  });

  return (
    <View
      style={{
        width: W * u,
        height: (W * u * 16) / 9,
        backgroundColor: palette.surface,
        borderRadius: 24 * u,
      }}
      className="overflow-hidden"
    >
      <View style={{ height: 12 * u, backgroundColor: palette.coral }} />
      <View
        style={{ paddingHorizontal: 22 * u, paddingTop: 22 * u }}
        className="flex-row items-start justify-between"
      >
        <Text
          allowFontScaling={false}
          style={text(27, 'Manrope_800ExtraBold', palette.blue)}
        >
          {t('common.tagline').replace(', ', ',\n')}
        </Text>
        <Image
          source={require('@/assets/logo-with-text.png')}
          style={{ width: 70 * u, height: 51 * u }}
          resizeMode="contain"
        />
      </View>
      <Image
        source={require('@/assets/images/heart-drop-red.png')}
        accessibilityIgnoresInvertColors
        style={{ width: W * u, height: 291 * u, marginTop: -6 * u }}
        resizeMode="contain"
      />
      <View
        style={{ paddingHorizontal: 22 * u, paddingTop: 4 * u, gap: 14 * u }}
        className="flex-row items-center"
      >
        <View
          style={{
            width: 72 * u,
            height: 72 * u,
            borderRadius: 36 * u,
            borderWidth: 3 * u,
            borderColor: palette.peri,
          }}
          className="items-center justify-center overflow-hidden bg-blush"
        >
          {photo ? (
            <Image source={{ uri: photo }} style={{ width: '100%', height: '100%' }} />
          ) : (
            <Text allowFontScaling={false} style={text(24, 'Manrope_800ExtraBold')}>
              {initials}
            </Text>
          )}
        </View>
        <View style={{ gap: 6 * u }} className="flex-1">
          <View>
            <Text allowFontScaling={false} style={text(23, 'Manrope_800ExtraBold')}>
              {profile.full_name}
            </Text>
            <Text
              allowFontScaling={false}
              style={text(15, 'Mukta_400Regular', palette.muted)}
            >
              {t('shareCard.isDonor')}
            </Text>
          </View>
          <View style={{ gap: 6 * u }} className="flex-row">
            {showGroup && profile.blood_group ? (
              <Chip u={u} bg={palette.blood} color={palette.surface}>
                {profile.blood_group}
              </Chip>
            ) : null}
            {donations ? (
              <Chip u={u} bg={palette.peri} color={palette.ink}>
                {t('shareCard.donations', { count: donations })}
              </Chip>
            ) : null}
          </View>
        </View>
      </View>
      <View
        style={{ paddingHorizontal: 22 * u, paddingBottom: 16 * u }}
        className="mt-auto flex-row items-end justify-between"
      >
        <View className="flex-1">
          <Text allowFontScaling={false} style={text(14, 'Mukta_600SemiBold')}>
            {t('shareCard.join')}
          </Text>
          <Text
            allowFontScaling={false}
            style={text(14, 'Mukta_400Regular', palette.muted)}
          >
            {t('shareCard.scan')}
          </Text>
        </View>
        <QRCode
          value={SHARE_URL}
          size={52 * u}
          color={palette.ink}
          backgroundColor={palette.surface}
        />
      </View>
      <View style={{ height: 12 * u, backgroundColor: palette.blue }} />
    </View>
  );
}

function Chip({
  u,
  bg,
  color,
  children,
}: {
  u: number;
  bg: string;
  color: string;
  children: string;
}) {
  // Colour on a View so the font's tall line height can't stretch the chip.
  return (
    <View
      style={{
        backgroundColor: bg,
        paddingHorizontal: 10 * u,
        paddingVertical: 2 * u,
        borderRadius: 12 * u,
      }}
    >
      <Text
        allowFontScaling={false}
        style={{
          color,
          fontSize: 13 * u,
          fontFamily: 'Mukta_700Bold',
          includeFontPadding: false,
        }}
      >
        {children}
      </Text>
    </View>
  );
}
