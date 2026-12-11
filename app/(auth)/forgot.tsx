import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { FormScreen } from '@/components/FormScreen';
import { Button } from '@/components/Button';
import { useCaptcha } from '@/components/Captcha';
import { TextField } from '@/components/TextField';
import { authErrorKey } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { isEmail } from '@/lib/validate';

export default function ForgotScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(params.email ?? '');
  const [emailError, setEmailError] = useState<string>();
  const [formError, setFormError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const { captcha, take } = useCaptcha();

  const submit = async () => {
    if (!isEmail(email)) return setEmailError(t('auth.validation.email'));
    setEmailError(undefined);
    setBusy(true);
    setFormError(undefined);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      captchaToken: await take(),
    });
    setBusy(false);
    if (error) return setFormError(t(authErrorKey(error)));
    router.push({
      pathname: '/verify',
      params: { email: email.trim(), type: 'recovery' },
    });
  };

  return (
    <FormScreen
      title={t('auth.forgot.title')}
      subtitle={t('auth.forgot.subtitle')}
      error={formError}
    >
      <TextField
        label={t('auth.fields.email')}
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
        error={emailError}
      />
      {captcha}
      <Button label={t('auth.forgot.submit')} onPress={submit} loading={busy} />
    </FormScreen>
  );
}
