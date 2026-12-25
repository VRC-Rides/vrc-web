"use client";

import { useState } from "react";

import { BookingList } from "@/components/features/BookingList";
import { Async, Empty, PageTitle } from "@/components/common/States";
import { useLoad } from "@/hooks/useLoad";
import { ROUTES } from "@/lib/constants";
import { bookings, rows } from "@/lib/vrc";
import { Tabs } from "@/components/ui/Tabs";

export default function RentingPage(): JSX.Element {
  const [when, setWhen] = useState<"upcoming" | "past">("upcoming");
  const { data, loading, error, reload } = useLoad(
    () => bookings.list({ as: "renter", when }),
    [when],
  );
  return (
    <div>
      <PageTitle title="Renting" subtitle="Cars you have booked." />
      <Tabs
        className="mb-fl-m"
        label="Trips"
        value={when}
        onChange={setWhen}
        options={[
          { value: "upcoming", label: "Upcoming" },
          { value: "past", label: "Past" },
        ]}
      />
      <Async loading={loading} error={error} data={data} onRetry={reload}>
        {(d) =>
          rows(d).length ? (
            <BookingList items={rows(d)} side="renter" />
          ) : (
            <Empty
              message={
                when === "upcoming"
                  ? "No upcoming trips. Find a classic and pick your dates."
                  : "Your finished trips will show up here."
              }
              action={{ label: "Find a car", href: ROUTES.VEHICLES }}
            />
          )
        }
      </Async>
    </div>
  );
}
