import type { Config } from "tailwindcss";

/*
 * Tailwind maps onto the fluid tokens in src/app/globals.css, so text-sm, text-2xl, p-section
 * and friends are all fluid. Body text is never below the browser default.
 */
const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)", "sans-serif"],
        serif: ["var(--font-serif)", "serif"],
        display: ["var(--font-serif)", "serif"],
      },
      fontSize: {
        xs: ["var(--step--2)", { lineHeight: "1.45" }],
        sm: ["var(--step--1)", { lineHeight: "1.5" }],
        base: ["var(--step-0)", { lineHeight: "1.6" }],
        lg: ["calc(var(--step-0) * 1.1)", { lineHeight: "1.5" }],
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
        panel: "hsl(var(--panel))",
        panelText: "hsl(var(--panelText))",
        footerBg: "hsl(var(--footer-bg))",
        ink: "hsl(var(--ink-deep))",
      },
      // Nearly square corners everywhere (round shapes keep rounded-full).
      borderRadius: {
        DEFAULT: "0.2rem",
        sm: "0.15rem",
        md: "0.2rem",
        lg: "0.2rem",
        xl: "0.2rem",
        "2xl": "0.2rem",
        "3xl": "0.2rem",
      },
      // Flat: no soft shadows.
      boxShadow: {
        card: "none",
        lift: "none",
        panel: "none",
      },
    },
  },
  plugins: [],
};

export default config;
