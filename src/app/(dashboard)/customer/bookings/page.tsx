"use client";

import { useState } from "react";
import Link from "next/link";

import { BookingsPanel } from "@/components/common/BookingsPanel";
import { BookingFilters } from "@/components/features/BookingFilters";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { ROUTES } from "@/lib/constants";
import type { BookingFiltersState } from "@/types/booking";
import { H2, Muted } from "@/components/ui/Typography";

const INITIAL_FILTERS: BookingFiltersState = {
  status: "all",
  query: "",
  sort: "newest",
};

export default function CustomerBookingsPage(): JSX.Element {
  const [filters, setFilters] = useState<BookingFiltersState>(INITIAL_FILTERS);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-3">
          <H2>My Bookings</H2>
          <Link href={ROUTES.CUSTOMER_DASHBOARD}>
            <Button size="sm" variant="secondary">
              Dashboard
            </Button>
          </Link>
        </CardHeader>
        <CardBody>
          <Muted>Search, filter, and manage your booking history.</Muted>
        </CardBody>
      </Card>

      <BookingFilters filters={filters} onFiltersChange={setFilters} showDateRange />

      <BookingsPanel
        title="Bookings"
        emptyText="No bookings match your filters."
        detailBasePath="/customer/bookings"
        showPaymentStatus
        enableClientFilters
        filters={filters}
        hideBrowseLink
      />
    </div>
  );
}
