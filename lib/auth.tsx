import type { AuthError, Session } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import {
  createContext,
  type PropsWithChildren,
  useContext,
  useEffect,
  useState,
} from 'react';

import { supabase } from '@/lib/supabase';

WebBrowser.maybeCompleteAuthSession();

type SessionState = { session: Session | null; loading: boolean };

// shortcut: dev builds sign in as the seeded donor while sign-up is parked; remove once auth ships.
const devEmail = process.env.EXPO_PUBLIC_DEV_EMAIL;
const devPassword = process.env.EXPO_PUBLIC_DEV_PASSWORD;
const devAccount =
  __DEV__ && devEmail && devPassword ? { email: devEmail, password: devPassword } : null;
// Dev builds go straight to the app even if the dev sign-in fails (e.g. local Supabase is down).
export const skipAuth = devAccount !== null;

const SessionContext = createContext<SessionState>({ session: null, loading: true });

export function SessionProvider({ children }: PropsWithChildren) {
  const [state, setState] = useState<SessionState>({ session: null, loading: true });

  useEffect(() => {
    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        if (!data.session && devAccount) {
          // listener below picks up the session
          const { error } = await supabase.auth.signInWithPassword(devAccount);
          if (error)
            console.warn(
              `Dev sign-in failed (is local Supabase running?): ${error.message}`,
            );
        }
        setState((s) => ({ session: s.session ?? data.session, loading: false }));
      })
      .catch(() => setState({ session: null, loading: false }));

    const { data } = supabase.auth.onAuthStateChange((_event, session) =>
      setState({ session, loading: false }),
    );
    return () => data.subscription.unsubscribe();
  }, []);

  return <SessionContext.Provider value={state}>{children}</SessionContext.Provider>;
}

export const useSession = () => useContext(SessionContext);

// Browser-based Google sign-in (PKCE). Returns false when the user closes the browser.
export async function signInWithGoogle() {
  const redirectTo = Linking.createURL('auth-callback');
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo, skipBrowserRedirect: true },
  });
  if (error) throw error;

  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type !== 'success') return false;

  const code = new URL(result.url).searchParams.get('code');
  if (!code) throw new Error('missing_code');
  const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
  if (exchangeError) throw exchangeError;
  return true;
}

const knownErrors = [
  'invalid_credentials',
  'email_not_confirmed',
  'user_already_exists',
  'otp_expired',
  'weak_password',
  'over_email_send_rate_limit',
  'same_password',
] as const;

// Maps a Supabase auth error to a translation key under auth.errors.
export function authErrorKey(error: unknown) {
  const e = error as (AuthError & { name?: string; message?: string }) | undefined;
  // No response at all: offline, wrong server address, or the project is down.
  if (
    e?.name === 'AuthRetryableFetchError' ||
    /network request failed/i.test(e?.message ?? '')
  ) {
    return 'auth.errors.network';
  }
  // Supabase reached the mail server but it refused (e.g. SMTP credentials); the code is generic.
  if (/error sending .*email/i.test(e?.message ?? '')) return 'auth.errors.email_send';
  return knownErrors.includes(e?.code as (typeof knownErrors)[number])
    ? `auth.errors.${e?.code}`
    : 'auth.errors.generic';
}
