"use client";

import { OwnerCalendar } from "@/components/features/OwnerCalendar";
import { PageTitle } from "@/components/common/States";

export default function CalendarPage(): JSX.Element {
  return (
    <div className="space-y-fl-m">
      <PageTitle
        title="Calendar"
        subtitle="When your cars are booked, and the days you have blocked."
      />
      <OwnerCalendar />
    </div>
  );
}
