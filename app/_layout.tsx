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
import { useEffect, useState } from 'react';
import { useColorScheme, View } from 'react-native';

import { palette, themeVars } from '@/constants/theme';
import { restoreLanguage } from '@/lib/i18n';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const [fontsLoaded, fontError] = useFonts({
    Manrope_700Bold,
    Manrope_800ExtraBold,
    Mukta_400Regular,
    Mukta_600SemiBold,
    Mukta_700Bold,
  });
  const [languageReady, setLanguageReady] = useState(false);

  useEffect(() => {
    restoreLanguage().finally(() => setLanguageReady(true));
  }, []);

  // A font failure falls back to system fonts rather than blocking the app.
  const ready = (fontsLoaded || !!fontError) && languageReady;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <View style={themeVars[scheme]} className="flex-1 bg-bg">
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: palette[scheme].bg },
        }}
      />
    </View>
  );
}
