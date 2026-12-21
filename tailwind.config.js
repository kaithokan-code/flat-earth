/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#050505',
        surface: '#101010',
        elevated: '#171717',
        line: '#222222',
        ink: '#F5F5F5',
        muted: '#929292',
        ac: '#22D3EE',
        warn: '#FACC15',
        danger: '#EF4444',
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        glow: '0 0 24px rgba(34, 211, 238, 0.22)',
        glowSm: '0 0 12px rgba(34, 211, 238, 0.28)',
      },
    },
  },
  plugins: [],
}
