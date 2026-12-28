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
  const text = new Intl.DateTimeFormat("en-US", {
    timeZone: timeZone || undefined,
    month: "short",
    day: "numeric",
    year: "numeric",
    ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
  }).format(new Date(iso));
  return withTime && timeZone ? `${text}, ${zoneName(timeZone)}` : text;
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

/** "Mountain time" for a booking, never an IANA name. */
export function bookingZoneLabel(b: { timezone_label?: string; timezone: string }): string {
  return b.timezone_label || zoneName(b.timezone);
}
