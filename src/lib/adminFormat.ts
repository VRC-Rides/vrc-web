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

/** The plain words for what the history records ("person.suspend" becomes "Suspended a person"). */
const ACTIONS: Record<string, string> = {
  "person.suspend": "Suspended a person",
  "person.restore": "Restored a person",
  "car.hide": "Hid a car",
  "car.restore": "Restored a car",
  "sale_listing.hide": "Hid a sale listing",
  "sale_listing.restore": "Restored a sale listing",
  "booking.cancel": "Canceled a booking",
  "booking.keep_after_suspension": "Kept a trip of a suspended person",
  "payout.release": "Released a payout",
  "admin.grant": "Added an admin",
  "admin.revoke": "Removed an admin",
};
export function actionText(action: string): string {
  return ACTIONS[action] ?? action.replaceAll(".", ": ").replaceAll("_", " ");
}
