import { vars } from 'nativewind';

import { palette } from './palette';

export { palette };

// Tailwind classes read these through CSS variables; native props (tab bar, status bar) read them directly.
// --text-scale multiplies every text size (see tailwind.config.js).
export const themeVars = (textScale: number) =>
  vars({
    ...Object.fromEntries(Object.entries(palette).map(([k, v]) => [`--${k}`, v])),
    '--text-scale': textScale,
  });
