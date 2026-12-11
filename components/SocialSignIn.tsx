import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { authErrorKey, type OAuthProvider, signInWithProvider } from '@/lib/auth';

const providers = [
  { id: 'google', icon: 'logo-google', color: '#EA4335', label: 'auth.google' },
  { id: 'facebook', icon: 'logo-facebook', color: '#1877F2', label: 'auth.facebook' },
] as const;

// "or" divider plus Google and Facebook. On success the session changes and the root layout
// navigates away by itself.
export function SocialSignIn({ onError }: { onError: (message: string) => void }) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState<OAuthProvider>();

  const signIn = async (provider: OAuthProvider) => {
    setBusy(provider);
    try {
      await signInWithProvider(provider);
    } catch (error) {
      onError(t(authErrorKey(error)));
    } finally {
      setBusy(undefined);
    }
  };

  return (
    <>
      <View className="flex-row items-center gap-3">
        <View className="h-px flex-1 bg-line" />
        <Text className="font-body text-sm text-muted">{t('common.or')}</Text>
        <View className="h-px flex-1 bg-line" />
      </View>
      {providers.map((p) => (
        <Button
          key={p.id}
          variant="secondary"
          icon={p.icon}
          iconColor={p.color}
          label={t(p.label)}
          loading={busy === p.id}
          disabled={!!busy && busy !== p.id}
          onPress={() => signIn(p.id)}
        />
      ))}
    </>
  );
}
