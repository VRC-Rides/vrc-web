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
| **Cross-cutting** | `src/middleware.ts`                 | Cookie presence for dashboard prefixes        |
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

- **Middleware** (`src/middleware.ts`) only checks that the **`access`** cookie exists for paths under `/customer`, `/host`, `/admin`. It does **not** validate JWT or role (by design—no backend round-trip on every navigation).
- **Role gating** happens in **`DashboardLayout`**: after loading `/api/auth/me/`, users are redirected to their role home if they hit another role’s prefix.
- **Short-lived access JWT:** `src/lib/api.ts` on **401** calls **`POST /api/auth/refresh/`** once and retries the request (except auth endpoints), so typical sessions survive beyond the access-token lifetime without forcing re-login.

## 5. Booking & payment UX

1. **Discover** — `/vehicles`, optional city pages (`/cars-in/[city]`).
2. **Request** — `/booking/request` (dates, vehicle).
3. **Confirm** — `/booking/confirm` creates booking via API.
4. **Pay** — `/booking/payment?bookingId=…` calls `POST /api/payments/` with optional **`Idempotency-Key`** header.

## 6. Host & admin flows

- **Host:** vehicle CRUD under `/host/vehicles`, image upload via **`apiPostFormData`**.
- **Admin:** KYC list/actions at `/admin/kyc`; bookings under `/admin/bookings`.

## 7. Extension points

- **OpenAPI-generated client** — replace hand-rolled `api.ts` paths with generated types.
- **Middleware role checks** — optional signed **`role`** cookie or edge JWT decode (documented TODO in middleware).
- **React Query / SWR** — cache `me`, vehicles, and booking lists for snappier navigations.
