import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: "#10182b",
        electric: "#2563eb",
        navy: "#091326",
        muted: "#6c768b",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "Inter", "sans-serif"],
        display: ["var(--font-sora)", "Sora", "sans-serif"],
      },
      boxShadow: {
        card: "0 8px 30px rgba(16, 24, 43, 0.055)",
        lift: "0 18px 45px rgba(16, 24, 43, 0.12)",
      },
    },
  },
  plugins: [],
};
export default config;
