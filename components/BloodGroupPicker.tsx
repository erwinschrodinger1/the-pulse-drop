import { Pressable, Text, View } from 'react-native';

import { type BloodGroup, bloodGroups } from '@/lib/profile';

type Props = {
  value: BloodGroup | null;
  onChange: (group: BloodGroup) => void;
  disabled?: boolean;
};

export function BloodGroupPicker({ value, onChange, disabled }: Props) {
  return (
    <View accessibilityRole="radiogroup" className="flex-row flex-wrap gap-2">
      {bloodGroups.map((group) => {
        const selected = group === value;
        return (
          <Pressable
            key={group}
            accessibilityRole="radio"
            accessibilityState={{ selected, disabled }}
            disabled={disabled}
            onPress={() => onChange(group)}
            className={`h-11 w-[22%] items-center justify-center rounded-xl ${selected ? 'bg-coral' : 'border border-line bg-surface'} ${disabled && !selected ? 'opacity-50' : ''}`}
          >
            <Text
              className={`font-display text-base ${selected ? 'text-on-coral' : 'text-coral'}`}
            >
              {group}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
