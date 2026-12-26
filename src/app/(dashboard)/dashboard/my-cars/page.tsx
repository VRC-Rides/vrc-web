"use client";

import Link from "next/link";

import { BookingList } from "@/components/features/BookingList";
import { CarPhoto, photoUrl } from "@/components/features/Cards";
import { Async, Empty, PageTitle, StatusBadge } from "@/components/common/States";
import { buttonClass } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useLoad } from "@/hooks/useLoad";
import { ROUTES } from "@/lib/constants";
import { money } from "@/lib/format";
import { bookings, cars, rows } from "@/lib/vrc";

export default function MyCarsPage(): JSX.Element {
  const list = useLoad(() => cars.mine());
  const upcoming = useLoad(() => bookings.list({ as: "owner", when: "upcoming" }));
  return (
    <div className="space-y-fl-l">
      <PageTitle
        title="My cars"
        subtitle="Cars you rent out, and their bookings."
        actions={
          <Link href={ROUTES.MY_CARS_NEW} className={buttonClass("primary", "md")}>
            List a car
          </Link>
        }
      />
      <Async loading={list.loading} error={list.error} data={list.data} onRetry={list.reload}>
        {(items) =>
          items.length ? (
            <div className="gap-fl-s grid grid-cols-[repeat(auto-fill,minmax(min(100%,calc(22*var(--u))),1fr))]">
              {items.map((c) => (
                <Link
                  key={c.id}
                  href={`${ROUTES.MY_CARS}/${c.id}`}
                  className="group block min-w-0 rounded-md"
                >
                  <Card className="group-hover:border-text/40 flex gap-4 transition-colors">
                    <CarPhoto
                      src={photoUrl(c.images)}
                      alt=""
                      sizes="aspect-[4/3] w-28 shrink-0"
                      className="rounded-md text-sm"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="t-card break-words">{c.name}</p>
                      <p className="text-textMuted text-sm">
                        {c.daily_rate ? `${money(c.daily_rate, c.currency)} / day` : "No price yet"}
                        , {c.city}
                      </p>
                      <div className="mt-1">
                        {c.is_listed ? (
                          <StatusBadge status="active" />
                        ) : (
                          <span className="text-warning text-sm font-semibold">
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
        <h2 className="t-h3 mb-fl-s">Upcoming bookings of my cars</h2>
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
              <p className="text-textMuted">
                No upcoming bookings yet. Once a renter books, it shows here.
              </p>
            )
          }
        </Async>
      </section>
    </div>
  );
}
