const { palette } = require('./constants/palette.js');

/** @type {import('tailwindcss').Config} */
// Sizes scale with the text-size setting (--text-scale, set in app/_layout.tsx).
const s = (px) => `calc(${px}px * var(--text-scale))`;

module.exports = {
  content: ['./app/**/*.{js,ts,tsx}', './components/**/*.{js,ts,tsx}'],

  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      // Every token resolves to a CSS variable set in app/_layout.tsx.
      colors: Object.fromEntries(Object.keys(palette).map((k) => [k, `var(--${k})`])),
      // One step above Tailwind's defaults for readability.
      fontSize: {
        xs: [s(13), s(18)],
        sm: [s(15), s(22)],
        base: [s(17), s(26)],
        lg: [s(19), s(28)],
        xl: [s(21), s(30)],
        '2xl': [s(25), s(32)],
        '3xl': [s(32), s(38)],
      },
      fontFamily: {
        display: ['Manrope_800ExtraBold'],
        'display-bold': ['Manrope_700Bold'],
        body: ['Mukta_400Regular'],
        'body-semibold': ['Mukta_600SemiBold'],
        'body-bold': ['Mukta_700Bold'],
      },
    },
  },
  plugins: [],
};
