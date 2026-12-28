import { Notice } from "@/components/common/States";
import { awaitingList, localDate } from "@/lib/format";
import type { Booking } from "@/lib/vrc";

/** A held booking in plain words: what it waits for, and the deadline. The card is not charged yet. */
export function HeldNotice({ booking }: { booking: Booking }): JSX.Element {
  const waits = awaitingList(booking.awaiting);
  return (
    <Notice tone="warning">
      <div data-testid="held-notice" className="space-y-1">
        <p className="font-semibold">Card held, waiting for approval{waits ? `: ${waits}` : ""}</p>
        <p>
          {booking.expires_at
            ? `We hear back by ${localDate(booking.expires_at, booking.timezone, true)}. `
            : ""}
          You are charged only when your booking is approved. If it is refused or not answered in
          time, the hold is released.
        </p>
      </div>
    </Notice>
  );
}
