import { Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { palette } from '@/constants/theme';
import { completeOAuth } from '@/lib/auth';

type Params = { code?: string; error?: string; error_description?: string };

// Google and Facebook sign-in return to the-pulse-drop://auth-callback. The browser session
// usually finishes the sign-in, but Android sometimes opens this route with the redirect
// instead, so it finishes the exchange too (each code is only exchanged once).
export default function AuthCallback() {
  const { code, error, error_description } = useLocalSearchParams<Params>();
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!code && !error) return setDone(true);
    const query = new URLSearchParams();
    if (code) query.set('code', code);
    if (error) query.set('error', error);
    if (error_description) query.set('error_description', error_description);
    completeOAuth(`the-pulse-drop://auth-callback?${query}`)
      .catch(() => {}) // the sign-in screen shows the error from the browser session
      .finally(() => setDone(true));
  }, [code, error, error_description]);

  if (done) return <Redirect href="/" />;
  return (
    <View className="flex-1 items-center justify-center bg-bg">
      <ActivityIndicator color={palette.primary} />
    </View>
  );
}
