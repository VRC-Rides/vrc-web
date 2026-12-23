# Frontend — UI Structure & Routes

## Route map (App Router)

| Path                                                           | Audience  | Notes                                                  |
| -------------------------------------------------------------- | --------- | ------------------------------------------------------ |
| `/`                                                            | Public    | Home with Rent / Buy search                            |
| `/vehicles`, `/vehicles/[id]`                                  | Public    | Cars to rent; booking widget on detail                 |
| `/buy`, `/buy/[id]`                                            | Public    | Cars for sale; offer widget on detail                  |
| `/cars-in/[city]`                                              | Public    | US and Canada city pages                               |
| `/help`, `/about`, `/contact`, `/privacy`, `/terms`            | Public    | Help and legal                                         |
| `/login`, `/signup`                                            | Public    | One signup; `next` query for redirect                  |
| `/booking/payment`                                             | Signed in | Stripe checkout for an accepted booking                |
| `/dashboard`, `/dashboard/renting`, `/dashboard/bookings/[id]` | Member    | Trips as renter or owner                               |
| `/dashboard/my-cars`, `/new`, `/[id]`                          | Member    | Guided listing, pricing, calendar, insurance           |
| `/dashboard/selling`, `/new`, `/[id]`                          | Member    | Sale listings and offers received                      |
| `/dashboard/buying`, `/dashboard/messages`                     | Member    | Offers made, favorites, saved searches, inbox          |
| `/dashboard/payouts`, `/dashboard/identity`                    | Member    | Stripe Connect payouts; ID and licence                 |
| `/admin/*`                                                     | Admin     | Approvals, bookings/refunds, disputes, claims, reports |

## Layout groups

- **Root layout** (`src/app/layout.tsx`) — fonts, metadata, `AppProviders` (theme + auth).
- **Dashboard group** (`src/app/(dashboard)/layout.tsx`) — wraps `/dashboard/*` and `/admin/*` with **`DashboardLayout`** (sidebar; admin section only for admins).

## Proxy vs client gating

| Concern               | Where                             | Behavior                                                                                       |
| --------------------- | --------------------------------- | ---------------------------------------------------------------------------------------------- |
| “Has session cookie?” | `proxy.ts`                        | Redirects to `/login?next=…` if no `access` cookie on `/dashboard/*`, `/admin/*`, `/booking/*` |
| “Is admin?”           | `DashboardLayout` + `AuthContext` | Fetches `/api/auth/me/`; non-admins on `/admin/*` go to `/dashboard`                           |
| Nav visibility        | `DashboardLayout`                 | Member sections for everyone; admin section when `user.is_admin`                               |

## API usage patterns

- **JSON:** `apiGet`, `apiPost`, `apiPatch`, `apiDelete` from `src/lib/api.ts` (always `credentials: "include"`).
- **Multipart:** `apiPostFormData` for vehicle image upload (no manual `Content-Type` header).
- **Idempotent payment:** `apiPost` with `headers: { "Idempotency-Key": uuid }` on payment create.

## Constants

Central route and cookie names live in **`src/lib/constants.ts`** (`ROUTES`, `AUTH_COOKIE_NAME`, `API_BASE_URL`). Prefer importing these instead of string literals in new pages.
