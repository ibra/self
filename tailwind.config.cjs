const defaultTheme = require("tailwindcss/defaultTheme");

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}"],
  theme: {
    extend: {
      colors: {
        paper: "var(--paper)",
        strong: "var(--strong)",
        ink: "var(--ink)",
        body: "var(--body)",
        dim: "var(--dim)",
        muted: "var(--muted)",
        rule: "var(--rule)",
        surface: "var(--surface)",
        accent: "var(--accent)",
      },
      fontFamily: {
        space: ["JetBrains Mono Variable", ...defaultTheme.fontFamily.mono],
        sans: ["ABC Areal", "Geist Variable", "Instrument Sans Variable", "system-ui", "sans-serif"],
      },
      animation: { fade: "enter .5s both" },
      keyframes: {
        enter: {
          "0%": { opacity: 0, transform: "translateY(10px)" },
          "100%": { opacity: 1, transform: "none" },
        },
      },
    },
  },
  plugins: [],
};
