# Design system

The reference design is in `review/new-design` (home, search, car and sell pages, `styles.css`
and screenshots). If this document and that design disagree, the design wins.

Code: `src/app/globals.css` (tokens and the few shared classes), `tailwind.config.ts` (maps
Tailwind onto the tokens), `src/components/layout` (header, footer, `PanelHero`, page frames),
`src/components/ui` and `src/components/common`.

## The look

- **Header:** a white bar with the original badge hanging over its bottom edge (`Navbar`,
  `BrandBadge`). The same header on every page, dashboard and admin included. Pages that do not
  open with a photo panel start below the badge (`PublicLayout` adds `.badge-clear`; strips
  that start right under the header use `--badge-side` on the left).
- **Menu:** Rent a classic, Buy a classic, Sell your car, Rent out your car, Help
  (`MAIN_LINKS` in `src/lib/constants.ts`). The same links in the header, phone menu and footer.
  The links fold into the menu button below 68rem, before they crowd.
- **Panels:** a deep oxblood panel beside a photo that runs to the edge of the screen
  (`PanelHero`). On a phone the photo comes first. Never put text over a car.
- **Type:** headings in Besley, weight 500, modest sizes (`t-hero`, `t-h1`, `t-h2`, `t-h3`).
  Everything else in Archivo. Both self-hosted from `src/app/fonts` (SIL Open Font License).
- **Colour:** white, near-black `#1b1715`, secondary text `#5d5551`, lines `#d9d3cd`, light
  grey sections `#f3f3f4`, oxblood buttons and links `#7d1a20`, deep oxblood panels `#5a1217`,
  gold `#d9b36c` only for thin rules and the focus ring. No cream, no tinted backgrounds.
- **Shape:** corners 0.2rem everywhere (round only for true circles such as a spinner), 1px
  lines, no shadows, flat search strip, underlined tabs.
- **Car grids:** three large photos per row on a computer (`.grid-cards`), as many as fit on
  smaller screens. Name and price on one line, place below (`CarCard`, `ListingCard`).
- **Detail pages:** title block, edge-to-edge gallery (main photo keeps its own shape so the
  whole car shows; two more beside it), facts row, blocks with a thin top rule, and a booking or
  offer box with a thick oxblood top edge. Deposit and refund rules at normal text size.
- **Dashboard and admin:** the same header, a plain sidebar with an oxblood marker for the
  current page, flat sections. Calm and practical, no decoration.

## Never

Other fonts or a system-font look; sparkles, emoji, lightning bolts, decorative icons, arrows
after links; gradients, glass, glowing or soft shadows; coloured pill badges; small capital
labels above headings; dots between words; one highlighted word in a heading; filler or
marketing phrases; long dashes. Icons only where they help (menu, close, calendar, map), in one
plain line style. Status is plain coloured text.

## Sizing

Every size comes from the screen width. The tokens in `src/app/globals.css` are the design's
formulas (`review/new-design/styles.css`): a part in `rem` plus a share of the screen width, with
no flat minimum and no upper limit, so text grows at every width. Body `calc(.84rem + .14vw)`,
small `calc(.765rem + .09vw)`, names `calc(.93rem + .175vw)`, h2 `calc(.99rem + .44vw)`, home h1
`calc(1.12rem + .96vw)`. `e2e/sizes.spec.ts` checks that each grows from 360 to 2560. Headings, labels and
car names have their own tokens (`--h1`, `--h1-page`, `--h2`, `--name`, `--b`, `--s`); Tailwind's
`text-xs` to `text-6xl` map onto them.

Everything else follows one fluid unit, `--u` (body text / 0.92, so it grows with body text):
Tailwind spacing (`p-4`, `gap-3`), widths (`max-w-lg`), icons and arbitrary values. There are no
per-device sizes and no root size changes. The reader's own text size and zoom still work, because
the fixed part of each formula is in `rem`. Text fields are never below 16px, so phones do not
zoom in on tap.

The oxblood panels sit beside their photo from 56rem. Below that the photo stacks on top, and its
height is capped so the headline and its text stay above the fold on phones and tablets.

`npm run lint` runs `scripts/check-sizes.mjs`, which fails on any fixed font size outside the
tokens (`text-[14px]`, `fontSize: 12`, `font-size: 1rem` ...), and `scripts/check-wording.mjs`,
which fails on British spellings and second names for one thing in visible text (license,
Transmission, Mileage, canceled).

## Words

Short, plain sentences, like the design. Every statement must match what the system really
does: check the backend before writing a claim (for example, contact details are shared only
after an offer is accepted; new rentals stop while a car is under offer).

## Photos

Site photos and their licences are listed in `PHOTO_CREDITS.md` and on `/photo-credits`.
Prefer one whole car, front or front three-quarter, nothing else in the frame. Readable plates
are covered. The home page shows the newest cars that have a photo; the demo seed makes the
cars with clean single-car photos the newest.
