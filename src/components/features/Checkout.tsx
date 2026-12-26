"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { InsuranceProofForm } from "@/components/features/InsuranceProofForm";
import { PriceLines } from "@/components/features/PriceLines";
import { StripePaymentForm } from "@/components/features/StripePaymentForm";
import { Async, ErrorBox, Loading, Notice, StatusBadge } from "@/components/common/States";
import { Button, buttonClass } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { bookingHref, ROUTES } from "@/lib/constants";
import { localDate, money, POLICY_TEXT } from "@/lib/format";
import { bookings, errorMessage, payments, rows, type Booking, type Requirements } from "@/lib/vrc";

function useCountdown(iso: string | null): string | null {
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

export function Checkout(): JSX.Element {
  const params = useSearchParams();
  const bookingId = Number(params.get("bookingId"));
  const returned = params.get("paid") === "1" || !!params.get("payment_intent");
  const [booking, setBooking] = useState<Booking | null>(null);
  const [req, setReq] = useState<Requirements | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [secret, setSecret] = useState<{ clientSecret: string; key?: string } | null>(null);
  const [starting, setStarting] = useState(false);
  const inReview = req?.insurance_status === "submitted" && !req.insurance_ok;
  const countdown = useCountdown(
    booking?.status === "awaiting_payment" ? booking.expires_at : null,
  );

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

  async function startPayment(): Promise<void> {
    setStarting(true);
    setError(null);
    try {
      const res = await payments.create(bookingId, `pay-${bookingId}`);
      const pd = res.data.provider_data;
      if (!pd?.client_secret) throw { message: "Payment could not be started. Please try again." };
      setSecret({ clientSecret: pd.client_secret, key: pd.publishable_key });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setStarting(false);
    }
  }

  if (!bookingId) return <ErrorBox message="No booking selected." />;
  if (loading && !booking) return <Loading />;

  return (
    <Async loading={loading} error={!booking ? error : null} data={booking} onRetry={load}>
      {(b) => (
        <div className="gap-fl-l grid lg:grid-cols-[minmax(0,1fr)_minmax(calc(20*var(--u)),calc(26*var(--u)))]">
          <div className="space-y-fl-s">
            <div className="flex items-center gap-3">
              <h1 className="t-h2">{b.status === "confirmed" ? "You're booked" : "Checkout"}</h1>
              <StatusBadge status={b.status} />
            </div>
            <p>
              {b.vehicle_name}, {localDate(b.start_at, b.timezone, true)} to{" "}
              {localDate(b.end_at, b.timezone, true)}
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
                ) : countdown ? (
                  <Notice tone="warning">
                    Complete payment within {countdown} to keep these dates.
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
                        Add or check my driving licence
                      </Link>
                    ) : null}
                    {req.insurance_required && !req.insurance_ok && !inReview ? (
                      <InsuranceProofForm bookingId={b.id} onDone={load} />
                    ) : null}
                  </Card>
                ) : secret ? (
                  <Card>
                    <StripePaymentForm
                      clientSecret={secret.clientSecret}
                      publishableKey={secret.key}
                      returnUrl={`${window.location.origin}/booking/payment?bookingId=${b.id}&paid=1`}
                    />
                  </Card>
                ) : (
                  <Button size="lg" loading={starting} onClick={startPayment}>
                    Continue to payment
                  </Button>
                )}
              </>
            ) : b.status === "requested" ? (
              <Notice>
                The owner hasn&apos;t accepted yet. You can pay once they do; we&apos;ll email you.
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
                ...(Number(b.service_fee) ? [{ label: "Service fee", amount: b.service_fee }] : []),
                ...(Number(b.tax_amount)
                  ? [{ label: `Tax (${b.tax_percent}%)`, amount: b.tax_amount }]
                  : []),
                { label: "Total charged now", amount: b.total_amount, strong: true },
              ]}
            />
            {Number(b.deposit_amount) ? (
              <p className="text-textMuted">
                A refundable deposit hold of {money(b.deposit_amount, b.currency)} is placed on your
                card 24 hours before pickup and released after a clean return.
              </p>
            ) : null}
            <p className="text-textMuted">{POLICY_TEXT[b.cancellation_policy]}</p>
          </Card>
        </div>
      )}
    </Async>
  );
}
