/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    './index.html',
    './src/**/*.{js,jsx,ts,tsx}'
  ],
  theme: {
    extend: {
      colors: {
        primary: '#136dec',
        'background-light': '#f6f7f8',
        'background-dark': '#101822',
        accent: '#F5A623'
      },
      fontFamily: {
        display: ['Lexend', 'sans-serif']
      },
      borderRadius: {
        lg: '0.5rem',
        xl: '0.75rem'
      }
    }
  },
  plugins: [require('@tailwindcss/forms')]
}