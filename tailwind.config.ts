import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: [
    './src/app/**/*.{ts,tsx}',
    './src/components/**/*.{ts,tsx}',
    './src/lib/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-jakarta)', 'sans-serif'],
        mono: ['var(--font-space-mono)', 'monospace'],
      },
      colors: {
        obsidian: '#080B12',
        surface: '#161B27',
        frost: '#EEF2F7',
        slateMuted: '#9BA6B8',
        alabaster: '#F4F1EA',
        ctaInk: '#121622',
        alpineTeal: '#2DD4BF',
        emeraldBrand: '#10B981',
        emeraldCheck: '#4ADE80',
        safetyOrange: '#F97316',
        sosCrimson: '#F87171',
      },
    },
  },
  plugins: [],
};

export default config;
