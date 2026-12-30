"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

import { ErrorBox, Notice } from "@/components/common/States";
import { createdBooking } from "@/lib/checkoutFlow";
import { StripePaymentForm } from "@/components/features/StripePaymentForm";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { bookings, errorMessage, payments, type Booking, type Payment } from "@/lib/vrc";

/** Minutes and seconds left until an ISO time, ticking every second; null without a time. */
export function useCountdown(iso: string | null | undefined): string | null {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  if (!iso) return null;
  const ms = new Date(iso).getTime() - now;
  if (ms <= 0) return "0:00";
  const m = Math.floor(ms / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  return `${m}:${String(s).padStart(2, "0")}`;
}

const DECLINED =
  "Your card was declined, so nothing was charged. Your dates are kept while the time lasts: try another card.";

/**
 * The card step: the total is held on the card, not charged. Shows the hold in plain words right
 * above the pay button, the time left, a declined card with a way to try another one, and (QA only,
 * when the payment says test_mode) a test box instead of Stripe. Every click that makes a payment
 * carries one Idempotency-Key, so a double click gives the same payment.
 */
export function CardStep({
  booking,
  returnUrl,
  onHeld,
  compact = false,
}: {
  booking: Booking;
  /** On the one-screen payment step: no box around it, the time left as one line. */
  compact?: boolean;
  /** Where Stripe sends the browser back after 3-D Secure. */
  returnUrl: string;
  /** The card is held: the booking is now `held` (or later). */
  onHeld: (booking: Booking) => void;
}): JSX.Element {
  const [payment, setPayment] = useState<Payment | null>(null);
  const [attempt, setAttempt] = useState(1);
  const [starting, setStarting] = useState(false);
  const [testBusy, setTestBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [declined, setDeclined] = useState(false);
  const startedFor = useRef(0);
  const countdown = useCountdown(booking.expires_at);
  // "Step 5 of 5: Card", when this booking was just made in the step-by-step checkout.
  const [stepLabel, setStepLabel] = useState<string | null>(null);
  useEffect(() => {
    const flow = createdBooking();
    // On the one-screen payment step the progress bar above says it.
    if (flow && flow.total > 1 && !compact)
      setStepLabel(`Step ${flow.total} of ${flow.total}: Card`);
  }, [compact]);
  const timeUp = countdown === "0:00";

  const start = useCallback(async () => {
    setStarting(true);
    setError(null);
    try {
      // One key per try: a double click returns the same payment; "try another card" is a new try.
      const res = await payments.create(booking.id, `pay-${booking.id}-${attempt}`);
      setPayment(res.data);
    } catch (err) {
      setError(errorMessage(err, "Payment could not be started. Please try again."));
    } finally {
      setStarting(false);
    }
  }, [booking.id, attempt]);

  useEffect(() => {
    if (startedFor.current === attempt) return;
    startedFor.current = attempt;
    void start();
  }, [attempt, start]);

  /** Ask the server what happened (it syncs with Stripe), then move on if the card is held. */
  const check = useCallback(
    async (p: Payment): Promise<"held" | "failed" | "pending"> => {
      const latest = (await payments.status(p.id)).data;
      setPayment(latest);
      if (["authorized", "succeeded"].includes(latest.status)) {
        onHeld((await bookings.get(booking.id)).data);
        return "held";
      }
      return ["failed", "canceled"].includes(latest.status) ? "failed" : "pending";
    },
    [booking.id, onHeld],
  );

  function tryAnother(): void {
    setDeclined(false);
    setPayment(null);
    setError(null);
    setAttempt((n) => n + 1);
  }

  async function testPay(outcome: "success" | "decline"): Promise<void> {
    if (!payment || testBusy) return;
    setTestBusy(true);
    setError(null);
    try {
      await payments.testPay(payment.id, outcome);
      const result = await check(payment);
      if (result === "failed") setDeclined(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setTestBusy(false);
    }
  }

  async function afterStripe(): Promise<void> {
    if (!payment) return;
    try {
      const result = await check(payment);
      if (result === "failed") setDeclined(true);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  if (timeUp) {
    return (
      <Notice tone="warning">
        <p>
          The time to give your card is up, so these dates are free again. Nothing was charged.{" "}
          <Link className="link" href={`/vehicles/${booking.vehicle}`}>
            Start again
          </Link>
        </p>
      </Notice>
    );
  }

  const testMode = payment?.provider_data?.test_mode === true;
  const secret = payment?.provider_data?.client_secret;

  const Box = compact ? "div" : Card;
  return (
    <Box className="space-y-fl-s" data-testid="card-step">
      {stepLabel ? (
        <p className="text-textMuted" data-testid="card-step-label">
          {stepLabel}
        </p>
      ) : null}
      {compact ? null : <h2 className="t-card">Card</h2>}
      {countdown && compact ? (
        <p className="text-warning font-medium" data-testid="time-left">
          {countdown} left to pay. After that the dates are released.
        </p>
      ) : countdown ? (
        <Notice tone="warning">Give your card within {countdown} to keep these dates.</Notice>
      ) : null}
      {booking.late_pickup_text && !declined ? (
        <p data-testid="late-pickup">{booking.late_pickup_text}</p>
      ) : null}
      {declined ? (
        <div role="alert" className="space-y-2">
          <p className="text-danger font-medium">{DECLINED}</p>
          <Button variant="secondary" onClick={tryAnother}>
            Try another card
          </Button>
        </div>
      ) : starting && !payment ? (
        <p role="status" className="text-textMuted">
          Getting the card form ready…
        </p>
      ) : testMode && payment ? (
        <div
          className="border-border space-y-fl-s rounded-md border border-dashed p-4"
          data-testid="test-payment-box"
        >
          <h3 className="t-card">Test payment, no real money</h3>
          {booking.hold_text ? <p data-testid="hold-text">{booking.hold_text}</p> : null}
          <div className="flex flex-wrap gap-2">
            <Button loading={testBusy} onClick={() => void testPay("success")}>
              Pay (test)
            </Button>
            <Button variant="secondary" disabled={testBusy} onClick={() => void testPay("decline")}>
              Decline (test)
            </Button>
          </div>
        </div>
      ) : secret ? (
        <StripePaymentForm
          key={payment?.id}
          clientSecret={secret}
          publishableKey={payment?.provider_data?.publishable_key}
          returnUrl={returnUrl}
          holdText={booking.hold_text}
          onConfirmed={afterStripe}
          onDeclined={() => setDeclined(true)}
        />
      ) : error ? (
        <Button variant="secondary" onClick={tryAnother}>
          Try again
        </Button>
      ) : null}
      {error && !declined ? <ErrorBox message={error} /> : null}
    </Box>
  );
}
