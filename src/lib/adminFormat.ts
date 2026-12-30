import { deadlineText } from "@/lib/format";

/** "3 days", "5 hours": how long ago something was. */
export function ageText(iso: string | null | undefined, now = Date.now()): string {
  if (!iso) return "";
  const ms = Math.max(0, now - new Date(iso).getTime());
  const minutes = Math.floor(ms / 60_000);
  if (minutes < 60) return `${Math.max(1, minutes)} ${minutes <= 1 ? "minute" : "minutes"}`;
  const hours = Math.floor(minutes / 60);
  if (hours < 48) return `${hours} ${hours === 1 ? "hour" : "hours"}`;
  const days = Math.floor(hours / 24);
  return `${days} days`;
}

/** "Dec 29, 2026, 3:05 PM PST": a time in the viewer's zone, with the zone named. */
/** A moment on a booking reads in the car's zone when it is given ("..., Mountain time"), else the viewer's, named. */
export function whenText(iso: string | null | undefined, timeZone?: string | null): string {
  if (!iso) return "";
  if (timeZone) return deadlineText(iso, timeZone);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(new Date(iso));
}
