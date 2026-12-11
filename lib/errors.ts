import type { TFunction } from 'i18next';

// True when something failed because of the connection: offline, timed out (our fetch
// timeout aborts) or the server couldn't be reached. Supabase wraps these in its own errors,
// so look at names and messages rather than types.
export function isNetworkError(e: unknown) {
  const { name = '', message = '' } = (e ?? {}) as { name?: string; message?: string };
  return (
    name === 'AbortError' ||
    name === 'AuthRetryableFetchError' ||
    /network request failed|failed to fetch|aborted|timed? ?out|load failed/i.test(
      message,
    )
  );
}

// The connection message for network failures, otherwise the screen's own message.
export const errorText = (e: unknown, t: TFunction, fallbackKey: string) =>
  isNetworkError(e) ? t('errors.network') : t(fallbackKey);
