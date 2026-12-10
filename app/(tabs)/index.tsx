import { useTranslation } from 'react-i18next';
import { Image, Text, useColorScheme } from 'react-native';

import { PlaceholderScreen } from '@/components/PlaceholderScreen';

const logos = {
  light: require('@/assets/logo-with-text.png'),
  dark: require('@/assets/logo-with-text-dark.png'),
};

export default function HomeScreen() {
  const { t } = useTranslation();
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';

  return (
    <PlaceholderScreen title={t('tabs.home')}>
      <Image
        source={logos[scheme]}
        accessibilityLabel={t('common.appName')}
        className="h-36 w-48"
        resizeMode="contain"
      />
      <Text className="font-display-bold text-xl text-blue">{t('common.tagline')}</Text>
    </PlaceholderScreen>
  );
}
