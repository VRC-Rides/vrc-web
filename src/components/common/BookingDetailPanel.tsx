"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { H2, H3, Muted, Text } from "@/components/ui/Typography";
import { cancelBooking, confirmBooking, getBookingById } from "@/lib/bookings";
import { ROUTES } from "@/lib/constants";
import { listPaymentsByBooking } from "@/lib/payments";
import type { Booking } from "@/types/booking";
import type { Payment } from "@/types/payment";

interface BookingDetailPanelProps {
  bookingId: string;
  actor: "customer" | "host" | "admin";
  backHref: string;
}

function toReadableDate(value?: string): string {
  if (!value) {
    return "TBD";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleString();
}

export function BookingDetailPanel({
  bookingId,
  actor,
  backHref,
}: BookingDetailPanelProps): JSX.Element {
  const [booking, setBooking] = useState<Booking | null>(null);
  const [payment, setPayment] = useState<Payment | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const loadBooking = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError("");
    try {
      const result = await getBookingById(bookingId);
      setBooking(result);
      if (actor === "customer") {
        const payments = await listPaymentsByBooking(String(result.id));
        const mostRecent = payments
          .slice()
          .sort(
            (a, b) => new Date(b.created_at ?? 0).getTime() - new Date(a.created_at ?? 0).getTime(),
          )[0];
        setPayment(mostRecent ?? null);
      } else {
        setPayment(null);
      }
    } catch {
      setError("Unable to load booking details.");
    } finally {
      setLoading(false);
    }
  }, [bookingId, actor]);

  useEffect(() => {
    void loadBooking();
  }, [loadBooking]);

  const startAt = booking?.start_at ?? booking?.startAt;
  const endAt = booking?.end_at ?? booking?.endAt;
  const canCancel = useMemo(
    () =>
      actor === "customer" && booking?.status !== "cancelled" && booking?.status !== "completed",
    [actor, booking?.status],
  );
  const canConfirm = useMemo(
    () => (actor === "host" || actor === "admin") && booking?.status === "created",
    [actor, booking?.status],
  );
  const paymentStatus = payment?.status ?? null;
  const isPaid = paymentStatus === "succeeded" || paymentStatus === "success";
  const canPayNow = Boolean(
    actor === "customer" &&
    booking &&
    booking.status !== "cancelled" &&
    !isPaid &&
    (paymentStatus === null || paymentStatus === "pending" || paymentStatus === "failed"),
  );
  const payNowHref = `${ROUTES.BOOKING_PAYMENT}?bookingId=${encodeURIComponent(String(bookingId))}`;

  async function onCancel(): Promise<void> {
    if (!booking) {
      return;
    }
    setBusy(true);
    setError("");
    try {
      const updated = await cancelBooking(String(booking.id));
      setBooking(updated);
    } catch {
      setError("Unable to cancel booking right now.");
    } finally {
      setBusy(false);
    }
  }

  async function onConfirm(): Promise<void> {
    if (!booking) {
      return;
    }
    setBusy(true);
    setError("");
    try {
      const updated = await confirmBooking(String(booking.id));
      setBooking(updated);
    } catch {
      setError("Unable to confirm booking right now.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-center justify-between gap-3">
        <H2>Booking #{bookingId}</H2>
        {booking ? <Badge>{booking.status}</Badge> : null}
      </CardHeader>
      <CardBody className="space-y-4">
        {loading ? <Muted>Loading booking...</Muted> : null}
        {!loading && error ? <p className="text-danger text-sm">{error}</p> : null}
        {!loading && booking ? (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Muted className="text-xs">Start</Muted>
                <Text>{toReadableDate(startAt)}</Text>
              </div>
              <div>
                <Muted className="text-xs">End</Muted>
                <Text>{toReadableDate(endAt)}</Text>
              </div>
              <div>
                <Muted className="text-xs">Vehicle ID</Muted>
                <Text>{booking.vehicle ?? booking.vehicleId ?? "N/A"}</Text>
              </div>
              <div>
                <Muted className="text-xs">Package ID</Muted>
                <Text>{booking.package ?? "N/A"}</Text>
              </div>
              <div>
                <Muted className="text-xs">Total amount</Muted>
                <Text>{booking.total_amount ?? "N/A"}</Text>
              </div>
              <div>
                <Muted className="text-xs">Created</Muted>
                <Text>{toReadableDate(booking.created_at)}</Text>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {canCancel ? (
                <Button variant="danger" loading={busy} onClick={() => void onCancel()}>
                  Cancel booking
                </Button>
              ) : null}
              {canConfirm ? (
                <Button loading={busy} onClick={() => void onConfirm()}>
                  Mark as confirmed
                </Button>
              ) : null}
              <Link href={backHref}>
                <Button variant="secondary">Back</Button>
              </Link>
            </div>

            {actor === "customer" ? (
              <Card className="space-y-2 p-4">
                <H3>Payment</H3>
                {payment ? (
                  <div className="space-y-1">
                    <Muted>
                      Latest payment ID: {payment.id} (
                      {payment.transaction_id ?? "transaction pending"})
                    </Muted>
                    <div>
                      <Badge>{payment.status}</Badge>
                    </div>
                  </div>
                ) : (
                  <Muted>No payment created yet.</Muted>
                )}

                {isPaid ? <Badge variant="success">Paid</Badge> : null}
                {canPayNow ? (
                  <Link href={payNowHref}>
                    <Button>Pay now</Button>
                  </Link>
                ) : null}
              </Card>
            ) : null}
          </>
        ) : null}
        {!loading && !booking && !error ? (
          <div className="space-y-3">
            <H3>Booking not found</H3>
            <Link href={backHref}>
              <Button variant="secondary">Back</Button>
            </Link>
          </div>
        ) : null}
      </CardBody>
    </Card>
  );
}
