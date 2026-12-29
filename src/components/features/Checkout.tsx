"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { InsuranceProofForm } from "@/components/features/InsuranceProofForm";
import { PriceLines } from "@/components/features/PriceLines";
import { CardStep } from "@/components/features/CardStep";
import { FullPage, PaymentStep } from "@/components/features/PaymentStep";
import { FitScreen } from "@/components/layout/FitScreen";
import { HeldNotice } from "@/components/features/HeldNotice";
import { Async, ErrorBox, Loading, Notice, StatusBadge } from "@/components/common/States";
import { buttonClass } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { bookingHref, ROUTES } from "@/lib/constants";
import { bookingRangeText, money, POLICY_TEXT } from "@/lib/format";
import { bookings, errorMessage, payments, rows, type Booking, type Requirements } from "@/lib/vrc";

export function Checkout(): JSX.Element {
  const params = useSearchParams();
  const router = useRouter();
  const bookingId = Number(params.get("bookingId"));
  // Back from the bank's 3-D Secure page; a failed check shows the card step again.
  const returned =
    (params.get("paid") === "1" || !!params.get("payment_intent")) &&
    params.get("redirect_status") !== "failed";
  const [booking, setBooking] = useState<Booking | null>(null);
  const [req, setReq] = useState<Requirements | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const inReview = req?.insurance_status === "submitted" && !req.insurance_ok;

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [b, r] = await Promise.all([bookings.get(bookingId), bookings.requirements(bookingId)]);
      setBooking(b.data);
      setReq(r.data);
    } catch (err) {
      setError(errorMessage(err, "We couldn't load this booking."));
    } finally {
      setLoading(false);
    }
  }, [bookingId]);

  useEffect(() => {
    if (bookingId) void load();
  }, [bookingId, load]);

  // After Stripe redirects back, the server confirms the booking (webhook, or the
  // payment-status check below if the webhook is late); poll briefly.
  useEffect(() => {
    if (!returned || !booking || booking.status !== "awaiting_payment") return;
    let tries = 0;
    const t = setInterval(async () => {
      tries += 1;
      const latest = await payments.list(bookingId).catch(() => null);
      const payment = latest ? rows(latest.data)[0] : undefined;
      if (payment) await payments.status(payment.id).catch(() => null);
      const b = await bookings.get(bookingId).catch(() => null);
      if (b && (b.data.status !== "awaiting_payment" || tries > 15)) {
        setBooking(b.data);
        clearInterval(t);
      }
    }, 2000);
    return () => clearInterval(t);
  }, [returned, booking, bookingId]);

  // Paid (card held or charged): the booking page is the trip page from now on.
  const paid = booking?.status === "held" || booking?.status === "confirmed";
  useEffect(() => {
    if (paid && booking) router.replace(bookingHref(booking.id));
  }, [paid, booking, router]);

  if (!bookingId)
    return (
      <FullPage>
        <ErrorBox message="No booking selected." />
      </FullPage>
    );
  if (loading && !booking)
    return (
      <FitScreen>
        <Loading />
      </FitScreen>
    );

  // The card step is one short screen; the booking page comes only once the card is accepted.
  if (
    booking?.status === "awaiting_payment" &&
    !returned &&
    req &&
    !req.blockers.length &&
    !inReview
  )
    return (
      <PaymentStep
        booking={booking}
        returnUrl={`${window.location.origin}/booking/payment?bookingId=${booking.id}&paid=1`}
        onHeld={(b) => router.replace(bookingHref(b.id))}
      />
    );

  return (
    <FullPage>
      <Async loading={loading} error={!booking ? error : null} data={booking} onRetry={load}>
        {(b) => (
          <div className="gap-fl-l grid lg:grid-cols-[minmax(0,1fr)_minmax(calc(20*var(--u)),calc(26*var(--u)))]">
            <div className="space-y-fl-s">
              <div className="flex items-center gap-3">
                <h1 className="t-h2">{b.status === "confirmed" ? "You're booked" : "Checkout"}</h1>
                <StatusBadge status={b.status} />
              </div>
              <p>
                {b.vehicle_name}, {bookingRangeText(b)}
              </p>
              {b.status === "confirmed" ? (
                <Notice tone="success">
                  Payment received. The pickup address and owner contact are on your booking page.{" "}
                  <Link className="link" href={bookingHref(b.id)}>
                    Go to booking
                  </Link>
                </Notice>
              ) : b.status === "awaiting_payment" ? (
                <>
                  {returned ? (
                    <Notice>Confirming your payment… this page updates automatically.</Notice>
                  ) : inReview ? (
                    <Notice>
                      Your insurance proof is waiting for review. Your dates are held until it is
                      checked; we&apos;ll email you, and then you&apos;ll have time to pay.
                    </Notice>
                  ) : null}
                  {req && req.blockers.length ? (
                    <Card className="space-y-fl-s">
                      <h2 className="t-card">Before you pay</h2>
                      <ul className="list-disc space-y-1 pl-5">
                        {req.blockers.map((x) => (
                          <li key={x}>{x}</li>
                        ))}
                      </ul>
                      {req.licence_required && req.licence_status !== "approved" ? (
                        <Link
                          href={`${ROUTES.IDENTITY}?next=${encodeURIComponent(`/booking/payment?bookingId=${b.id}`)}`}
                          className={buttonClass("secondary", "md")}
                        >
                          Add or check my driver&apos;s license
                        </Link>
                      ) : null}
                      {req.insurance_required && !req.insurance_ok && !inReview ? (
                        <InsuranceProofForm bookingId={b.id} onDone={load} />
                      ) : null}
                    </Card>
                  ) : !returned ? (
                    <CardStep
                      booking={b}
                      returnUrl={`${window.location.origin}/booking/payment?bookingId=${b.id}&paid=1`}
                      onHeld={setBooking}
                    />
                  ) : null}
                </>
              ) : b.status === "held" ? (
                <>
                  <HeldNotice booking={b} />
                  <Link className={buttonClass("secondary", "md")} href={bookingHref(b.id)}>
                    Go to booking
                  </Link>
                </>
              ) : b.status === "requested" ? (
                <Notice>
                  The owner hasn&apos;t accepted yet. You can pay once they do; we&apos;ll email
                  you.
                </Notice>
              ) : (
                <Notice tone="warning">This booking can no longer be paid ({b.status}).</Notice>
              )}
              {error && booking ? <ErrorBox message={error} /> : null}
            </div>
            <Card className="space-y-fl-s h-fit rounded-md lg:sticky lg:top-[calc(var(--header-h)+calc(1.5*var(--u)))]">
              <h2 className="t-h3">Price</h2>
              <PriceLines
                currency={b.currency}
                lines={[
                  { label: `Rental, ${b.days} day${b.days === 1 ? "" : "s"}`, amount: b.subtotal },
                  ...(Number(b.addon_amount) ? [{ label: "Add-on", amount: b.addon_amount }] : []),
                  ...(Number(b.service_fee)
                    ? [{ label: "Service fee", amount: b.service_fee }]
                    : []),
                  ...(Number(b.tax_amount)
                    ? [{ label: `Tax (${b.tax_percent}%)`, amount: b.tax_amount }]
                    : []),
                  { label: "Total", amount: b.total_amount, strong: true },
                ]}
              />
              {Number(b.deposit_amount) && !b.late_pickup_text ? (
                <p className="text-textMuted">
                  A refundable deposit hold of {money(b.deposit_amount, b.currency)} is placed on
                  your card 24 hours before pickup and released after a clean return.
                </p>
              ) : null}
              <p className="text-textMuted" data-testid="refund-rule">
                {b.late_pickup_text || POLICY_TEXT[b.cancellation_policy]}
              </p>
            </Card>
          </div>
        )}
      </Async>
    </FullPage>
  );
}
