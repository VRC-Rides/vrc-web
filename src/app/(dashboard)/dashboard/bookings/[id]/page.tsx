"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";

import { DepositNote, noDepositHeld, PickupDetails } from "@/components/features/TripFacts";
import { HeldNotice } from "@/components/features/HeldNotice";
import { InsuranceProofForm } from "@/components/features/InsuranceProofForm";
import { PriceLines } from "@/components/features/PriceLines";
import { CancelPanel, ReviewPanel } from "@/components/features/TripPanels";
import { ChecksPanel } from "@/components/features/TripSteps";
import { ClaimPanel } from "@/components/features/Claims";
import { DepositActions } from "@/components/features/DepositCard";
import { FormError, TextArea } from "@/components/common/Fields";
import { Async, Notice, StatusBadge } from "@/components/common/States";
import { TripStages } from "@/components/features/TripStages";
import { Button, buttonClass } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useAction, useLoad } from "@/hooks/useLoad";
import { ROUTES } from "@/lib/constants";
import {
  awaitingList,
  bookingRangeText,
  bookingZoneLabel,
  canceledText,
  localDate,
  POLICY_TEXT,
} from "@/lib/format";
import { bookings, cars, inbox, type Booking } from "@/lib/vrc";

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
        {booking.status === "held" ? (
          <>
            The renter&apos;s card is held, not charged. Accepting approves your side; the card is
            charged once the driver&apos;s license and insurance are also approved. Decide by{" "}
            {localDate(booking.expires_at, booking.timezone, true)}. If you do not answer, the hold
            is released.
          </>
        ) : (
          <>
            Accepting gives the renter 60 minutes to pay. Dates are held until then. The request
            expires {localDate(booking.expires_at, booking.timezone, true)}.
          </>
        )}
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

function firstName(full: string | undefined | null): string {
  return (full ?? "").trim().split(/\s+/)[0] ?? "";
}

/** What happens next, in one sentence, with the one button that does it. */
function nextStep(
  b: Booking,
  role: Booking["viewer_role"],
  other: string,
  reviewed = false,
): { text: ReactNode; button?: { label: string; href: string } } | null {
  const when = (iso: string | null | undefined): string => localDate(iso, b.timezone, true);
  const pickup = b.trip_steps?.pickup;
  const checkOpen = !!pickup?.open;
  const opensText = pickup?.opens_text ?? "24 hours before pickup";
  if (role === "renter") {
    switch (b.status) {
      case "requested":
        return {
          text: `Waiting for ${other} to accept, by ${when(b.expires_at)}. You have not been charged.`,
        };
      case "held":
        // The held notice above says what the card waits for and when; not repeated here.
        return null;
      case "awaiting_payment":
      case "created":
        return {
          text: `Give your card by ${when(b.expires_at)} to keep your dates. ${b.hold_text ?? ""}`.trim(),
          button: b.can_pay
            ? { label: "Go to checkout", href: `${ROUTES.BOOKING_PAYMENT}?bookingId=${b.id}` }
            : undefined,
        };
      case "confirmed":
        return {
          text: checkOpen
            ? `Pick up on ${when(b.start_at)}. Record the pickup check with the owner.`
            : `Pickup is on ${when(b.start_at)}. The pickup check opens at ${opensText}.`,
          button: checkOpen ? { label: "Record pickup check", href: "#checks" } : undefined,
        };
      case "in_progress":
        return {
          text: `Return the car by ${when(b.end_at)}. Record the return check when you hand it back.`,
          button: { label: "Record return check", href: "#checks" },
        };
      case "completed":
        if (reviewed) return { text: "Trip finished. Thank you for your review." };
        return {
          text: "Trip finished. A short review helps the next renter and the owner.",
          button: { label: "Write a review", href: "#review" },
        };
      default:
        return null;
    }
  }
  if (role === "owner") {
    switch (b.status) {
      case "requested":
        return null; // the accept and decline box says it
      case "held":
        if (b.can_accept) return null; // the accept and decline box says it
        return {
          text: `${other}'s card is held. Waiting for approval${b.awaiting?.length ? `: ${awaitingList(b.awaiting)}` : ""}, by ${when(b.expires_at)}.`,
        };
      case "awaiting_payment":
      case "created":
        return { text: `Waiting for ${other} to give a card, by ${when(b.expires_at)}.` };
      case "confirmed":
        return {
          text: checkOpen
            ? `Hand over the car on ${when(b.start_at)}. Record the pickup check with the renter.`
            : `${other} picks up on ${when(b.start_at)}. The pickup check opens at ${opensText}.`,
          button: checkOpen ? { label: "Record pickup check", href: "#checks" } : undefined,
        };
      case "in_progress":
        return {
          text: `${other} returns the car by ${when(b.end_at)}. Record the return check when it is back; that completes the trip.`,
          button: { label: "Record return check", href: "#checks" },
        };
      case "completed":
        if (reviewed)
          return {
            text: "Trip finished. You are paid 24 hours after the return. Report damage within 48 hours.",
          };
        return {
          text: "Trip finished. You are paid 24 hours after the return. Report damage within 48 hours, and review the renter.",
          button: { label: "Review the renter", href: "#review" },
        };
      default:
        return null;
    }
  }
  return null;
}

function RecentMessages({ booking, other }: { booking: Booking; other: string }): JSX.Element {
  const router = useRouter();
  const { data } = useLoad(async () => {
    const list = await inbox.list();
    const all = Array.isArray(list.data) ? list.data : list.data.results;
    const conv = all.find((c) => c.booking === booking.id);
    if (!conv) return { data: null };
    const msgs = await inbox.messages(conv.id);
    return { data: { id: conv.id, last: msgs.data.slice(-3), unread: conv.unread_count } };
  }, [booking.id]);
  const start = useAction();
  return (
    <Card className="space-y-2" data-testid="trip-messages">
      <h2 className="t-card">Messages</h2>
      {data?.last.length ? (
        <>
          <ul className="space-y-1.5">
            {data.last.map((m) => (
              <li key={m.id} className="text-sm">
                <span className="font-semibold">{m.is_mine ? "You" : m.sender_name}</span>
                <span className="text-textMuted">
                  , {localDate(m.created_at, booking.timezone, true)}
                </span>
                <p className="break-words">{m.body}</p>
              </li>
            ))}
          </ul>
          <Link className="link" href={`${ROUTES.MESSAGES}/${data.id}`}>
            Open the conversation{data.unread ? ` (${data.unread} unread)` : ""}
          </Link>
        </>
      ) : (
        <>
          <p className="text-textMuted text-sm">No messages yet.</p>
          {booking.viewer_role !== "admin" ? (
            <Button
              variant="secondary"
              size="sm"
              loading={start.busy}
              onClick={() =>
                start.run(async () => {
                  const res = await inbox.start({ booking: booking.id });
                  router.push(`${ROUTES.MESSAGES}/${res.data.id}`);
                })
              }
            >
              Message {other}
            </Button>
          ) : null}
        </>
      )}
      <FormError message={start.error} />
    </Card>
  );
}

function OtherPerson({ booking, other }: { booking: Booking; other: string }): JSX.Element {
  const isOwner = booking.viewer_role === "owner";
  return (
    <Card className="space-y-2">
      <h2 className="t-card">{isOwner ? "Renter" : "Owner"}</h2>
      <p>{other}</p>
      <h3 className="t-card mt-fl-s">{booking.pickup || !isOwner ? "Pickup" : "Times"}</h3>
      {booking.pickup ? (
        <>
          <PickupDetails
            pickup={booking.pickup}
            showOwner={!isOwner}
            empty={
              isOwner
                ? "You have not added a pickup address to this car. Add it on the car's page."
                : booking.viewer_role === "admin"
                  ? "This car has no pickup address."
                  : "The owner has not added the pickup address yet. Message them."
            }
          />
          {isOwner && booking.user_email ? (
            <p className="text-sm">Renter email: {booking.user_email}</p>
          ) : null}
        </>
      ) : isOwner ? null : (
        <p className="text-textMuted text-sm">
          The exact address appears here once the booking is confirmed. Area: {booking.city}.
        </p>
      )}
      <p className="text-textMuted text-sm">
        Times are local to the car ({bookingZoneLabel(booking)}).
      </p>
    </Card>
  );
}

export default function BookingPage(): JSX.Element {
  const { id } = useParams<{ id: string }>();
  const { data: b, loading, error, reload } = useLoad(() => bookings.get(id), [id]);
  const { data: written } = useLoad(
    () =>
      b?.status === "completed" ? bookings.reviews(Number(id)) : Promise.reject(new Error("wait")),
    [id, b?.status],
  );
  const { data: req, reload: reloadReq } = useLoad(() => bookings.requirements(id), [id]);
  const { data: car } = useLoad(
    () => (b ? cars.get(b.vehicle) : Promise.reject(new Error("wait"))),
    [b?.vehicle],
  );

  return (
    <Async loading={loading} error={error} data={b} onRetry={reload}>
      {(b) => {
        const role = b.viewer_role;
        const isOwner = role === "owner";
        const other = isOwner
          ? firstName(b.renter_name) || "the renter"
          : firstName(car?.owner?.name) || "the owner";
        const cancellable =
          ["requested", "awaiting_payment", "held", "confirmed"].includes(b.status) ||
          (role === "admin" && b.status === "in_progress");
        const tripStarted = ["confirmed", "in_progress", "completed"].includes(b.status);
        const mine = role === "owner" ? "owner_to_renter" : "renter_to_owner";
        const step = nextStep(
          b,
          role,
          other,
          (written ?? []).some((r) => r.direction === mine),
        );
        const days = `${b.days} day${b.days === 1 ? "" : "s"}`;
        return (
          <div className="space-y-fl-m">
            <div>
              <p className="text-textMuted text-sm">
                {isOwner ? `Booking of your car, renter ${other}` : "Your trip"}
              </p>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="t-h2">{b.vehicle_name}</h1>
                {isOwner && (b.status === "requested" || b.can_accept) ? (
                  <span className="text-warning text-sm font-semibold">Needs your answer</span>
                ) : (
                  <StatusBadge status={b.status} />
                )}
              </div>
              <p className="text-textMuted">
                {bookingRangeText(b)}, {days}
              </p>
            </div>
            <TripStages booking={b} />

            {isOwner && (b.status === "requested" || b.can_accept) ? (
              <OwnerRequest booking={b} onDone={reload} />
            ) : null}
            {b.status === "held" && role === "renter" ? <HeldNotice booking={b} /> : null}
            {step ? (
              <Notice tone="warning">
                <div
                  className="flex flex-wrap items-center justify-between gap-3"
                  data-testid="next-step"
                >
                  <p className="min-w-0 flex-1">{step.text}</p>
                  {step.button ? (
                    <Link href={step.button.href} className={buttonClass("primary", "sm")}>
                      {step.button.label}
                    </Link>
                  ) : null}
                </div>
              </Notice>
            ) : null}
            {b.status === "cancelled" ? (
              <Notice tone="warning">
                {canceledText(b)} {b.cancellation_reason}
              </Notice>
            ) : null}
            {b.status === "declined" ? (
              <Notice>
                This booking was refused. The hold on your card is released and you were not
                charged. Pick other dates or another car.
              </Notice>
            ) : null}
            {b.status === "expired" ? (
              <Notice>
                This booking ran out of time before it was approved. You were not charged.
              </Notice>
            ) : null}

            <div className="gap-fl-m grid grid-cols-[repeat(auto-fit,minmax(min(100%,calc(22*var(--u))),1fr))]">
              <Card className="space-y-fl-s">
                <h2 className="t-card">{isOwner ? "Earnings" : "Price"}</h2>
                <PriceLines
                  currency={b.currency}
                  lines={[
                    { label: `Rental, ${days}`, amount: b.subtotal },
                    ...(Number(b.addon_amount)
                      ? [{ label: "Add-on", amount: b.addon_amount }]
                      : []),
                    ...(Number(b.service_fee) && !isOwner
                      ? [{ label: "Service fee", amount: b.service_fee }]
                      : []),
                    ...(Number(b.tax_amount)
                      ? [{ label: `Tax (${b.tax_percent}%)`, amount: b.tax_amount }]
                      : []),
                    {
                      label: role === "renter" ? "You pay" : "Renter pays",
                      amount: b.total_amount,
                      strong: !isOwner,
                    },
                    ...(Number(b.deposit_amount) && !noDepositHeld(b)
                      ? [
                          {
                            label: "Deposit, held not charged",
                            amount: b.deposit_amount,
                            muted: true,
                          },
                        ]
                      : []),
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
                {b.deposit_text || b.status === "cancelled" ? (
                  <DepositNote booking={b} />
                ) : Number(b.deposit_amount) ? (
                  <p className="text-textMuted text-sm">
                    The deposit is held on {isOwner || role === "admin" ? "the renter's" : "your"}{" "}
                    card about 24 hours before pickup and released after a clean return.
                  </p>
                ) : null}
                <DepositActions booking={b} onDone={reload} />
                {isOwner ? (
                  <p className="text-textMuted text-sm">
                    Paid out 24 hours after the trip is completed.
                  </p>
                ) : null}
                <p className="text-textMuted text-sm">{POLICY_TEXT[b.cancellation_policy]}</p>
              </Card>
              <OtherPerson booking={b} other={other} />
            </div>

            {role !== "admin" ? <RecentMessages booking={b} other={other} /> : null}

            {role === "renter" &&
            req &&
            req.insurance_required &&
            !req.insurance_ok &&
            ["awaiting_payment", "held", "confirmed", "requested"].includes(b.status) ? (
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
            {tripStarted ? (
              <div id="checks" className="scroll-mt-24">
                <ChecksPanel booking={b} onDone={reload} />
              </div>
            ) : null}
            <ClaimPanel booking={b} onDone={reload} />
            {b.status === "completed" ? (
              <div id="review" className="scroll-mt-24">
                <ReviewPanel booking={b} />
              </div>
            ) : null}
            {cancellable ? <CancelPanel booking={b} onDone={reload} /> : null}
          </div>
        );
      }}
    </Async>
  );
}
