/**
 * What the checkout remembers for this tab only (sessionStorage): the person's name, email, phone and
 * message, and the booking once it exists, so Back from the card does not make a second booking.
 * Never the driver's license (number, dates, photos) and never insurance papers.
 */
const DETAILS = "vrc.checkout.details";
const CREATED = "vrc.checkout.created";

export type Details = Partial<
  Record<"first_name" | "last_name" | "email" | "phone" | "accept", string>
>;
// The message is not here: it belongs to one car (see savedMessage), never carried to another.
export const DETAIL_FIELDS = ["first_name", "last_name", "email", "phone"] as const;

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

const MESSAGE = "vrc.checkout.message";

/** The note to the owner typed for this car; another car starts with an empty note. */
export function savedMessage(vehicleId: number): string {
  const m = read<{ vehicle: number; text: string }>(MESSAGE);
  return m && m.vehicle === vehicleId ? m.text : "";
}
export function saveMessage(vehicleId: number, text: string): void {
  write(MESSAGE, { vehicle: vehicleId, text });
}
export function forgetMessage(): void {
  try {
    window.sessionStorage.removeItem(MESSAGE);
  } catch {
    /* nothing to do */
  }
}

export interface CreatedBooking {
  key: string;
  bookingId: number;
  /** Guests: the trip page address. */
  tripPath?: string;
  /** How many steps the person went through, so the card page can say "Step 5 of 5". */
  total: number;
  /** The last checkout step (message and terms), where Back from the card returns. */
  checkoutPath?: string;
}

/** A guest's trip token, read from the trip page address saved with the booking. */
export function tokenOf(c: CreatedBooking): string | null {
  const m = c.tripPath?.match(/^\/trip\/([^/?#]+)/);
  return m ? m[1] : null;
}

/** Said when the person comes back after the time to pay ran out. */
export const TIME_RAN_OUT =
  "Your time to pay ran out, so these dates were released. Check them and continue.";
export const createdBooking = (): CreatedBooking | null => read<CreatedBooking>(CREATED);
export const rememberCreated = (c: CreatedBooking): void => write(CREATED, c);
export function forgetCreated(): void {
  try {
    window.sessionStorage.removeItem(CREATED);
  } catch {
    /* nothing to do */
  }
}
