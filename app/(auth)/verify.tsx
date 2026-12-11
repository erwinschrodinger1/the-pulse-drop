import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text } from 'react-native';

import { FormScreen } from '@/components/FormScreen';
import { Button } from '@/components/Button';
import { useCaptcha } from '@/components/Captcha';
import { TextField } from '@/components/TextField';
import { authErrorKey } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { isCode } from '@/lib/validate';

const types = ['signup', 'email', 'recovery'] as const;
type CodeType = (typeof types)[number];

export default function VerifyScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ email?: string; type?: string }>();
  const email = params.email ?? '';
  // Params arrive from the URL, so only accept the three flows this screen handles.
  const type: CodeType = types.includes(params.type as CodeType)
    ? (params.type as CodeType)
    : 'email';

  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string>();
  const [formError, setFormError] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [busy, setBusy] = useState<'verify' | 'resend'>();
  const { captcha, take } = useCaptcha();

  const verify = async () => {
    if (!isCode(code)) return setCodeError(t('auth.validation.code'));
    setCodeError(undefined);
    setBusy('verify');
    setFormError(undefined);
    const { error } = await supabase.auth.verifyOtp({ email, token: code, type });
    setBusy(undefined);
    if (error) return setFormError(t(authErrorKey(error)));
    // Signed in now; the root layout swaps to the app. Recovery still needs a new password.
    if (type === 'recovery') router.replace('/reset-password');
  };

  const resend = async () => {
    setBusy('resend');
    setFormError(undefined);
    setNotice(undefined);
    const captchaToken = await take();
    const { error } =
      type === 'signup'
        ? await supabase.auth.resend({ type: 'signup', email, options: { captchaToken } })
        : type === 'recovery'
          ? await supabase.auth.resetPasswordForEmail(email, { captchaToken })
          : await supabase.auth.signInWithOtp({
              email,
              options: { shouldCreateUser: false, captchaToken },
            });
    setBusy(undefined);
    if (error) setFormError(t(authErrorKey(error)));
    else setNotice(t('auth.verify.resent'));
  };

  return (
    <FormScreen
      title={t('auth.verify.title')}
      subtitle={t('auth.verify.subtitle', { email })}
      error={formError}
    >
      <TextField
        label={t('auth.fields.code')}
        value={code}
        onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))}
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        maxLength={6}
        error={codeError}
      />
      <Button
        label={t('auth.verify.submit')}
        onPress={verify}
        loading={busy === 'verify'}
      />
      {captcha}
      <Button
        variant="link"
        label={t('auth.verify.resend')}
        onPress={resend}
        loading={busy === 'resend'}
      />
      {notice ? (
        <Text className="text-center font-body text-sm text-ok">{notice}</Text>
      ) : null}
    </FormScreen>
  );
}
