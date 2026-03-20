# Frontend — Tech Stack & Runtime

## Core stack

| Layer         | Technology                                                   |
| ------------- | ------------------------------------------------------------ |
| Framework     | Next.js (App Router)                                         |
| UI            | React                                                        |
| Language      | TypeScript                                                   |
| Styling       | Tailwind CSS v4 (`@tailwindcss/postcss`)                     |
| Class merging | `clsx`, `tailwind-merge`                                     |
| Quality       | ESLint (`eslint-config-next`), Prettier, Husky + lint-staged |

## Key paths

| Path                | Purpose                                              |
| ------------------- | ---------------------------------------------------- |
| `src/app/`          | Routes, layouts, `globals.css`                       |
| `src/components/`   | Layout, marketing, booking, dashboard, UI primitives |
| `src/lib/`          | `api.ts`, `auth.ts`, `constants.ts`, utilities       |
| `src/context/`      | `AuthContext`, `AuthProvider`                        |
| `src/types/`        | Shared TS types (e.g. `api.ts`)                      |
| `src/middleware.ts` | Protected route cookie gate                          |

## Environment

| Variable                   | Purpose                                                                       |
| -------------------------- | ----------------------------------------------------------------------------- |
| `NEXT_PUBLIC_API_BASE_URL` | Django API origin (default `http://127.0.0.1:8000` in `src/lib/constants.ts`) |

Must match backend **`CORS_ALLOWED_ORIGINS`** and use the same scheme/host the browser uses.

## Scripts

```bash
npm run dev        # Next dev server
npm run build      # Production build
npm run start      # Production server
npm run lint       # ESLint
npm run typecheck  # tsc --noEmit
npm run format     # Prettier
```

## Local development with backend

1. Start Django on `127.0.0.1:8000` (or set `NEXT_PUBLIC_API_BASE_URL`).
2. Ensure CORS allows the Next origin (e.g. `http://localhost:3000`).
3. Use **same-site** or correct **cross-site** cookie settings if domains differ (`COOKIE_SAMESITE`, `COOKIE_DOMAIN` on backend).

## Build & deploy

- **Vercel / Node host:** set `NEXT_PUBLIC_API_BASE_URL` to production API URL.
- **Cookies:** production API should use **`Secure`** cookies and HTTPS; frontend must be served over HTTPS.
