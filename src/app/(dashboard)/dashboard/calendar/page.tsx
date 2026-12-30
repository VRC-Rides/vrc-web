"use client";

import { OwnerCalendar } from "@/components/features/OwnerCalendar";
import { PageTitle } from "@/components/common/States";

export default function CalendarPage(): JSX.Element {
  return (
    <div className="space-y-fl-m">
      <PageTitle title="Calendar" subtitle="Bookings and blocked days of your cars." />
      <OwnerCalendar hideTitle />
    </div>
  );
}
