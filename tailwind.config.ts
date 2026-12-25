import type { Config } from "tailwindcss";

/*
 * Tailwind maps onto the fluid tokens in src/app/globals.css, so text-sm, text-2xl, p-section
 * and friends are all fluid. Nothing renders below 13px; body text is never below 16px.
 */
const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        display: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      fontSize: {
        xs: ["var(--step--2)", { lineHeight: "1.45" }],
        sm: ["var(--step--1)", { lineHeight: "1.5" }],
        base: ["var(--step-0)", { lineHeight: "1.6" }],
        lg: ["var(--step-1)", { lineHeight: "1.5" }],
        xl: ["var(--step-1)", { lineHeight: "1.4" }],
        "2xl": ["var(--step-2)", { lineHeight: "1.3" }],
        "3xl": ["var(--step-3)", { lineHeight: "1.15" }],
        "4xl": ["var(--step-4)", { lineHeight: "1.1" }],
        "5xl": ["var(--step-5)", { lineHeight: "1.05" }],
        "6xl": ["var(--step-5)", { lineHeight: "1.05" }],
      },
      spacing: {
        gutter: "var(--gutter)",
        section: "var(--space-section)",
        "fl-2xs": "var(--space-2xs)",
        "fl-xs": "var(--space-xs)",
        "fl-s": "var(--space-s)",
        "fl-m": "var(--space-m)",
        "fl-l": "var(--space-l)",
        "fl-xl": "var(--space-xl)",
        header: "var(--header-h)",
      },
      maxWidth: {
        page: "calc(var(--page-max) + 2 * var(--gutter))",
        measure: "var(--measure)",
      },
      colors: {
        bg: "hsl(var(--bg))",
        surface: "hsl(var(--surface))",
        muted: "hsl(var(--muted))",
        border: "hsl(var(--border))",
        text: "hsl(var(--text))",
        textMuted: "hsl(var(--textMuted))",
        primary: "hsl(var(--primary))",
        primaryHover: "hsl(var(--primaryHover))",
        accent: "hsl(var(--accent))",
        success: "hsl(var(--success))",
        warning: "hsl(var(--warning))",
        danger: "hsl(var(--danger))",
        headerBg: "hsl(var(--header-bg))",
        headerFg: "hsl(var(--header-fg))",
        heroBg: "hsl(var(--hero-bg))",
        heroFg: "hsl(var(--hero-fg))",
        footerBg: "hsl(var(--footer-bg))",
        ink: "hsl(var(--ink-deep))",
      },
      // One set of corners: controls 10px, cards 14px, large panels 20px.
      borderRadius: {
        sm: "0.375rem",
        md: "0.625rem",
        lg: "0.625rem",
        xl: "0.875rem",
        "2xl": "1.25rem",
        "3xl": "1.25rem",
      },
      boxShadow: {
        card: "0 1px 2px hsl(var(--text) / 0.05), 0 6px 20px -12px hsl(var(--text) / 0.16)",
        lift: "0 2px 4px hsl(var(--text) / 0.06), 0 18px 40px -20px hsl(var(--text) / 0.32)",
        panel: "0 1px 2px hsl(var(--text) / 0.05), 0 12px 32px -16px hsl(var(--text) / 0.22)",
      },
    },
  },
  plugins: [],
};

export default config;
