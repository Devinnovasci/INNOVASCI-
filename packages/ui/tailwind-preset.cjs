/**
 * Shared Tailwind theme for both InnovaSci apps.
 *
 * The preset only maps design tokens onto Tailwind's theme keys: no raw colours
 * or pixel sizes belong here. `text-sm`, `rounded-md`, `shadow-sm` and the rest
 * therefore resolve to the same token in the public site and in the CPMS.
 */
/** @type {import('tailwindcss').Config} */
const preset = {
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
          white: "var(--brand-white)",
        },
        surface: "var(--surface)",
        raised: "var(--surface-raised)",
        muted: "var(--surface-muted)",
        sunken: "var(--surface-sunken)",
        ink: "var(--text)",
        "ink-muted": "var(--text-muted)",
        "ink-subtle": "var(--text-subtle)",
        "ink-inverse": "var(--text-inverse)",
        accent: "var(--text-accent)",
        line: "var(--border)",
        "line-subtle": "var(--border-subtle)",
        "line-strong": "var(--border-strong)",
        danger: "var(--text-danger)",
        "danger-surface": "var(--danger-surface)",
        "danger-border": "var(--danger-border)",
        success: "var(--text-success)",
        "success-surface": "var(--success-surface)",
        "success-border": "var(--success-border)",
        warning: "var(--text-warning)",
        "warning-surface": "var(--warning-surface)",
        "warning-border": "var(--warning-border)",
        "info-surface": "var(--info-surface)",
        "info-border": "var(--info-border)",
      },
      fontFamily: {
        sans: "var(--font-sans)",
        mono: "var(--font-mono)",
      },
      fontSize: {
        "2xs": ["var(--text-2xs)", { lineHeight: "var(--leading-normal)" }],
        xs: ["var(--text-xs)", { lineHeight: "var(--leading-normal)" }],
        sm: ["var(--text-sm)", { lineHeight: "var(--leading-normal)" }],
        base: ["var(--text-base)", { lineHeight: "var(--leading-relaxed)" }],
        lg: ["var(--text-lg)", { lineHeight: "var(--leading-relaxed)" }],
        xl: ["var(--text-xl)", { lineHeight: "var(--leading-snug)" }],
        "2xl": ["var(--text-2xl)", { lineHeight: "var(--leading-snug)" }],
        "3xl": ["var(--text-3xl)", { lineHeight: "var(--leading-tight)" }],
        "4xl": ["var(--text-4xl)", { lineHeight: "var(--leading-tight)" }],
        "5xl": ["var(--text-5xl)", { lineHeight: "var(--leading-tight)" }],
        "6xl": ["var(--text-6xl)", { lineHeight: "var(--leading-tight)" }],
        display: ["var(--text-display)", { lineHeight: "var(--leading-tight)" }],
      },
      lineHeight: {
        none: "var(--leading-none)",
        tight: "var(--leading-tight)",
        snug: "var(--leading-snug)",
        normal: "var(--leading-normal)",
        relaxed: "var(--leading-relaxed)",
      },
      letterSpacing: {
        tighter: "var(--tracking-tighter)",
        tight: "var(--tracking-tight)",
        normal: "var(--tracking-normal)",
        wide: "var(--tracking-wide)",
        wider: "var(--tracking-wider)",
        widest: "var(--tracking-widest)",
      },
      fontWeight: {
        regular: "var(--weight-regular)",
        medium: "var(--weight-medium)",
        semibold: "var(--weight-semibold)",
        bold: "var(--weight-bold)",
      },
      spacing: {
        "3xs": "var(--space-3xs)",
        "2xs": "var(--space-2xs)",
        xs: "var(--space-xs)",
        sm: "var(--space-sm)",
        md: "var(--space-md)",
        lg: "var(--space-lg)",
        xl: "var(--space-xl)",
        "2xl": "var(--space-2xl)",
        "3xl": "var(--space-3xl)",
        section: "var(--space-section)",
        gutter: "var(--gutter)",
      },
      borderRadius: {
        xs: "var(--radius-xs)",
        sm: "var(--radius-sm)",
        md: "var(--radius-md)",
        lg: "var(--radius-lg)",
        xl: "var(--radius-xl)",
      },
      borderWidth: {
        DEFAULT: "var(--border-width)",
        strong: "var(--border-width-strong)",
      },
      boxShadow: {
        xs: "var(--shadow-xs)",
        sm: "var(--shadow-sm)",
        md: "var(--shadow-md)",
        lg: "var(--shadow-lg)",
        focus: "var(--shadow-focus)",
      },
      maxWidth: {
        measure: "var(--measure)",
        "measure-narrow": "var(--measure-narrow)",
        "measure-wide": "var(--measure-wide)",
        layout: "var(--layout-max)",
      },
      minHeight: {
        control: "var(--control-height)",
        "control-sm": "var(--control-height-sm)",
        "control-lg": "var(--control-height-lg)",
      },
      height: {
        control: "var(--control-height)",
        "control-sm": "var(--control-height-sm)",
        "control-lg": "var(--control-height-lg)",
      },
      transitionTimingFunction: {
        standard: "var(--ease-standard)",
        out: "var(--ease-out)",
      },
      transitionDuration: {
        fast: "var(--duration-fast)",
        base: "var(--duration-base)",
        slow: "var(--duration-slow)",
      },
      ringColor: {
        DEFAULT: "var(--focus-ring)",
      },
      ringOffsetColor: {
        DEFAULT: "var(--surface)",
      },
    },
  },
};

module.exports = preset;
