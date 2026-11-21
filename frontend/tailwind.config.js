/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'forest-green': '#1E4D2B',
        'emerald': '#3CB371',
        'mint': '#98FF98',
        'off-white': '#F9FAF8',
        'cyan-accent': '#00CED1',
      },
      boxShadow: {
        'glass': '0 8px 32px 0 rgba( 31, 38, 135, 0.15 )',
        'premium': '0 10px 30px rgba(30, 77, 43, 0.1)',
      },
      backdropFilter: {
        'blur-md': 'blur(10px)',
      }
    },
  },
  plugins: [],
}