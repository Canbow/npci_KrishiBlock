/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        citi: {
          blue: '#002D62',
          red: '#ED1C24',
          lightBg: '#F4F7FA',
        },
        krishi: {
          green: '#15803D',
          gold: '#D97706'
        }
      }
    },
  },
  plugins: [],
};
