# Frontend — Architecture Overview

## 1. System context

```mermaid
flowchart LR
    U[User browser]
    U --> N[Next.js App Router]
    N --> API[Django REST API]
    API --> DB[(PostgreSQL)]
```

- The **browser** holds httpOnly **`access`** (and **`refresh`**) cookies set by the backend on login/register.
- All authenticated `fetch` calls use **`credentials: "include"`** so cookies cross-origin when CORS allows the web origin.

## 2. Application layers

| Layer             | Location                            | Responsibility                                |
| ----------------- | ----------------------------------- | --------------------------------------------- |
| **Routes**        | `src/app/**`                        | Pages, layouts, metadata                      |
| **Layout shell**  | `src/components/layout/*`           | `SiteHeader`, `SiteFooter`, `DashboardLayout` |
| **Data / API**    | `src/lib/api.ts`, `src/lib/auth.ts` | Typed HTTP helpers, auth helpers              |
| **State**         | `src/context/AuthContext.tsx`       | Current user (`/api/auth/me/`)                |
| **Cross-cutting** | `src/proxy.ts`                      | Cookie presence for dashboard prefixes        |
| **UI primitives** | `src/components/ui/*`               | Buttons, cards, inputs, theme toggle          |

## 3. Rendering model

- **React Server Components** by default; **`"use client"`** where hooks, browser APIs, or event handlers are required.
- **Auth-sensitive UI** (nav links, role menus) lives in client components that consume **`AuthContext`**.

## 4. Authentication flow

```mermaid
sequenceDiagram
    participant P as Page (client)
    participant API as Backend
    P->>API: POST /api/auth/login/ credentials include
    API-->>P: Set-Cookie access, refresh
    P->>API: GET /api/auth/me/ credentials include
    API-->>P: User + orgs
    Note over P: AuthContext updates; dashboard nav renders
```

- **Proxy** (`src/proxy.ts`) only checks that the **`access`** cookie exists for paths under `/dashboard`, `/admin`, `/booking`. It does **not** validate JWT or role (by design—no backend round-trip on every navigation).
- **Admin gating** happens in **`DashboardLayout`**: after loading `/api/auth/me/`, non-admins on `/admin/*` are sent to `/dashboard`. The backend enforces every permission.
- **Short-lived access JWT:** `src/lib/api.ts` on **401** calls **`POST /api/auth/refresh/`** once and retries the request (except auth endpoints), so typical sessions survive beyond the access-token lifetime without forcing re-login.

## 5. Booking & payment UX

1. **Discover** — `/vehicles` (rent) or `/buy` (for sale), city pages (`/cars-in/[city]`).
2. **Book** — the booking widget on `/vehicles/[id]` shows the price breakdown and creates an instant booking or a request.
3. **Pay** — `/booking/payment?bookingId=…` calls `POST /api/payments/` with an **`Idempotency-Key`** and confirms with Stripe Elements.
4. **Trip** — `/dashboard/bookings/[id]`: cancel preview, check-in/out photos, damage claims, reviews.

## 6. Owner, seller & admin flows

- **Owner:** guided listing at `/dashboard/my-cars/new`; pricing, calendar, add-ons, insurance at `/dashboard/my-cars/[id]`; payouts via Stripe Connect.
- **Seller / buyer:** sale listings and offers at `/dashboard/selling` and `/dashboard/buying`; messages at `/dashboard/messages`.
- **Admin:** `/admin` approvals (identity, licences, insurance), bookings and refunds, disputes, claims, reports.

## 7. Extension points

- **OpenAPI-generated client** — replace hand-rolled `api.ts` paths with generated types.
- **Proxy checks** — optional edge JWT decode for earlier redirects.
- **React Query / SWR** — cache `me`, vehicles, and booking lists for snappier navigations.
