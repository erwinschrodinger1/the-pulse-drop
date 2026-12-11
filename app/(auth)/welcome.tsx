import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Image, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { LanguagePicker } from '@/components/LanguagePicker';

export default function WelcomeScreen() {
  const { t } = useTranslation();
  const { top, bottom } = useSafeAreaInsets();

  return (
    <View
      className="flex-1 bg-bg px-6"
      style={{ paddingTop: top + 8, paddingBottom: bottom + 16 }}
    >
      <View className="flex-row justify-end">
        <LanguagePicker />
      </View>

      <View className="flex-1 items-center justify-center">
        <Image
          source={require('@/assets/logo-main.png')}
          accessibilityLabel={t('welcome.logoLabel')}
          className="h-72 w-72"
          resizeMode="contain"
        />
      </View>

      <View className="gap-3">
        <Text className="font-display text-3xl leading-9 text-ink">
          {t('welcome.title')}
        </Text>
        <Text className="font-body text-base text-muted">{t('welcome.body')}</Text>
        <View className="mt-4 gap-1">
          <Button
            label={t('welcome.getStarted')}
            onPress={() => router.push('/sign-up')}
          />
          <Button
            variant="link"
            label={t('welcome.haveAccount')}
            onPress={() => router.push('/sign-in')}
          />
        </View>
      </View>
    </View>
  );
}
