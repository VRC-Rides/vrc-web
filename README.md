# VRCRides Web

Web app for VRC Rides, a USA and Canada marketplace to rent, sell and buy vintage, classic and retro cars. Next.js App Router, strict TypeScript, Tailwind, cookie-based auth.

**Extended docs:** [docs/README.md](docs/README.md) — architecture, tech stack, route map, and design system notes. Backend API docs live in **VRCRides-Backend** under `docs/`.

## Stack

- Next.js (App Router) + React + TypeScript (strict)
- Tailwind CSS with vintage design tokens via CSS variables
- ESLint + Prettier + Husky + lint-staged
- Cookie-based auth approach (httpOnly, credentials included)

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create local env:
   ```bash
   cp .env.example .env.local
   ```
3. Run dev server:
   ```bash
   npm run dev
   ```

## Environment Variables

`NEXT_PUBLIC_API_BASE_URL` (default `http://127.0.0.1:8000`) and `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`
(test key `pk_test_...` locally). Stripe.js is loaded from `js.stripe.com` at checkout. See `.env.example`.

Backend requirements for cookie auth:

- CORS must allow frontend origin
- CORS must allow credentials
- JWT/session cookies must be set by backend with proper SameSite/Secure flags

## Scripts

- `npm run dev` - start development server
- `npm run build` - build for production
- `npm run start` - start production server
- `npm run lint` - run ESLint
- `npm run format` - run Prettier write
- `npm run typecheck` - TypeScript check without emit
- `npm run e2e` - Playwright browser tests (needs the API running; see below)

## Browser tests

`e2e/run-docker.sh` runs everything in Docker with no Stripe keys: the backend with seeded demo data
and a fake Stripe, a production build of this app, and Playwright at desktop (1280x800) and phone
(390x844) sizes. It covers renting and paying for a 1977 Corvette, making an offer on a car for sale,
the admin queues, and screenshots of the main pages. See [e2e/README.md](e2e/README.md). Screenshots
go to `SCREENS_DIR`, outside the repo; never commit them. CI runs typecheck, lint and build; the browser
tests are not in CI yet because they need the backend repo.

## Architecture Overview

- `src/app` - App Router pages; `(dashboard)` holds `/dashboard/*` and `/admin/*`
- `src/components/ui` - design-system primitives
- `src/components/layout` - app layouts and shell components
- `src/providers` - ThemeProvider + AuthProvider scaffolding
- `src/lib` - API client, auth helpers, constants, utilities
- `src/types` - shared domain and API types
- `src/proxy.ts` - redirects signed-out visitors away from private pages

## Theme and Tokens

- Light mode is default
- Dark mode toggle is available in navbar/dashboard
- Theme selection persists via `localStorage` and respects system preference on first load
- All primary colors are token-based CSS variables in `src/app/globals.css`

## Auth Strategy

- Frontend requests use `credentials: "include"`
- No JWT storage in localStorage
- Backend cookie endpoints used by `src/lib/auth.ts`:
  - `login` -> `POST /api/auth/login/`
  - `refresh` -> `POST /api/auth/refresh/`
  - `logout` -> `POST /api/auth/logout/`
  - `me` -> `GET /api/auth/me/`

Backend CORS/cookie requirements:

- `CORS_ALLOW_CREDENTIALS=True`
- include frontend origin in `CORS_ALLOWED_ORIGINS`
- auth cookies should be configured for environment (`Secure`, `SameSite`, optional domain)

## Routes

Public: `/` (Rent/Buy search), `/vehicles` and `/vehicles/[id]` (cars to rent), `/buy` and `/buy/[id]`
(cars for sale), `/cars-in/[city]`, `/help`, `/about`, `/contact`, `/terms`, `/privacy`, `/login`, `/signup`.

Signed in (one account for renting, listing, selling and buying), under `/dashboard`: overview, `renting`,
`bookings/[id]` (trip page for renter and owner), `my-cars` (+ `new` guided listing flow, `[id]`),
`selling` (+ `new`, `[id]`), `buying`, `messages`, `payouts`, `identity`. Checkout is `/booking/payment`.

Admins also get `/admin`: approvals, bookings and refunds, disputes, damage claims, reports.

`src/proxy.ts` only checks that a session cookie exists for `/dashboard`, `/admin` and `/booking`; the
backend enforces every permission. Old `/customer`, `/host` and `/booking/request` links redirect
(`next.config.ts`).
