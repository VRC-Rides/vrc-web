"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

import { BookingList } from "@/components/features/BookingList";
import { TodoList, useTodo } from "@/components/features/TodoList";
import { Async, Empty, Loading, PageTitle } from "@/components/common/States";
import { Tabs } from "@/components/ui/Tabs";
import { useLoad } from "@/hooks/useLoad";
import { ROUTES } from "@/lib/constants";
import { bookings, cars, rows, type Booking, type Paged } from "@/lib/vrc";

const TRIP_KINDS = [
  "booking_request",
  "payment_due",
  "trip_starting",
  "trip_ending",
  "check_in_needed",
  "check_out_needed",
  "difference_to_accept",
  "deposit_card_needed",
  "claim_to_answer",
  "review_to_write",
  "license_needed",
];

function Trips(): JSX.Element {
  const router = useRouter();
  const params = useSearchParams();
  // The "Bookings of my cars" list is only for people who have cars.
  const myCars = useLoad(() => cars.mine());
  const hasCars = (myCars.data?.length ?? 0) > 0;
  // An owner who has never rented sees hosting only: no "My trips" tab, no renter wording.
  const myTrips = useLoad(() => bookings.list({ as: "renter" }));
  const rents = !myTrips.data || rows(myTrips.data).length > 0;
  const hostOnly = hasCars && !rents;
  const side = hasCars && (hostOnly || params.get("as") === "owner") ? "owner" : "renter";
  const [when, setWhen] = useState<"upcoming" | "past">("upcoming");
  const { items } = useTodo();
  const { data, loading, error, reload } = useLoad(
    () => bookings.list({ as: side, when }),
    [side, when],
  );
  const shown = (d: Paged<Booking>): Booking[] =>
    rows(d).filter(
      (b) => when === "past" || !["cancelled", "expired", "declined"].includes(b.status),
    );
  return (
    <div className="space-y-fl-m">
      <PageTitle
        title={side === "owner" ? "Requests and bookings" : "Trips"}
        subtitle={
          hostOnly
            ? "Requests for your cars, bookings of your cars, and what to do next."
            : hasCars
              ? "Cars you have booked, bookings of your cars, and what to do next."
              : "Cars you have booked, and what to do next."
        }
      />
      <TodoList items={items} kinds={TRIP_KINDS} />
      {hasCars && !hostOnly ? (
        <Tabs
          label="Whose trips"
          value={side}
          onChange={(v) =>
            router.replace(v === "owner" ? `${ROUTES.RENTING}?as=owner` : ROUTES.RENTING)
          }
          options={[
            { value: "renter", label: "My trips" },
            { value: "owner", label: "Bookings of my cars" },
          ]}
        />
      ) : null}
      <div>
        <Tabs
          className="mb-fl-m"
          label="When"
          value={when}
          onChange={setWhen}
          options={[
            { value: "upcoming", label: "Upcoming" },
            { value: "past", label: "Past" },
          ]}
        />
        <Async loading={loading} error={error} data={data} onRetry={reload}>
          {(d) =>
            shown(d).length ? (
              <BookingList items={shown(d)} side={side} />
            ) : side === "owner" ? (
              <Empty
                message={
                  when === "upcoming"
                    ? "No bookings of your cars yet. When a renter books, it shows here."
                    : "Finished bookings of your cars will show up here."
                }
                action={{ label: "See my cars", href: ROUTES.MY_CARS }}
              />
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
    </div>
  );
}

export default function RentingPage(): JSX.Element {
  return (
    <Suspense fallback={<Loading />}>
      <Trips />
    </Suspense>
  );
}
