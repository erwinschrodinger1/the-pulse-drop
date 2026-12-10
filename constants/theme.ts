import { vars } from 'nativewind';

import { palette } from './palette';

export { palette };

// Tailwind classes read these through CSS variables; native props (tab bar, status bar) read them directly.
export type Scheme = keyof typeof palette;

const toVars = (scheme: Scheme) =>
  vars(
    Object.fromEntries(Object.entries(palette[scheme]).map(([k, v]) => [`--${k}`, v])),
  );

export const themeVars = { light: toVars('light'), dark: toVars('dark') };
