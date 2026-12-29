"use client";

import Link from "next/link";

import { BookingList } from "@/components/features/BookingList";
import { TodoList } from "@/components/features/TodoList";
import { Empty, ListSkeleton, PageTitle } from "@/components/common/States";
import { useLoad } from "@/hooks/useLoad";
import { ROUTES } from "@/lib/constants";
import { bookings, cars, market, rows, todo } from "@/lib/vrc";
import { useTradeBlock } from "@/lib/tradeBlock";
import { useAuth } from "@/providers/AuthProvider";

export default function DashboardHome(): JSX.Element {
  const { user } = useAuth();
  const block = useTradeBlock();
  const { data, loading } = useLoad(async () => {
    const [list, trips, myCars, myListings] = await Promise.all([
      todo.mine().catch(() => ({ data: { items: [] } })),
      bookings.list({ as: "renter", when: "upcoming" }),
      cars.mine(),
      market.mine(),
    ]);
    return {
      data: {
        items: list.data.items,
        trips: rows(trips.data).filter(
          (b) => !["cancelled", "expired", "declined", "completed"].includes(b.status),
        ),
        hasCars: myCars.data.length > 0,
        hasListings: myListings.data.length > 0,
      },
    };
  });

  if (loading || !data) return <ListSkeleton rows={4} />;
  const nothingYet = !data.trips.length && !data.hasCars && !data.hasListings && !data.items.length;
  // Something is set up, but nothing is booked or waiting: say what to do next.
  const quiet = !nothingYet && !data.trips.length && !data.items.length;

  return (
    <div className="space-y-fl-l">
      <PageTitle
        title={`Hi${user?.first_name ? `, ${user.first_name}` : ""}`}
        subtitle={
          data.items.length
            ? "Here is what needs you, with a button for each."
            : "Nothing needs you right now."
        }
      />
      <TodoList items={data.items} />
      {nothingYet ? (
        <Empty
          message="Nothing here yet. Find a classic to rent, or list your own."
          action={{ label: "Find a car to rent", href: ROUTES.VEHICLES }}
        />
      ) : null}
      {quiet ? (
        <Empty
          message="No trips coming up. Find a classic to rent, or list another car."
          action={{ label: "Find a car to rent", href: ROUTES.VEHICLES }}
        />
      ) : null}
      {data.trips.length ? (
        <section>
          <h2 className="t-h3 mb-fl-s">Your next trips</h2>
          <BookingList items={data.trips.slice(0, 3)} side="renter" />
          {data.trips.length > 3 ? (
            <p className="mt-fl-s">
              <Link className="link" href={ROUTES.RENTING}>
                See all trips
              </Link>
            </p>
          ) : null}
        </section>
      ) : null}
      {(nothingYet || quiet) && !block ? (
        <p className="text-textMuted">
          Own a classic?{" "}
          <Link className="link" href={ROUTES.MY_CARS_NEW}>
            Rent it out
          </Link>{" "}
          or{" "}
          <Link className="link" href={ROUTES.SELLING_NEW}>
            sell it
          </Link>
          .
        </p>
      ) : null}
    </div>
  );
}
