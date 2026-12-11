import { Text, TextInput, type TextInputProps, View } from 'react-native';

import { palette } from '@/constants/theme';

type Props = TextInputProps & { label: string; error?: string };

export function TextField({ label, error, ...input }: Props) {
  return (
    <View className="gap-1.5">
      <Text className="font-body-semibold text-sm text-muted">{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={palette.muted}
        className={`min-h-12 rounded-xl border bg-surface px-4 py-2.5 font-body text-base text-ink ${error ? 'border-coral' : 'border-line'}`}
        {...input}
      />
      {error ? <Text className="font-body text-sm text-coral">{error}</Text> : null}
    </View>
  );
}
