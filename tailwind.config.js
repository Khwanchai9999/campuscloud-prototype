/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['"Noto Sans Thai"', 'Inter', 'system-ui', 'sans-serif'], mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'] },
      colors: {
        brand: { DEFAULT: '#2563EB', 50: '#EFF6FF', 100: '#DBEAFE', 200: '#BFDBFE', 500: '#3B82F6', 600: '#2563EB', 700: '#1D4ED8', 900: '#1E3A8A' },
        indigo2: '#4F46E5', violet2: '#7C3AED', cyan2: '#06B6D4', teal2: '#0D9488',
        ok: '#16A34A', warn: '#F59E0B', err: '#DC2626',
        navy: '#0F172A', surface: '#F8FAFC',
      },
      boxShadow: { card: '0 1px 2px rgba(15,23,42,.04), 0 4px 16px rgba(15,23,42,.05)', pop: '0 12px 40px rgba(15,23,42,.18)' },
      keyframes: {
        fadeIn: { from: { opacity: 0, transform: 'translateY(4px)' }, to: { opacity: 1, transform: 'none' } },
        slideIn: { from: { transform: 'translateX(100%)' }, to: { transform: 'none' } },
        slideInL: { from: { transform: 'translateX(-100%)' }, to: { transform: 'none' } },
        pop: { from: { opacity: 0, transform: 'scale(.96)' }, to: { opacity: 1, transform: 'none' } },
        shimmer: { '100%': { transform: 'translateX(100%)' } },
      },
      animation: { fadeIn: 'fadeIn .25s ease-out', slideIn: 'slideIn .25s ease-out', slideInL: 'slideInL .2s ease-out', pop: 'pop .18s ease-out' },
    },
  },
  plugins: [],
}
