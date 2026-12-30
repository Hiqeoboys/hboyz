import type { Config } from 'tailwindcss';
import { PRISM } from './src/config/palette';

const config: Config = {
  darkMode: 'class',
  content: [
    './src/app/**/*.{ts,tsx}',
    './src/components/**/*.{ts,tsx}',
    './src/lib/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      // Tailwind's scale has no 12 step; without this, classes such as border-white/12 are silently dropped.
      opacity: { 12: '0.12' },
      fontFamily: {
        sans: ['var(--font-jakarta)', 'sans-serif'],
        mono: ['var(--font-space-mono)', 'monospace'],
      },
      colors: {
        obsidian: PRISM.background,
        surface: PRISM.surface,
        card: PRISM.card,
        secondary: PRISM.secondary,
        frost: PRISM.textPrimary,
        slateMuted: PRISM.textSecondary,
        alabaster: PRISM.primary,
        ctaInk: PRISM.onPrimary,
        warning: PRISM.warning,
        warningText: PRISM.warningText,
        emeraldCheck: PRISM.emerald,
        zoneClimb: PRISM.zoneClimb,
        zoneFlat: PRISM.zoneFlat,
        zoneDescent: PRISM.zoneDescent,
      },
    },
  },
  plugins: [],
};

export default config;
