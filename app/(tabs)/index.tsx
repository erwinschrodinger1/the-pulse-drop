import { useTranslation } from 'react-i18next';
import { Image, Text } from 'react-native';

import { PlaceholderScreen } from '@/components/PlaceholderScreen';

export default function HomeScreen() {
  const { t } = useTranslation();

  return (
    <PlaceholderScreen title={t('tabs.home')}>
      <Image
        source={require('@/assets/logo-with-text.png')}
        accessibilityLabel={t('common.appName')}
        className="h-36 w-48"
        resizeMode="contain"
      />
      <Text className="font-display-bold text-xl text-blue">{t('common.tagline')}</Text>
    </PlaceholderScreen>
  );
}
