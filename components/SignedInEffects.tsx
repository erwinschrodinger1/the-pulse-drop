import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import { registerForPush, useNotificationTaps } from '@/lib/notifications';
import { supabase } from '@/lib/supabase';

// Background work while someone is signed in: keep this phone's push token current, open
// tapped notifications, and keep the profile's language in step with the app so
// notifications arrive in the language the user reads.
export function SignedInEffects({ userId }: { userId: string }) {
  const { i18n } = useTranslation();
  useNotificationTaps();

  useEffect(() => {
    registerForPush(false).catch(() => {}); // best effort: retried on the next launch
  }, [userId]);

  useEffect(() => {
    supabase
      .from('profiles')
      .update({ language: i18n.language })
      .eq('id', userId)
      .then(() => {});
  }, [userId, i18n.language]);

  return null;
}
