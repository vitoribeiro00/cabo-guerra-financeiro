/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      colors: {
        page: '#0d0d0d',
        surface: {
          DEFAULT: '#1a1a19',
          2: '#242422',
          3: '#2c2c2a',
        },
        ink: {
          primary: '#ffffff',
          secondary: '#c3c2b7',
          muted: '#898781',
        },
        line: {
          hairline: '#2c2c2a',
          axis: '#383835',
        },
        status: {
          good: '#0ca30c',
          warning: '#fab219',
          serious: '#ec835a',
          critical: '#d03b3b',
        },
        chart: {
          1: '#3987e5',
          2: '#d95926',
          3: '#199e70',
          4: '#c98500',
          5: '#d55181',
          6: '#008300',
          7: '#9085e9',
          8: '#e66767',
        },
      },
      boxShadow: {
        card: '0 1px 0 0 rgba(255,255,255,0.06) inset',
      },
    },
  },
  plugins: [],
}
