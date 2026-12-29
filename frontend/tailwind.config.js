/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: 'rgb(var(--color-obsidian) / <alpha-value>)',
        charcoal: 'rgb(var(--color-charcoal) / <alpha-value>)',
        surface: 'rgb(var(--color-surface) / <alpha-value>)',
        elevated: 'rgb(var(--color-elevated) / <alpha-value>)',
        burgundy: {
          DEFAULT: 'rgb(var(--color-burgundy) / <alpha-value>)',
          hover: 'rgb(var(--color-burgundy-hover) / <alpha-value>)',
          subtle: 'rgb(var(--color-burgundy-subtle) / <alpha-value>)',
        },
        ivory: {
          DEFAULT: 'rgb(var(--color-ivory) / <alpha-value>)',
          muted: 'rgb(var(--color-ivory-muted) / <alpha-value>)',
          subtle: 'rgb(var(--color-ivory-subtle) / <alpha-value>)',
        },
        'on-accent': 'rgb(var(--color-on-accent) / <alpha-value>)',
        rose: {
          dusty: 'rgb(var(--color-rose-dusty) / <alpha-value>)',
        },
        sage: {
          DEFAULT: 'rgb(var(--color-sage) / <alpha-value>)',
          subtle: 'rgb(var(--color-sage-subtle) / <alpha-value>)',
        },
        hairline: 'rgb(var(--color-hairline) / <alpha-value>)',
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Inter"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      borderRadius: {
        DEFAULT: '6px',
        sm: '4px',
        md: '6px',
        lg: '10px',
      },
      boxShadow: {
        panel: '0 12px 32px rgb(var(--color-shadow) / 0.35)',
      },
    },
  },
  plugins: [],
};
