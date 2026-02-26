import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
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
      },
      borderRadius: {
        md: "0.5rem",
        lg: "0.75rem",
        xl: "1rem",
      },
      boxShadow: {
        card: "0 4px 16px -4px hsl(var(--text) / 0.12), 0 2px 6px -2px hsl(var(--text) / 0.08)",
      },
    },
  },
  plugins: [],
};

export default config;
