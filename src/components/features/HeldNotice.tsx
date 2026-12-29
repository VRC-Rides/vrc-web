import { Notice } from "@/components/common/States";
import { awaitingList, localDate } from "@/lib/format";
import type { Booking } from "@/lib/vrc";

/** When a held card is charged: only the owner's yes is "approval"; instant-book cars wait only for checks. */
export function chargeWhen(booking: Booking): string {
  return booking.awaiting?.includes("owner")
    ? "You are charged only when the owner approves."
    : "You are charged as soon as these checks are done. No owner approval is needed.";
}

/** A held booking in plain words: what it waits for, and the deadline. The card is not charged yet. */
export function HeldNotice({ booking }: { booking: Booking }): JSX.Element {
  const waits = awaitingList(booking.awaiting);
  return (
    <Notice tone="warning">
      <div data-testid="held-notice" className="space-y-1">
        <p className="font-semibold">Card held. Waiting for: {waits || "the last checks"}</p>
        <p>
          {booking.expires_text || booking.expires_at
            ? `We hear back by ${booking.expires_text || localDate(booking.expires_at, booking.timezone, true)}. `
            : ""}
          {chargeWhen(booking)} If it is refused or not answered in time, the hold is released.
        </p>
      </div>
    </Notice>
  );
}
