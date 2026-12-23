/** Money, date and status formatting. Currency always comes from the API (USD or CAD). */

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

/** Date in the car's own time zone (pickup/return are local to the car). */
export function localDate(
  iso: string | null | undefined,
  timeZone?: string,
  withTime = false,
): string {
  if (!iso) return "";
  return new Intl.DateTimeFormat("en-US", {
    timeZone: timeZone || undefined,
    month: "short",
    day: "numeric",
    year: "numeric",
    ...(withTime ? { hour: "numeric", minute: "2-digit", timeZoneName: "short" } : {}),
  }).format(new Date(iso));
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
  confirmed: { label: "Confirmed", tone: "success" },
  in_progress: { label: "On trip", tone: "success" },
  completed: { label: "Completed", tone: "default" },
  cancelled: { label: "Cancelled", tone: "danger" },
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
  refunded: { label: "Refunded", tone: "default" },
  partially_refunded: { label: "Partly refunded", tone: "default" },
  failed: { label: "Failed", tone: "danger" },
  canceled: { label: "Cancelled", tone: "default" },
};

export const ERA_LABEL: Record<string, string> = {
  vintage: "Vintage (before 1946)",
  classic: "Classic (1946–1979)",
  retro: "Retro (1980–2000)",
  modern: "Modern",
};

export const POLICY_TEXT: Record<string, string> = {
  flexible: "Flexible: full refund until 24 hours before pickup, then 50%. No refund after pickup.",
  strict:
    "Strict: full refund until 7 days before pickup, 50% until 48 hours before, then no refund. No refund after pickup.",
};

export function distanceLabel(unit: string): string {
  return unit === "km" ? "km" : "miles";
}
