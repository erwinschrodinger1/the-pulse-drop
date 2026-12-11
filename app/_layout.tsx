import '@/global.css';

import { Manrope_700Bold, Manrope_800ExtraBold } from '@expo-google-fonts/manrope';
import {
  Mukta_400Regular,
  Mukta_600SemiBold,
  Mukta_700Bold,
} from '@expo-google-fonts/mukta';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AnimatedSplash } from '@/components/AnimatedSplash';
import { SignedInEffects } from '@/components/SignedInEffects';
import { palette, themeVars } from '@/constants/theme';
import { SessionProvider, useSession } from '@/lib/auth';
import { restoreLanguage } from '@/lib/i18n';
import { restoreTextSize, textSizes, useTextSize } from '@/lib/textSize';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <SessionProvider>
      <RootNavigator />
    </SessionProvider>
  );
}

function RootNavigator() {
  const { session, loading } = useSession();
  const signedIn = !!session;
  const { top } = useSafeAreaInsets();
  const [fontsLoaded, fontError] = useFonts({
    Manrope_700Bold,
    Manrope_800ExtraBold,
    Mukta_400Regular,
    Mukta_600SemiBold,
    Mukta_700Bold,
  });
  const [settingsReady, setSettingsReady] = useState(false);
  const [introDone, setIntroDone] = useState(false);
  const textSize = useTextSize();
  const rootVars = useMemo(() => themeVars(textSizes[textSize]), [textSize]);

  useEffect(() => {
    Promise.all([restoreLanguage(), restoreTextSize()]).finally(() =>
      setSettingsReady(true),
    );
  }, []);

  // A font failure falls back to system fonts rather than blocking the app.
  const ready = (fontsLoaded || !!fontError) && settingsReady && !loading;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <View style={rootVars} className="flex-1 bg-bg">
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: palette.bg },
        }}
      >
        <Stack.Protected guard={signedIn}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="edit-profile" />
          <Stack.Screen name="verification" />
          <Stack.Screen name="settings" />
          <Stack.Screen name="request/new" />
          <Stack.Screen name="request/[id]" />
          <Stack.Screen name="log-donation" />
          <Stack.Screen name="share-card" />
          <Stack.Screen name="credits" />
          <Stack.Screen name="rewards" />
          <Stack.Screen name="notification-settings" />
          <Stack.Screen name="event/new" />
          <Stack.Screen name="event/[id]" />
        </Stack.Protected>
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
        {/* Readable before signing up. */}
        <Stack.Screen name="legal/[doc]" />
      </Stack>
      {/* Android draws edge to edge: cover the status bar so scrolled content never shows under it. */}
      <View
        pointerEvents="none"
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: top }}
        className="bg-bg"
      />
      {/* Launch animation over the app; it removes itself when finished. */}
      {session ? <SignedInEffects userId={session.user.id} /> : null}
      {!introDone ? <AnimatedSplash onDone={() => setIntroDone(true)} /> : null}
    </View>
  );
}
