import Link from "next/link";
import { notFound } from "next/navigation";

import { AreaMap } from "@/components/features/AreaMap";
import { BookingWidget } from "@/components/features/BookingWidget";
import { CarCard } from "@/components/features/Cards";
import { FavoriteButton } from "@/components/features/FavoriteButton";
import { Gallery } from "@/components/features/Gallery";
import { Rail } from "@/components/features/Rail";
import { buttonClass } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { MAPBOX_TOKEN } from "@/lib/env";
import { localDate, money, POLICY_TEXT } from "@/lib/format";
import { toArea } from "@/lib/map";
import { serverGet } from "@/lib/server-api";
import { rows, type BusyRange, type Paged, type Review, type Vehicle } from "@/lib/vrc";

const ERA_NAME: Record<string, string> = { vintage: "Vintage", classic: "Classic", retro: "Retro" };

function Section({ title, children }: { title: string; children: React.ReactNode }): JSX.Element {
  return (
    <section className="border-border py-fl-l border-t">
      <h2 className="t-h3 mb-fl-s">{title}</h2>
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
        : "No daily distance limit",
    ],
    [
      "Pickup and return",
      `10:00 local time, minimum ${car.min_days} day${car.min_days === 1 ? "" : "s"}`,
    ],
    ...(car.drive_mode === "chauffeur_only"
      ? []
      : ([["Drivers", `${car.min_renter_age}+ with a licence checked by VRC Rides`]] as [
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
    ["Cancellation", POLICY_TEXT[car.cancellation_policy] ?? car.cancellation_policy],
  ];
  const initials = (car.owner?.name ?? "?")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2);

  return (
    <>
      <Container className="pt-fl-m">
        <nav aria-label="Breadcrumb" className="text-textMuted mb-4 text-sm">
          <Link href="/vehicles" className="hover:text-text">
            Rent a classic
          </Link>
          <span className="mx-2">/</span>
          <Link
            href={`/vehicles?where=${encodeURIComponent(car.city)}`}
            className="hover:text-text"
          >
            {car.city}
          </Link>
        </nav>
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h1 className="t-h1">
              {car.year} {name}
              {car.trim ? <span className="text-textMuted font-semibold"> {car.trim}</span> : null}
            </h1>
            <p className="text-textMuted mt-2 text-base">
              {ERA_NAME[car.era] ?? car.era} · {car.city}, {car.state}
              {car.owner?.approved ? " · Owner identity verified" : ""}
            </p>
          </div>
          <FavoriteButton vehicle={car.id} />
        </div>
        <Gallery images={car.images} title={title} />
      </Container>

      <Container className="gap-fl-xl pb-section grid lg:grid-cols-[minmax(0,1fr)_minmax(22rem,26rem)]">
        <div>
          <dl className="py-fl-l grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-x-6 gap-y-5">
            {facts
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <div key={k}>
                  <dt className="text-textMuted text-sm">{k}</dt>
                  <dd className="mt-1 text-lg font-medium">{v}</dd>
                </div>
              ))}
          </dl>

          {car.description ? (
            <Section title="About this car">
              <p className="t-lead measure whitespace-pre-line">{car.description}</p>
            </Section>
          ) : null}

          {car.owner ? (
            <Section title="The owner">
              <div className="flex items-center gap-4">
                <span className="bg-text flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-xl font-semibold text-white">
                  {initials}
                </span>
                <div>
                  <p className="text-lg font-semibold">{car.owner.name}</p>
                  <p className="text-textMuted text-sm">
                    {car.owner.approved ? "Identity verified · " : ""}
                    {car.owner.member_since
                      ? `On VRC Rides since ${new Date(car.owner.member_since).getFullYear()}`
                      : "New on VRC Rides"}
                    {car.owner.rating
                      ? ` · ★ ${car.owner.rating.toFixed(1)} (${car.owner.review_count})`
                      : ""}
                  </p>
                </div>
              </div>
              <p className="text-textMuted measure mt-4">
                You can message {car.owner.name.split(" ")[0]} once you have a booking. The exact
                pickup address is shared after the booking is confirmed.
              </p>
            </Section>
          ) : null}

          <Section title="Rules and what's included">
            <dl className="divide-text/10 divide-y">
              {rules.map(([k, v]) => (
                <div
                  key={k}
                  className="grid gap-1 py-3.5 sm:grid-cols-[minmax(9rem,12rem)_1fr] sm:gap-6"
                >
                  <dt className="font-semibold">{k}</dt>
                  <dd className="text-textMuted">{v}</dd>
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
                    <p className="font-semibold">
                      <span className="text-accent">{"★".repeat(r.rating)}</span>
                      <span className="text-text/20">{"★".repeat(5 - r.rating)}</span>{" "}
                      {r.author_name}
                    </p>
                    {r.comment ? <p className="mt-1 leading-relaxed">{r.comment}</p> : null}
                    <p className="text-textMuted mt-1 text-sm">{localDate(r.created_at)}</p>
                  </li>
                ))}
              </ul>
            </Section>
          ) : null}
        </div>

        <aside id="book" className="lg:pt-fl-l">
          <BookingWidget car={car} busy={busy ?? []} />
        </aside>
      </Container>

      {similar.length ? (
        <section className="bg-muted section-y">
          <Container>
            <h2 className="t-h2 mb-fl-l">More cars to drive</h2>
            <Rail>
              {similar.map((c) => (
                <CarCard key={c.id} car={c} />
              ))}
            </Rail>
          </Container>
        </section>
      ) : null}

      {/* Phone: price and a jump to the dates, always in reach. */}
      <div className="border-border bg-bg/95 fixed inset-x-0 bottom-0 z-30 border-t backdrop-blur-md lg:hidden">
        <Container className="flex items-center justify-between gap-4 py-3">
          <p className="price">
            <span className="text-lg font-semibold">{money(car.daily_rate, car.currency)}</span>
            <span className="text-textMuted"> / day</span>
          </p>
          <a href="#book" className={buttonClass("primary", "md")}>
            {car.instant_book ? "Choose dates" : "Request dates"}
          </a>
        </Container>
      </div>
      <div className="h-24 lg:hidden" aria-hidden />
    </>
  );
}
