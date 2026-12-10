import { vars } from 'nativewind';

import { palette } from './palette';

export { palette };

// Tailwind classes read these through CSS variables; native props (tab bar, status bar) read them directly.
export const themeVars = vars(
  Object.fromEntries(Object.entries(palette).map(([k, v]) => [`--${k}`, v])),
);
