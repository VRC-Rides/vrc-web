/* eslint-disable @next/next/no-img-element -- photos come from the API's media host */
import Link from "next/link";

import { StatusBadge } from "@/components/common/States";
import { Card } from "@/components/ui/Card";
import { bookingHref } from "@/lib/constants";
import { localDate, money } from "@/lib/format";
import type { Booking } from "@/lib/vrc";

function deadlineLabel(b: Booking, side: "renter" | "owner"): string {
  const answering = b.status === "requested" || b.status === "held";
  if (side === "owner") return answering ? "Your answer is due by" : "Renter pays by";
  return answering ? "Waiting for owner, until" : "Pay by";
}

export function BookingList({
  items,
  side,
}: {
  items: Booking[];
  side: "renter" | "owner";
}): JSX.Element {
  return (
    <ul className="space-y-fl-s">
      {items.map((b) => (
        <li key={b.id}>
          <Link href={bookingHref(b.id)} className="block">
            <Card className="hover:border-text/40 flex items-center gap-4 transition-colors">
              {b.vehicle_image ? (
                <img
                  src={b.vehicle_image}
                  alt=""
                  className="hidden aspect-[4/3] w-28 rounded-md object-cover sm:block"
                />
              ) : null}
              <div className="min-w-0 flex-1">
                <p className="t-card break-words">{b.vehicle_name}</p>
                <p className="text-textMuted text-sm">
                  {localDate(b.start_at, b.timezone)} to {localDate(b.end_at, b.timezone)}
                  {side === "owner" ? `, ${b.renter_name}` : `, ${b.city}`}
                </p>
                {b.outcome_text ? (
                  <p className="text-textMuted mt-1 text-sm" data-testid="card-outcome">
                    {b.outcome_text}
                  </p>
                ) : b.expires_text &&
                  ["requested", "held", "awaiting_payment"].includes(b.status) ? (
                  <p className="text-textMuted mt-1 text-sm" data-testid="card-deadline">
                    {deadlineLabel(b, side)} {b.expires_text}
                  </p>
                ) : null}
                {b.deposit_state === "failed" && b.deposit_text ? (
                  <p className="text-danger mt-1 text-sm" data-testid="deposit-failed">
                    {b.deposit_text}
                  </p>
                ) : null}
              </div>
              <div className="text-right">
                <StatusBadge
                  status={b.status}
                  asOwner={side === "owner"}
                  needsAnswer={b.can_accept}
                />
                {b.money_state === "ended" ? null : (
                  <p className="price mt-1 font-semibold">
                    {side === "owner" ? "You earn " : ""}
                    {money(
                      side === "owner" ? (b.owner_payout_amount ?? b.total_amount) : b.total_amount,
                      b.currency,
                    )}
                  </p>
                )}
              </div>
            </Card>
          </Link>
        </li>
      ))}
    </ul>
  );
}
