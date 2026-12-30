/**
 * Typed client for the VRC Rides API (marketplace v1). One account can rent,
 * list cars, sell and buy; only "admin" is a role.
 */
import {
  apiDelete,
  apiGet,
  apiGetBlob,
  apiPatch,
  apiPost,
  apiPostFormData,
  currentTripToken,
  setTripToken,
} from "@/lib/api";

export type Country = "US" | "CA";
export type Paged<T> = { results: T[]; count?: number; next?: string | null } | T[];

export function rows<T>(data: Paged<T> | null | undefined): T[] {
  if (!data) return [];
  return Array.isArray(data) ? data : data.results;
}

function qs(params: Record<string, string | number | boolean | undefined | null>): string {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") sp.set(k, String(v));
  });
  const s = sp.toString();
  return s ? `?${s}` : "";
}

/* ---------- Cars (rent) ---------- */
export interface VehicleImage {
  id: number;
  url?: string;
  image?: string;
  /** Smaller copies the API makes (480, 960 and 1600 px wide); the original when none exist. */
  thumb?: string;
  medium?: string;
  large?: string;
  srcset?: string;
  position: number;
}
export interface OwnerSummary {
  name: string;
  organization_name: string;
  member_since: string | null;
  approved: boolean;
  rating: number | null;
  review_count: number;
}
export interface Addon {
  id: number;
  name: string;
  base_price: string;
  description?: string;
  is_active?: boolean;
}
export type DriveMode = "self_drive" | "chauffeur_only";
export type CancellationPolicy = "flexible" | "strict";
export interface Vehicle {
  id: number;
  name: string;
  year: number;
  make: string;
  model: string;
  trim: string;
  era: string;
  description: string;
  mileage: number | null;
  distance_unit: "mi" | "km";
  transmission: string;
  fuel: string;
  condition: string;
  seats: number;
  country: Country;
  state: string;
  city: string;
  timezone: string;
  min_renter_age: number;
  daily_distance_limit: number | null;
  drive_mode: DriveMode;
  currency: string;
  daily_rate: string | null;
  weekend_rate: string | null;
  min_days: number;
  security_deposit: string;
  cancellation_policy: CancellationPolicy;
  instant_book: boolean;
  is_active: boolean;
  images: VehicleImage[];
  owner: OwnerSummary | null;
  addons: Addon[];
  for_sale_listing_id: number | null;
  /** About 1 km accuracy (2 decimals); null if unknown. Never an exact address. */
  approx_latitude?: number | string | null;
  approx_longitude?: number | string | null;
  /** Only on distance searches. */
  distance_km?: number | null;
  /** "12 miles from you" (US) or "19 km from you" (Canada), when the request had a position. */
  distance_text?: string | null;
  neighborhood?: string;
  /** Centre of the ZIP or postal area, never the street. `exact` only when the owner chose to show it. */
  area?: CarArea | null;
  public_address?: string | null;
  pickup_hours?: PickupHours;
  turnaround_hours?: number;
}
export interface CarArea {
  lat: number;
  lng: number;
  radius_m: number;
  exact: boolean;
}
export interface PickupHours {
  start: string;
  end: string;
}
export interface ChecklistItem {
  code: string;
  /** True when ticked, e.g. "Daily rate set". */
  label: string;
  /** What to do (or why the car is held back) while not done. */
  todo?: string;
  done: boolean;
}
export interface OwnerVehicle extends Vehicle {
  organization: number;
  registration_number: string;
  address_line: string;
  postal_code: string;
  pickup_instructions: string;
  checklist: ChecklistItem[];
  is_listed: boolean;
  /** Never published: no on/off switch yet, only Publish once nothing is missing. */
  is_draft?: boolean;
  can_publish?: boolean;
  pickup_hours_start?: string;
  pickup_hours_end?: string;
  show_exact_address?: boolean;
}
export interface Quote {
  /** Pickup under the deposit lead time: the deposit is held now and what canceling returns. Empty otherwise. */
  late_pickup_text?: string;
  currency: string;
  days: number;
  daily_rate: string;
  weekend_rate: string | null;
  weekday_days: number;
  weekend_days: number;
  subtotal: string;
  addon_amount: string;
  service_fee: string;
  service_fee_percent: string;
  tax: string;
  tax_percent: string;
  total: string;
  deposit: string;
  cancellation_policy: CancellationPolicy;
  instant_book: boolean;
  min_days: number;
  timezone: string;
  start_at: string;
  end_at: string;
  /** "Each started 24 hours counts as one day." */
  day_rule_text?: string;
}
export interface TimeRange {
  start: string;
  end: string;
}
export interface Availability {
  timezone: string;
  timezone_label?: string;
  pickup_hours: PickupHours;
  turnaround_hours: number;
  busy: TimeRange[];
  /** A day not listed is free. */
  /** "closed": today after its pickup hours (not booked, just over). */
  days: Record<string, "taken" | "partial" | "closed">;
}
export interface BusyRange {
  start_date: string;
  end_date: string;
  kind: "booked" | "blocked";
}
export type SearchParams = Record<string, string | undefined>;

/* ---------- What needs me now, owner calendar ---------- */
export interface TodoItem {
  kind: string;
  count: number;
  label: string;
  ids: number[];
  web_path: string;
  app_path: string;
  due_at?: string;
  /** The deadline in the car's own time with the zone named. */
  due_text?: string;
}
export interface OwnerCalendarEntry {
  vehicle_id: number;
  kind: "booking" | "blocked";
  start_date: string;
  end_date: string;
  status?: string;
  booking_id?: number;
  renter_first_name?: string;
  block_id?: number;
}
export interface OwnerCalendar {
  cars: { id: number; name: string; timezone: string }[];
  entries: OwnerCalendarEntry[];
}
export const todo = {
  mine: () => apiGet<{ items: TodoItem[] }>("/api/me/todo/"),
};

export interface MapPin {
  id: number;
  name: string;
  daily_rate: string | null;
  currency: string;
  approx_latitude: string | null;
  approx_longitude: string | null;
}

export const cars = {
  search: (p: SearchParams) => apiGet<Paged<Vehicle>>(`/api/vehicles/${qs(p)}`),
  /** Every car matching a search as light map pins (no photos), however many pages the list has. */
  pins: (p: SearchParams) => apiGet<MapPin[]>(`/api/vehicles/pins/${qs(p)}`),
  get: (id: number | string) => apiGet<Vehicle | OwnerVehicle>(`/api/vehicles/${id}/`),
  mine: () => apiGet<OwnerVehicle[]>("/api/vehicles/mine/"),
  create: (body: Partial<OwnerVehicle>) => apiPost<OwnerVehicle>("/api/vehicles/", body),
  update: (id: number, body: Partial<OwnerVehicle>) =>
    apiPatch<OwnerVehicle>(`/api/vehicles/${id}/`, body),
  publish: (id: number) => apiPost<OwnerVehicle>(`/api/vehicles/${id}/publish/`, {}),
  remove: (id: number) => apiDelete<{ detail?: string }>(`/api/vehicles/${id}/`),
  addImage: (id: number, file: File) => {
    const fd = new FormData();
    fd.append("image", file);
    return apiPostFormData<VehicleImage>(`/api/vehicles/${id}/add_image/`, fd);
  },
  removeImage: (id: number, imageId: number) =>
    apiPost(`/api/vehicles/${id}/images/${imageId}/remove/`),
  calendar: (id: number | string) => apiGet<BusyRange[]>(`/api/vehicles/${id}/calendar/`),
  availability: (id: number | string, from: string, to: string) =>
    apiGet<Availability>(`/api/vehicles/${id}/availability/${qs({ from, to })}`),
  ownerCalendar: (start: string, end: string) =>
    apiGet<OwnerCalendar>(`/api/vehicles/owner_calendar/${qs({ start, end })}`),
  reorderImages: (id: number, order: number[]) =>
    apiPost<VehicleImage[]>(`/api/vehicles/${id}/images/reorder/`, { order }),
  blockedDates: (id: number) =>
    apiGet<{ id: number; start_date: string; end_date: string; reason: string }[]>(
      `/api/vehicles/${id}/blocked_dates/`,
    ),
  addBlockedDate: (id: number, body: { start_date: string; end_date: string; reason?: string }) =>
    apiPost(`/api/vehicles/${id}/blocked_dates/`, body),
  addons: (id: number) => apiGet<Addon[]>(`/api/vehicles/${id}/addons/`),
  addAddon: (id: number, body: { name: string; base_price: string; description?: string }) =>
    apiPost<Addon>(`/api/vehicles/${id}/addons/`, body),
  updateAddon: (addonId: number, body: Partial<Addon>) =>
    apiPatch<Addon>(`/api/packages/${addonId}/`, body),
  removeBlockedDate: (id: number, blockId: number) =>
    apiPost(`/api/vehicles/${id}/blocked_dates/${blockId}/remove/`),
  quote: (p: {
    vehicle: number | string;
    start_date: string;
    end_date: string;
    package?: string;
    start_time?: string;
    end_time?: string;
  }) => apiGet<Quote>(`/api/bookings/quote/${qs(p)}`),
  regions: () =>
    apiGet<{ regions: Record<Country, { code: string; name: string; timezone: string }[]> }>(
      "/api/meta/regions/",
    ),
};

/* ---------- Bookings ---------- */
export type BookingStatus =
  | "requested"
  | "awaiting_payment"
  | "held"
  | "confirmed"
  | "in_progress"
  | "completed"
  | "cancelled"
  | "expired"
  | "declined"
  | "created";
export interface Booking {
  id: number;
  vehicle: number;
  vehicle_name: string;
  vehicle_image: string | null;
  city: string;
  renter_name: string;
  user_email?: string;
  start_at: string;
  end_at: string;
  status: BookingStatus;
  timezone: string;
  currency: string;
  days: number;
  subtotal: string;
  addon_amount: string;
  service_fee: string;
  tax_amount: string;
  tax_percent: string;
  total_amount: string;
  deposit_amount: string;
  /** After refunds (owners and admins): the same numbers the payout and the Overview use. */
  commission_amount?: string;
  owner_payout_amount?: string;
  money?: BookingMoney;
  cancellation_policy: CancellationPolicy;
  instant_book: boolean;
  expires_at: string | null;
  accepted_at?: string | null;
  confirmed_at?: string | null;
  started_at?: string | null;
  completed_at?: string | null;
  cancelled_at?: string | null;
  cancelled_by: string;
  cancellation_reason: string;
  refund_amount: string;
  renter_message: string;
  viewer_role: "renter" | "owner" | "admin" | null;
  pickup: {
    address_line?: string;
    city?: string;
    state?: string;
    postal_code?: string;
    instructions?: string;
    /** From the times and location contract. */
    address?: string;
    map_url?: string;
    notes?: string;
    owner_name?: string;
    owner_phone?: string;
  } | null;
  approved_by?: "owner" | "instant" | null;
  deposit_state?: "none" | "will_hold" | "held" | "released" | "captured" | "failed";
  deposit_text?: string;
  /** Renter only: a close pickup, so the deposit is held now and what canceling returns. Empty otherwise. */
  late_pickup_text?: string;
  /** Pickup and return: both sides' records, what differs and what is still missing. Null before confirmation. */
  trip_steps?: TripSteps | null;
  /** The latest damage claim, for the renter, the owner and admins. */
  claim?: DamageClaim | null;
  can_open_claim?: boolean;
  /** Owner and admin: pickup time came and the deposit hold is still not in place. */
  deposit_missing_at_pickup?: boolean;
  start_time_text?: string;
  end_time_text?: string;
  can_pay: boolean;
  /** What a held booking waits for. Empty otherwise. */
  awaiting?: ("owner" | "license" | "insurance")[];
  owner_approved_at?: string | null;
  /** True for the car's owner while the booking is held and waits for the owner. */
  can_accept?: boolean;
  /** "We hold $690.00 now. You are charged only when your booking is approved." */
  hold_text?: string;
  /** "Mar 8, 2026, 10:00 AM, Mountain time" (the car's own time zone). */
  pickup_text?: string;
  return_text?: string;
  /** "Mountain time", never an IANA name. */
  timezone_label?: string;
  is_guest?: boolean;
  /** A sentence for the viewer on a declined, expired or canceled booking: the reason, the released hold, the refund. */
  outcome_text?: string;
  /** "ended": never show "You pay" or "Your payout" as still due. */
  money_state?: "due" | "ended";
  /** The answer or payment deadline in the car's time zone, with the zone named. */
  expires_text?: string;
  /** Owner and admin only: what the owner may know before answering. */
  renter_profile?: RenterProfile | null;
}
export interface RenterProfile {
  first_name: string;
  is_guest: boolean;
  license_approved: boolean;
  past_trips: number;
  rating: number | null;
  reviews: number;
  member_since: number;
}
export interface CancelPreview {
  refund_percent: string;
  refund_amount: string;
  paid_amount: string;
  currency: string;
  rule: string;
  cancelled_by: string;
  status: string;
  /** The owner cancels after pickup time with no deposit hold in place: no penalty. */
  deposit_missing?: boolean;
}
export interface Requirements {
  licence_required: boolean;
  licence_status: string | null;
  insurance_required: boolean;
  insurance_ok: boolean;
  /** The renter's insurance proof: "submitted" while an admin reviews it. */
  insurance_status: "submitted" | "verified" | "rejected" | null;
  blockers: string[];
}
export interface TripPhotoRef {
  id: number;
  kind: "car" | "odometer";
}
/** One side's record of pickup or return, as the booking sends it. */
export interface StepRecord {
  id: number;
  odometer: number;
  fuel_level: number;
  confirms_other: boolean;
  original_odometer: number | null;
  correction_note: string;
  difference_accepted: boolean;
  created_at: string;
  photos: TripPhotoRef[];
}
export interface TripStep {
  renter: StepRecord | null;
  owner: StepRecord | null;
  differ: boolean;
  /** "renter", "owner", "renter_accepts_difference", "owner_accepts_difference", "deposit". */
  missing: string[];
  open: boolean;
  /** Pickup only: when the deposit is held ("We hold the deposit on ..."), empty once held or when the hold failed. */
  deposit_note?: string;
}
export interface TripSteps {
  pickup: TripStep & { opens_at: string; opens_text: string };
  return: TripStep & { early: boolean };
  photos_needed: { car: number; odometer: number };
}
export interface ClaimPhoto {
  id: number;
  by: "owner" | "renter";
}
export interface CaseSide {
  odometer: number;
  fuel_level: number;
  confirms_other: boolean;
  original_odometer: number | null;
  correction_note: string;
  created_at: string;
  photos: TripPhotoRef[];
}
export interface CasePerson {
  id: string | number;
  name: string;
  email: string;
}
/** Everything an admin needs on one page (admins only, on one claim). */
export interface ClaimCaseData {
  booking: { id: number; status: string; start_text: string; end_text: string };
  car: { id: number; name: string };
  renter: CasePerson | null;
  owner: CasePerson | null;
  deposit: {
    amount: string;
    status: string;
    status_text: string;
    captured_amount: string;
    released: boolean;
    release_after: string | null;
    last_error: string;
  } | null;
  checks: {
    pickup: Partial<Record<"renter" | "owner", CaseSide>>;
    return: Partial<Record<"renter" | "owner", CaseSide>>;
  };
  messages: { sender: string | number; sender_role: string; body: string; created_at: string }[];
}
export type ClaimStatus = "open" | "approved" | "partly_approved" | "rejected";
export interface DamageClaim {
  id: number;
  booking: number;
  description: string;
  amount_requested: string;
  currency: string;
  status: ClaimStatus | string;
  status_text: string;
  capture_amount: string | null;
  decision_note: string;
  decided_at: string | null;
  created_at: string;
  photo_ids: number[];
  photos: ClaimPhoto[];
  answer_due_at: string | null;
  answer_due_text: string;
  /** The car's time zone (IANA): every time on a claim reads in it. */
  timezone?: string;
  renter_answer: string;
  renter_answered_at: string | null;
  deposit_takeable: string;
  can_decide: boolean;
  /** The decisions an admin may take: only "reject" when nothing can be taken. */
  outcomes?: ClaimOutcome[];
  /** Damage claim money for the owner: "" until a decision takes money. */
  transfer_status?: "" | "pending" | "processing" | "sent" | "failed";
  transfer_text?: string;
  case?: ClaimCaseData | null;
}
export type ClaimOutcome = "full" | "part" | "reject";
export interface ClaimPreview {
  status: string;
  renter_pays: string;
  owner_receives: string;
  deposit_released: string;
  deposit_held: string;
  amount_requested: string;
}
export interface TripCheck {
  id: number;
  kind: "check_in" | "check_out";
  party: "renter" | "owner";
  odometer: number;
  fuel_level: number;
  notes: string;
  photo_ids: number[];
  created_at: string;
}
export interface Review {
  id: number;
  booking: number;
  direction: "renter_to_owner" | "owner_to_renter";
  rating: number;
  comment: string;
  author_name: string;
  vehicle_name: string;
  created_at: string;
}
export interface InsuranceRecord {
  id: number;
  source: "owner_policy" | "renter_proof";
  provider_name: string;
  policy_number: string;
  status: "submitted" | "verified" | "rejected";
  rejection_reason: string;
  has_proof_document?: boolean;
  created_at?: string;
}

export const claims = {
  answer: (id: number, fd: FormData) =>
    apiPostFormData<DamageClaim>(`/api/damage-claims/${id}/answer/`, fd),
};

export const bookings = {
  list: (p: { as?: "renter" | "owner"; status?: string; when?: string; scope?: string } = {}) =>
    apiGet<Paged<Booking>>(`/api/bookings/${qs(p)}`),
  get: (id: number | string) => apiGet<Booking>(`/api/bookings/${id}/`),
  create: (body: {
    vehicle: number;
    start_date: string;
    end_date: string;
    package?: number;
    message?: string;
  }) => apiPost<Booking>("/api/bookings/", body),
  accept: (id: number) => apiPost<Booking>(`/api/bookings/${id}/accept/`),
  decline: (id: number, reason?: string) =>
    apiPost<Booking>(`/api/bookings/${id}/decline/`, { reason }),
  cancelPreview: (id: number, as?: string) =>
    apiGet<CancelPreview>(`/api/bookings/${id}/cancel_preview/${qs({ as })}`),
  cancel: (id: number, reason: string, as?: string) =>
    apiPost<{ ok: boolean; refund_amount: string }>(`/api/bookings/${id}/cancel/`, { reason, as }),
  requirements: (id: number | string) => apiGet<Requirements>(`/api/bookings/${id}/requirements/`),
  insurance: (id: number) => apiGet<InsuranceRecord | null>(`/api/bookings/${id}/insurance/`),
  uploadInsurance: (id: number, fd: FormData) =>
    apiPostFormData<InsuranceRecord>(`/api/bookings/${id}/insurance/`, fd),
  /** QA only: an approved sample insurance proof. */
  sampleInsurance: (id: number) =>
    apiPost<InsuranceRecord>(`/api/bookings/${id}/insurance/`, { sample: true }),
  checks: (id: number) => apiGet<TripCheck[]>(`/api/bookings/${id}/checks/`),
  addCheck: (id: number, fd: FormData) =>
    apiPostFormData<TripCheck>(`/api/bookings/${id}/checks/`, fd),
  damageClaim: (id: number, fd: FormData) =>
    apiPostFormData<DamageClaim>(`/api/bookings/${id}/damage_claim/`, fd),
  /** Confirm the other side's reading: the same call with confirm=true and no photos. */
  acceptDifference: (id: number, kind: "check_in" | "check_out") =>
    apiPost(`/api/bookings/${id}/accept_difference/`, { kind }),
  correctReading: (id: number, checkId: number, mileage: number, note: string) =>
    apiPost(`/api/bookings/${id}/checks/${checkId}/correct/`, { odometer: mileage, note }),
  /** After a failed deposit hold: a Stripe payment method, or on the QA test site approve or decline. */
  depositCard: (
    id: number,
    body: { payment_method_id?: string; test_outcome?: "approve" | "decline" },
  ) =>
    apiPost<{ deposit_status: string | null; booking: Booking }>(
      `/api/bookings/${id}/deposit_card/`,
      body,
    ),
  reviews: (id: number) => apiGet<Review[]>(`/api/bookings/${id}/reviews/`),
  review: (id: number, rating: number, comment: string) =>
    apiPost<Review>(`/api/bookings/${id}/reviews/`, { rating, comment }),
  receipt: (id: number) =>
    apiGet<{ lines: { label: string; amount: string }[]; total: string; currency: string }>(
      `/api/bookings/${id}/receipt/`,
    ),
};

/* ---------- Payments, payouts ---------- */
export type PayoutState = "none" | "upcoming" | "on_hold" | "paid";
export interface PayoutView {
  state: PayoutState;
  amount: string;
  text: string;
  /** What the renter's card was charged: 0 when the hold was released. */
  charged: string;
  due_at?: string | null;
  /** Damage claim money for the owner, next to the trip payout. */
  claim_text?: string;
}
export interface PayoutTotals {
  upcoming: string;
  on_hold: string;
  paid: string;
}
export type PaymentList = Paged<Payment> & {
  totals?: PayoutTotals;
  /** One line per currency: USD and CAD are never added together. */
  totals_by_currency?: (PayoutTotals & { currency: string })[];
};
export interface MoneySplit {
  currency: string;
  charged: string;
  held: string;
  refunded: string;
  kept: string;
  commission: string;
  owner_share: string;
}
export interface ClaimMoney {
  claim_id: number;
  status: string;
  requested: string;
  taken: string;
  currency: string;
  transfer_status: "" | "pending" | "processing" | "sent" | "failed";
  transfer_text: string;
}
export interface BookingMoney extends MoneySplit {
  expected: boolean;
  claim_taken: string;
  claim: ClaimMoney | null;
}
export interface Payment {
  id: number;
  /** On the status endpoint: where the booking stands. */
  booking_status?: string;
  booking: number;
  vehicle_name?: string;
  trip_start?: string;
  trip_end?: string;
  amount: string;
  currency: string;
  status: string;
  refunded_amount: string;
  host_payout_amount?: string;
  /** What the owner really gets after refunds, and where it stands. Owners only. */
  payout?: PayoutView;
  /** Plain status: a card hold that is not charged is "Held", never "Paid". */
  status_text?: string;
  /** Commission and the owner's share after refunds (owners and admins). */
  split?: MoneySplit;
  payout_status?: string;
  payout_due_at?: string | null;
  payout_hold?: boolean;
  created_at: string;
  provider_data?: {
    client_secret?: string;
    publishable_key?: string;
    status?: string;
    /** QA only: no Stripe, the test box calls test_pay. */
    test_mode?: boolean;
  } | null;
}
export type OnboardingStatus =
  | "not_started"
  | "in_progress"
  | "action_needed"
  | "ready"
  | "unavailable";
export interface PayoutSettings {
  id: number;
  organization: number;
  /** Missing or unknown means not ready. */
  onboarding_status?: OnboardingStatus;
  requirements_due?: string[];
  status_checked_at?: string | null;
  payouts_ready: boolean;
  stripe_account_id: string;
  stripe_payouts_enabled: boolean;
  stripe_details_submitted: boolean;
  stripe_charges_enabled: boolean;
  stripe_account_country: string;
  last_payout_failure?: string;
}
export const payments = {
  list: (booking?: number, opts: { payout?: PayoutState; totals?: boolean } = {}) =>
    apiGet<PaymentList>(
      `/api/payments/${qs({ booking, payout: opts.payout, totals: opts.totals ? 1 : undefined })}`,
    ),
  create: (booking: number, idempotencyKey?: string) =>
    apiPost<Payment>(
      "/api/payments/",
      { booking_id: booking, booking },
      idempotencyKey ? { headers: { "Idempotency-Key": idempotencyKey } } : undefined,
    ),
  status: (id: number) => apiGet<Payment>(`/api/payments/${id}/status/`),
  /** QA test payments only (provider_data.test_mode). */
  testPay: (id: number, outcome: "success" | "decline") =>
    apiPost<Payment>(`/api/payments/${id}/test_pay/`, { outcome }),
  refund: (id: number, amount?: string, note?: string, idempotencyKey?: string) =>
    apiPost(
      `/api/payments/${id}/refund/`,
      { amount, note },
      idempotencyKey ? { headers: { "Idempotency-Key": idempotencyKey } } : undefined,
    ),
  payoutSettings: () => apiGet<Paged<PayoutSettings>>("/api/org-payouts/"),
  /** Returns the Stripe-hosted link. HTTP 503 with code payout_setup_unavailable means Stripe refused. */
  startOnboarding: (orgId: number, returnUrl: string, refreshUrl: string = returnUrl) =>
    apiPost<{ url: string }>(`/api/org-payouts/${orgId}/connect_onboarding/`, {
      return_url: returnUrl,
      refresh_url: refreshUrl,
    }),
  refreshStatus: (orgId: number) =>
    apiPost<PayoutSettings>(`/api/org-payouts/${orgId}/refresh_status/`),
};

/* ---------- Identity ---------- */
export type ReviewStatus = "pending" | "approved" | "rejected";
export interface OwnerVerification {
  id: number;
  user_email: string;
  legal_name: string;
  document_type: string;
  document_number_masked: string;
  has_id_document: boolean;
  has_ownership_document: boolean;
  status: ReviewStatus;
  rejection_reason: string;
  submission_count: number;
  submitted_at: string;
}
export interface DriverLicence {
  id: number;
  /** Admin queue: when the renter's card hold must be decided by (ISO), or null. */
  hold_deadline?: string | null;
  /** The car's zone of the held booking that `hold_deadline` is for. */
  hold_timezone?: string | null;
  user_email: string;
  legal_name: string;
  license_number_masked: string;
  issuing_country: Country;
  issuing_region: string;
  expiry_date: string;
  date_of_birth: string;
  has_front_image: boolean;
  /** Admin only: the soonest live booking that needs this license, or null. */
  booking?: {
    id: number;
    status: string;
    start_at: string;
    end_at: string;
    vehicle: string;
    timezone?: string;
  } | null;
  /** Admin only: plain sentences about what looks wrong (expired, under age, name differs...). */
  warnings?: string[];
  /** Admin only: other accounts with the same license number, each with a link to its page. */
  duplicate_accounts?: { id: string; name: string; href: string }[];
  submitted_at?: string;
  status: ReviewStatus;
  rejection_reason: string;
  submission_count: number;
}
export const identity = {
  myVerification: () => apiGet<OwnerVerification>("/api/kyc/me/"),
  submitVerification: (fd: FormData) => apiPostFormData<OwnerVerification>("/api/kyc/", fd),
  resubmitVerification: (fd: FormData) =>
    apiPostFormData<OwnerVerification>("/api/kyc/resubmit/", fd),
  myLicence: () => apiGet<DriverLicence>("/api/licenses/me/"),
  submitLicence: (fd: FormData) => apiPostFormData<DriverLicence>("/api/licenses/", fd),
  resubmitLicence: (fd: FormData) => apiPostFormData<DriverLicence>("/api/licenses/resubmit/", fd),
  /** QA only: an approved sample license for this renter or trip-link guest. */
  sampleLicence: () => apiPost<DriverLicence>("/api/licenses/sample/", {}),
};

/* ---------- Insurance (owner policies) ---------- */
export interface InsurancePolicy {
  id: number;
  vehicle: number | null;
  policy_number: string;
  provider_name: string;
  coverage_amount: string;
  currency?: string;
  active_from: string;
  active_to: string;
  status: "pending" | "verified" | "rejected";
  rejection_reason: string;
  has_document: boolean;
}
export const insurance = {
  policies: () => apiGet<Paged<InsurancePolicy>>("/api/policies/"),
  addPolicy: (fd: FormData) => apiPostFormData<InsurancePolicy>("/api/policies/", fd),
};

/* ---------- Buy & sell ---------- */
export type ListingStatus = "draft" | "active" | "under_offer" | "sold" | "withdrawn";
export interface SaleListing {
  id: number;
  title: string;
  year: number;
  make: string;
  model: string;
  trim: string;
  era: string;
  description: string;
  mileage: number | null;
  distance_unit: "mi" | "km";
  transmission: string;
  country: Country;
  state: string;
  city: string;
  asking_price: string;
  currency: string;
  negotiable: boolean;
  vin_masked: string;
  title_status: string;
  condition_report: string;
  service_history: string;
  status: ListingStatus;
  published_at: string | null;
  images: {
    id: number;
    url: string;
    thumb?: string;
    medium?: string;
    large?: string;
    srcset?: string;
    position: number;
  }[];
  vehicle: number | null;
  seller: {
    first_name: string;
    verified: boolean;
    rating: number | null;
    review_count: number;
    member_since: number;
  };
  is_seller: boolean;
  sale_note: string;
}
export interface OwnerSaleListing extends SaleListing {
  vin: string;
  publish_issues: string[];
  open_offer_count: number;
}
export interface Contacts {
  buyer: { name: string; email: string; phone: string };
  seller: { name: string; email: string; phone: string };
}
export interface Offer {
  id: number;
  listing: number;
  listing_title: string;
  listing_status: ListingStatus;
  made_by: "buyer" | "seller";
  parent: number | null;
  amount: string;
  currency: string;
  message: string;
  status: string;
  expires_at: string;
  /** The car's time zone (IANA), when the API sends it; deadlines name it. */
  timezone?: string;
  /** The deadline worded by the server in the car's local time, zone named. */
  expires_text?: string;
  created_at: string;
  viewer_party: "buyer" | "seller" | null;
  can_respond: boolean;
  contacts: Contacts | null;
  buyer_name: string;
  /** What the seller asked for the car (not the offer). */
  asking_price?: string;
  /** Why a canceled offer was closed (the seller's reason when a deal fell through). */
  closed_reason?: string;
}
export const market = {
  search: (p: SearchParams) => apiGet<Paged<SaleListing>>(`/api/sale-listings/${qs(p)}`),
  get: (id: number | string) => apiGet<SaleListing | OwnerSaleListing>(`/api/sale-listings/${id}/`),
  mine: () => apiGet<OwnerSaleListing[]>("/api/sale-listings/mine/"),
  create: (body: Partial<OwnerSaleListing>) =>
    apiPost<OwnerSaleListing>("/api/sale-listings/", body),
  update: (id: number, body: Partial<OwnerSaleListing>) =>
    apiPatch<OwnerSaleListing>(`/api/sale-listings/${id}/`, body),
  action: (id: number, name: "publish" | "withdraw" | "reopen" | "mark_sold", reason?: string) =>
    apiPost<OwnerSaleListing>(
      `/api/sale-listings/${id}/${name}/`,
      name === "reopen" ? { reason } : undefined,
    ),
  addImage: (id: number, file: File) => {
    const fd = new FormData();
    fd.append("image", file);
    return apiPostFormData(`/api/sale-listings/${id}/add_image/`, fd);
  },
  removeImage: (id: number, imageId: number) =>
    apiPost(`/api/sale-listings/${id}/images/${imageId}/remove/`),
  reorderImages: (id: number, order: number[]) =>
    apiPost<{ id: number; url: string; position: number }[]>(
      `/api/sale-listings/${id}/images/reorder/`,
      { order },
    ),
  documents: (id: number) =>
    apiGet<{ id: number; kind: string; label: string; created_at: string }[]>(
      `/api/sale-listings/${id}/documents/`,
    ),
  addDocument: (id: number, fd: FormData) =>
    apiPostFormData(`/api/sale-listings/${id}/documents/`, fd),
  listingOffers: (id: number) => apiGet<Offer[]>(`/api/sale-listings/${id}/offers/`),
  makeOffer: (id: number, amount: string, message: string) =>
    apiPost<Offer>(`/api/sale-listings/${id}/offers/`, { amount, message }),
  myOffers: (as?: "buyer" | "seller") => apiGet<Paged<Offer>>(`/api/offers/${qs({ as })}`),
  respond: (id: number, name: "accept" | "decline" | "withdraw") =>
    apiPost<Offer>(`/api/offers/${id}/${name}/`),
  counter: (id: number, amount: string, message: string) =>
    apiPost<Offer>(`/api/offers/${id}/counter/`, { amount, message }),
};

/* ---------- Favorites, saved searches ---------- */
export interface Favorite {
  id: number;
  vehicle: number | null;
  sale_listing: number | null;
}
export interface SavedSearch {
  id: number;
  kind: "rent" | "buy";
  name: string;
  params: Record<string, string>;
  alerts_enabled: boolean;
  /** The saved trip dates are over, so no alerts are sent. */
  dates_passed?: boolean;
}
export const saved = {
  favorites: () => apiGet<Paged<Favorite>>("/api/favorites/"),
  addFavorite: (body: { vehicle?: number; sale_listing?: number }) =>
    apiPost<Favorite>("/api/favorites/", body),
  removeFavorite: (id: number) => apiDelete(`/api/favorites/${id}/`),
  searches: () => apiGet<Paged<SavedSearch>>("/api/saved-searches/"),
  addSearch: (body: Omit<SavedSearch, "id">) => apiPost<SavedSearch>("/api/saved-searches/", body),
  setSearchAlerts: (id: number, alerts_enabled: boolean) =>
    apiPatch<SavedSearch>(`/api/saved-searches/${id}/`, { alerts_enabled }),
  removeSearch: (id: number) => apiDelete(`/api/saved-searches/${id}/`),
};

/* ---------- Messages ---------- */
export interface Conversation {
  id: number;
  booking: number | null;
  sale_listing: number | null;
  subject: { type: "booking" | "sale_listing"; id: number; title: string };
  other_party: { id: number; first_name: string } | null;
  unread_count: number;
  last_message: string;
  last_message_at: string | null;
  blocked: boolean;
}
export interface Message {
  id: number;
  body: string;
  created_at: string;
  is_mine: boolean;
  sender_name: string;
}
export const inbox = {
  list: () => apiGet<Paged<Conversation>>("/api/conversations/"),
  get: (id: number | string) => apiGet<Conversation>(`/api/conversations/${id}/`),
  start: (body: { booking?: number; sale_listing?: number; body?: string }) =>
    apiPost<Conversation>("/api/conversations/", body),
  messages: (id: number | string) => apiGet<Message[]>(`/api/conversations/${id}/messages/`),
  send: (id: number | string, body: string) =>
    apiPost<Message>(`/api/conversations/${id}/messages/`, { body }),
  block: (id: number | string) => apiPost(`/api/conversations/${id}/block/`),
  unblock: (id: number | string) => apiPost(`/api/conversations/${id}/unblock/`),
  report: (body: { kind: string; object_id: number; reason: string; details?: string }) =>
    apiPost("/api/reports/", body),
};

/* ---------- Admin ---------- */
export interface FailedRefund {
  id: number;
  booking_id: number;
  amount: string;
  currency: string;
  reason: string;
  status: string;
  last_error: string;
  attempts: number;
  next_retry_at: string | null;
  stripe_refund_id: string;
  created_at: string;
}

export const admin = {
  verifications: (status = "pending") =>
    apiGet<Paged<OwnerVerification>>(`/api/kyc/${qs({ status })}`),
  licenses: (status = "pending") => apiGet<Paged<DriverLicence>>(`/api/licenses/${qs({ status })}`),
  policies: (status = "pending") =>
    apiGet<Paged<InsurancePolicy>>(`/api/policies/${qs({ scope: "all", status })}`),
  bookingInsurance: (status = "submitted") =>
    apiGet<Paged<InsuranceRecord & { booking: number }>>(
      `/api/booking-insurance/${qs({ status })}`,
    ),
  decide: (path: string, id: number, verb: string, reason?: string) =>
    apiPost(`/api/${path}/${id}/${verb}/`, { reason }),
  /** The server does the search, the pickup dates (`to` is exclusive) and the sort. */
  bookings: (
    status?: string,
    f: { q?: string; from?: string; to?: string; sort?: string; view?: string } = {},
  ) =>
    apiGet<Paged<Booking>>(
      `/api/bookings/${qs({ scope: "all", status, q: f.q?.trim(), from: f.from, to: f.to, sort: f.sort, view: f.view })}`,
    ),
  disputes: () =>
    apiGet<
      Paged<{
        id: number;
        booking_id: number;
        stripe_dispute_id: string;
        status: string;
        amount: string;
        currency: string;
        reason: string;
        created_at: string;
        owner_payout_sent: boolean;
        owner_reversal_amount: string | null;
        owner_reversed_at: string | null;
      }>
    >("/api/disputes/"),
  /** Failed refunds block the owner's payout until an admin resolves them. */
  failedRefunds: () => apiGet<Paged<FailedRefund>>(`/api/refunds/${qs({ status: "failed" })}`),
  unresolvedRefundCount: () => apiGet<{ count: number }>("/api/refunds/unresolved_count/"),
  retryRefund: (id: number, note: string) => apiPost(`/api/refunds/${id}/retry/`, { note }),
  linkRefund: (id: number, stripeRefundId: string, note: string) =>
    apiPost(`/api/refunds/${id}/link/`, { stripe_refund_id: stripeRefundId, note }),
  /** Lost dispute: reverse the owner's transfer (admin action, audited; never automatic). */
  reverseOwnerTransfer: (id: number, note: string) =>
    apiPost(`/api/disputes/${id}/reverse-owner-transfer/`, { note }),
  refunds: () =>
    apiGet<
      Paged<{
        id: number;
        booking_id: number;
        amount: string;
        currency: string;
        status: string;
        reason: string;
        created_at: string;
      }>
    >("/api/refunds/"),
  claims: (status = "open") => apiGet<Paged<DamageClaim>>(`/api/damage-claims/${qs({ status })}`),
  claim: (id: number | string) => apiGet<DamageClaim>(`/api/damage-claims/${id}/`),
  claimPreview: (id: number, outcome: ClaimOutcome, amount?: string) =>
    apiGet<ClaimPreview>(`/api/damage-claims/${id}/preview/${qs({ outcome, amount })}`),
  decideClaim: (id: number, outcome: ClaimOutcome, amount: string | undefined, reason: string) =>
    apiPost<DamageClaim>(`/api/damage-claims/${id}/decide/`, {
      outcome,
      ...(outcome === "part" ? { amount } : {}),
      reason,
    }),
  reports: (status = "open") =>
    apiGet<
      Paged<{
        id: number;
        kind: string;
        object_id: number;
        reason: string;
        details: string;
        status: string;
        created_at: string;
      }>
    >(`/api/reports/${qs({ status })}`),
  resolveReport: (id: number, status: "resolved" | "dismissed", note: string) =>
    apiPost(`/api/reports/${id}/resolve/`, { status, note }),
};

/* ---------- Account: passwords, email, deletion, data, notifications ---------- */
export interface DeletionBlocker {
  code: string;
  message: string;
}
export interface DeletionCheck {
  can_delete: boolean;
  blockers: DeletionBlocker[];
}
export interface NotificationSettings {
  push_booking_requests: boolean;
  push_booking_updates: boolean;
  push_messages: boolean;
  push_offers: boolean;
  push_trip_reminders: boolean;
}
export const account = {
  forgotPassword: (email: string) =>
    apiPost<{ detail: string }>("/api/auth/password/forgot/", { email }),
  resetPassword: (uid: string, token: string, new_password: string) =>
    apiPost<{ detail: string }>("/api/auth/password/reset/", { uid, token, new_password }),
  changePassword: (current_password: string, new_password: string) =>
    apiPost<{ detail: string }>("/api/auth/password/change/", { current_password, new_password }),
  verifyEmail: (token: string) =>
    apiPost<{ detail: string; email_verified: boolean }>("/api/auth/email/verify/", { token }),
  resendVerification: () =>
    apiPost<{ detail: string; already_verified?: boolean }>("/api/auth/email/resend/", {}),
  deletionCheck: () => apiGet<DeletionCheck>("/api/account/deletion-check/"),
  deleteAccount: (password: string, confirm: string) =>
    apiPost<{ detail: string }>("/api/account/delete/", { password, confirm }),
  notificationSettings: () => apiGet<NotificationSettings>("/api/account/notification-settings/"),
  updateNotificationSettings: (body: Partial<NotificationSettings>) =>
    apiPatch<NotificationSettings>("/api/account/notification-settings/", body),
};

/**
 * A link to a private file (it needs the session cookie). It goes through our own signed-in page
 * /dashboard/file, which renews an ended access cookie first and then hands over to the API, so a
 * link opened after a few quiet minutes, or from an email, shows the file and not an error.
 */
export function privateFileUrl(path: string): string {
  return `/dashboard/file?path=${encodeURIComponent(path)}`;
}

/** Open a private file (it needs the session cookie or the trip link, so it cannot be a plain link). */
export async function openPrivateFile(path: string): Promise<void> {
  const { blob } = await apiGetBlob(path);
  window.open(URL.createObjectURL(blob), "_blank", "noopener");
}

export function errorMessage(
  err: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  const e = err as { message?: string; details?: unknown } | null;
  const details = e?.details as Record<string, unknown> | unknown[] | null | undefined;
  if (Array.isArray(details) && typeof details[0] === "string") return details[0];
  if (details && typeof details === "object") {
    const d = details as Record<string, unknown>;
    if (typeof d.detail === "string") return d.detail;
    for (const value of Object.values(d)) {
      if (Array.isArray(value) && typeof value[0] === "string") return value[0];
      if (typeof value === "string") return value;
    }
  }
  return e?.message && e.message !== "Request failed." ? e.message : fallback;
}

/* ---------- Checkout without an account, guest trips ---------- */
export interface CheckoutInfo {
  vehicle: {
    id: number;
    name: string;
    image: string | null;
    city: string;
    instant_book: boolean;
    drive_mode: DriveMode;
    min_renter_age: number;
  };
  start_at: string;
  end_at: string;
  pickup_text: string;
  return_text: string;
  timezone_label: string;
  quote: Quote;
  available: boolean;
  problems: string[];
  /** True when the reason is that the car is already booked then (newer servers send it). */
  taken?: boolean;
  needs: { license: boolean; insurance: boolean; phone: boolean; name: boolean };
  have: { license_status: string | null; phone: boolean; name: boolean };
  hold_text: string;
  approval_text: string;
  qa_tools: boolean;
  /** Free windows of the same length, nearest before and after, when the chosen time is taken. */
  nearest?: NearestWindow[];
  /** Other cars free for exactly these dates and times, nearest first. */
  alternatives?: Alternative[];
  /** The signed-in person's own unpaid booking for exactly this car and time (the same booking is reused). */
  own_booking?: { id: number; expires_at: string } | null;
}
export interface NearestWindow {
  start_date: string;
  start_time: string;
  end_date: string;
  end_time: string;
  text: string;
  when: "before" | "after";
}
export type Alternative = Vehicle & { total?: string };
export const checkout = {
  get: (p: {
    vehicle: number | string;
    start_date?: string;
    end_date?: string;
    start_at?: string;
    end_at?: string;
    package?: string;
    start_time?: string;
    end_time?: string;
  }) => apiGet<CheckoutInfo>(`/api/checkout/${qs(p)}`),
};

export interface GuestBookingResult {
  booking: Booking;
  trip_token: string;
  /** QA only ("/trip/<token>"): QA sends no emails. */
  trip_link?: string;
  payment_window_minutes: number;
}
export interface GuestTrip {
  booking: Booking;
  payment: Payment | null;
  license_status: string | null;
  insurance_status: string | null;
  conversation_id: number | null;
  can_cancel: boolean;
  can_add_password: boolean;
  /** False for the link checkout got back: keeping trips then emails a link instead of asking a password. */
  link_proven?: boolean;
  qa_tools?: boolean;
  email_hint?: string;
}
export type KeepAnswer =
  | { status: "email_sent" }
  | { status: "account_created"; access?: string; refresh?: string };

export const guest = {
  book: (fd: FormData) => apiPostFormData<GuestBookingResult>("/api/guest/bookings/", fd),
  trip: () => apiGet<GuestTrip>("/api/guest/trip/"),
  replace: () =>
    apiPost<{ trip_token: string; trip_link?: string }>("/api/guest/trip/replace/", {}),
  lost: (email: string) => apiPost<{ detail?: string }>("/api/guest/trip/lost/", { email }),
  keep: (password: string) => apiPost<KeepAnswer>("/api/guest/trip/keep/", { password }),
  /** Logged in, from an emailed link: moves the trip into the account. The link goes in X-Trip-Token and the normal login is used (no Trip header). */
  claim: async (token: string) => {
    const before = currentTripToken();
    setTripToken(null);
    try {
      return await apiPost<{ status: string; booking_id?: number }>(
        "/api/guest/trip/claim/",
        {},
        { headers: { "X-Trip-Token": token } },
      );
    } finally {
      setTripToken(before);
    }
  },
};
