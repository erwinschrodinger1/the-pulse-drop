import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { FormScreen } from '@/components/FormScreen';
import { Button } from '@/components/Button';
import { TextField } from '@/components/TextField';
import { authErrorKey, useSession } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { isPassword } from '@/lib/validate';

// Reached after verifying a recovery code, which signs the user in.
export default function ResetPasswordScreen() {
  const { t } = useTranslation();
  const { session } = useSession();
  const [password, setPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string>();
  const [formError, setFormError] = useState<string>();
  const [busy, setBusy] = useState(false);

  if (!session) return <Redirect href="/" />;

  const submit = async () => {
    if (!isPassword(password)) return setPasswordError(t('auth.validation.password'));
    setPasswordError(undefined);
    setBusy(true);
    setFormError(undefined);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) return setFormError(t(authErrorKey(error)));
    router.replace('/');
  };

  return (
    <FormScreen title={t('auth.reset.title')} error={formError}>
      <TextField
        label={t('auth.fields.newPassword')}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        error={passwordError}
      />
      <Button label={t('auth.reset.submit')} onPress={submit} loading={busy} />
    </FormScreen>
  );
}
