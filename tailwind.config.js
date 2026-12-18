/** @type {import('tailwindcss').Config} */
export default {
  // Touch devices (iOS) otherwise keep :hover styles stuck after a tap
  future: {
    hoverOnlyWhenSupported: true,
  },
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        // This makes Arial the default font for the entire website
        sans: ['Arial', 'Helvetica', 'sans-serif'],
      },
    },
  },
  plugins: [],
}