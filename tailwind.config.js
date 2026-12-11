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
      // One step above Tailwind's defaults for readability. No line heights: each font keeps its
      // own, so Devanagari (Mukta needs ~1.66x) is never clipped at the top or bottom.
      fontSize: {
        xs: s(13),
        sm: s(15),
        base: s(17),
        lg: s(19),
        xl: s(21),
        '2xl': s(25),
        '3xl': s(32),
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
