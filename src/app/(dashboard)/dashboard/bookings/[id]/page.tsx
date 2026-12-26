"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";

import { InsuranceProofForm } from "@/components/features/InsuranceProofForm";
import { PriceLines } from "@/components/features/PriceLines";
import {
  CancelPanel,
  ChecksPanel,
  DamageClaimPanel,
  ReviewPanel,
} from "@/components/features/TripPanels";
import { FormError, TextArea } from "@/components/common/Fields";
import { Async, Notice, StatusBadge } from "@/components/common/States";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useAction, useLoad } from "@/hooks/useLoad";
import { ROUTES } from "@/lib/constants";
import { localDate, money, POLICY_TEXT } from "@/lib/format";
import { bookings, inbox, type Booking } from "@/lib/vrc";

function OwnerRequest({ booking, onDone }: { booking: Booking; onDone: () => void }): JSX.Element {
  const [reason, setReason] = useState("");
  const { busy, error, run } = useAction();
  return (
    <Card className="space-y-fl-s">
      <h2 className="t-card">New request</h2>
      {booking.renter_message ? (
        <p className="text-sm italic">&ldquo;{booking.renter_message}&rdquo;</p>
      ) : null}
      <p className="text-sm">
        Accepting gives the renter 60 minutes to pay. Dates are held until then. The request expires{" "}
        {localDate(booking.expires_at, booking.timezone, true)}.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          loading={busy}
          onClick={() =>
            run(async () => {
              await bookings.accept(booking.id);
              onDone();
            })
          }
        >
          Accept
        </Button>
        <Button
          variant="secondary"
          loading={busy}
          onClick={() =>
            run(async () => {
              await bookings.decline(booking.id, reason);
              onDone();
            })
          }
        >
          Decline
        </Button>
      </div>
      <TextArea
        label="Note to the renter if you decline (optional)"
        value={reason}
        onChange={(e) => setReason(e.target.value)}
      />
      <FormError message={error} />
    </Card>
  );
}

export default function BookingPage(): JSX.Element {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: b, loading, error, reload } = useLoad(() => bookings.get(id), [id]);
  const { data: req, reload: reloadReq } = useLoad(() => bookings.requirements(id), [id]);
  const message = useAction();

  async function openChat(booking: Booking): Promise<void> {
    await message.run(async () => {
      const res = await inbox.start({ booking: booking.id });
      router.push(`${ROUTES.MESSAGES}/${res.data.id}`);
    });
  }

  return (
    <Async loading={loading} error={error} data={b} onRetry={reload}>
      {(b) => {
        const role = b.viewer_role;
        const isOwner = role === "owner";
        const cancellable =
          ["requested", "awaiting_payment", "confirmed"].includes(b.status) ||
          (role === "admin" && b.status === "in_progress");
        const tripStarted = ["confirmed", "in_progress", "completed"].includes(b.status);
        return (
          <div className="space-y-fl-m">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-textMuted text-sm">
                  {isOwner ? `Booking of your car, renter ${b.renter_name}` : "Your trip"}
                </p>
                <h1 className="t-h2">{b.vehicle_name}</h1>
                <p className="text-textMuted">
                  {localDate(b.start_at, b.timezone, true)} to{" "}
                  {localDate(b.end_at, b.timezone, true)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={b.status} />
                {role !== "admin" ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    loading={message.busy}
                    onClick={() => openChat(b)}
                  >
                    Message {isOwner ? "renter" : "owner"}
                  </Button>
                ) : null}
              </div>
            </div>
            <FormError message={message.error} />

            {b.status === "requested" && isOwner ? (
              <OwnerRequest booking={b} onDone={reload} />
            ) : null}
            {b.status === "requested" && role === "renter" ? (
              <Notice>
                Waiting for the owner to accept (by {localDate(b.expires_at, b.timezone, true)}).
                You haven&apos;t been charged.
              </Notice>
            ) : null}
            {b.can_pay ? (
              <Notice tone="warning">
                Pay by {localDate(b.expires_at, b.timezone, true)} to confirm.{" "}
                <Link className="link" href={`${ROUTES.BOOKING_PAYMENT}?bookingId=${b.id}`}>
                  Go to checkout
                </Link>
              </Notice>
            ) : null}
            {b.status === "cancelled" ? (
              <Notice tone="warning">
                Cancelled by {b.cancelled_by || "unknown"}.{" "}
                {Number(b.refund_amount) ? `Refund: ${money(b.refund_amount, b.currency)}.` : ""}{" "}
                {b.cancellation_reason}
              </Notice>
            ) : null}

            <div className="gap-fl-m grid grid-cols-[repeat(auto-fit,minmax(min(100%,calc(22*var(--u))),1fr))]">
              <Card className="space-y-fl-s">
                <h2 className="t-card">{isOwner ? "Earnings" : "Price"}</h2>
                <PriceLines
                  currency={b.currency}
                  lines={[
                    {
                      label: `Rental, ${b.days} day${b.days === 1 ? "" : "s"}`,
                      amount: b.subtotal,
                    },
                    ...(Number(b.addon_amount)
                      ? [{ label: "Add-on", amount: b.addon_amount }]
                      : []),
                    ...(Number(b.tax_amount)
                      ? [{ label: `Tax (${b.tax_percent}%)`, amount: b.tax_amount }]
                      : []),
                    { label: "Renter pays", amount: b.total_amount, strong: !isOwner },
                    ...(isOwner || role === "admin"
                      ? [
                          {
                            label: "VRC Rides commission",
                            amount: `-${b.commission_amount ?? 0}`,
                            muted: true,
                          },
                          {
                            label: "Your payout",
                            amount: b.owner_payout_amount ?? 0,
                            strong: true,
                          },
                        ]
                      : []),
                  ]}
                />
                {isOwner ? (
                  <p className="text-textMuted text-sm">
                    Paid out 24 hours after the trip is completed.
                  </p>
                ) : null}
                <p className="text-textMuted text-sm">{POLICY_TEXT[b.cancellation_policy]}</p>
              </Card>
              <Card className="space-y-2">
                <h2 className="t-card">Pickup</h2>
                {b.pickup ? (
                  <>
                    <p>
                      {b.pickup.address_line} {b.pickup.postal_code}
                    </p>
                    {b.pickup.pickup_instructions ? (
                      <p className="text-sm">{b.pickup.pickup_instructions}</p>
                    ) : null}
                    {isOwner && b.user_email ? (
                      <p className="text-sm">Renter email: {b.user_email}</p>
                    ) : null}
                  </>
                ) : (
                  <p className="text-textMuted text-sm">
                    The exact address appears here once the booking is confirmed. Area: {b.city}.
                  </p>
                )}
                <p className="text-textMuted text-sm">Times are local to the car ({b.timezone}).</p>
              </Card>
            </div>

            {role === "renter" &&
            req &&
            req.insurance_required &&
            !req.insurance_ok &&
            ["awaiting_payment", "confirmed", "requested"].includes(b.status) ? (
              <Card>
                {req.insurance_status === "submitted" ? (
                  <p className="text-sm" role="status">
                    Your insurance proof is waiting for review. Your dates are held until it is
                    checked; we&apos;ll email you, and then you&apos;ll have time to pay.
                  </p>
                ) : (
                  <InsuranceProofForm
                    bookingId={b.id}
                    onDone={() => {
                      void reloadReq();
                    }}
                  />
                )}
              </Card>
            ) : null}
            {tripStarted && role !== "admin" ? <ChecksPanel booking={b} onDone={reload} /> : null}
            {isOwner && ["in_progress", "completed"].includes(b.status) ? (
              <DamageClaimPanel booking={b} />
            ) : null}
            {b.status === "completed" ? <ReviewPanel booking={b} /> : null}
            {cancellable ? <CancelPanel booking={b} onDone={reload} /> : null}
          </div>
        );
      }}
    </Async>
  );
}
