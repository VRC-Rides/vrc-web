"use client";

import { useState } from "react";

import { BookingList } from "@/components/features/BookingList";
import { Async, Empty, PageTitle } from "@/components/common/States";
import { useLoad } from "@/hooks/useLoad";
import { ROUTES } from "@/lib/constants";
import { bookings, rows } from "@/lib/vrc";
import { cn } from "@/lib/utils";

export default function RentingPage(): JSX.Element {
  const [when, setWhen] = useState<"upcoming" | "past">("upcoming");
  const { data, loading, error, reload } = useLoad(
    () => bookings.list({ as: "renter", when }),
    [when],
  );
  return (
    <div>
      <PageTitle title="Renting" subtitle="Cars you have booked." />
      <div role="tablist" className="mb-4 flex gap-2">
        {(["upcoming", "past"] as const).map((w) => (
          <button
            key={w}
            role="tab"
            aria-selected={when === w}
            onClick={() => setWhen(w)}
            className={cn(
              "rounded-md px-3 py-1.5 text-sm capitalize",
              when === w ? "bg-primary text-white" : "bg-muted",
            )}
          >
            {w}
          </button>
        ))}
      </div>
      <Async loading={loading} error={error} data={data} onRetry={reload}>
        {(d) =>
          rows(d).length ? (
            <BookingList items={rows(d)} side="renter" />
          ) : (
            <Empty
              message={when === "upcoming" ? "No upcoming trips." : "No past trips yet."}
              action={{ label: "Find a car", href: ROUTES.VEHICLES }}
            />
          )
        }
      </Async>
    </div>
  );
}
