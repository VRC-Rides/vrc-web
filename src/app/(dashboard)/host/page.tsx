import Link from "next/link";

import { BookingsPanel } from "@/components/common/BookingsPanel";
import { ProfilePanel } from "@/components/common/ProfilePanel";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { ROUTES } from "@/lib/constants";
import { H2, Muted } from "@/components/ui/Typography";

export default function HostDashboardPage(): JSX.Element {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-3">
          <H2>Host Dashboard</H2>
          <Link href={ROUTES.HOST_BOOKINGS}>
            <Button size="sm" variant="secondary">
              Manage bookings
            </Button>
          </Link>
        </CardHeader>
        <CardBody>
          <Muted>Track incoming bookings across your organization vehicles.</Muted>
        </CardBody>
      </Card>
      <BookingsPanel
        title="Organization bookings"
        emptyText="No bookings received yet."
        detailBasePath="/host/bookings"
        initialLimit={8}
      />
      <ProfilePanel />
    </div>
  );
}
