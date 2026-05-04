/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        'bg-primary': '#0A0A0A',
        'bg-card': '#141414',
        'bg-elevated': '#1C1C1C',
        'accent': '#FF6B00',
        'accent-light': '#FF9A3C',
        'text-primary': '#FFFFFF',
        'text-secondary': '#9E9E9E',
        'text-muted': '#5C5C5C',
        'success': '#4CAF50',
        'warning': '#FFC107',
        'danger': '#F44336',
        'border': '#2A2A2A',
      }
    }
  },
  plugins: [],
};
