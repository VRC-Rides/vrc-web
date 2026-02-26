"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/Button";
import { createBooking } from "@/lib/bookings";
import { ROUTES } from "@/lib/constants";

interface ConfirmBookingButtonProps {
  vehicleId: string;
  packageId: string;
  from: string;
  to: string;
  type: string;
  totalAmount: string;
}

export function ConfirmBookingButton({
  vehicleId,
  packageId,
  from,
  to,
  type,
  totalAmount,
}: ConfirmBookingButtonProps): JSX.Element {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleConfirm(): Promise<void> {
    setSubmitting(true);
    setError(null);
    try {
      const booking = await createBooking({
        vehicle: vehicleId,
        package: packageId,
        start_at: new Date(`${from}T00:00:00.000Z`).toISOString(),
        end_at: new Date(`${to}T00:00:00.000Z`).toISOString(),
        total_amount: totalAmount,
      });

      const bookingId = String(booking.id);
      const paymentHref = `${ROUTES.BOOKING_PAYMENT}?bookingId=${encodeURIComponent(
        bookingId,
      )}&vehicleId=${encodeURIComponent(vehicleId)}&packageId=${encodeURIComponent(
        packageId,
      )}&from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&type=${encodeURIComponent(type)}`;
      router.push(paymentHref);
    } catch {
      setError("Unable to create booking. Please login as customer and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-2">
      <Button className="w-full" loading={submitting} onClick={() => void handleConfirm()}>
        Confirm and continue to payment
      </Button>
      {error ? <p className="text-danger text-xs">{error}</p> : null}
    </div>
  );
}
