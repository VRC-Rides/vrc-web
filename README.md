# VRCRides Web

Production-grade frontend foundation for VRCRides marketplace using Next.js App Router, strict TypeScript, tokenized Tailwind design system, cookie-based auth strategy, and enterprise-ready scaffolding.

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

`NEXT_PUBLIC_API_BASE_URL`  
Default in `.env.example`: `http://127.0.0.1:8000`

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

## Architecture Overview

- `src/app` - App Router pages/layouts (public + dashboard placeholders)
- `src/components/ui` - design-system primitives
- `src/components/layout` - app layouts and shell components
- `src/providers` - ThemeProvider + AuthProvider scaffolding
- `src/lib` - API client, auth helpers, constants, utilities
- `src/types` - shared domain and API types
- `src/middleware.ts` - route protection + role gating skeleton

## Theme and Tokens

- Light mode is default
- Dark mode toggle is available in navbar/dashboard
- Theme selection persists via `localStorage` and respects system preference on first load
- All primary colors are token-based CSS variables in `src/app/globals.css`

## Auth Strategy (Scaffold)

- Frontend requests use `credentials: "include"`
- No JWT storage in localStorage
- `src/lib/auth.ts` includes skeleton functions:
  - `login` -> `POST /api/token/`
  - `refreshToken` -> `POST /api/token/refresh/`
  - `logout` -> `POST /api/logout/` (TODO: confirm backend support)
  - `getCurrentUser` -> `GET /api/me/` (TODO: confirm response)

## Routes Created

- `/` - public homepage placeholder
- `/login` - login placeholder
- `/customer` - customer dashboard placeholder
- `/host` - host dashboard placeholder
- `/admin` - admin dashboard placeholder
