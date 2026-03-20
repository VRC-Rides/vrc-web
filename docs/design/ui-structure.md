# Frontend — UI Structure & Routes

## Route map (App Router)

| Path                                                         | Audience | Notes                                        |
| ------------------------------------------------------------ | -------- | -------------------------------------------- |
| `/`                                                          | Public   | Home                                         |
| `/vehicles`, `/vehicles/[id]`                                | Public   | Catalog + detail                             |
| `/cars-in/[city]`                                            | Public   | City-scoped listing                          |
| `/about`, `/contact`, `/privacy`, `/terms`                   | Public   | Marketing / legal                            |
| `/login`, `/signup`                                          | Public   | Auth; `next` query for post-login redirect   |
| `/booking/request`, `/confirm`, `/payment`                   | Mixed    | Booking funnel; payment needs auth + booking |
| `/customer`, `/customer/bookings`, `/customer/bookings/[id]` | Customer | Dashboard layout                             |
| `/customer/transactions`                                     | Customer | Payment history                              |
| `/host`, `/host/bookings`, `/host/bookings/[id]`             | Host     | Operations                                   |
| `/host/vehicles`, `/new`, `/[id]/edit`                       | Host     | Vehicle CRUD + images                        |
| `/admin`, `/admin/bookings`, `/admin/bookings/[id]`          | Admin    | Oversight                                    |
| `/admin/kyc`                                                 | Admin    | Host KYC approve/deny                        |

## Layout groups

- **Root layout** (`src/app/layout.tsx`) — fonts, metadata, `AppProviders` (theme + auth).
- **Dashboard group** (`src/app/(dashboard)/layout.tsx`) — wraps role dashboards with **`DashboardLayout`** (sidebar, role redirect, nav).

## Middleware vs client gating

| Concern               | Where                             | Behavior                                                                                   |
| --------------------- | --------------------------------- | ------------------------------------------------------------------------------------------ |
| “Has session cookie?” | `middleware.ts`                   | Redirects to `/login?next=…` if no `access` cookie on `/customer/*`, `/host/*`, `/admin/*` |
| “Which role?”         | `DashboardLayout` + `AuthContext` | Fetches `/api/auth/me/`; wrong prefix → `router.replace` to role home                      |
| Nav visibility        | `DashboardLayout`                 | Sidebar sections by `user.role` (`customer`, `host_staff`, `admin`)                        |

## API usage patterns

- **JSON:** `apiGet`, `apiPost`, `apiPatch`, `apiDelete` from `src/lib/api.ts` (always `credentials: "include"`).
- **Multipart:** `apiPostFormData` for vehicle image upload (no manual `Content-Type` header).
- **Idempotent payment:** `apiPost` with `headers: { "Idempotency-Key": uuid }` on payment create.

## Constants

Central route and cookie names live in **`src/lib/constants.ts`** (`ROUTES`, `AUTH_COOKIE_NAME`, `API_BASE_URL`). Prefer importing these instead of string literals in new pages.
