/** The admin console API (/api/admin/...). Every call is checked again on the server. */
import { apiGet, apiPost } from "@/lib/api";

function qs(params: Record<string, string | number | boolean | undefined | null>): string {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") sp.set(k, String(v));
  });
  const s = sp.toString();
  return s ? `?${s}` : "";
}

export interface AdminPage<T> {
  count: number;
  page: number;
  pages: number;
  results: T[];
}

export interface MenuCounts {
  approvals: number;
  bookings: number;
  /** Requests only the owner can answer: shown plainly, never as admin work. */
  waiting_owner: number;
  claims: number;
  reports: number;
  people: number;
  cars: number;
  listings: number;
  money: number;
  /** Alerts not marked done. */
  alerts: number;
  is_super_admin?: boolean;
}

export interface UrgentItem {
  kind: string;
  id: number;
  title: string;
  since: string | null;
  deadline: string | null;
  deadline_text?: string;
  booking: number | null;
  link: string;
}
export interface WaitingForOwner {
  id: number;
  car: string;
  renter: string;
  since: string | null;
  link: string;
}
export interface TripLine {
  id: number;
  car: string;
  renter: string;
  start_at: string;
  end_at: string;
  status: string;
  timezone?: string;
}
export interface Overview {
  counts: MenuCounts;
  urgent: UrgentItem[];
  waiting_for_owner: WaitingForOwner[];
  starting_today: TripLine[];
  returning_today: TripLine[];
  failures: { deposits: number; payments: number };
  figures: {
    days: number;
    bookings: number;
    /** One entry per currency; currencies are never added together. */
    currencies: CurrencyFigures[];
  };
}
export interface CurrencyFigures {
  currency: string;
  charged: string;
  refunded: string;
  kept: string;
  commission: string;
  payouts_paid: string;
}

export interface SearchResult {
  people: { id: string; name: string; email: string }[];
  bookings: { id: number; car: string; renter: string; status: string }[];
  cars: { id: number; name: string; owner: string }[];
}

export interface PersonRow {
  id: string;
  name: string;
  email: string;
  country: string;
  is_admin: boolean;
  is_super_admin: boolean;
  suspended: boolean;
  suspended_at: string | null;
  created_at: string;
  trips: number | null;
  cars: number | null;
  mfa_enrolled?: boolean;
  /** Why no email goes to this person ('' when it does): a bounce or a spam complaint reported by Amazon. */
  email_stopped?: string;
  email_stopped_at?: string | null;
}
export interface HistoryRow {
  id: number;
  when: string;
  actor: string;
  actor_id: string | null;
  action: string;
  object_type: string;
  object_id: string;
  /** Plain words, made by the server: "Hid a car". */
  action_text: string;
  /** The record this is about, by name, with a page to open when there is one. */
  object: { label: string; href: string | null };
  /** "Status: listed, then hidden". */
  change: string;
  details: string;
  reason: string;
  /** Stripe and raw ids, for support only; may be empty. */
  technical?: string;
}
export interface AlertRow {
  id: number;
  what: string;
  body: string;
  when: string;
  link: { label: string; href: string } | null;
  /** The item this alert was about no longer exists: no link, say so. */
  gone?: boolean;
  read: boolean;
  done: boolean;
}
export interface BookingCase {
  conversation: { id: number; sender: string; role: string; body: string; when: string }[];
  records: {
    id: number;
    kind: "check_in" | "check_out";
    party: string;
    by: string;
    odometer: number;
    fuel_level: number;
    notes: string;
    confirms_other: boolean;
    correction_note: string;
    when: string;
    photos: { id: number; kind: string }[];
  }[];
  claims: {
    id: number;
    status: string;
    amount_requested: string;
    capture_amount: string;
    description: string;
    decision_note: string;
    when: string;
    photos: { id: number; by: string }[];
  }[];
  timeline: { when: string; who: string; text: string; reason: string; source: string }[];
}
export interface CarRow {
  id: number;
  name: string;
  owner: string;
  owner_id: string | null;
  city: string;
  state: string;
  hidden_reason: string;
  daily_rate: string;
  currency: string;
  owner_suspended: boolean;
}
export interface ListingRow {
  id: number;
  title: string;
  owner: string;
  owner_id: string | null;
  status: string;
  hidden: boolean;
  hidden_reason: string;
  asking_price: string;
  currency: string;
  owner_suspended: boolean;
}
export interface PersonFull extends Omit<PersonRow, "trips" | "cars"> {
  suspended_reason: string;
  email_verified: boolean;
  license: { id: number; status: string; expiry_date: string | null } | null;
  owner_verification: { id: number; status: string } | null;
  trips: { id: number; car: string; start_at: string; status: string; timezone?: string }[];
  hosted: {
    id: number;
    car: string;
    renter: string;
    start_at: string;
    status: string;
    timezone?: string;
  }[];
  cars: CarRow[];
  listings: ListingRow[];
  claims: {
    id: number;
    booking: number;
    status: string;
    amount_requested: string;
    currency: string;
  }[];
  reports_made: { id: number; kind: string; status: string }[];
  history: HistoryRow[];
}
export interface SuspendedTrip {
  id: number;
  car: string;
  renter: string;
  owner: string;
  start_at: string;
  status: string;
  timezone?: string;
  suspended: "renter" | "owner";
}

export type Params = Record<string, string | number | undefined>;

export const adminApi = {
  counts: () => apiGet<MenuCounts>("/api/admin/counts/"),
  overview: (days: number) => apiGet<Overview>(`/api/admin/overview/${qs({ days })}`),
  search: (q: string) => apiGet<SearchResult>(`/api/admin/search/${qs({ q })}`),
  people: (p: Params) => apiGet<AdminPage<PersonRow>>(`/api/admin/people/${qs(p)}`),
  person: (id: string) => apiGet<PersonFull>(`/api/admin/people/${id}/`),
  personAction: (id: string, verb: "suspend" | "restore", reason: string) =>
    apiPost<PersonRow>(`/api/admin/people/${id}/${verb}/`, { reason }),
  cars: (p: Params) => apiGet<AdminPage<CarRow>>(`/api/admin/cars/${qs(p)}`),
  carAction: (id: number, verb: "hide" | "restore", reason: string) =>
    apiPost<CarRow>(`/api/admin/cars/${id}/${verb}/`, { reason }),
  listings: (p: Params) => apiGet<AdminPage<ListingRow>>(`/api/admin/listings/${qs(p)}`),
  listingAction: (id: number, verb: "hide" | "restore", reason: string) =>
    apiPost<ListingRow>(`/api/admin/listings/${id}/${verb}/`, { reason }),
  suspendedTrips: () => apiGet<SuspendedTrip[]>("/api/admin/suspended-trips/"),
  decideTrip: (id: number, decision: "keep" | "cancel", reason: string) =>
    apiPost<{ id: number; status: string }>(`/api/admin/bookings/${id}/decide/`, {
      decision,
      reason,
    }),
  releasePayout: (paymentId: number, reason: string) =>
    apiPost<{ id: number; payout_hold: boolean }>(
      `/api/admin/payments/${paymentId}/release-payout/`,
      { reason },
    ),
  history: (p: Params) => apiGet<AdminPage<HistoryRow>>(`/api/admin/history/${qs(p)}`),
  alerts: (p: Params) =>
    apiGet<AdminPage<AlertRow> & { open_count: number }>(`/api/admin/alerts/${qs(p)}`),
  alertAction: (id: number, verb: "read" | "done" | "reopen") =>
    apiPost<AlertRow & { open_count: number }>(`/api/admin/alerts/${id}/${verb}/`, {}),
  bookingCase: (id: number | string) => apiGet<BookingCase>(`/api/admin/bookings/${id}/case/`),
  team: () => apiGet<PersonRow[]>("/api/admin/team/"),
  addAdmin: (email: string, reason: string) =>
    apiPost<PersonRow>("/api/admin/team/", { email, reason }),
  revokeAdmin: (id: string, reason: string) =>
    apiPost<PersonRow>(`/api/admin/team/${id}/revoke/`, { reason }),
};
