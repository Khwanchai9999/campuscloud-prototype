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
        navy: '#0F172A', surface: '#F5F3FF', space: '#0B1026', aurora: '#3B82F6', neon: '#A855F7', mint: '#2DD4BF', pinky: '#EC4899',
      },
      boxShadow: { glow: '0 0 0 1px rgba(124,58,237,.25), 0 8px 32px rgba(99,102,241,.25)', card: '0 1px 2px rgba(15,23,42,.04), 0 4px 16px rgba(15,23,42,.05)', pop: '0 12px 40px rgba(15,23,42,.18)' },
      keyframes: {
        fadeIn: { from: { opacity: 0, transform: 'translateY(4px)' }, to: { opacity: 1, transform: 'none' } },
        slideIn: { from: { transform: 'translateX(100%)' }, to: { transform: 'none' } },
        slideInL: { from: { transform: 'translateX(-100%)' }, to: { transform: 'none' } },
        pop: { from: { opacity: 0, transform: 'scale(.96)' }, to: { opacity: 1, transform: 'none' } },
        shimmer: { '100%': { transform: 'translateX(100%)' } },
        floaty: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-10px)' } },
        drift: { '0%,100%': { transform: 'translate(0,0) scale(1)' }, '50%': { transform: 'translate(30px,-20px) scale(1.08)' } },
        orbit: { to: { transform: 'rotate(360deg)' } },
        pulseDot: { '0%': { boxShadow: '0 0 0 0 rgba(34,197,94,.55)' }, '100%': { boxShadow: '0 0 0 8px rgba(34,197,94,0)' } },
        grad: { '0%,100%': { backgroundPosition: '0% 50%' }, '50%': { backgroundPosition: '100% 50%' } },
        draw: { from: { strokeDashoffset: 400 }, to: { strokeDashoffset: 0 } },
      },
      animation: { fadeIn: 'fadeIn .25s ease-out', slideIn: 'slideIn .25s ease-out', slideInL: 'slideInL .2s ease-out', pop: 'pop .18s ease-out', floaty: 'floaty 6s ease-in-out infinite', drift: 'drift 18s ease-in-out infinite', orbit: 'orbit 30s linear infinite', pulseDot: 'pulseDot 1.6s ease-out infinite', grad: 'grad 8s ease infinite' },
    },
  },
  plugins: [],
}
