/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: [
          'Pretendard Variable',
          'Pretendard',
          '-apple-system',
          'BlinkMacSystemFont',
          'Apple SD Gothic Neo',
          'Noto Sans KR',
          'sans-serif',
        ],
      },
      colors: {
        surface: {
          light: '#F6F7F9',
          dark: '#0B0D11',
        },
        card: {
          light: '#FFFFFF',
          dark: '#151821',
        },
      },
    },
  },
  plugins: [],
};
