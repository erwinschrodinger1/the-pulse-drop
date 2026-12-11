import { Ionicons } from '@expo/vector-icons';
import { type ComponentProps, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, TextInput, type TextInputProps, View } from 'react-native';

import { palette } from '@/constants/theme';

type Props = TextInputProps & {
  label: string;
  error?: string;
  icon?: ComponentProps<typeof Ionicons>['name'];
};

// Password fields (secureTextEntry) get a show/hide toggle.
export function TextField({ label, error, icon, secureTextEntry, ...input }: Props) {
  const { t } = useTranslation();
  const [revealed, setRevealed] = useState(false);
  const border = error ? 'border-coral' : 'border-line';

  return (
    <View className="gap-1.5">
      <Text className="font-body-semibold text-sm text-muted">{label}</Text>
      {icon || secureTextEntry ? (
        <View
          className={`min-h-12 flex-row items-center gap-3 rounded-xl border bg-surface pl-4 ${secureTextEntry ? 'pr-1' : 'pr-4'} ${border}`}
        >
          {icon ? <Ionicons name={icon} size={20} color={palette.muted} /> : null}
          <TextInput
            accessibilityLabel={label}
            placeholderTextColor={palette.muted}
            secureTextEntry={secureTextEntry && !revealed}
            className="flex-1 py-2.5 font-body text-base text-ink"
            {...input}
          />
          {secureTextEntry ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t(revealed ? 'auth.hidePassword' : 'auth.showPassword')}
              onPress={() => setRevealed((r) => !r)}
              className="h-11 w-11 items-center justify-center"
            >
              <Ionicons
                name={revealed ? 'eye-off-outline' : 'eye-outline'}
                size={20}
                color={palette.muted}
              />
            </Pressable>
          ) : null}
        </View>
      ) : (
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={palette.muted}
          className={`min-h-12 rounded-xl border bg-surface px-4 py-2.5 font-body text-base text-ink ${border}`}
          {...input}
        />
      )}
      {error ? <Text className="font-body text-sm text-coral">{error}</Text> : null}
    </View>
  );
}
