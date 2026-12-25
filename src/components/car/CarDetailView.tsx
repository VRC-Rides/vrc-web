import Link from "next/link";
import { notFound } from "next/navigation";

import { AreaMap } from "@/components/features/AreaMap";
import { BookingWidget } from "@/components/features/BookingWidget";
import { CarCard } from "@/components/features/Cards";
import { FavoriteButton } from "@/components/features/FavoriteButton";
import { Gallery } from "@/components/features/Gallery";
import { Rail } from "@/components/features/Rail";
import { Container } from "@/components/ui/Container";
import { MAPBOX_TOKEN } from "@/lib/env";
import { localDate, money, POLICY_TEXT } from "@/lib/format";
import { toArea } from "@/lib/map";
import { serverGet } from "@/lib/server-api";
import { rows, type BusyRange, type Paged, type Review, type Vehicle } from "@/lib/vrc";

const ERA_NAME: Record<string, string> = { vintage: "Vintage", classic: "Classic", retro: "Retro" };

function Section({ title, children }: { title: string; children: React.ReactNode }): JSX.Element {
  return (
    <section className="border-border border-t py-8">
      <h2 className="font-display t-h3 mb-4">{title}</h2>
      {children}
    </section>
  );
}

/**
 * The car page body, shared by /vehicles/[id] and the design previews. Calls notFound() when the
 * car doesn't exist. `carHrefBase` lets a preview link similar cars to its own car page.
 */
export async function CarDetailView({
  id,
  carHrefBase = "/vehicles",
}: {
  id: string;
  carHrefBase?: string;
}): Promise<JSX.Element> {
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
    ["Odometer", car.mileage ? `${car.mileage.toLocaleString()} ${unit}` : null],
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
      <Container className="pt-6 sm:pt-8">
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
            <p className="text-textMuted text-base font-medium">
              {ERA_NAME[car.era] ?? car.era} · {car.city}, {car.state}
            </p>
            <h1 className="font-display t-h1 mt-1">
              {car.year} {name}
              {car.trim ? <span className="text-textMuted"> {car.trim}</span> : null}
            </h1>
          </div>
          <FavoriteButton vehicle={car.id} />
        </div>
        <Gallery images={car.images} title={title} />
      </Container>

      <Container className="grid gap-10 pb-16 lg:grid-cols-[1fr_380px] lg:gap-16">
        <div>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-5 py-8 sm:grid-cols-5">
            {facts
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <div key={k}>
                  <dt className="text-textMuted text-[0.8125rem] font-semibold">{k}</dt>
                  <dd className="mt-1 text-lg font-medium">{v}</dd>
                </div>
              ))}
          </dl>

          {car.description ? (
            <Section title="About this car">
              <p className="t-lead max-w-[65ch] whitespace-pre-line">{car.description}</p>
            </Section>
          ) : null}

          {car.owner ? (
            <Section title="The owner">
              <div className="flex items-center gap-4">
                <span className="bg-primary flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-xl font-bold text-white">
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
              <p className="text-textMuted mt-4 max-w-[60ch] text-sm leading-relaxed">
                You can message {car.owner.name.split(" ")[0]} once you have a booking. The exact
                pickup address is shared after the booking is confirmed.
              </p>
            </Section>
          ) : null}

          <Section title="Rules and what's included">
            <dl className="divide-text/10 divide-y">
              {rules.map(([k, v]) => (
                <div key={k} className="grid gap-1 py-3.5 sm:grid-cols-[180px_1fr] sm:gap-6">
                  <dt className="font-semibold">{k}</dt>
                  <dd className="text-textMuted leading-relaxed">{v}</dd>
                </div>
              ))}
            </dl>
          </Section>

          {approxArea ? (
            <Section title="Where it is">
              <AreaMap areas={[approxArea]} height={300} />
              <p className="text-textMuted mt-3 text-sm">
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
                    <p className="text-textMuted mt-1 text-xs">{localDate(r.created_at)}</p>
                  </li>
                ))}
              </ul>
            </Section>
          ) : null}
        </div>

        <aside id="book" className="lg:pt-8">
          <BookingWidget car={car} busy={busy ?? []} />
        </aside>
      </Container>

      {similar.length ? (
        <section className="bg-muted py-12 sm:py-20">
          <Container>
            <h2 className="font-display t-h2 mb-8">More cars to drive</h2>
            <Rail cols={4}>
              {similar.map((c) => (
                <CarCard key={c.id} car={c} href={`${carHrefBase}/${c.id}`} />
              ))}
            </Rail>
          </Container>
        </section>
      ) : null}

      {/* Phone: price and a jump to the dates, always in reach. */}
      <div className="border-border bg-bg/95 fixed inset-x-0 bottom-0 z-30 border-t backdrop-blur-md lg:hidden">
        <Container className="flex items-center justify-between gap-4 py-3">
          <p>
            <span className="text-lg font-semibold">{money(car.daily_rate, car.currency)}</span>
            <span className="text-textMuted"> / day</span>
          </p>
          <a
            href="#book"
            className="bg-primary rounded-lg px-5 py-3 text-sm font-semibold text-white"
          >
            {car.instant_book ? "Choose dates" : "Request dates"}
          </a>
        </Container>
      </div>
      <div className="h-20 lg:hidden" aria-hidden />
    </>
  );
}
