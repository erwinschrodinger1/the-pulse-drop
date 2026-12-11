import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { type Href, router } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { supabase } from '@/lib/supabase';

// Alerts show as banners even while the app is open.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

let currentToken: string | undefined;

// Registers this phone for the signed-in user. With ask=false it only refreshes the token when
// permission was already given, so the system prompt appears only after "Turn on alerts".
export async function registerForPush(ask: boolean) {
  if (Platform.OS === 'android') {
    // Must match channelId in public.send_push.
    await Notifications.setNotificationChannelAsync('alerts', {
      name: 'Alerts',
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
  let permission = await Notifications.getPermissionsAsync();
  if (!permission.granted && ask && permission.canAskAgain) {
    permission = await Notifications.requestPermissionsAsync();
  }
  if (!permission.granted) return permission;
  const projectId = Constants.expoConfig?.extra?.eas?.projectId;
  const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
  const { error } = await supabase.rpc('register_push_token', {
    token,
    platform: Platform.OS === 'ios' ? 'ios' : 'android',
  });
  if (error) throw error;
  currentToken = token;
  return permission;
}

// On sign-out, so a shared phone stops receiving the previous person's alerts.
export async function unregisterPush() {
  if (currentToken) await supabase.rpc('unregister_push_token', { token: currentToken });
  currentToken = undefined;
}

export const pushPermission = () => Notifications.getPermissionsAsync();

// Tapping a notification opens what it is about (data.url, e.g. /request/<id>), also when it
// launched the app.
export function useNotificationTaps() {
  const last = Notifications.useLastNotificationResponse();
  useEffect(() => {
    const url = last?.notification.request.content.data?.url;
    if (typeof url === 'string') router.push(url as Href);
  }, [last]);
}
