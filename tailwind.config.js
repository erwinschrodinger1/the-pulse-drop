const { palette } = require('./constants/palette.js');

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,ts,tsx}', './components/**/*.{js,ts,tsx}'],

  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      // Every token resolves to a CSS variable set in app/_layout.tsx.
      colors: Object.fromEntries(Object.keys(palette).map((k) => [k, `var(--${k})`])),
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
