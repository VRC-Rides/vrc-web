import { setTripToken } from "@/lib/api";

/**
 * A guest's private trip link lives in sessionStorage (this tab only, gone when it closes), never in
 * localStorage and never in a URL other than /trip/<token>.
 */
const TOKEN_KEY = "vrc:trip-token";
const LINK_KEY = "vrc:trip-link";

function store(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

/**
 * Remember the token (and, on QA, the on-screen link) for the trip page. Calls only carry it while the
 * trip page is open (adoptTrip); it is cleared when that page goes away.
 */
export function rememberTrip(token: string, link?: string | null): void {
  const s = store();
  s?.setItem(TOKEN_KEY, token);
  if (link) s?.setItem(LINK_KEY, link);
  else s?.removeItem(LINK_KEY);
}

export function savedTripToken(): string | null {
  return store()?.getItem(TOKEN_KEY) ?? null;
}

/** The QA-only private link, kept so the trip page can show it after booking. */
export function savedTripLink(): string | null {
  return store()?.getItem(LINK_KEY) ?? null;
}

export function forgetTrip(): void {
  store()?.removeItem(TOKEN_KEY);
  store()?.removeItem(LINK_KEY);
  setTripToken(null);
}

/** The note shown with the private link on QA. */
export const QA_TRIP_LINK_NOTE =
  "Test site: emails go to the test mailbox. This is the private link the guest would get by email.";

/** Use the token from the page's own address; the saved on-screen link stays only for the same trip. */
export function adoptTrip(token: string): void {
  const s = store();
  if (s && s.getItem(TOKEN_KEY) !== token) s.removeItem(LINK_KEY);
  s?.setItem(TOKEN_KEY, token);
  setTripToken(token);
}
