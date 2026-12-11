const { palette } = require('./constants/palette.js');

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,ts,tsx}', './components/**/*.{js,ts,tsx}'],

  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      // Every token resolves to a CSS variable set in app/_layout.tsx.
      colors: Object.fromEntries(Object.keys(palette).map((k) => [k, `var(--${k})`])),
      // One step above Tailwind's defaults for readability.
      fontSize: {
        xs: ['13px', '18px'],
        sm: ['15px', '22px'],
        base: ['17px', '26px'],
        lg: ['19px', '28px'],
        xl: ['21px', '30px'],
        '2xl': ['25px', '32px'],
        '3xl': ['32px', '38px'],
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
