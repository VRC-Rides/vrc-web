/**
 * What the checkout remembers for this tab only (sessionStorage): the person's name, email, phone and
 * message, and the booking once it exists, so Back from the card does not make a second booking.
 * Never the driver's license (number, dates, photos) and never insurance papers.
 */
const DETAILS = "vrc.checkout.details";
const CREATED = "vrc.checkout.created";

export type Details = Partial<
  Record<"first_name" | "last_name" | "email" | "phone" | "message" | "accept", string>
>;
export const DETAIL_FIELDS = ["first_name", "last_name", "email", "phone", "message"] as const;

function read<T>(key: string): T | null {
  try {
    const raw = window.sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}
function write(key: string, value: unknown): void {
  try {
    window.sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage can be off in private windows; the form still works */
  }
}

export const savedDetails = (): Details => read<Details>(DETAILS) ?? {};
export function saveDetails(part: Details): void {
  write(DETAILS, { ...savedDetails(), ...part });
}

export interface CreatedBooking {
  key: string;
  bookingId: number;
  /** Guests: the trip page address. */
  tripPath?: string;
  /** How many steps the person went through, so the card page can say "Step 5 of 5". */
  total: number;
}
export const createdBooking = (): CreatedBooking | null => read<CreatedBooking>(CREATED);
export const rememberCreated = (c: CreatedBooking): void => write(CREATED, c);
export function forgetCreated(): void {
  try {
    window.sessionStorage.removeItem(CREATED);
  } catch {
    /* nothing to do */
  }
}
