# Design system

VRC Rides should feel like a premium, trustworthy marketplace for vintage, classic and retro
cars. **The car is the hero; the design stays quiet.** Photos carry the page; type, colour and
chrome stay calm and consistent.

Source of truth: `src/app/globals.css` (tokens and a few classes) and `tailwind.config.ts`
(maps Tailwind onto the tokens). Shared components live in `src/components/ui`,
`src/components/common` and `src/components/layout`.

## Principles

1. **Fluid, not fixed.** Type, spacing, gutters and page width come from `clamp()` + `rem`
   tokens. No sizes set per device; no `text-[…]` one-offs; no fixed widths such as
   `max-w-7xl` or `w-[380px]`. Layouts adapt to the space they sit in with auto-fit grids
   (`.grid-cards`) and container queries (`@container`, `.cq`).
   **Big screens keep growing:** the root size is the browser default up to 1500px wide, then
   `font-size: max(100%, calc(55% + 0.48vw))` (about 18px at 1920, 21px at 2560). Because every
   token is in `rem`, type, spacing, header, logo, controls, cards and page width all grow with it,
   in proportion. Never set sizes in `px` or override them per screen.
2. **Readable at any zoom.** Body text is never below the browser default (16px); small labels
   are only slightly smaller (14-15px); nothing is below 13px. Everything works at 200% zoom.
3. **True, not decorative.** No invented reviews, ratings, counts, partner logos, press quotes
   or insurance claims. Show only what the system knows (e.g. "Owner identity verified" when
   `owner.approved`).
4. **One of everything.** One button set, one input style, one card, one set of corners and
   shadows, one icon style.

## Colour

| Token                    | Use                                                   |
| ------------------------ | ----------------------------------------------------- |
| `bg` / `surface` (white) | Pages, cards                                          |
| `muted` (light grey)     | Alternate sections, panels, hover fills               |
| `border`                 | Hairlines, card borders, inputs                       |
| `text` (near-black)      | Headings and body                                     |
| `textMuted`              | Secondary text (8:1 on white; never lighter for copy) |
| `primary` (oxblood)      | Main buttons, links, focus rings, selected states     |
| `accent` (gold)          | Tiny details only; never fills or text blocks         |
| `success/warning/danger` | Status text and tinted badges/notices                 |
| `ink`                    | The dark "list your car" panel and photo scrims       |

No cream, yellow or tinted page backgrounds. A dark palette exists for dashboard users who
choose it; public pages always use the light palette (`.theme-light`).

## Type

One family: **Archivo** (SIL Open Font License), normal width, loaded once in
`src/app/layout.tsx` as `--font-sans`.

| Class / utility       | Size (fluid) | Use                        |
| --------------------- | ------------ | -------------------------- |
| `.t-hero`             | 36 → 62px    | Home headline only         |
| `.t-h1` / `text-4xl`  | 30 → 44px    | Page titles                |
| `.t-h2` / `text-3xl`  | 26 → 34px    | Section titles             |
| `.t-h3` / `text-2xl`  | 21 → 24px    | Sub-sections, panel titles |
| `.t-card` / `text-lg` | 18 → 20px    | Card titles, lead text     |
| `text-base`           | 16 → 17px    | Body                       |
| `text-sm`             | 14 → 15px    | Labels, meta               |
| `text-xs`             | 13 → 14px    | Badges and fine print only |

Headings are semi-bold to bold (600-700) with slight negative tracking. Reading text is
regular. Prices use tabular numbers (`.price` or `tabular-nums`). Labels are sentence case,
not spaced-out capitals; use few labels above headings.

## Space and layout

- `Container` (`.page-wrap`): fluid gutters (`--gutter`, 16 → 56px) and a maximum width that
  keeps growing on big monitors (`--page-max`, about 2080px of content on a 2560px window). Long text stays at
  `max-w-measure` (68ch).
- Spacing utilities: `p-fl-s`, `gap-fl-m`, `mt-fl-l`, `py-section`… (tokens `--space-*`).
- `Section` / `.section-y`: vertical rhythm between page sections.
- Card grids: `.grid-cards` (auto-fill, min card width `--card-min`) or `Rail` (swipe row on
  narrow screens, auto-fit grid elsewhere).

## Components

- **Buttons**: `<Button variant="primary|secondary|ghost|danger" size="sm|md|lg">`. Links that
  look like buttons use `buttonClass(variant, size)`; never nest a button inside a link.
- **Fields**: `Input`, `Textarea`, `Select`/`TextArea` (common/Fields) share `controlClass`:
  48px tall, 10px corners, oxblood focus ring.
- **Dates**: `DateRangePicker` ("Add dates" button; two months when there is room, a bottom
  sheet on phones; full keyboard support; can block unavailable days). No raw date boxes for
  date ranges.
- **Cards**: `Card` (14px corners, hairline border, soft shadow). Car cards: 4:3 photo, then
  "Year Make Model", place, price per day (and weekend price).
- **Status**: `Badge`, `StatusBadge`, `Notice`.
- **States**: `Loading`, `Skeleton`, `CardGridSkeleton`, `ErrorBox` (with Try again),
  `EmptyState` (one sentence + one action). Every data page designs all four states.
- **Brand**: `BrandLockup` (car-and-shield mark from the badge plus the name) in the header
  and footer; the full `BrandBadge` only where it can be shown large (sign-in).

Corners: controls 10px (`rounded-md`), cards 14px (`rounded-xl`), panels and photos 20px
(`rounded-2xl`). Shadows: `shadow-card`, `shadow-panel`, `shadow-lift`.

## Photos

The home hero uses a wide, shallow crop with the whole car in view, next to the words, never
under them. Demo listing photos must match the listed year and model, show one car per listing,
have a licence that allows commercial use, and hide readable plates and faces. Sources are in
`PHOTO_CREDITS.md` and on the public Photo credits page (`/photo-credits`). Listing galleries
keep the main photo's own shape (1.25:1 to 2.2:1) so the whole car shows, with no bars or
stretching.

## Motion and access

- Visible focus on everything (oxblood outline or ring).
- `prefers-reduced-motion` turns off animations and smooth scrolling.
- Touch targets at least 44px.
