import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { FormScreen } from '@/components/FormScreen';
import { LanguagePicker } from '@/components/LanguagePicker';
import { ListGroup, ListRow } from '@/components/ListRow';
import { signOut } from '@/lib/auth';
import { setTextSize, type TextSize, textSizes, useTextSize } from '@/lib/textSize';

export default function SettingsScreen() {
  const { t } = useTranslation();
  const [signingOut, setSigningOut] = useState(false);

  // The root layout moves to the welcome screen once the session is gone.
  const onSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <FormScreen title={t('settings.title')}>
      <ListGroup>
        <ListRow first label={t('settings.language')} value={<LanguagePicker />} />
        <ListRow label={t('settings.textSize')} value={<TextSizePicker />} />
        <ListRow
          label={t('notifications.title')}
          onPress={() => router.push('/notification-settings')}
        />
      </ListGroup>
      <ListGroup title={t('settings.about')}>
        <ListRow
          first
          label={t('settings.terms')}
          onPress={() =>
            router.push({ pathname: '/legal/[doc]', params: { doc: 'terms' } })
          }
        />
        <ListRow
          label={t('settings.privacy')}
          onPress={() =>
            router.push({ pathname: '/legal/[doc]', params: { doc: 'privacy' } })
          }
        />
        <ListRow
          label={t('settings.howCredits')}
          onPress={() =>
            router.push({ pathname: '/legal/[doc]', params: { doc: 'credits' } })
          }
        />
      </ListGroup>
      <ListGroup>
        <ListRow
          first
          tone="danger"
          label={t('settings.signOut')}
          loading={signingOut}
          onPress={onSignOut}
        />
      </ListGroup>
      <Text className="text-center font-body text-xs text-muted">
        {t('settings.version', { version: Constants.expoConfig?.version ?? '' })}
      </Text>
    </FormScreen>
  );
}

// Each option previews its size with an "A"; fixed sizes so the preview itself doesn't scale.
function TextSizePicker() {
  const { t } = useTranslation();
  const current = useTextSize();
  return (
    <View accessibilityRole="radiogroup" className="flex-row gap-1.5">
      {(Object.keys(textSizes) as TextSize[]).map((size, i) => {
        const selected = size === current;
        return (
          <Pressable
            key={size}
            accessibilityRole="radio"
            accessibilityLabel={t(`settings.textSizes.${size}`)}
            accessibilityState={{ selected }}
            onPress={() => setTextSize(size)}
            className={`h-11 w-11 items-center justify-center rounded-xl ${selected ? 'bg-peri' : 'border border-line bg-surface'}`}
          >
            <Text
              allowFontScaling={false}
              style={{ fontSize: 14 + i * 4 }}
              className={`font-display-bold ${selected ? 'text-primary' : 'text-ink'}`}
            >
              A
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
