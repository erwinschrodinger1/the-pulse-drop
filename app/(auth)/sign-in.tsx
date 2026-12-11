import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text } from 'react-native';

import { FormScreen } from '@/components/FormScreen';
import { Button } from '@/components/Button';
import { GoogleButton } from '@/components/GoogleButton';
import { TextField } from '@/components/TextField';
import { authErrorKey } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { isEmail } from '@/lib/validate';

export default function SignInScreen() {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [formError, setFormError] = useState<string>();
  const [busy, setBusy] = useState<'password' | 'code'>();

  const checkEmail = () => {
    const emailError = isEmail(email) ? undefined : t('auth.validation.email');
    setErrors((e) => ({ ...e, email: emailError }));
    return !emailError;
  };

  const verifyWith = (type: 'signup' | 'email') =>
    router.push({ pathname: '/verify', params: { email: email.trim(), type } });

  const signIn = async () => {
    if (!checkEmail()) return;
    setBusy('password');
    setFormError(undefined);
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error?.code === 'email_not_confirmed') {
      await supabase.auth.resend({ type: 'signup', email: email.trim() });
      setBusy(undefined);
      return verifyWith('signup');
    }
    setBusy(undefined);
    if (error) setFormError(t(authErrorKey(error)));
  };

  const emailCode = async () => {
    if (!checkEmail()) return;
    setBusy('code');
    setFormError(undefined);
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { shouldCreateUser: false },
    });
    setBusy(undefined);
    if (error) return setFormError(t(authErrorKey(error)));
    verifyWith('email');
  };

  return (
    <FormScreen title={t('auth.signIn.title')} error={formError}>
      <TextField
        label={t('auth.fields.email')}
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
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="password"
        textContentType="password"
      />
      <Button
        variant="link"
        label={t('auth.signIn.forgot')}
        onPress={() =>
          router.push({ pathname: '/forgot', params: { email: email.trim() } })
        }
      />
      <Button
        label={t('auth.signIn.submit')}
        onPress={signIn}
        loading={busy === 'password'}
      />
      <Button
        variant="secondary"
        label={t('auth.signIn.emailCode')}
        onPress={emailCode}
        loading={busy === 'code'}
      />
      <Text className="text-center font-body text-sm text-muted">{t('common.or')}</Text>
      <GoogleButton onError={setFormError} />
      <Button
        variant="link"
        label={t('auth.signIn.noAccount')}
        onPress={() => router.replace('/sign-up')}
      />
    </FormScreen>
  );
}
