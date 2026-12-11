import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import type { ComponentProps, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { palette } from '@/constants/theme';

type Props = {
  title: string;
  subtitle?: string;
  error?: string;
  icon?: ComponentProps<typeof Ionicons>['name'];
  children: ReactNode;
};

// Shared frame for form screens: back button, title, error banner, keyboard handling.
export function FormScreen({ title, subtitle, error, icon, children }: Props) {
  const { t } = useTranslation();
  const { top, bottom } = useSafeAreaInsets();

  return (
    // Bottom inset on the container, not the content, so scrolling stops above the system buttons.
    <KeyboardAvoidingView
      className="flex-1 bg-bg"
      style={{ paddingBottom: bottom }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: top + 8, paddingBottom: 24 }}
        contentContainerClassName="gap-6 px-5"
      >
        {router.canGoBack() ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.back')}
            onPress={router.back}
            className="-ml-2 h-11 w-11 items-center justify-center"
          >
            <Ionicons name="chevron-back" size={24} color={palette.ink} />
          </Pressable>
        ) : null}
        <View className="gap-2">
          {icon ? (
            <View className="mb-2 h-14 w-14 items-center justify-center rounded-2xl bg-peri">
              <Ionicons name={icon} size={28} color={palette.primary} />
            </View>
          ) : null}
          <Text className="font-display text-3xl text-ink">{title}</Text>
          {subtitle ? (
            <Text className="font-body text-base text-muted">{subtitle}</Text>
          ) : null}
        </View>
        {error ? (
          <View
            accessibilityLiveRegion="polite"
            className="flex-row items-start gap-2.5 rounded-xl bg-coral-tint px-4 py-3"
          >
            <Ionicons name="alert-circle" size={18} color={palette.coral} />
            <Text className="flex-1 font-body text-sm text-coral">{error}</Text>
          </View>
        ) : null}
        <View className="gap-4">{children}</View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
