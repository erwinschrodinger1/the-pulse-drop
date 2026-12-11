import { useTranslation } from 'react-i18next';
import { Modal, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';

type Props = {
  visible: boolean;
  title: string;
  body?: string;
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
};

// Bottom sheet in the LanguagePicker style, used instead of the system alert.
export function ConfirmSheet({
  visible,
  title,
  body,
  confirmLabel,
  onConfirm,
  onClose,
}: Props) {
  const { t } = useTranslation();
  const { bottom } = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable
        accessibilityLabel={t('common.close')}
        onPress={onClose}
        className="flex-1 justify-end bg-black/30"
      >
        {/* Catch taps on the sheet itself so only the backdrop closes it. */}
        <View
          onStartShouldSetResponder={() => true}
          className="gap-4 rounded-t-3xl bg-surface px-5 pt-6"
          style={{ paddingBottom: bottom + 16 }}
        >
          <View className="gap-2">
            <Text className="font-display-bold text-xl text-ink">{title}</Text>
            {body ? <Text className="font-body text-base text-muted">{body}</Text> : null}
          </View>
          <Button
            label={confirmLabel}
            onPress={() => {
              onClose();
              onConfirm();
            }}
          />
          <Button variant="secondary" label={t('common.cancel')} onPress={onClose} />
        </View>
      </Pressable>
    </Modal>
  );
}
