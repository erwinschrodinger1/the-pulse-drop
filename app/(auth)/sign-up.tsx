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
import { isEmail, isPassword } from '@/lib/validate';

export default function SignUpScreen() {
  const { t } = useTranslation();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [formError, setFormError] = useState<string>();
  const [busy, setBusy] = useState(false);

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
    const { error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { full_name: fullName.trim() } },
    });
    setBusy(false);
    if (error) return setFormError(t(authErrorKey(error)));
    router.push({ pathname: '/verify', params: { email: email.trim(), type: 'signup' } });
  };

  return (
    <FormScreen
      title={t('auth.signUp.title')}
      subtitle={t('auth.signUp.subtitle')}
      error={formError}
    >
      <TextField
        label={t('auth.fields.fullName')}
        value={fullName}
        onChangeText={setFullName}
        autoComplete="name"
        textContentType="name"
        error={errors.fullName}
      />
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
        autoComplete="new-password"
        textContentType="newPassword"
        error={errors.password}
      />
      <Button label={t('auth.signUp.submit')} onPress={submit} loading={busy} />
      <Text className="text-center font-body text-sm text-muted">{t('common.or')}</Text>
      <GoogleButton onError={setFormError} />
      <Button
        variant="link"
        label={t('auth.signUp.haveAccount')}
        onPress={() => router.replace('/sign-in')}
      />
    </FormScreen>
  );
}
