import type { AuthError, Session } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { AppState } from 'react-native';
import {
  createContext,
  type PropsWithChildren,
  useContext,
  useEffect,
  useState,
} from 'react';

import { unregisterPush } from '@/lib/notifications';
import { supabase } from '@/lib/supabase';

WebBrowser.maybeCompleteAuthSession();

type SessionState = { session: Session | null; loading: boolean };

const SessionContext = createContext<SessionState>({ session: null, loading: true });

// The stored session keeps working until its token expires (up to an hour), even after the
// account is deleted, banned or signed out everywhere. Asking the server catches that sooner.
const goneCodes = ['user_not_found', 'session_not_found', 'user_banned'];

async function signOutIfGone() {
  const { data } = await supabase.auth.getSession();
  if (!data.session) return;
  const { error } = await supabase.auth.getUser();
  // Only definite answers: offline or a server hiccup must not sign anyone out.
  if (error?.code && goneCodes.includes(error.code)) {
    await supabase.auth.signOut({ scope: 'local' });
  }
}

export function SessionProvider({ children }: PropsWithChildren) {
  const [state, setState] = useState<SessionState>({ session: null, loading: true });

  useEffect(() => {
    supabase.auth
      .getSession()
      .then(({ data }) =>
        setState((s) => ({ session: s.session ?? data.session, loading: false })),
      )
      .catch(() => setState({ session: null, loading: false }));

    const { data } = supabase.auth.onAuthStateChange((_event, session) =>
      setState({ session, loading: false }),
    );
    // On launch and whenever the app comes back to the foreground.
    signOutIfGone().catch(() => {});
    const appState = AppState.addEventListener('change', (next) => {
      if (next === 'active') signOutIfGone().catch(() => {});
    });
    return () => {
      data.subscription.unsubscribe();
      appState.remove();
    };
  }, []);

  return <SessionContext.Provider value={state}>{children}</SessionContext.Provider>;
}

export const useSession = () => useContext(SessionContext);

// Push cleanup is best effort: a slow network must not hold up signing out.
const PUSH_CLEANUP_MS = 3_000;

// Always ends signed out on this phone. Stops this phone's alerts first, then ends the
// session on the server; if the server can't be reached, the session is still cleared here.
export async function signOut() {
  await Promise.race([
    unregisterPush().catch(() => {}),
    new Promise((resolve) => setTimeout(resolve, PUSH_CLEANUP_MS)),
  ]);
  const { error } = await supabase.auth.signOut();
  if (error) await supabase.auth.signOut({ scope: 'local' });
}

export type OAuthProvider = 'google' | 'facebook';

const oauthRedirect = () => Linking.createURL('auth-callback');

// Each code can be exchanged once. Android may deliver the redirect both to the browser
// session and to the auth-callback route, so both share one exchange per code.
const exchanges = new Map<string, Promise<void>>();

// Finishes a sign-in from the URL the provider redirected back to.
export function completeOAuth(url: string) {
  const parsed = new URL(url);
  // Errors arrive in the query (PKCE) or the fragment, e.g. when the user denies access.
  const params = new URLSearchParams(parsed.hash.slice(1));
  parsed.searchParams.forEach((value, key) => params.set(key, value));
  const failure = params.get('error');
  if (failure) {
    const error = new Error(params.get('error_description') ?? failure);
    return Promise.reject(
      Object.assign(error, { code: params.get('error_code') ?? failure }),
    );
  }
  const code = params.get('code');
  if (!code) return Promise.reject(new Error('missing_code'));

  let exchange = exchanges.get(code);
  if (!exchange) {
    exchange = supabase.auth.exchangeCodeForSession(code).then(async ({ error }) => {
      if (error) throw error;
      // Social sign-in has no sign-up form: continuing accepts the terms shown under the
      // buttons. Recorded here so every path that finishes a sign-in does it; best effort,
      // it only fills terms_accepted_at once.
      await supabase.rpc('accept_terms');
    });
    exchanges.set(code, exchange);
  }
  return exchange;
}

// Browser-based sign-in (PKCE). Returns false when the user closes the browser.
export async function signInWithProvider(provider: OAuthProvider) {
  const redirectTo = oauthRedirect();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: { redirectTo, skipBrowserRedirect: true },
  });
  if (error) throw error;

  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type === 'success') {
    await completeOAuth(result.url);
    return true;
  }
  // Android can hand the redirect to the auth-callback route instead and report a dismiss.
  const { data: current } = await supabase.auth.getSession();
  return !!current.session;
}

const knownErrors = [
  'invalid_credentials',
  'email_not_confirmed',
  'user_already_exists',
  'otp_expired',
  'weak_password',
  'over_email_send_rate_limit',
  'same_password',
  'email_address_invalid',
  'email_address_not_authorized',
  'signup_disabled',
  'email_provider_disabled',
  'over_request_rate_limit',
  'user_banned',
  'access_denied',
  'captcha_failed',
] as const;

// Supabase codes that share one message.
const aliases: Record<string, string> = {
  // Email codes only sign in existing accounts (shouldCreateUser: false); Supabase reports
  // an unknown email as otp_disabled ("Signups not allowed for otp").
  otp_disabled: 'no_account',
  // A repeated sign-up returns a look-alike user instead of an error; sign-up raises this itself.
  user_repeated_signup: 'user_already_exists',
  email_exists: 'user_already_exists',
  provider_disabled: 'email_provider_disabled',
  over_sms_send_rate_limit: 'over_request_rate_limit',
  // The browser sign-in was interrupted or took too long; starting again fixes it.
  flow_state_expired: 'oauth_expired',
  flow_state_not_found: 'oauth_expired',
  bad_code_verifier: 'oauth_expired',
  bad_oauth_state: 'oauth_expired',
  bad_oauth_callback: 'oauth_expired',
  missing_code: 'oauth_expired',
};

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
  // Facebook accounts made with a phone number share no email, which Supabase requires.
  if (/email from external provider/i.test(e?.message ?? '')) {
    return 'auth.errors.provider_no_email';
  }
  const code = e?.code ?? e?.message;
  if (code && aliases[code]) return `auth.errors.${aliases[code]}`;
  return knownErrors.includes(code as (typeof knownErrors)[number])
    ? `auth.errors.${code}`
    : 'auth.errors.generic';
}
