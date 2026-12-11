import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/Button';
import { authErrorKey, signInWithGoogle } from '@/lib/auth';

// On success the session changes and the root layout navigates away by itself.
export function GoogleButton({ onError }: { onError: (message: string) => void }) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);

  const onPress = async () => {
    setBusy(true);
    try {
      await signInWithGoogle();
    } catch (error) {
      onError(t(authErrorKey(error)));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button
      variant="secondary"
      label={t('auth.google')}
      loading={busy}
      onPress={onPress}
    />
  );
}
