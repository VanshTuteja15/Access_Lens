/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        // Deep forest green — primary actions, headings, active states.
        brand: {
          DEFAULT: "#1B4332",
          deep: "#0B2E22",
          mid: "#2D6A4F",
          soft: "#3A8462",
          tint: "#74A98F",
        },
        // Surfaces
        surface: {
          canvas: "#F5F7F6",
          card: "#FFFFFF",
          header: "#DEF1E4",
          mint: "#DCF0E2",
          bar: "#2F5D4A",
        },
        ink: {
          DEFAULT: "#12211B",
          // WCAG AA 4.5:1 body-text contrast on both canvas and card
          muted: "#5D776B",
          // icons/placeholder only — WCAG 3:1 non-text contrast, not body text
          faint: "#7F938A",
          onDark: "#EAF5EE",
        },
        line: {
          DEFAULT: "#E2EAE6",
          strong: "#C9D9D2",
        },
        // Issue category pills — amber on peach, per the spec mockups
        flag: {
          bg: "#FCEAD6",
          fg: "#BF400C",
        },
        severity: {
          high: "#B42318",
          medium: "#BF400C",
          low: "#087443",
        },
        danger: "#C0392B",
      },
      borderRadius: {
        card: "16px",
        pill: "999px",
      },
    },
  },
  plugins: [],
};
