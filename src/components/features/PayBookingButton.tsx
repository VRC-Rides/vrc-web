"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/Button";
import { ROUTES } from "@/lib/constants";
import { createPaymentForBooking } from "@/lib/payments";

interface PayBookingButtonProps {
  bookingId: string;
}

export function PayBookingButton({ bookingId }: PayBookingButtonProps): JSX.Element {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handlePay(): Promise<void> {
    setSubmitting(true);
    setError(null);
    const idempotencyKey = `pay-${bookingId}-${Date.now()}`;
    try {
      await createPaymentForBooking(bookingId, idempotencyKey);
      router.push(`${ROUTES.CUSTOMER_BOOKINGS}/${encodeURIComponent(bookingId)}`);
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message ?? "Payment could not be completed.";
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-2">
      <Button className="w-full" onClick={() => void handlePay()} disabled={submitting}>
        {submitting ? "Processing payment…" : "Pay now"}
      </Button>
      {error ? <p className="text-danger text-sm">{error}</p> : null}
    </div>
  );
}
