"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { BookingsPanel } from "@/components/common/BookingsPanel";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { ROUTES } from "@/lib/constants";
import { listBookings } from "@/lib/bookings";
import type { Booking } from "@/types/booking";
import { H2, Muted } from "@/components/ui/Typography";

export default function HostBookingsPage(): JSX.Element {
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load(): Promise<void> {
      setLoading(true);
      setError("");
      try {
        const data = await listBookings();
        if (active) setBookings(data);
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
  }, []);

  return (
    <div className="space-y-8">
      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-3">
          <H2>Manage bookings</H2>
          <Link href={ROUTES.HOST_DASHBOARD}>
            <Button size="sm" variant="secondary">
              Dashboard
            </Button>
          </Link>
        </CardHeader>
        <CardBody>
          <Muted>Review and confirm incoming requests. Bookings are grouped by status.</Muted>
        </CardBody>
      </Card>

      {loading ? (
        <Card>
          <CardBody>
            <Muted>Loading bookings...</Muted>
          </CardBody>
        </Card>
      ) : error ? (
        <Card>
          <CardBody>
            <p className="text-danger text-sm">{error}</p>
          </CardBody>
        </Card>
      ) : (
        <>
          <BookingsPanel
            title="Needs confirmation"
            emptyText="No bookings need confirmation."
            detailBasePath="/host/bookings"
            initialBookings={bookings ?? []}
            enableClientFilters
            filters={{ status: "pending", sort: "newest" }}
            hideBrowseLink
          />
          <BookingsPanel
            title="Confirmed upcoming"
            emptyText="No confirmed upcoming bookings."
            detailBasePath="/host/bookings"
            initialBookings={bookings ?? []}
            enableClientFilters
            filters={{ status: "confirmed", sort: "newest" }}
            hideBrowseLink
          />
          <BookingsPanel
            title="Cancelled"
            emptyText="No cancelled bookings."
            detailBasePath="/host/bookings"
            initialBookings={bookings ?? []}
            enableClientFilters
            filters={{ status: "cancelled", sort: "newest" }}
            hideBrowseLink
          />
        </>
      )}
    </div>
  );
}
