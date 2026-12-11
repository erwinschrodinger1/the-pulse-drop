// Links shared out of the app. The base URL lives in .env so it can move to the real domain later.
export const SHARE_URL = (
  process.env.EXPO_PUBLIC_SHARE_URL ?? 'https://thepulsedrop.nirjalbhurtel.com.np'
).replace(/\/$/, '');

// `ref` is the sharer's id; an accept through the link records it (request_donors.referred_by).
export const requestLink = (id: string, ref?: string) =>
  `${SHARE_URL}/request/${id}${ref ? `?ref=${ref}` : ''}`;

export const eventLink = (id: string, ref?: string) =>
  `${SHARE_URL}/event/${id}${ref ? `?ref=${ref}` : ''}`;
