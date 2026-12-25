import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        display: ["var(--font-heading)", "system-ui", "sans-serif"],
      },
      // One type scale: nothing on screen is smaller than 13px.
      fontSize: {
        xs: ["0.8125rem", { lineHeight: "1.2rem" }],
        sm: ["0.875rem", { lineHeight: "1.35rem" }],
        base: ["1rem", { lineHeight: "1.6rem" }],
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
      borderRadius: {
        md: "0.5rem",
        lg: "0.75rem",
        xl: "1rem",
      },
      boxShadow: {
        card: "0 1px 2px hsl(var(--text) / 0.06), 0 8px 24px -12px hsl(var(--text) / 0.18)",
        lift: "0 2px 4px hsl(var(--text) / 0.06), 0 18px 40px -18px hsl(var(--text) / 0.35)",
      },
    },
  },
  plugins: [],
};

export default config;
