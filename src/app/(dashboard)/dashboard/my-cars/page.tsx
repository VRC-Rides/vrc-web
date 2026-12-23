/* eslint-disable @next/next/no-img-element -- photos come from the API's media host */
"use client";

import Link from "next/link";

import { BookingList } from "@/components/features/BookingList";
import { photoUrl } from "@/components/features/Cards";
import { Async, Empty, PageTitle, StatusBadge } from "@/components/common/States";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useLoad } from "@/hooks/useLoad";
import { ROUTES } from "@/lib/constants";
import { money } from "@/lib/format";
import { bookings, cars, rows } from "@/lib/vrc";

export default function MyCarsPage(): JSX.Element {
  const list = useLoad(() => cars.mine());
  const upcoming = useLoad(() => bookings.list({ as: "owner", when: "upcoming" }));
  return (
    <div className="space-y-8">
      <PageTitle
        title="My cars"
        subtitle="Cars you rent out, and their bookings."
        actions={
          <Link href={ROUTES.MY_CARS_NEW}>
            <Button>List a car</Button>
          </Link>
        }
      />
      <Async loading={list.loading} error={list.error} data={list.data} onRetry={list.reload}>
        {(items) =>
          items.length ? (
            <div className="grid gap-4 md:grid-cols-2">
              {items.map((c) => (
                <Link key={c.id} href={`${ROUTES.MY_CARS}/${c.id}`}>
                  <Card className="hover:border-primary/40 flex gap-4 p-4">
                    <img
                      src={photoUrl(c.images, c.era)}
                      alt=""
                      className="h-20 w-28 rounded-md object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{c.name}</p>
                      <p className="text-textMuted text-sm">
                        {c.daily_rate ? `${money(c.daily_rate, c.currency)} / day` : "No price yet"}{" "}
                        · {c.city}
                      </p>
                      <div className="mt-1">
                        {c.is_listed ? (
                          <StatusBadge status="active" />
                        ) : (
                          <span className="text-warning text-sm">
                            Not listed: {c.checklist.filter((i) => !i.done).length} step(s) left
                          </span>
                        )}
                      </div>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          ) : (
            <Empty
              message="You haven't listed a car yet."
              action={{ label: "List my car", href: ROUTES.MY_CARS_NEW }}
            />
          )
        }
      </Async>
      <section>
        <h2 className="mb-3 font-semibold">Upcoming bookings of my cars</h2>
        <Async
          loading={upcoming.loading}
          error={upcoming.error}
          data={upcoming.data}
          onRetry={upcoming.reload}
        >
          {(d) =>
            rows(d).length ? (
              <BookingList items={rows(d)} side="owner" />
            ) : (
              <p className="text-textMuted text-sm">No upcoming bookings.</p>
            )
          }
        </Async>
      </section>
    </div>
  );
}
