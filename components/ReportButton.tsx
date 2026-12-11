import { Ionicons } from '@expo/vector-icons';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { palette } from '@/constants/theme';
import { isNetworkError } from '@/lib/errors';
import type { Database } from '@/lib/database.types';
import { useFocusLoad } from '@/lib/requests';
import { supabase } from '@/lib/supabase';

type Reason = Database['public']['Enums']['report_reason'];
const reasons: Reason[] = ['spam', 'fake', 'inappropriate', 'other'];

type Target = { request_id: string } | { event_id: string };

// "Report" link plus its bottom sheet; shows "Reported" once the user has flagged the target.
export function ReportButton({
  target,
  kind,
}: {
  target: Target;
  kind: 'request' | 'event';
}) {
  const { t } = useTranslation();
  const { bottom } = useSafeAreaInsets();
  const [column, id] = Object.entries(target)[0] as ['request_id' | 'event_id', string];
  const existing = useFocusLoad(
    useCallback(async () => {
      const { data, error } = await supabase
        .from('reports')
        .select('id')
        .eq(column, id)
        .maybeSingle();
      if (error) throw error;
      return !!data;
    }, [column, id]),
  );
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<Reason>();
  const [details, setDetails] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string>();

  if (existing.data) {
    return (
      <View className="flex-row items-center justify-center gap-1.5 py-2">
        <Ionicons name="flag" size={16} color={palette.muted} />
        <Text className="font-body text-sm text-muted">{t('report.done')}</Text>
      </View>
    );
  }

  const send = async () => {
    if (!reason) return;
    setSending(true);
    setError(undefined);
    const { error: failed } = await supabase
      .from('reports')
      .insert({ ...target, reason, details: details.trim() || null });
    setSending(false);
    // Already reported (e.g. from another device) counts as done.
    if (failed && failed.code !== '23505') {
      return setError(isNetworkError(failed) ? t('errors.network') : t('report.failed'));
    }
    setOpen(false);
    existing.reload();
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        onPress={() => setOpen(true)}
        className="h-11 flex-row items-center justify-center gap-1.5"
      >
        <Ionicons name="flag-outline" size={16} color={palette.muted} />
        <Text className="font-body-semibold text-sm text-muted">
          {t(`report.open.${kind}`)}
        </Text>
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
            className="gap-4 rounded-t-3xl bg-surface px-5 pt-6"
            style={{ paddingBottom: bottom + 16 }}
          >
            <View className="gap-1">
              <Text className="font-display-bold text-xl text-ink">
                {t(`report.title.${kind}`)}
              </Text>
              <Text className="font-body text-sm text-muted">{t('report.hint')}</Text>
            </View>
            <View accessibilityRole="radiogroup" className="gap-2">
              {reasons.map((r) => {
                const selected = r === reason;
                return (
                  <Pressable
                    key={r}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    onPress={() => setReason(r)}
                    className={`min-h-12 flex-row items-center justify-between rounded-xl px-4 py-2 ${selected ? 'bg-peri' : 'border border-line'}`}
                  >
                    <Text className="flex-1 font-body-semibold text-base text-ink">
                      {t(`report.reasons.${r}`)}
                    </Text>
                    {selected ? (
                      <Ionicons name="checkmark" size={20} color={palette.primary} />
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
            <TextInput
              accessibilityLabel={t('report.details')}
              placeholder={t('report.details')}
              placeholderTextColor={palette.muted}
              value={details}
              onChangeText={setDetails}
              multiline
              maxLength={1000}
              textAlignVertical="top"
              className="min-h-20 rounded-xl border border-line bg-surface px-4 py-3 font-body text-base text-ink"
            />
            {error ? <Text className="font-body text-sm text-coral">{error}</Text> : null}
            <Button
              label={t('report.send')}
              onPress={send}
              loading={sending}
              disabled={!reason}
            />
          </View>
        </Pressable>
      </Modal>
    </>
  );
}
