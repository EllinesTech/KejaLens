import type { Config } from 'tailwindcss';
import forms from '@tailwindcss/forms';
import typography from '@tailwindcss/typography';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // KejaLens brand tokens
        'brand-emerald': '#087653',
        'brand-gold': '#C5A04A',
        'brand-ivory': '#F7F6F1',
        'brand-charcoal': '#202A25',
        // Semantic aliases wired to brand tokens
        primary: '#087653',
        'primary-hover': '#065f42',
        accent: '#C5A04A',
        'accent-light': '#d4b06a',
        background: '#F7F6F1',
        surface: '#EDECE7',
        ink: '#1A1A1A',
        'ink-secondary': '#4A4A4A',
        muted: '#9E9E9E',
        success: '#2D7A56',
        warning: '#F59E0B',
        error: '#EF4444',
        night: '#202A25',
        'night-deep': '#131a16',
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
