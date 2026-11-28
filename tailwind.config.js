/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: ["./views/**/*.{html,js,ejs}", "./public/scripts/**/*.js"],
  theme: {
    extend: {
      colors: {
        obsidian: {
          950: "#07080B",
          900: "#0A0B0D",
          800: "#12141C",
          700: "#191C27",
          600: "#232836",
        },
        mint: {
          400: "#67F5B2",
          500: "#4BF2A1",
          600: "#2EE58B",
        },
        lavender: {
          100: "#F1EEFF",
          200: "#D9D2FF",
          300: "#BFB4FF",
        },
        cream: {
          100: "#FAF4D7",
          200: "#F3E9B8",
        },
        peach: {
          100: "#FBE2D8",
        },
      },
      fontFamily: {
        sans: ["'Plus Jakarta Sans'", "'Inter'", "system-ui", "sans-serif"],
        mono: ["'JetBrains Mono'", "ui-monospace", "SFMono-Regular", "monospace"],
      },
    },
  },
  plugins: [require("daisyui")],
  daisyui: {
    themes: ["dark", "light"],
  },
};
