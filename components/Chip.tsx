import { Pressable, Text } from 'react-native';

// Filter chip used above the Requests and Events lists.
export function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      className={`h-10 justify-center rounded-full px-4 ${selected ? 'bg-ink' : 'border border-line bg-surface'}`}
    >
      <Text
        className={`font-body-semibold text-sm ${selected ? 'text-surface' : 'text-ink'}`}
      >
        {label}
      </Text>
    </Pressable>
  );
}
