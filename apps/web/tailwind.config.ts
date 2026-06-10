import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#171511",
        paper: "#fffaf2",
        brass: "#b98345",
        ember: "#9b3d2e",
        pine: "#1f4d3a",
        steel: "#56616d"
      },
      boxShadow: {
        soft: "0 18px 60px rgba(23, 21, 17, 0.12)"
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["Georgia", "serif"]
      }
    }
  },
  plugins: []
};

export default config;
