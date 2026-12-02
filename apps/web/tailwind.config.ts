import type { Config } from 'tailwindcss';

export default {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: '#4a2c9e', soft: '#ebe5fa', dark: '#2a1768' },
        leaf: { DEFAULT: '#12701d', soft: '#e3f3e5' },
        ink: { DEFAULT: '#1d1736', muted: '#5a5475' },
        paper: { DEFAULT: '#faf9fd', alt: '#f2eff9', line: '#e2dcf0' },
      },
      fontFamily: {
        sans: ['var(--font-body)', 'var(--font-ar)', 'system-ui', 'sans-serif'],
        display: ['var(--font-display)', 'var(--font-ar)', 'system-ui', 'sans-serif'],
      },
      maxWidth: { wrap: '1120px' },
    },
  },
  plugins: [],
} satisfies Config;
