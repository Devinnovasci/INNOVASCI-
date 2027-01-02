import type { Config } from "tailwindcss";

// Shared theme tokens live in packages/ui so the public site keeps the same scale.
import preset from "../../packages/ui/tailwind-preset.cjs";

const config: Config = {
  presets: [preset],
  content: ["./app/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: { extend: {} },
  plugins: [],
};

export default config;
