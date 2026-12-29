"use client";

import Link from "next/link";

import { BookingList } from "@/components/features/BookingList";
import { CarPhoto, photoUrl } from "@/components/features/Cards";
import { OwnerCalendar } from "@/components/features/OwnerCalendar";
import { TradeBlockNotice } from "@/components/features/TradeBlockNotice";
import { useTradeBlock } from "@/lib/tradeBlock";
import { TodoList, useTodo } from "@/components/features/TodoList";
import { Async, Empty, PageTitle, StatusBadge } from "@/components/common/States";
import { buttonClass } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useLoad } from "@/hooks/useLoad";
import { ROUTES } from "@/lib/constants";
import { money } from "@/lib/format";
import { bookings, cars, rows, type OwnerVehicle } from "@/lib/vrc";

const KINDS = [
  "booking_request",
  "listing_incomplete",
  "payouts_setup",
  "trip_starting",
  "trip_ending",
  "check_in_needed",
  "check_out_needed",
  "review_to_write",
];

/** Saved from the add-a-car steps but not finished: price or photos still missing. */
function isDraft(c: OwnerVehicle): boolean {
  return (
    !c.is_listed && c.checklist.some((i) => !i.done && ["daily_rate", "photo"].includes(i.code))
  );
}

const ENDED = ["cancelled", "expired", "declined"];
const live = <T extends { status: string }>(list: T[]): T[] =>
  list.filter((b) => !ENDED.includes(b.status));

function CarRow({ c }: { c: OwnerVehicle }): JSX.Element {
  const draft = isDraft(c);
  const left = c.checklist.filter((i) => !i.done);
  return (
    <Card className="flex gap-4" data-testid="car-row">
      <CarPhoto
        src={photoUrl(c.images)}
        alt=""
        sizes="aspect-[4/3] w-28 shrink-0"
        className="rounded-md text-sm"
      />
      <div className="min-w-0 flex-1 space-y-1">
        <p className="t-card break-words">
          <Link href={`${ROUTES.MY_CARS}/${c.id}`} className="hover:underline">
            {c.name}
          </Link>
        </p>
        <p className="text-textMuted text-sm">
          {c.daily_rate ? `${money(c.daily_rate, c.currency)} / day` : "No price yet"}
          {c.city ? `, ${c.city}` : ""}
        </p>
        {c.is_listed ? (
          <StatusBadge status="active" />
        ) : (
          <p className="text-warning text-sm font-semibold">
            {c.can_publish
              ? "Ready to publish. Open the car and press Publish."
              : `${draft ? "Draft. " : "Not listed. "}${left.length} ${left.length === 1 ? "step" : "steps"} left`}
          </p>
        )}
        {draft ? (
          <Link
            href={`${ROUTES.MY_CARS_NEW}?id=${c.id}`}
            className={buttonClass("primary", "sm", "mt-1")}
          >
            Continue
          </Link>
        ) : null}
      </div>
    </Card>
  );
}

export default function MyCarsPage(): JSX.Element {
  const block = useTradeBlock();
  const list = useLoad(() => cars.mine());
  const upcoming = useLoad(() => bookings.list({ as: "owner", when: "upcoming" }));
  const { items } = useTodo();
  return (
    <div className="space-y-fl-l">
      <PageTitle
        title="My cars"
        subtitle="Cars you rent out, what needs doing, and when they are booked."
        actions={
          block ? undefined : (
            <Link href={ROUTES.MY_CARS_NEW} className={buttonClass("primary", "md")}>
              List a car
            </Link>
          )
        }
      />
      {block ? <TradeBlockNotice block={block} /> : null}
      <TodoList items={items} kinds={KINDS} />
      <Async loading={list.loading} error={list.error} data={list.data} onRetry={list.reload}>
        {(items) =>
          items.length ? (
            <div className="gap-fl-s grid grid-cols-[repeat(auto-fill,minmax(min(100%,calc(22*var(--u))),1fr))]">
              {items.map((c) => (
                <CarRow key={c.id} c={c} />
              ))}
            </div>
          ) : (
            <Empty
              message="You have not listed a car yet. It takes about five minutes, and you can save and finish later."
              action={block ? undefined : { label: "List my car", href: ROUTES.MY_CARS_NEW }}
            />
          )
        }
      </Async>
      {list.data?.length ? <OwnerCalendar /> : null}
      {list.data?.length ? (
        <section>
          <h2 className="t-h3 mb-fl-s">Upcoming bookings of my cars</h2>
          <Async
            loading={upcoming.loading}
            error={upcoming.error}
            data={upcoming.data}
            onRetry={upcoming.reload}
          >
            {(d) =>
              live(rows(d)).length ? (
                <>
                  <BookingList items={live(rows(d)).slice(0, 5)} side="owner" />
                  {live(rows(d)).length > 5 ? (
                    <p className="mt-fl-s">
                      <Link className="link" href={`${ROUTES.RENTING}?as=owner`}>
                        See all bookings of my cars
                      </Link>
                    </p>
                  ) : null}
                </>
              ) : (
                <p className="text-textMuted">
                  No upcoming bookings yet. Once a renter books, it shows here.
                </p>
              )
            }
          </Async>
        </section>
      ) : null}
    </div>
  );
}
