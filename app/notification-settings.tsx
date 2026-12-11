import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Switch, Text, View } from 'react-native';

import { AlertsCard } from '@/components/AlertsCard';
import { Chip } from '@/components/Chip';
import { FormScreen } from '@/components/FormScreen';
import { palette } from '@/constants/theme';
import { isNetworkError } from '@/lib/errors';
import { type Profile, updateProfile, useProfile } from '@/lib/profile';

type Pref =
  | 'notify_requests'
  | 'notify_any_group'
  | 'notify_drives'
  | 'notify_updates'
  | 'notify_reminders';

const RADII = [5, 10, 15, 20, 30] as const;

// What to be alerted about (the Notification settings mockup). Changes save straight away.
export default function NotificationSettingsScreen() {
  const { t } = useTranslation();
  const { profile, reload } = useProfile();
  const [error, setError] = useState<string>();
  // Shown immediately, then confirmed by the reload.
  const [pending, setPending] = useState<Partial<Profile>>({});

  if (!profile) {
    return (
      <FormScreen title={t('notifications.title')}>
        <ActivityIndicator color={palette.primary} />
      </FormScreen>
    );
  }

  const value = <K extends keyof Profile>(k: K) =>
    (k in pending ? pending[k] : profile[k]) as Profile[K];
  const save = async (changes: Partial<Profile>) => {
    setPending((p) => ({ ...p, ...changes }));
    setError(undefined);
    try {
      await updateProfile(profile.id, changes);
      await reload();
    } catch (e) {
      setError(isNetworkError(e) ? t('errors.network') : t('notifications.saveFailed'));
    } finally {
      setPending({});
    }
  };

  const toggle = (key: Pref, label: string, hint?: string, invert = false) => (
    <View className="flex-row items-center gap-3 px-4 py-3">
      <View className="flex-1">
        <Text className="font-body-semibold text-base text-ink">{label}</Text>
        {hint ? <Text className="font-body text-sm text-muted">{hint}</Text> : null}
      </View>
      <Switch
        accessibilityLabel={label}
        value={invert ? !value(key) : value(key)}
        onValueChange={(on) => save({ [key]: invert ? !on : on })}
        trackColor={{ true: palette.primary, false: palette.line }}
        thumbColor={palette.surface}
      />
    </View>
  );

  return (
    <FormScreen title={t('notifications.title')} error={error}>
      <AlertsCard always />

      <View className="overflow-hidden rounded-2xl border border-line bg-surface">
        {toggle(
          'notify_requests',
          t('notifications.requests'),
          t('notifications.requestsHint'),
        )}
        {value('notify_requests') ? (
          <>
            <View className="gap-2 border-t border-line px-4 py-3">
              <Text className="font-body-semibold text-sm text-muted">
                {t('notifications.within')}
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {RADII.map((km) => (
                  <Chip
                    key={km}
                    label={t('requests.km', { km })}
                    selected={value('notify_radius_km') === km}
                    onPress={() => save({ notify_radius_km: km })}
                  />
                ))}
              </View>
            </View>
            <View className="border-t border-line">
              {toggle(
                'notify_any_group',
                t('notifications.onlyMyGroups'),
                t('notifications.onlyMyGroupsHint'),
                true,
              )}
            </View>
          </>
        ) : null}
      </View>

      <View className="overflow-hidden rounded-2xl border border-line bg-surface">
        {toggle(
          'notify_updates',
          t('notifications.updates'),
          t('notifications.updatesHint'),
        )}
        <View className="border-t border-line">
          {toggle(
            'notify_drives',
            t('notifications.drives'),
            t('notifications.drivesHint'),
          )}
        </View>
        <View className="border-t border-line">
          {toggle(
            'notify_reminders',
            t('notifications.reminders'),
            t('notifications.remindersHint'),
          )}
        </View>
      </View>
    </FormScreen>
  );
}
