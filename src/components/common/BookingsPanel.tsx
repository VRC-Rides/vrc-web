"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { ROUTES } from "@/lib/constants";
import { filterAndSortBookings } from "@/lib/booking-filters";
import { listBookings } from "@/lib/bookings";
import { listPayments } from "@/lib/payments";
import type { Booking, BookingFiltersState } from "@/types/booking";
import type { Payment } from "@/types/payment";
import { H3, Muted, Text } from "@/components/ui/Typography";

interface BookingsPanelProps {
  title: string;
  emptyText: string;
  detailBasePath: string;
  showPaymentStatus?: boolean;
  /** When set, show only this many items (dashboard summary). Omit for full list. */
  initialLimit?: number;
  /** When true, apply filters/sort from filters prop (client-side). */
  enableClientFilters?: boolean;
  /** Used when enableClientFilters is true. Status/query/sort/from/to. */
  filters?: Partial<BookingFiltersState>;
  /** When provided, use this list instead of fetching (e.g. host page single fetch). */
  initialBookings?: Booking[] | null;
  /** Hide "Browse vehicles" link when on full bookings page. */
  hideBrowseLink?: boolean;
}

function formatDate(value?: string): string {
  if (!value) {
    return "TBD";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleString();
}

const DEFAULT_FILTERS: BookingFiltersState = {
  status: "all",
  query: "",
  sort: "newest",
};

export function BookingsPanel({
  title,
  emptyText,
  detailBasePath,
  showPaymentStatus = false,
  initialLimit,
  enableClientFilters = false,
  filters: filtersProp,
  initialBookings,
  hideBrowseLink = false,
}: BookingsPanelProps): JSX.Element {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [paymentsByBookingId, setPaymentsByBookingId] = useState<Record<string, Payment>>({});
  const [loading, setLoading] = useState(typeof initialBookings === "undefined");
  const [error, setError] = useState("");

  useEffect(() => {
    if (initialBookings !== undefined) {
      setBookings(Array.isArray(initialBookings) ? initialBookings : []);
      setLoading(false);
    }
  }, [initialBookings]);

  useEffect(() => {
    if (initialBookings !== undefined) {
      let cancelled = false;
      if (showPaymentStatus) {
        void (async () => {
          try {
            const payments = await listPayments();
            if (cancelled) return;
            const map: Record<string, Payment> = {};
            const sorted = [...payments].sort((a, b) =>
              String(a.created_at ?? "").localeCompare(String(b.created_at ?? "")),
            );
            sorted.forEach((payment) => {
              const bookingId = String(payment.booking ?? payment.bookingId ?? "");
              if (bookingId) map[bookingId] = payment;
            });
            setPaymentsByBookingId(map);
          } catch {
            // non-fatal
          }
        })();
        return () => {
          cancelled = true;
        };
      }
      return undefined;
    }
    return undefined;
  }, [initialBookings, showPaymentStatus]);

  useEffect(() => {
    if (initialBookings !== undefined) return;
    let active = true;
    async function load(): Promise<void> {
      setLoading(true);
      setError("");
      try {
        const data = await listBookings();
        if (active) setBookings(data);
        if (active && showPaymentStatus) {
          const payments = await listPayments();
          const map: Record<string, Payment> = {};
          const sorted = [...payments].sort((a, b) =>
            String(a.created_at ?? "").localeCompare(String(b.created_at ?? "")),
          );
          sorted.forEach((payment) => {
            const bookingId = String(payment.booking ?? payment.bookingId ?? "");
            if (bookingId) map[bookingId] = payment;
          });
          setPaymentsByBookingId(map);
        }
      } catch {
        if (active) setError("Unable to load bookings right now.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [showPaymentStatus, initialBookings]);

  const displayedBookings = useMemo(() => {
    const effectiveFilters: BookingFiltersState =
      enableClientFilters && filtersProp ? { ...DEFAULT_FILTERS, ...filtersProp } : DEFAULT_FILTERS;
    let list = enableClientFilters ? filterAndSortBookings(bookings, effectiveFilters) : bookings;
    if (typeof initialLimit === "number" && initialLimit > 0) {
      list = list.slice(0, initialLimit);
    }
    return list;
  }, [bookings, enableClientFilters, filtersProp, initialLimit]);

  function paymentBadge(booking: Booking): JSX.Element | null {
    if (!showPaymentStatus) {
      return null;
    }
    const payment = paymentsByBookingId[String(booking.id)];
    if (!payment) {
      return <Badge>Unpaid</Badge>;
    }
    if (payment.status === "succeeded" || payment.status === "success") {
      return <Badge variant="success">Paid</Badge>;
    }
    if (payment.status === "pending") {
      return <Badge variant="warning">Pending</Badge>;
    }
    if (payment.status === "failed") {
      return <Badge variant="danger">Failed</Badge>;
    }
    return <Badge>{payment.status}</Badge>;
  }

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-center justify-between gap-3">
        <H3>{title}</H3>
        {!hideBrowseLink ? (
          <Link href={ROUTES.VEHICLES}>
            <Button size="sm" variant="secondary">
              Browse vehicles
            </Button>
          </Link>
        ) : null}
      </CardHeader>
      <CardBody className="space-y-3">
        {loading ? <Muted>Loading bookings...</Muted> : null}
        {!loading && error ? <p className="text-danger text-sm">{error}</p> : null}
        {!loading && !error && displayedBookings.length === 0 ? <Muted>{emptyText}</Muted> : null}
        {!loading && !error && displayedBookings.length > 0 ? (
          <div className="space-y-2">
            {displayedBookings.map((booking) => (
              <div
                key={String(booking.id)}
                className="border-border bg-surface flex flex-wrap items-center justify-between gap-3 rounded-md border p-3"
              >
                <div className="space-y-1">
                  <Text className="text-sm font-medium">Booking #{booking.id}</Text>
                  <Muted>From: {formatDate(booking.start_at ?? booking.startAt)}</Muted>
                  <Muted>To: {formatDate(booking.end_at ?? booking.endAt)}</Muted>
                </div>
                <div className="flex items-center gap-2">
                  <Badge>{booking.status}</Badge>
                  {paymentBadge(booking)}
                  <Link href={`${detailBasePath}/${booking.id}`}>
                    <Button size="sm" variant="secondary">
                      Open
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </CardBody>
    </Card>
  );
}
