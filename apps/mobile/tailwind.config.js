/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: "#0B6E6E",
          dark: "#0F2A2E",
          muted: "#3D5A5E",
          border: "#B7CBC8",
          soft: "#D7EDE8",
          canvas: "#F5F5F5",
        },
        severity: {
          high: "#B42318",
          medium: "#B54708",
          low: "#087443",
        },
      },
    },
  },
  plugins: [],
};
