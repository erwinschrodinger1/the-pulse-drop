// Extends app.json: shared request and event links (EXPO_PUBLIC_SHARE_URL) open in the app.
// shortcut: no autoVerify, Android asks which app opens the link; add verification once the domain serves assetlinks.json.
module.exports = ({ config }) => {
  const host = new URL(
    process.env.EXPO_PUBLIC_SHARE_URL ?? 'https://thepulsedrop.nirjalbhurtel.com.np',
  ).host;
  return {
    ...config,
    android: {
      ...config.android,
      intentFilters: [
        {
          action: 'VIEW',
          data: [
            { scheme: 'https', host, pathPrefix: '/request' },
            { scheme: 'https', host, pathPrefix: '/event' },
          ],
          category: ['BROWSABLE', 'DEFAULT'],
        },
      ],
    },
    ios: { ...config.ios, associatedDomains: [`applinks:${host}`] },
  };
};
