import Link from "next/link";
import { notFound } from "next/navigation";

import { AreaMap } from "@/components/features/AreaMap";
import { BookingWidget } from "@/components/features/BookingWidget";
import { CarCard } from "@/components/features/Cards";
import { FavoriteButton } from "@/components/features/FavoriteButton";
import { Gallery } from "@/components/features/Gallery";
import { JumpBar } from "@/components/features/JumpBar";
import { MAPBOX_TOKEN } from "@/lib/env";
import { localDate, money, placeName, POLICY_REFUND } from "@/lib/format";
import { toArea } from "@/lib/map";
import { serverGet } from "@/lib/server-api";
import { rows, type BusyRange, type Paged, type Review, type Vehicle } from "@/lib/vrc";

function Section({ title, children }: { title: string; children: React.ReactNode }): JSX.Element {
  return (
    <section className="border-border border-t py-[clamp(1.4rem,1.8vw,2.6rem)]">
      <h2 className="t-h3 mb-[0.5em]">{title}</h2>
      {children}
    </section>
  );
}

/**
 * The car page body for /vehicles/[id]. Calls notFound() when the car doesn't exist.
 */
export async function CarDetailView({ id }: { id: string }): Promise<JSX.Element> {
  const [car, busy, reviewData] = await Promise.all([
    serverGet<Vehicle>(`/api/vehicles/${id}/`, 30),
    serverGet<BusyRange[]>(`/api/vehicles/${id}/calendar/`, 30),
    serverGet<Paged<Review>>(`/api/reviews/?vehicle=${id}`, 120),
  ]);
  if (!car) notFound();
  const [sameEra, everyone] = await Promise.all([
    serverGet<Paged<Vehicle>>(`/api/vehicles/?era=${car.era}`, 120),
    serverGet<Paged<Vehicle>>(`/api/vehicles/`, 120),
  ]);
  const others = [...rows(sameEra), ...rows(everyone)].filter(
    (c, i, all) => c.id !== car.id && all.findIndex((x) => x.id === c.id) === i,
  );
  const similar = others.slice(0, 4);
  const reviews = rows(reviewData);
  const name = `${car.make} ${car.model}`;
  const title = `${car.year} ${name}${car.trim ? ` ${car.trim}` : ""}`;
  const approxArea = MAPBOX_TOKEN
    ? toArea(car.id, car.approx_latitude, car.approx_longitude, title)
    : null;
  const unit = car.distance_unit;
  const facts: [string, string | null][] = [
    ["Year", String(car.year)],
    [
      "Gearbox",
      car.transmission ? car.transmission[0].toUpperCase() + car.transmission.slice(1) : null,
    ],
    ["Seats", car.seats ? String(car.seats) : null],
    ["Odometer", car.mileage ? `${car.mileage.toLocaleString("en-US")} ${unit}` : null],
    [
      "Condition",
      car.condition
        ? car.condition[0].toUpperCase() + car.condition.slice(1).replaceAll("_", " ")
        : null,
    ],
    ["Fuel", car.fuel ? car.fuel[0].toUpperCase() + car.fuel.slice(1) : null],
    ["Who drives", car.drive_mode === "chauffeur_only" ? "The owner" : "You"],
  ];
  const rules: [string, string][] = [
    [
      "Distance",
      car.daily_distance_limit
        ? `${car.daily_distance_limit} ${unit} a day included`
        : "No daily limit",
    ],
    [
      "Pickup and return",
      `10:00 local time, minimum ${car.min_days} day${car.min_days === 1 ? "" : "s"}`,
    ],
    ...(car.drive_mode === "chauffeur_only"
      ? []
      : ([["Drivers", `${car.min_renter_age} or older, licence checked by VRC Rides`]] as [
          string,
          string,
        ][])),
    ...(Number(car.security_deposit)
      ? ([
          [
            "Deposit",
            `${money(car.security_deposit, car.currency)} held on your card, not charged unless there is damage`,
          ],
        ] as [string, string][])
      : []),
    ["Refunds", POLICY_REFUND[car.cancellation_policy] ?? car.cancellation_policy],
  ];
  return (
    <>
      <div className="px-gutter flex items-end justify-between gap-4 pb-[clamp(1.1rem,1.5vw,2rem)]">
        <div>
          <nav aria-label="Breadcrumb" className="text-textMuted text-sm">
            <Link href="/vehicles" className="hover:text-text">
              Rent a classic
            </Link>
            {" / "}
            <Link
              href={`/vehicles?where=${encodeURIComponent(car.city)}`}
              className="hover:text-text"
            >
              {car.city}
            </Link>
          </nav>
          <h1 className="t-h1">
            {car.year} {name}
            {car.trim ? <span className="text-textMuted"> {car.trim}</span> : null}
          </h1>
          <p className="text-textMuted">{placeName(car.city, car.state)}</p>
        </div>
        <FavoriteButton vehicle={car.id} />
      </div>

      <Gallery images={car.images} title={title} />

      <div className="px-gutter grid items-start gap-[clamp(2rem,5vw,8rem)] pt-[clamp(1.8rem,2.6vw,4rem)] pb-[clamp(2.5rem,3.6vw,6rem)] lg:grid-cols-[minmax(0,1fr)_minmax(20rem,28%)]">
        <div>
          <dl className="grid grid-cols-[repeat(auto-fit,minmax(8em,1fr))] gap-x-6 gap-y-5 pb-7">
            {facts
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <div key={k}>
                  <dt className="text-textMuted text-sm">{k}</dt>
                  <dd className="mt-[0.1em] text-lg font-semibold">{v}</dd>
                </div>
              ))}
          </dl>

          {car.description ? (
            <Section title="About this car">
              <p className="measure whitespace-pre-line">{car.description}</p>
            </Section>
          ) : null}

          {car.owner ? (
            <Section title="The owner">
              <p className="measure">
                <strong>{car.owner.name}</strong>
                {car.owner.approved ? ", identity verified" : ""}.{" "}
                {car.owner.member_since
                  ? `On VRC Rides since ${new Date(car.owner.member_since).getFullYear()}.`
                  : "New on VRC Rides."}
                {car.owner.rating
                  ? ` Rated ${car.owner.rating.toFixed(1)} out of 5 by ${car.owner.review_count} ${car.owner.review_count === 1 ? "renter" : "renters"}.`
                  : ""}{" "}
                You can message the owner once you have a booking.
              </p>
            </Section>
          ) : null}

          <Section title="Rules">
            <dl className="grid gap-x-[1.5em] gap-y-[0.15em] sm:grid-cols-[11em_1fr] sm:gap-y-[0.7em]">
              {rules.map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="font-semibold">{k}</dt>
                  <dd className="text-textMuted mb-3 sm:mb-0">{v}</dd>
                </div>
              ))}
            </dl>
          </Section>

          {approxArea ? (
            <Section title="Where it is">
              <AreaMap areas={[approxArea]} height={300} />
              <p className="text-textMuted mt-3">
                The circle shows the general area only. The exact pickup address is shared after
                your booking is confirmed.
              </p>
            </Section>
          ) : null}

          {reviews.length ? (
            <Section title={`Reviews (${reviews.length})`}>
              <ul className="space-y-6">
                {reviews.map((r) => (
                  <li key={r.id}>
                    <p>
                      <strong>{r.author_name}</strong>
                      <span className="text-textMuted">, {r.rating} out of 5</span>
                    </p>
                    {r.comment ? <p className="measure mt-1">{r.comment}</p> : null}
                    <p className="text-textMuted mt-1 text-sm">{localDate(r.created_at)}</p>
                  </li>
                ))}
              </ul>
            </Section>
          ) : null}
        </div>

        <aside id="book" className="lg:sticky lg:top-6">
          <BookingWidget car={car} busy={busy ?? []} />
        </aside>
      </div>

      {similar.length ? (
        <section className="bg-muted px-gutter section-y">
          <h2 className="t-h2 mb-[clamp(1.1rem,1.6vw,2.4rem)]">More cars to drive</h2>
          <div className="grid-cards">
            {similar.slice(0, 3).map((c) => (
              <CarCard key={c.id} car={c} />
            ))}
          </div>
        </section>
      ) : null}
      <JumpBar
        targetId="book"
        price={money(car.daily_rate, car.currency)}
        note="a day"
        label="Choose dates"
      />
    </>
  );
}
