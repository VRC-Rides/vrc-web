"use client";

import Link from "next/link";

import { BookingList } from "@/components/features/BookingList";
import { Loading, Notice, PageTitle } from "@/components/common/States";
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

  if (loading || !data) return <Loading />;
  const unpaid = data.trips.filter((b) => b.can_pay);
  const carsNeedingWork = data.cars.filter((c) => !c.is_listed);

  return (
    <div className="space-y-6">
      <PageTitle
        title={`Hi${user?.first_name ? `, ${user.first_name}` : ""}`}
        subtitle="Everything you rent, list, sell and buy in one place."
      />
      {unpaid.map((b) => (
        <Notice key={b.id} tone="warning">
          Pay for {b.vehicle_name} to confirm your booking.{" "}
          <Link className="underline" href={`${ROUTES.BOOKING_PAYMENT}?bookingId=${b.id}`}>
            Pay now
          </Link>
        </Notice>
      ))}
      {data.requests.length ? (
        <Notice tone="warning">
          {data.requests.length} booking request{data.requests.length === 1 ? "" : "s"} waiting for
          your answer.{" "}
          <Link className="underline" href={bookingHref(data.requests[0].id)}>
            Review
          </Link>
        </Notice>
      ) : null}
      {data.offers.length ? (
        <Notice tone="warning">
          {data.offers.length} offer{data.offers.length === 1 ? "" : "s"} waiting for your reply.{" "}
          <Link className="underline" href={ROUTES.BUYING}>
            See offers
          </Link>
        </Notice>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Upcoming trips", value: data.trips.length, href: ROUTES.RENTING },
          { label: "My cars", value: data.cars.length, href: ROUTES.MY_CARS },
          { label: "Offers to answer", value: data.offers.length, href: ROUTES.BUYING },
          { label: "Unread messages", value: data.unread, href: ROUTES.MESSAGES },
        ].map((s) => (
          <Link key={s.label} href={s.href}>
            <Card className="p-4">
              <p className="text-textMuted text-sm">{s.label}</p>
              <p className="text-2xl font-semibold">{s.value}</p>
            </Card>
          </Link>
        ))}
      </div>
      {carsNeedingWork.length ? (
        <Card>
          <h2 className="mb-2 font-semibold">Finish listing your cars</h2>
          <ul className="space-y-1 text-sm">
            {carsNeedingWork.map((c) => (
              <li key={c.id}>
                <Link className="text-primary underline" href={`${ROUTES.MY_CARS}/${c.id}`}>
                  {c.name}
                </Link>{" "}
                —{" "}
                {c.checklist
                  .filter((i) => !i.done)
                  .map((i) => i.label)
                  .join("; ")}
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
      <section>
        <h2 className="mb-3 font-semibold">Your next trips</h2>
        {data.trips.length ? (
          <BookingList items={data.trips.slice(0, 3)} side="renter" />
        ) : (
          <p className="text-textMuted text-sm">
            No upcoming trips.{" "}
            <Link className="text-primary underline" href={ROUTES.VEHICLES}>
              Find a car to rent
            </Link>
          </p>
        )}
      </section>
    </div>
  );
}
