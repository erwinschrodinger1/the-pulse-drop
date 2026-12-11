import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/Button';
import { useCaptcha } from '@/components/Captcha';
import { FormScreen } from '@/components/FormScreen';
import { SocialSignIn } from '@/components/SocialSignIn';
import { TermsConsent } from '@/components/TermsConsent';
import { TextField } from '@/components/TextField';
import { authErrorKey } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { isEmail, isPassword } from '@/lib/validate';

export default function SignUpScreen() {
  const { t } = useTranslation();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [formError, setFormError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const { captcha, take } = useCaptcha();

  const submit = async () => {
    const next = {
      fullName: fullName.trim() ? undefined : t('auth.validation.fullName'),
      email: isEmail(email) ? undefined : t('auth.validation.email'),
      password: isPassword(password) ? undefined : t('auth.validation.password'),
    };
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;

    setBusy(true);
    setFormError(undefined);
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      // Signing up means accepting the terms shown under the form.
      options: {
        data: { full_name: fullName.trim(), accepted_terms: true },
        captchaToken: await take(),
      },
    });
    setBusy(false);
    if (error) return setFormError(t(authErrorKey(error)));
    // An email that already has a confirmed account gets a look-alike user with no identities
    // and no email is sent, so waiting for a code would never end.
    if (data.user?.identities?.length === 0)
      return setFormError(t(authErrorKey({ code: 'user_repeated_signup' })));
    router.push({ pathname: '/verify', params: { email: email.trim(), type: 'signup' } });
  };

  return (
    <FormScreen
      icon="person-add-outline"
      title={t('auth.signUp.title')}
      subtitle={t('auth.signUp.subtitle')}
      error={formError}
    >
      <TextField
        label={t('auth.fields.fullName')}
        icon="person-outline"
        value={fullName}
        onChangeText={setFullName}
        autoComplete="name"
        textContentType="name"
        error={errors.fullName}
      />
      <TextField
        label={t('auth.fields.email')}
        icon="mail-outline"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
        error={errors.email}
      />
      <TextField
        label={t('auth.fields.password')}
        icon="lock-closed-outline"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        error={errors.password}
      />
      {captcha}
      <Button label={t('auth.signUp.submit')} onPress={submit} loading={busy} />
      <SocialSignIn onError={setFormError} />
      <Button
        variant="link"
        label={t('auth.signUp.haveAccount')}
        onPress={() => router.replace('/sign-in')}
      />
      <TermsConsent />
    </FormScreen>
  );
}
