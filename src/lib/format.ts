/** Money, date and status formatting. Currency always comes from the API (USD or CAD). */
import { zoneName } from "@/lib/zones";

export function money(amount: string | number | null | undefined, currency = "USD"): string {
  const value = Number(amount ?? 0);
  const formatted = new Intl.NumberFormat(currency === "CAD" ? "en-CA" : "en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: value % 1 === 0 ? 0 : 2,
  }).format(value);
  // Make CAD and USD unambiguous ("CA$" / "US$").
  return currency === "CAD" && !formatted.includes("CA") ? `CA${formatted}` : formatted;
}

/** Date in the car's own time zone (pickup/return are local to the car). A time reads "10:00 AM, Mountain time". */
export function localDate(
  iso: string | null | undefined,
  timeZone?: string,
  withTime = false,
): string {
  if (!iso) return "";
  // A calendar day ("2030-05-01": a birthday, an expiry) has no zone; read through UTC it would
  // show the day before for anyone west of Greenwich.
  const plainDay = /^\d{4}-\d{2}-\d{2}$/.test(iso);
  const text = new Intl.DateTimeFormat("en-US", {
    timeZone: plainDay ? "UTC" : timeZone || undefined,
    month: "short",
    day: "numeric",
    year: "numeric",
    // A time without the car's zone names the viewer's own zone ("3:05 PM PST"): a time is never shown zone-less.
    ...(withTime
      ? {
          hour: "numeric",
          minute: "2-digit",
          ...(timeZone ? {} : { timeZoneName: "short" as const }),
        }
      : {}),
  }).format(new Date(plainDay ? `${iso}T12:00:00Z` : iso));
  return withTime && timeZone ? `${text}, ${zoneName(timeZone)}` : text.replace(" at ", ", ");
}

/**
 * The one way every deadline reads: the car's local time with the zone named, "Dec 30, 2026, 9:13 AM, Pacific time".
 * Without a zone from the API the browser's own zone is named ("PST"), never left out.
 */
export function deadlineText(iso: string | null | undefined, timeZone?: string | null): string {
  if (!iso) return "";
  if (timeZone) return localDate(iso, timeZone, true);
  const text = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(new Date(iso));
  return text.replace(" at ", ", ");
}

/** "Jan 16 to Jan 17, 2027" from two calendar days (no time zone shifts a calendar day). */
export function dayRangeText(from: string, to: string): string {
  const fmt = (iso: string, opts: Intl.DateTimeFormatOptions): string =>
    new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...opts }).format(
      new Date(`${iso}T12:00:00Z`),
    );
  const short = { month: "short", day: "numeric" } as const;
  return `${fmt(from, short)} to ${fmt(to, short)}, ${fmt(to, { year: "numeric" })}`;
}

export function isoDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return isoDay(d);
}

export const BOOKING_STATUS: Record<
  string,
  { label: string; tone: "default" | "success" | "warning" | "danger" }
> = {
  requested: { label: "Waiting for owner", tone: "warning" },
  awaiting_payment: { label: "Awaiting payment", tone: "warning" },
  held: { label: "Card held", tone: "warning" },
  confirmed: { label: "Confirmed", tone: "success" },
  in_progress: { label: "On trip", tone: "success" },
  completed: { label: "Completed", tone: "default" },
  cancelled: { label: "Canceled", tone: "danger" },
  expired: { label: "Expired", tone: "danger" },
  declined: { label: "Declined", tone: "danger" },
  created: { label: "Awaiting payment", tone: "warning" },
  // listings and offers
  draft: { label: "Draft", tone: "default" },
  active: { label: "Active", tone: "success" },
  under_offer: { label: "Under offer", tone: "warning" },
  sold: { label: "Sold", tone: "default" },
  withdrawn: { label: "Withdrawn", tone: "danger" },
  pending: { label: "Pending", tone: "warning" },
  countered: { label: "Countered", tone: "default" },
  accepted: { label: "Accepted", tone: "success" },
  approved: { label: "Approved", tone: "success" },
  verified: { label: "Verified", tone: "success" },
  submitted: { label: "Submitted", tone: "warning" },
  rejected: { label: "Not approved", tone: "danger" },
  open: { label: "Open", tone: "warning" },
  resolved: { label: "Resolved", tone: "success" },
  dismissed: { label: "Dismissed", tone: "default" },
  // payments
  succeeded: { label: "Paid", tone: "success" },
  authorized: { label: "Card held", tone: "warning" },
  refunded: { label: "Refunded", tone: "default" },
  partially_refunded: { label: "Partly refunded", tone: "default" },
  failed: { label: "Failed", tone: "danger" },
  canceled: { label: "Canceled", tone: "default" },
};

export const POLICY_TEXT: Record<string, string> = {
  flexible: "Flexible: full refund until 24 hours before pickup, then 50%. No refund after pickup.",
  strict:
    "Strict: full refund until 7 days before pickup, 50% until 48 hours before, then no refund. No refund after pickup.",
};

/** The refund rule alone, without the policy name, for the booking box. */
export const POLICY_REFUND: Record<string, string> = {
  flexible: "Full refund until 24 hours before pickup, then 50%. No refund after pickup.",
  strict:
    "Full refund until 7 days before pickup, 50% until 48 hours before, then no refund. No refund after pickup.",
};

export function distanceLabel(unit: string): string {
  return unit === "km" ? "km" : "miles";
}

const REGION_NAMES: Record<string, string> = {
  AL: "Alabama",
  AK: "Alaska",
  AZ: "Arizona",
  AR: "Arkansas",
  CA: "California",
  CO: "Colorado",
  CT: "Connecticut",
  DE: "Delaware",
  DC: "Washington, DC",
  FL: "Florida",
  GA: "Georgia",
  HI: "Hawaii",
  ID: "Idaho",
  IL: "Illinois",
  IN: "Indiana",
  IA: "Iowa",
  KS: "Kansas",
  KY: "Kentucky",
  LA: "Louisiana",
  ME: "Maine",
  MD: "Maryland",
  MA: "Massachusetts",
  MI: "Michigan",
  MN: "Minnesota",
  MS: "Mississippi",
  MO: "Missouri",
  MT: "Montana",
  NE: "Nebraska",
  NV: "Nevada",
  NH: "New Hampshire",
  NJ: "New Jersey",
  NM: "New Mexico",
  NY: "New York",
  NC: "North Carolina",
  ND: "North Dakota",
  OH: "Ohio",
  OK: "Oklahoma",
  OR: "Oregon",
  PA: "Pennsylvania",
  RI: "Rhode Island",
  SC: "South Carolina",
  SD: "South Dakota",
  TN: "Tennessee",
  TX: "Texas",
  UT: "Utah",
  VT: "Vermont",
  VA: "Virginia",
  WA: "Washington",
  WV: "West Virginia",
  WI: "Wisconsin",
  WY: "Wyoming",
  AB: "Alberta",
  BC: "British Columbia",
  MB: "Manitoba",
  NB: "New Brunswick",
  NL: "Newfoundland and Labrador",
  NS: "Nova Scotia",
  NT: "Northwest Territories",
  NU: "Nunavut",
  ON: "Ontario",
  PE: "Prince Edward Island",
  QC: "Quebec",
  SK: "Saskatchewan",
  YT: "Yukon",
};

/** A sale listing is called by its own title ("1979 Mercury Cougar XR-7"); year, make and model only if it has none. */
export function carName(c: {
  year?: number | null;
  make?: string | null;
  model?: string | null;
  title?: string;
}): string {
  return c.title || [c.year, c.make, c.model].filter(Boolean).join(" ");
}

/** "Boise, Idaho": the city and the full state or province name. */
export function placeName(city?: string | null, region?: string | null): string {
  const name = region ? (REGION_NAMES[region.toUpperCase()] ?? region) : "";
  return [city, name].filter(Boolean).join(", ");
}

/** "1 seat", "4 seats"; empty when unknown. */
export function seatsLabel(seats: number | null | undefined): string {
  if (!seats) return "";
  return `${seats} ${seats === 1 ? "seat" : "seats"}`;
}

const AWAITING_WORDS: Record<string, string> = {
  owner: "owner",
  license: "license",
  insurance: "insurance",
};

/** "owner, license, insurance" for what a held booking waits for. */
export function awaitingList(awaiting: string[] | undefined | null): string {
  return (awaiting ?? []).map((a) => AWAITING_WORDS[a] ?? a).join(", ");
}

/** "Mar 8, 2026, 10:00 AM, Mountain time": the booking's own words when it has them. */
export function pickupText(b: {
  pickup_text?: string;
  start_at: string;
  timezone: string;
}): string {
  return b.pickup_text || localDate(b.start_at, b.timezone, true);
}

export function returnText(b: { return_text?: string; end_at: string; timezone: string }): string {
  return b.return_text || localDate(b.end_at, b.timezone, true);
}

/** "Mar 8, 2026, 10:00 AM to Mar 11, 2026, 10:00 AM, Mountain time": the time zone said once. */
export function bookingRangeText(b: {
  pickup_text?: string;
  return_text?: string;
  start_at: string;
  end_at: string;
  timezone: string;
  timezone_label?: string;
}): string {
  const zone = `, ${bookingZoneLabel(b)}`;
  const pickup = pickupText(b);
  const ret = returnText(b);
  const from = pickup.endsWith(zone) && ret.endsWith(zone) ? pickup.slice(0, -zone.length) : pickup;
  return `${from} to ${ret}`;
}

/** "Mountain time" for a booking, never an IANA name. */
export function bookingZoneLabel(b: { timezone_label?: string; timezone: string }): string {
  return b.timezone_label || zoneName(b.timezone);
}

/**
 * What a canceled booking says, in the cancellation email's words: who canceled and, for the
 * renter, what comes back.
 */
export function canceledText(b: {
  cancelled_by: string;
  viewer_role?: string | null;
  refund_amount?: string | null;
  currency: string;
}): string {
  const viewer = b.viewer_role ?? "renter";
  const by = b.cancelled_by;
  const who =
    by === viewer
      ? "You canceled this trip."
      : by === "owner"
        ? "The owner canceled this trip."
        : by === "renter"
          ? "The renter canceled this trip."
          : "This trip was canceled.";
  if (viewer !== "renter" || b.refund_amount == null) return who;
  return Number(b.refund_amount) > 0
    ? `${who} Refund: ${money(b.refund_amount, b.currency)} to your original payment method. It may take a few business days to appear on your statement.`
    : `${who} No refund applies under the cancellation policy for this booking.`;
}

/** The calendar day (YYYY-MM-DD) of a moment in the car's own time zone. */
export function localDay(iso: string, timeZone?: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: timeZone || undefined,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}

/** Today's date where the person is, as YYYY-MM-DD (never the UTC date). */
export function todayLocal(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

/**
 * A distance written in the one unit of the car's own country (US miles, Canada km), so a car page never mixes
 * both. A value stored in the other unit is converted.
 */
export function carDistance(
  car: { country?: string | null; distance_unit?: string | null },
  value: number,
): string {
  const unit = car.country === "CA" ? "km" : "mi";
  const stored = car.distance_unit === "km" ? "km" : "mi";
  const n = stored === unit ? value : stored === "mi" ? value * 1.609344 : value / 1.609344;
  return `${Math.round(n).toLocaleString("en-US")} ${unit}`;
}

/** Text from the server that may or may not already end in a full stop, ended with exactly one. */
export function sentence(text: string | null | undefined): string {
  const t = (text ?? "").trim().replace(/[.\s]+$/, "");
  return t ? `${t}.` : "";
}

/** Offers waiting for an answer first (soonest deadline first), then the closed ones, newest first. */
export function offersWaitingFirst<
  T extends { status: string; expires_at: string; created_at: string },
>(offers: readonly T[]): T[] {
  return [...offers].sort((a, b) => {
    const wa = a.status === "pending" || a.status === "countered";
    const wb = b.status === "pending" || b.status === "countered";
    if (wa !== wb) return wa ? -1 : 1;
    return wa ? a.expires_at.localeCompare(b.expires_at) : b.created_at.localeCompare(a.created_at);
  });
}

/**
 * "12 miles from you" or "19 km from you" in the one unit of the car's own country, worked out from the
 * straight-line kilometres the API sends. The API words it for the visitor's country, which would mix units
 * on a car page (km beside the car's miles).
 */
export function distanceFromYou(car: {
  country?: string | null;
  distance_km?: number | null;
  distance_text?: string | null;
}): string | null {
  if (car.distance_km == null) return car.distance_text ?? null;
  const km = Number(car.distance_km);
  if (!Number.isFinite(km)) return car.distance_text ?? null;
  const suffix = /\bfrom this car\b/i.test(car.distance_text ?? "") ? "from this car" : "from you";
  if (car.country === "CA")
    return `${Math.max(1, Math.round(km)).toLocaleString("en-US")} km ${suffix}`;
  const n = Math.max(1, Math.round(km * 0.621371));
  return `${n.toLocaleString("en-US")} ${n === 1 ? "mile" : "miles"} ${suffix}`;
}
