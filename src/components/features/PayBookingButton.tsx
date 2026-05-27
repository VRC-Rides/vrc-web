"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { StripePaymentForm } from "@/components/features/StripePaymentForm";
import { Button } from "@/components/ui/Button";
import { API_BASE_URL, ROUTES } from "@/lib/constants";
import { createPaymentForBooking } from "@/lib/payments";
import { openRazorpayCheckout } from "@/lib/razorpay";
import type { PaymentProviderData } from "@/types/payment";

interface PayBookingButtonProps {
  bookingId: string;
}

/** Stable idempotency key per (booking, browser session). Survives retries; not Date.now(). */
function buildIdempotencyKey(bookingId: string): string {
  if (typeof window === "undefined") {
    return `pay-${bookingId}`;
  }
  const storageKey = `vrc:idempotency:${bookingId}`;
  const existing = window.sessionStorage.getItem(storageKey);
  if (existing) return existing;
  // crypto.randomUUID is available in all modern browsers; fall back if needed.
  const random =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : Math.random().toString(36).slice(2) + Date.now().toString(36);
  const key = `pay-${bookingId}-${random}`;
  window.sessionStorage.setItem(storageKey, key);
  return key;
}

export function PayBookingButton({ bookingId }: PayBookingButtonProps): JSX.Element {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [providerData, setProviderData] = useState<PaymentProviderData | null>(null);

  const idempotencyKey = useMemo(() => buildIdempotencyKey(bookingId), [bookingId]);

  async function handleInitiate(): Promise<void> {
    setSubmitting(true);
    setError(null);
    try {
      const payment = await createPaymentForBooking(bookingId, idempotencyKey);
      const data = payment.provider_data;
      if (!data) {
        // Backend didn't return provider data — likely a misconfigured gateway,
        // or the payment was already SUCCEEDED on a previous attempt (idempotent replay).
        // Either way, send the user to their booking page where the latest status is shown.
        router.push(`${ROUTES.CUSTOMER_BOOKINGS}/${encodeURIComponent(bookingId)}`);
        return;
      }
      setProviderData(data);

      if (data.gateway === "razorpay") {
        await handleRazorpay(data);
      }
      // Stripe gateway: we render <StripePaymentForm> below once providerData is set.
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message ?? "Payment could not be started.";
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRazorpay(data: PaymentProviderData): Promise<void> {
    if (!data.order_id || !data.key_id || data.amount == null || !data.currency) {
      throw new Error("Razorpay order data is incomplete.");
    }
    const bookingHref = `${ROUTES.CUSTOMER_BOOKINGS}/${encodeURIComponent(bookingId)}`;
    await openRazorpayCheckout({
      key: data.key_id,
      amount: data.amount,
      currency: data.currency,
      order_id: data.order_id,
      name: "VRC Rides",
      description: `Booking #${bookingId}`,
      handler: () => {
        // The backend's payment.captured webhook is the source of truth.
        // Navigate to the booking page; status will update once the webhook fires.
        router.push(bookingHref);
      },
      modal: {
        ondismiss: () => {
          setError("Payment was cancelled. You can retry whenever you're ready.");
        },
      },
    });
  }

  // Stripe Payment Element renders inline once we have a client_secret.
  if (providerData?.gateway === "stripe" && providerData.client_secret) {
    const returnUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}${ROUTES.CUSTOMER_BOOKINGS}/${encodeURIComponent(bookingId)}`
        : `${ROUTES.CUSTOMER_BOOKINGS}/${encodeURIComponent(bookingId)}`;
    return (
      <div className="space-y-3">
        <StripePaymentForm
          clientSecret={providerData.client_secret}
          publishableKey={providerData.publishable_key}
          returnUrl={returnUrl}
        />
        {error ? <p className="text-danger text-sm">{error}</p> : null}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <Button
        className="w-full"
        onClick={() => void handleInitiate()}
        disabled={submitting}
        data-api-base={API_BASE_URL}
      >
        {submitting ? "Preparing payment…" : "Continue to payment"}
      </Button>
      {error ? <p className="text-danger text-sm">{error}</p> : null}
    </div>
  );
}
