import type { Booking } from "@/lib/vrc";
import { cn } from "@/lib/utils";

export const STAGES = [
  "Requested",
  "Accepted",
  "Payment",
  "Pickup",
  "On trip",
  "Returned",
  "Closed",
] as const;

const ENDED: Record<string, string> = {
  declined: "Declined by the owner",
  cancelled: "Canceled",
  expired: "Expired",
};

/**
 * Where a trip is, as a number of finished stages: 0 = none yet. The stage after the last finished
 * one is the one in progress. Closed is finished once the 48 hour damage claim window has passed.
 */
export function stagesDone(b: Booking, now = Date.now()): number {
  switch (b.status) {
    case "requested":
      return 0;
    case "held":
      return b.owner_approved_at ? 2 : 1; // card held, waiting for approval
    case "awaiting_payment":
    case "created":
      return 2;
    case "confirmed":
      return 3;
    case "in_progress":
      return 4;
    case "completed": {
      const done = b.completed_at ? new Date(b.completed_at).getTime() : now;
      return now - done > 48 * 3600 * 1000 ? 7 : 6;
    }
    default: {
      // declined, canceled, expired: show how far it got before it stopped.
      if (b.confirmed_at) return 3;
      if (b.accepted_at) return 2;
      return 1;
    }
  }
}

/**
 * An owner-approval car asks for the card first and the owner says yes after, so before the card
 * "Accepted" is not done: no owner has accepted yet. Instant-book cars are accepted in advance.
 */
function acceptedStillToCome(b: Booking): boolean {
  return (
    (b.status === "awaiting_payment" || b.status === "created") &&
    !b.instant_book &&
    !b.accepted_at &&
    !b.owner_approved_at
  );
}

/** An instant booking is not approved by an owner, so it has no Requested and Accepted steps. */
function isInstant(b: Booking): boolean {
  return b.instant_book || b.approved_by === "instant";
}

/** A confirmed trip whose pickup check has not opened: Pickup is what comes next, not what is happening now. */
export function nextNotNow(b: Booking): boolean {
  return b.status === "confirmed" && !b.trip_steps?.pickup?.open;
}

export function TripStages({ booking }: { booking: Booking }): JSX.Element {
  const ended = ENDED[booking.status];
  const skip = isInstant(booking) ? 2 : 0;
  const stages = STAGES.slice(skip);
  const done = Math.max(0, stagesDone(booking) - skip);
  const skipAccepted = !skip && !ended && acceptedStillToCome(booking);
  const nowIndex = Math.min(done, stages.length - 1);
  const current = ended ? null : stages[nowIndex];
  const upcoming = nextNotNow(booking);
  return (
    <div data-testid="trip-stages">
      <ol
        className={cn("grid gap-2", stages.length === 7 ? "grid-cols-7" : "grid-cols-5")}
        aria-label="Trip stages"
      >
        {stages.map((label, i) => {
          const finished = i < done && !(skipAccepted && i === 1);
          const now = !ended && i === done;
          return (
            <li key={label} aria-current={now ? "step" : undefined} className="min-w-0">
              <span
                className={cn(
                  "block h-1.5",
                  ended && finished ? "bg-text/40" : finished || now ? "bg-primary" : "bg-text/10",
                )}
              />
              <span
                className={cn(
                  "mt-2 hidden truncate text-sm sm:block",
                  now ? "text-text font-bold" : "text-textMuted font-medium",
                )}
              >
                {label}
                <span className="sr-only">{finished ? ", done" : now ? ", now" : ", not yet"}</span>
              </span>
            </li>
          );
        })}
      </ol>
      <p className="mt-2 text-sm" data-testid="trip-stage-now">
        {ended ? (
          <span className="text-danger font-semibold">{ended}</span>
        ) : current && done < stages.length ? (
          <>
            <span className="text-textMuted">{upcoming ? "Next: " : "Now: "}</span>
            <span className="font-semibold">
              {current === "Accepted" || booking.status === "requested"
                ? booking.viewer_role === "owner"
                  ? "Waiting for your answer"
                  : "Waiting for owner"
                : current}
            </span>
          </>
        ) : (
          <span className="font-semibold">Closed</span>
        )}
      </p>
    </div>
  );
}
