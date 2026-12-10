import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Localization from 'expo-localization';
import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from '@/locales/en.json';
import ne from '@/locales/ne.json';

// To add a language: create locales/<code>.json (ISO 639-1) and add one line here.
export const languages = {
  en: { label: 'English', translation: en },
  ne: { label: 'नेपाली', translation: ne },
} as const;

export type Language = keyof typeof languages;

const STORAGE_KEY = 'pulseDrop.language';
const isLanguage = (code: string | null | undefined): code is Language =>
  !!code && code in languages;

const deviceLanguage = Localization.getLocales()
  .map((l) => l.languageCode)
  .find(isLanguage);

const i18n = createInstance();

i18n.use(initReactI18next).init({
  resources: Object.fromEntries(
    Object.entries(languages).map(([code, l]) => [code, { translation: l.translation }]),
  ),
  lng: deviceLanguage ?? 'en',
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

// A choice made in Settings beats the device language.
export async function restoreLanguage() {
  try {
    const saved = await AsyncStorage.getItem(STORAGE_KEY);
    if (isLanguage(saved)) await i18n.changeLanguage(saved);
  } catch {
    // Storage unavailable: keep the device language.
  }
}

export async function setLanguage(code: Language) {
  await i18n.changeLanguage(code);
  await AsyncStorage.setItem(STORAGE_KEY, code);
}

export default i18n;
