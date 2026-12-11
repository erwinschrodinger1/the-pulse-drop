import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

// Credits carry no money: a one-line reminder with a link to the full explanation.
export function CreditsNote() {
  const { t } = useTranslation();
  return (
    <View className="gap-1 rounded-2xl border border-line p-4">
      <Text className="font-body text-sm text-muted">{t('credits.note')}</Text>
      <Pressable
        accessibilityRole="link"
        onPress={() =>
          router.push({ pathname: '/legal/[doc]', params: { doc: 'credits' } })
        }
        hitSlop={8}
      >
        <Text className="font-body-semibold text-sm text-primary">
          {t('credits.howItWorks')} ›
        </Text>
      </Pressable>
    </View>
  );
}
