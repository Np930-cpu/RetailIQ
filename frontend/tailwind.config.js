/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          'Inter',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          'sans-serif',
        ],
        display: [
          '"Plus Jakarta Sans"',
          'Inter',
          'ui-sans-serif',
          'system-ui',
          'sans-serif',
        ],
        mono: [
          '"JetBrains Mono"',
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'monospace',
        ],
      },
      colors: {
        navy: {
          50: '#EFF4FA',
          100: '#DCE6F4',
          200: '#B8CCE8',
          300: '#89ADD9',
          400: '#5585C4',
          500: '#2E62A6',
          600: '#1D4985',
          700: '#153868',
          800: '#0F294D',
          900: '#0A1C36',
          950: '#061224',
        },
      },
      boxShadow: {
        card: '0 1px 2px 0 rgba(10, 28, 54, 0.04), 0 1px 3px 0 rgba(10, 28, 54, 0.03)',
        'card-hover': '0 4px 12px -2px rgba(10, 28, 54, 0.07), 0 2px 4px -1px rgba(10, 28, 54, 0.04)',
        modal: '0 20px 40px -12px rgba(6, 18, 36, 0.22)',
      },
      keyframes: {
        'modal-in': {
          '0%': { opacity: '0', transform: 'translateY(6px) scale(0.985)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
      },
      animation: {
        'modal-in': 'modal-in 180ms cubic-bezier(0.16, 1, 0.3, 1)',
        'fade-in': 'fade-in 150ms ease-out',
      },
    },
  },
  plugins: [],
};
