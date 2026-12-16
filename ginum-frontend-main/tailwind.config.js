import theme from "./src/ui/theme/tailwind-theme.js";

/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme,
  plugins: [],
};
