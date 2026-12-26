"use client";

import Link from "next/link";

import { BookingList } from "@/components/features/BookingList";
import { Empty, ListSkeleton, Notice, PageTitle } from "@/components/common/States";
import { Card } from "@/components/ui/Card";
import { useLoad } from "@/hooks/useLoad";
import { bookingHref, ROUTES } from "@/lib/constants";
import { bookings, cars, inbox, market, rows } from "@/lib/vrc";
import { useAuth } from "@/providers/AuthProvider";

export default function DashboardHome(): JSX.Element {
  const { user } = useAuth();
  const { data, loading } = useLoad(async () => {
    const [trips, requests, myCars, offers, convs] = await Promise.all([
      bookings.list({ as: "renter", when: "upcoming" }),
      bookings.list({ as: "owner", status: "requested" }),
      cars.mine(),
      market.myOffers(),
      inbox.list(),
    ]);
    return {
      data: {
        trips: rows(trips.data).filter(
          (b) => !["cancelled", "expired", "declined"].includes(b.status),
        ),
        requests: rows(requests.data),
        cars: myCars.data,
        offers: rows(offers.data).filter((o) => o.can_respond),
        unread: rows(convs.data).reduce((n, c) => n + c.unread_count, 0),
      },
    };
  });

  if (loading || !data) return <ListSkeleton rows={4} />;
  const unpaid = data.trips.filter((b) => b.can_pay);
  const carsNeedingWork = data.cars.filter((c) => !c.is_listed);

  return (
    <div className="space-y-fl-m">
      <PageTitle
        title={`Hi${user?.first_name ? `, ${user.first_name}` : ""}`}
        subtitle="Everything you rent, list, sell and buy in one place."
      />
      {unpaid.map((b) => (
        <Notice key={b.id} tone="warning">
          Pay for {b.vehicle_name} to confirm your booking.{" "}
          <Link className="link" href={`${ROUTES.BOOKING_PAYMENT}?bookingId=${b.id}`}>
            Pay now
          </Link>
        </Notice>
      ))}
      {data.requests.length ? (
        <Notice tone="warning">
          {data.requests.length} booking request{data.requests.length === 1 ? "" : "s"} waiting for
          your answer.{" "}
          <Link className="link" href={bookingHref(data.requests[0].id)}>
            Review
          </Link>
        </Notice>
      ) : null}
      {data.offers.length ? (
        <Notice tone="warning">
          {data.offers.length} offer{data.offers.length === 1 ? "" : "s"} waiting for your reply.{" "}
          <Link className="link" href={ROUTES.BUYING}>
            See offers
          </Link>
        </Notice>
      ) : null}
      <div className="gap-fl-s grid grid-cols-[repeat(auto-fit,minmax(min(100%,calc(11*var(--u))),1fr))]">
        {[
          { label: "Upcoming trips", value: data.trips.length, href: ROUTES.RENTING },
          { label: "My cars", value: data.cars.length, href: ROUTES.MY_CARS },
          { label: "Offers to answer", value: data.offers.length, href: ROUTES.BUYING },
          { label: "Unread messages", value: data.unread, href: ROUTES.MESSAGES },
        ].map((s) => (
          <Link key={s.label} href={s.href} className="group block rounded-md">
            <Card className="group-hover:border-text/40 h-full transition-colors">
              <p className="text-textMuted text-sm">{s.label}</p>
              <p className="price t-h2 mt-1">{s.value}</p>
            </Card>
          </Link>
        ))}
      </div>
      {carsNeedingWork.length ? (
        <Card>
          <h2 className="t-card mb-2">Finish listing your cars</h2>
          <ul className="space-y-2">
            {carsNeedingWork.map((c) => (
              <li key={c.id}>
                <Link className="link" href={`${ROUTES.MY_CARS}/${c.id}`}>
                  {c.name}
                </Link>
                {": "}
                {c.checklist
                  .filter((i) => !i.done)
                  .map((i) => i.todo ?? i.label)
                  .join("; ")}
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
      <section>
        <h2 className="t-h3 mb-fl-s">Your next trips</h2>
        {data.trips.length ? (
          <BookingList items={data.trips.slice(0, 3)} side="renter" />
        ) : (
          <Empty
            message="No upcoming trips yet. Find a classic and pick your dates."
            action={{ label: "Find a car to rent", href: ROUTES.VEHICLES }}
          />
        )}
      </section>
    </div>
  );
}
