/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter"', "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "monospace"],
      },
      colors: {
        primary: { DEFAULT: "#6366f1", dark: "#4f46e5" },
        surface: {
          DEFAULT: "#1e1e2e",
          light: "#2a2a3e",
          lighter: "#363650",
        },
        text: { DEFAULT: "#e2e2f0", muted: "#9090b0" },
        correct: "#22c55e",
        error: "#ef4444",
        warning: "#f59e0b",
      },
    },
  },
  plugins: [],
};
