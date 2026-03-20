# Frontend — Design System

This app uses a **light-first, token-friendly** styling approach with Tailwind CSS and a small set of reusable components.

## Principles

1. **Consistency** — Prefer `src/components/ui/*` over one-off styled elements.
2. **Accessibility** — Visible focus rings, semantic headings, labels on form controls.
3. **Theme** — Light/dark via `ThemeProvider` + `ThemeToggle`; avoid hard-coded colors where semantic tokens exist.
4. **Responsive** — Mobile-first grids and stacked layouts in dashboards and marketing pages.

## Layout primitives

| Component         | Path                                    | Role                               |
| ----------------- | --------------------------------------- | ---------------------------------- |
| `SiteHeader`      | `components/layout/SiteHeader.tsx`      | Global nav, auth links             |
| `SiteFooter`      | `components/layout/SiteFooter.tsx`      | Footer links                       |
| `DashboardLayout` | `components/layout/DashboardLayout.tsx` | Sidebar, role-based nav, user chip |
| `Container`       | `components/layout/Container.tsx`       | Max-width content wrapper          |

## UI kit (`src/components/ui`)

Typical building blocks include:

- **`Button`** — variants (`primary`, `secondary`, `ghost`, `danger`), sizes, `asChild` pattern where applicable.
- **`Card`**, **`Badge`**, **`Input`**, **`Select`**, **`Textarea`** — forms and listings.
- **`Typography`** — Title, subtitle, body, caption, kicker for consistent type scale.
- **`ThemeToggle`** — Sun/moon control wired to `ThemeProvider`.

When adding a new pattern used in **3+ places**, promote it into `ui/` with a clear prop API.

## Color & dark mode

- Global styles in **`src/app/globals.css`** define CSS variables (e.g. `--background`, `--foreground`) consumed by Tailwind `@theme`.
- **`ThemeProvider`** (`src/providers/ThemeProvider.tsx`) applies `class="dark"` on `<html>` and persists preference in `localStorage`.
- **Hydration:** initial render uses a deterministic default; client sync runs after mount to avoid SSR/client HTML mismatches.

## Spacing & radius

- Use Tailwind spacing scale (`gap-4`, `p-6`, etc.).
- Cards and buttons share rounded corners via shared utilities or component defaults—keep new screens aligned with existing dashboard cards.

## Content & marketing

- **`components/marketing/*`** — Hero, feature grids, stats; reuse for landing and about-style pages.
- **`components/booking/*`** — Booking funnel steps and summaries.

## Icons & imagery

- Vehicle cards use **first image** from API or a **placeholder** when none exist.
- Prefer **SVG or small inline** icons for UI chrome; optimize any large raster assets.

## Future enhancements

- Formal **Figma → code** token export (if design files exist).
- **Storybook** (or Ladle) for `ui/` components in isolation.
- **i18n** — extract user-facing strings when multi-language is required.
