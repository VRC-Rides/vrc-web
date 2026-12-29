import type { Booking } from "@/lib/vrc";

type Pickup = NonNullable<Booking["pickup"]>;

/** The pickup address line, from the new `address` or from the older separate parts. */
export function pickupAddress(p: Pickup): string {
  if (p.address) return p.address;
  return [p.address_line, p.city, [p.state, p.postal_code].filter(Boolean).join(" ")]
    .filter(Boolean)
    .join(", ");
}

/**
 * Where to pick the car up: address, a map link, the owner's notes and the owner's contact.
 * One piece for the guest trip page and the signed-in booking page. Shows nothing when the
 * server sent no pickup (it sends it only while the booking is confirmed or under way).
 */
export function PickupDetails({
  pickup,
  empty,
  showOwner = true,
  showOwnerName = true,
}: {
  pickup: Booking["pickup"];
  /** False when the viewer is the owner. */
  showOwner?: boolean;
  /** False when the name is already shown above (the owner's name appears once). */
  showOwnerName?: boolean;
  /** What to say when the owner has not given an address yet. */
  empty?: string;
}): JSX.Element | null {
  if (!pickup) return null;
  const address = pickupAddress(pickup);
  const notes = pickup.notes ?? pickup.instructions;
  // City and state alone are not a pickup address: without the street, say it is still missing.
  const hasStreet = pickup.address_line === undefined ? !!address : !!pickup.address_line;
  return (
    <div className="space-y-1" data-testid="pickup-details">
      {hasStreet ? (
        <p data-testid="pickup-address">{address}</p>
      ) : empty ? (
        <p className="text-textMuted">{empty}</p>
      ) : address ? (
        <p data-testid="pickup-address">{address}</p>
      ) : null}
      {pickup.map_url ? (
        <p>
          <a className="link" href={pickup.map_url} target="_blank" rel="noopener noreferrer">
            Open in maps
          </a>
        </p>
      ) : null}
      {notes ? <p data-testid="pickup-notes">{notes}</p> : null}
      {showOwner && (pickup.owner_name || pickup.owner_phone) ? (
        <p data-testid="pickup-owner">
          {showOwnerName ? `Owner: ${pickup.owner_name}` : pickup.owner_phone ? "Phone: " : ""}
          {pickup.owner_phone ? (
            <>
              {showOwnerName && pickup.owner_name ? ", " : ""}
              <a className="link" href={`tel:${pickup.owner_phone.replace(/[^\d+]/g, "")}`}>
                {pickup.owner_phone}
              </a>
            </>
          ) : null}
        </p>
      ) : null}
    </div>
  );
}

/** A canceled, declined or expired booking holds no deposit, so no deposit line is listed for it. */
export function noDepositHeld(booking: Booking): boolean {
  return ["cancelled", "declined", "expired"].includes(booking.status);
}

/** True while the deposit is still to be held or is held: not once it was charged, released or never taken. */
export function depositStillHeld(booking: Booking): boolean {
  if (noDepositHeld(booking)) return false;
  return !booking.deposit_state || ["will_hold", "held"].includes(booking.deposit_state);
}

/** One sentence about the deposit, from the server. Nothing when the server sent none. */
export function DepositNote({ booking }: { booking: Booking }): JSX.Element | null {
  if (noDepositHeld(booking)) return <p className="text-textMuted">No deposit is held.</p>;
  if (!booking.deposit_text) return null;
  return (
    <p className="text-textMuted" data-testid="deposit-text">
      {booking.deposit_text}
    </p>
  );
}

/** The line shown once a booking is confirmed. "The owner approved" only when an owner did. */
export function confirmedText(b: Booking, when: string): string {
  const who =
    b.approved_by === "owner"
      ? "The owner approved and your card was charged."
      : "Your card was charged.";
  return `You are booked. ${who} Pickup is ${when}.`;
}
