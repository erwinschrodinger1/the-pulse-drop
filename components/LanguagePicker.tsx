import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { palette } from '@/constants/theme';
import { type Language, languages, setLanguage } from '@/lib/i18n';

// Lists every language in lib/i18n.ts, so new locales show up here automatically.
export function LanguagePicker() {
  const { t, i18n } = useTranslation();
  const { bottom } = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const current = languages[i18n.language as Language] ?? languages.en;

  const choose = (code: Language) => {
    setOpen(false);
    setLanguage(code);
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('language.choose')}
        accessibilityHint={current.label}
        onPress={() => setOpen(true)}
        className="h-10 flex-row items-center gap-1.5 rounded-full border border-line bg-surface px-3 active:opacity-80"
      >
        <Ionicons name="globe-outline" size={18} color={palette.ink} />
        <Text className="font-body-semibold text-sm text-ink">{current.label}</Text>
        <Ionicons name="chevron-down" size={16} color={palette.muted} />
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <Pressable
          accessibilityLabel={t('common.close')}
          onPress={() => setOpen(false)}
          className="flex-1 justify-end bg-black/30"
        >
          {/* Catch taps on the sheet itself so only the backdrop closes it. */}
          <View
            onStartShouldSetResponder={() => true}
            className="gap-1 rounded-t-3xl bg-surface px-4 pt-5"
            style={{ paddingBottom: bottom + 16 }}
          >
            <Text className="px-2 pb-2 font-display-bold text-lg text-ink">
              {t('language.choose')}
            </Text>
            {(Object.keys(languages) as Language[]).map((code) => {
              const selected = code === i18n.language;
              return (
                <Pressable
                  key={code}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  onPress={() => choose(code)}
                  className={`h-12 flex-row items-center justify-between rounded-xl px-3 ${selected ? 'bg-peri' : 'active:bg-bg'}`}
                >
                  <Text className="font-body-semibold text-base text-ink">
                    {languages[code].label}
                  </Text>
                  {selected ? (
                    <Ionicons name="checkmark" size={20} color={palette.primary} />
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Modal>
    </>
  );
}
