import type { Config } from 'tailwindcss';
import forms from '@tailwindcss/forms';
import typography from '@tailwindcss/typography';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#1B5E3B',
        'primary-hover': '#2D7A56',
        accent: '#C4622D',
        'accent-light': '#E07B45',
        background: '#FAF7F2',
        surface: '#F0EBE3',
        ink: '#1A1A1A',
        'ink-secondary': '#4A4A4A',
        muted: '#9E9E9E',
        success: '#2D7A56',
        warning: '#F59E0B',
        error: '#EF4444',
        night: '#0E2A1E',
        'night-deep': '#0A1F16',
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'ui-sans-serif', 'system-ui'],
        serif: ['var(--font-playfair)', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [typography, forms],
};

export default config;
