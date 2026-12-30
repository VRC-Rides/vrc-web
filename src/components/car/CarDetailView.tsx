import { notFound } from "next/navigation";

import { AreaMap } from "@/components/features/AreaMap";
import { CarDistance } from "@/components/features/CarDistance";
import { BookingWidget } from "@/components/features/BookingWidget";
import { KeyFacts, ListingTop } from "@/components/car/ListingTop";
import { CarCard } from "@/components/features/Cards";
import { FavoriteButton } from "@/components/features/FavoriteButton";
import { JumpBar } from "@/components/features/JumpBar";
import { carDistance, localDate, money, placeName, POLICY_REFUND } from "@/lib/format";
import { toArea, type MapArea } from "@/lib/map";
import { photosOf } from "@/lib/photos";
import { DEFAULT_HOURS, timeLabel } from "@/lib/times";
import { serverGet } from "@/lib/server-api";
import { rows, type BusyRange, type Paged, type Review, type Vehicle } from "@/lib/vrc";

const cap = (v: string): string => (v ? v[0].toUpperCase() + v.slice(1) : v);

function Section({ title, children }: { title: string; children: React.ReactNode }): JSX.Element {
  return (
    <section className="border-border border-t py-[max(1.4rem,1.8vw)]">
      <h2 className="t-h3 mb-[0.5em]">{title}</h2>
      {children}
    </section>
  );
}

/**
 * The car page body for /vehicles/[id]. Calls notFound() when the car doesn't exist.
 */
export async function CarDetailView({
  id,
  from,
  dates,
}: {
  id: string;
  from?: string;
  dates?: { start?: string; end?: string; startTime?: string; endTime?: string };
}): Promise<JSX.Element> {
  const [car, busy, reviewData] = await Promise.all([
    serverGet<Vehicle>(`/api/vehicles/${id}/`, 30),
    serverGet<BusyRange[]>(`/api/vehicles/${id}/calendar/`, 30),
    serverGet<Paged<Review>>(`/api/reviews/?vehicle=${id}`, 120),
  ]);
  if (!car) notFound();
  const similar = (await serverGet<Vehicle[]>(`/api/vehicles/${id}/similar/`, 120)) ?? [];
  const reviews = rows(reviewData);
  const name = `${car.make} ${car.model}`;
  const title = `${car.year} ${name}${car.trim ? ` ${car.trim}` : ""}`;
  // The map shows the ZIP or postal area as a circle (a point only when the owner chose to show the address).
  const approxArea: MapArea | null = car.area
    ? {
        id: car.id,
        lat: car.area.lat,
        lng: car.area.lng,
        label: title,
        radius_m: car.area.radius_m,
        exact: car.area.exact,
      }
    : toArea(car.id, car.approx_latitude, car.approx_longitude, title);
  const exactShown = !!car.area?.exact;
  const facts: [string, string | null][] = [
    ["Year", String(car.year)],
    [
      "Transmission",
      car.transmission ? car.transmission[0].toUpperCase() + car.transmission.slice(1) : null,
    ],
    ["Seats", car.seats ? String(car.seats) : null],
    ["Mileage", car.mileage ? carDistance(car, car.mileage) : null],
    [
      "Condition",
      car.condition
        ? car.condition[0].toUpperCase() + car.condition.slice(1).replaceAll("_", " ")
        : null,
    ],
    ["Fuel", car.fuel ? car.fuel[0].toUpperCase() + car.fuel.slice(1) : null],
    ["Driving", car.drive_mode === "chauffeur_only" ? "The owner drives" : "Self-drive"],
  ];
  const rules: [string, string][] = [
    [
      "Distance",
      car.daily_distance_limit
        ? `${carDistance(car, car.daily_distance_limit)} a day included`
        : "No daily limit",
    ],
    [
      "Pickup and return",
      `${timeLabel((car.pickup_hours ?? DEFAULT_HOURS).start)} to ${timeLabel((car.pickup_hours ?? DEFAULT_HOURS).end)} local time, minimum ${car.min_days} day${car.min_days === 1 ? "" : "s"}. Each started 24 hours counts as one day.`,
    ],
    ...(car.turnaround_hours
      ? ([
          [
            "Between trips",
            `The owner keeps ${car.turnaround_hours} hour${car.turnaround_hours === 1 ? "" : "s"} free after each trip.`,
          ],
        ] as [string, string][])
      : []),
    ...(car.drive_mode === "chauffeur_only"
      ? []
      : ([["Drivers", `${car.min_renter_age} or older, driver's license checked by VRC Rides`]] as [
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
  const price = money(car.daily_rate, car.currency);
  return (
    <>
      <ListingTop
        from={from}
        crumbs={[
          { href: "/vehicles", label: "Rent a classic" },
          { href: `/vehicles?where=${encodeURIComponent(car.city)}`, label: car.city },
        ]}
        photos={photosOf(car.images)}
        title={title}
        price={`${price} a day`}
      >
        <div>
          <h1 className="t-h1">
            {car.year} {name}
            {car.trim ? <span className="text-textMuted"> {car.trim}</span> : null}
          </h1>
          <div className="mt-[0.35em] flex items-center justify-between gap-3">
            <div>
              <p className="text-textMuted" data-testid="car-where">
                {[car.neighborhood, placeName(car.city, car.state)].filter(Boolean).join(", ")}
              </p>
              <CarDistance carId={car.id} />
            </div>
            <FavoriteButton vehicle={car.id} />
          </div>
        </div>
        <KeyFacts
          facts={[
            ["Transmission", car.transmission ? cap(car.transmission) : null],
            ["Seats", car.seats || null],
            ["Driving", car.drive_mode === "chauffeur_only" ? "The owner drives" : "Self-drive"],
            ["Mileage", car.mileage ? carDistance(car, car.mileage) : null],
            ["Booking", car.instant_book ? "Instant" : "Owner approves"],
            ["Minimum", `${car.min_days} day${car.min_days === 1 ? "" : "s"}`],
          ]}
        />
        {car.owner ? (
          <p className="text-textMuted">
            Owner <strong className="text-text">{car.owner.name}</strong>
            {car.owner.approved ? ", identity verified" : ""}
            {car.owner.rating ? `, rated ${car.owner.rating.toFixed(1)} of 5` : ""}
          </p>
        ) : null}
        <aside id="book">
          <BookingWidget
            car={car}
            busy={busy ?? []}
            initialStart={dates?.start}
            initialEnd={dates?.end}
            initialStartTime={dates?.startTime}
            initialEndTime={dates?.endTime}
          />
        </aside>
      </ListingTop>

      <div className="px-gutter max-w-[calc(52*var(--u)+2*var(--gutter))] pb-[max(2.5rem,3.6vw)]">
        <div>
          {car.description ? (
            <Section title="About this car">
              <p className="measure whitespace-pre-line">{car.description}</p>
            </Section>
          ) : null}

          <Section title="Details">
            <KeyFacts facts={facts} />
          </Section>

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
              <AreaMap areas={[approxArea]} />
              {exactShown && car.public_address ? (
                <p className="mt-3" data-testid="public-address">
                  Pickup address: {car.public_address}
                </p>
              ) : (
                <p className="text-textMuted mt-3" data-testid="address-note">
                  Exact address after your booking is confirmed.
                </p>
              )}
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
      </div>

      {similar.length ? (
        <section className="bg-muted px-gutter section-y">
          <h2 className="t-h2 mb-[max(1.1rem,1.6vw)]">More cars to drive</h2>
          <div className="grid-cards">
            {similar.slice(0, 3).map((c) => (
              // One unit on a car page: distances to the other cars read in this car's unit.
              <CarCard
                key={c.id}
                car={{ ...c, country: car.country, distance_unit: car.distance_unit }}
                from={from}
              />
            ))}
          </div>
        </section>
      ) : null}
      <JumpBar
        targetId="book"
        price={price}
        note="a day"
        label={dates?.start && dates?.end ? "See the total" : "Choose dates"}
      />
    </>
  );
}
