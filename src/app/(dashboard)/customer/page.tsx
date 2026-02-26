import Link from "next/link";

import { BookingsPanel } from "@/components/common/BookingsPanel";
import { ProfilePanel } from "@/components/common/ProfilePanel";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { ROUTES } from "@/lib/constants";
import { H2, Muted } from "@/components/ui/Typography";

export default function CustomerDashboardPage(): JSX.Element {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-3">
          <H2>Customer Dashboard</H2>
          <Link href={ROUTES.CUSTOMER_BOOKINGS}>
            <Button size="sm" variant="secondary">
              View all bookings
            </Button>
          </Link>
        </CardHeader>
        <CardBody>
          <Muted>Manage your requests and recent bookings in one place.</Muted>
        </CardBody>
      </Card>
      <BookingsPanel
        title="Your bookings"
        emptyText="You do not have any bookings yet."
        detailBasePath="/customer/bookings"
        showPaymentStatus
        initialLimit={8}
      />
      <ProfilePanel />
    </div>
  );
}
