import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          purple: "var(--brand-purple)",
          blue: "var(--brand-blue)",
          deep: "var(--brand-deep-blue)",
          cyan: "var(--brand-cyan)",
          electric: "var(--brand-electric-blue)",
          navy: "var(--brand-navy)",
        },
        surface: "var(--surface)",
        muted: "var(--surface-muted)",
        ink: "var(--text)",
        "ink-muted": "var(--text-muted)",
        line: "var(--border)",
      },
      fontFamily: {
        sans: "var(--font-sans)",
        mono: "var(--font-mono)",
      },
      borderRadius: {
        sm: "var(--radius-sm)",
        md: "var(--radius-md)",
        lg: "var(--radius-lg)",
      },
      maxWidth: {
        measure: "var(--measure)",
      },
    },
  },
  plugins: [],
};

export default config;
