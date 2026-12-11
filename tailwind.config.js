/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: '#0f2544', light: '#1b3a63', dark: '#0a1a30' },
        accent: { DEFAULT: '#2563eb', hover: '#1d4ed8' }
      }
    }
  },
  plugins: []
}