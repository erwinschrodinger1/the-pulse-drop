import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Text } from 'react-native';

// Shown under sign-up and sign-in: continuing means accepting the terms (also via Google).
export function TermsConsent() {
  const { t } = useTranslation();
  const link = (doc: 'terms' | 'privacy', label: string) => (
    <Text
      accessibilityRole="link"
      onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc } })}
      className="font-body-semibold text-primary"
    >
      {label}
    </Text>
  );
  return (
    <Text className="text-center font-body text-sm text-muted">
      {t('auth.consent.before')}
      {link('terms', t('settings.terms'))}
      {t('auth.consent.and')}
      {link('privacy', t('settings.privacy'))}
      {t('auth.consent.after')}
    </Text>
  );
}
