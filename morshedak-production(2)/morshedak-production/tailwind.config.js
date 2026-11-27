/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        cairo: ['Cairo', 'Tahoma', 'Segoe UI', 'Arial', 'sans-serif'],
      },
      colors: {
        primary: '#0F6CBD',
        secondary: '#0D9488',
        bg: '#F8FAFC',
        surface: '#FFFFFF',
        ink: '#0F172A',
        muted: '#475569',
        status: {
          normal: '#15803D',
          high: '#DC2626',
          low: '#D97706',
          info: '#2563EB',
        },
      },
      borderRadius: {
        card: '18px',
        tile: '16px',
      },
      boxShadow: {
        card: '0 4px 20px rgba(15, 108, 189, 0.07)',
        soft: '0 2px 10px rgba(15, 23, 42, 0.05)',
      },
    },
  },
  plugins: [],
};
