import type { Availability, PickupHours, TimeRange } from "@/lib/vrc";

/** The owner's hours when the car does not say (9 AM to 6 PM). */
export const DEFAULT_HOURS: PickupHours = { start: "09:00", end: "18:00" };
export const STEP_MINUTES = 15;

export const DAY_RULE = "Each started 24 hours counts as one day.";

const valid = /^([01]\d|2[0-3]):[0-5]\d$/;
export const isTime = (v: string | null | undefined): v is string => !!v && valid.test(v);

const minutes = (t: string): number => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const clock = (m: number): string =>
  `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

/** "14:30" to "2:30 PM". */
export function timeLabel(t: string): string {
  if (!isTime(t)) return t;
  const h = Number(t.slice(0, 2));
  return `${h % 12 === 0 ? 12 : h % 12}:${t.slice(3, 5)} ${h < 12 ? "AM" : "PM"}`;
}

/** Every 15 minutes from the opening to the closing time, both included. */
export function hourSlots(hours: PickupHours = DEFAULT_HOURS): string[] {
  const out: string[] = [];
  const a = minutes(isTime(hours.start) ? hours.start : DEFAULT_HOURS.start);
  const b = minutes(isTime(hours.end) ? hours.end : DEFAULT_HOURS.end);
  for (let m = a; m <= b; m += STEP_MINUTES) out.push(clock(m));
  return out;
}

/** "2027-06-03T08:00:00-05:00" to its wall-clock part in the car's own zone: "2027-06-03T08:00". */
const local = (iso: string): string => iso.slice(0, 16);
const at = (date: string, time: string): string => `${date}T${time}`;

/** True when nothing busy touches the stretch between the two moments (local date and time). */
export function stretchFree(
  busy: TimeRange[],
  startDate: string,
  startTime: string,
  endDate: string,
  endTime: string,
): boolean {
  const a = at(startDate, startTime);
  const b = at(endDate, endTime);
  return !busy.some((r) => local(r.start) < b && local(r.end) > a);
}

/** Pickup times on a day that fall inside a busy stretch can't be chosen. */
export function freeStartSlots(slots: string[], date: string, busy: TimeRange[]): string[] {
  if (!date) return slots;
  return slots.filter(
    (t) => !busy.some((r) => local(r.start) <= at(date, t) && at(date, t) < local(r.end)),
  );
}

/** Return times that are after the pickup and leave no busy stretch in between. */
export function freeEndSlots(
  slots: string[],
  startDate: string,
  startTime: string,
  endDate: string,
  busy: TimeRange[],
): string[] {
  if (!endDate) return slots;
  return slots.filter(
    (t) =>
      (!startDate || at(endDate, t) > at(startDate, startTime)) &&
      (!startDate || stretchFree(busy, startDate, startTime, endDate, t)),
  );
}

/** Taken days cannot be picked; days with some free hours can. */
export const dayTaken = (a: Availability | null, iso: string): boolean =>
  a?.days?.[iso] === "taken";

/** Today's date in the browser as YYYY-MM-DD. */
export function todayIso(): string {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}`;
}

/** Add months to a date and give back YYYY-MM-DD (for the availability range). */
export function addDaysIso(iso: string, days: number): string {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Today's date and clock in a time zone (the car's own), "2027-06-03" and "14:07". Falls back to this device. */
export function nowIn(
  timeZone?: string | null,
  at: Date = new Date(),
): { date: string; time: string } {
  let parts: Intl.DateTimeFormatPart[];
  try {
    parts = new Intl.DateTimeFormat("en-US", {
      timeZone: timeZone || undefined,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(at);
  } catch {
    parts = new Intl.DateTimeFormat("en-US", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(at);
  }
  const get = (t: string): string => parts.find((p) => p.type === t)?.value ?? "00";
  const hour = get("hour") === "24" ? "00" : get("hour");
  return { date: `${get("year")}-${get("month")}-${get("day")}`, time: `${hour}:${get("minute")}` };
}

/**
 * Times that have not passed yet on that day: none for an earlier day, only later ones for today (in the car's
 * zone), all of them for a later day or when no day is chosen.
 */
export function notPast(
  slots: string[],
  date: string,
  now: { date: string; time: string },
): string[] {
  if (!date || date > now.date) return slots;
  if (date < now.date) return [];
  return slots.filter((t) => t > now.time);
}
