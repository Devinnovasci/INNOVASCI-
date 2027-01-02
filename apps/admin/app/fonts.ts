import localFont from "next/font/local";

/**
 * Self-hosted so there is no runtime request to a font CDN and no network
 * dependency at build time. `variable` feeds `--font-sans` in the shared tokens.
 */
export const fontSans = localFont({
  src: "./fonts/inter-latin.woff2",
  weight: "100 900",
  style: "normal",
  display: "swap",
  variable: "--font-innovasci-sans",
  adjustFontFallback: "Arial",
  preload: true,
  fallback: ["ui-sans-serif", "system-ui", "Segoe UI", "Roboto", "Helvetica Neue", "Arial", "sans-serif"],
});
