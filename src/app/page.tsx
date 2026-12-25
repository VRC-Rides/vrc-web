/* eslint-disable @next/next/no-img-element -- listing photos come from the API's media host */
import Image from "next/image";
import Link from "next/link";

import { CarCard, ListingCard, photoUrl } from "@/components/features/Cards";
import { HeroSearchForm } from "@/components/features/HeroSearchForm";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Container } from "@/components/ui/Container";
import { H2 } from "@/components/ui/Typography";
import { ROUTES } from "@/lib/constants";
import { serverGet } from "@/lib/server-api";
import { rows, type Paged, type SaleListing, type Vehicle } from "@/lib/vrc";

export const revalidate = 120;

const ERAS = [
  { key: "vintage", name: "Vintage", years: "Before 1946" },
  { key: "classic", name: "Classic", years: "1946 to 1979" },
  { key: "retro", name: "Retro", years: "1980 to 2000" },
] as const;

function SectionHead({
  eyebrow,
  title,
  link,
}: {
  eyebrow: string;
  title: string;
  link?: { href: string; label: string };
}): JSX.Element {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4 sm:mb-10">
      <div className="space-y-3">
        <p className="eyebrow">{eyebrow}</p>
        <H2>{title}</H2>
      </div>
      {link ? (
        <Link
          href={link.href}
          className="text-text decoration-accent hover:text-primary text-sm font-semibold underline decoration-2 underline-offset-[6px]"
        >
          {link.label}
        </Link>
      ) : null}
    </div>
  );
}

export default async function HomePage(): Promise<JSX.Element> {
  const [carData, saleData] = await Promise.all([
    serverGet<Paged<Vehicle>>("/api/vehicles/?sort=newest", 120),
    serverGet<Paged<SaleListing>>("/api/sale-listings/?status=active", 120),
  ]);
  const cars = rows(carData);
  const listings = rows(saleData).slice(0, 3);

  // Only places and eras that really have cars right now.
  const cities = Object.values(
    cars.reduce<Record<string, { city: string; region: string; country: string; count: number }>>(
      (acc, c) => {
        const key = `${c.city}|${c.state}`;
        acc[key] ??= { city: c.city, region: c.state, country: c.country, count: 0 };
        acc[key].count += 1;
        return acc;
      },
      {},
    ),
  ).sort((a, b) => b.count - a.count || a.city.localeCompare(b.city));
  const eras = ERAS.map((e) => {
    const inEra = cars.filter((c) => c.era === e.key);
    const cover = inEra.find((c) => photoUrl(c.images));
    return { ...e, count: inEra.length, cover: cover ? photoUrl(cover.images) : null };
  }).filter((e) => e.count > 0);

  return (
    <PublicLayout>
      {/* Hero: a real photograph, the promise, and one search box. */}
      <section className="relative isolate">
        <div className="relative h-[min(88vh,760px)] min-h-[560px] w-full overflow-hidden">
          <Image
            src="/images/photos/hero-1.webp"
            alt="A classic car on an open road in warm evening light"
            fill
            priority
            sizes="100vw"
            className="object-cover"
          />
          <div className="photo-scrim absolute inset-0" />
          <Container className="relative flex h-full flex-col justify-end pb-10 sm:pb-16">
            <div className="max-w-3xl space-y-5 text-white">
              <p className="text-[0.72rem] font-bold tracking-[0.24em] text-white/85 uppercase">
                Vintage · Retro · Classic
                <span className="hidden sm:inline"> &nbsp;—&nbsp; United States &amp; Canada</span>
              </p>
              <h1 className="font-display text-[2.75rem] leading-[1.02] tracking-[-0.02em] text-balance sm:text-6xl lg:text-[5.25rem]">
                Drive the cars they don&rsquo;t make anymore.
              </h1>
              <p className="max-w-xl text-lg leading-relaxed text-white/90 sm:text-xl">
                Rent a classic for the weekend or buy one outright, straight from the people who
                keep them on the road.
              </p>
            </div>
            <HeroSearchForm className="mt-8 max-w-4xl sm:mt-10" />
          </Container>
        </div>
      </section>

      {/* Cars available now */}
      <section className="py-16 sm:py-24">
        <Container>
          <SectionHead
            eyebrow="Ready to drive"
            title="On the road this season"
            link={
              cars.length
                ? { href: ROUTES.VEHICLES, label: `See all ${cars.length} cars` }
                : undefined
            }
          />
          {cars.length ? (
            <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
              {cars.slice(0, 8).map((car, i) => (
                <CarCard key={car.id} car={car} eager={i < 4} />
              ))}
            </div>
          ) : (
            <div className="border-border bg-surface rounded-2xl border px-6 py-14 text-center">
              <p className="font-display text-2xl">
                {carData === null
                  ? "We couldn't load cars just now."
                  : "The first cars are on their way."}
              </p>
              <p className="text-textMuted mx-auto mt-2 max-w-md">
                {carData === null
                  ? "Please refresh in a moment."
                  : "Own a classic? Be one of the first to list it."}
              </p>
              <Link
                href="/list-your-car"
                className="bg-primary mt-6 inline-flex rounded-lg px-6 py-3 font-semibold text-white"
              >
                List your car
              </Link>
            </div>
          )}
        </Container>
      </section>

      {/* Eras */}
      {eras.length > 1 ? (
        <section className="bg-muted/60 py-16 sm:py-24">
          <Container>
            <SectionHead
              eyebrow="Find your era"
              title={eras.length === 3 ? "Three ages of the automobile" : "Pick an era"}
            />
            <div
              className={`grid gap-5 ${eras.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}
            >
              {eras.map((e) => (
                <Link
                  key={e.key}
                  href={`${ROUTES.VEHICLES}?era=${e.key}`}
                  className="group bg-ink relative isolate block aspect-[4/3] overflow-hidden rounded-2xl sm:aspect-[16/10]"
                >
                  {e.cover ? (
                    <img
                      src={e.cover}
                      alt=""
                      loading="lazy"
                      className="absolute inset-0 -z-10 h-full w-full object-cover opacity-90 transition-transform duration-700 group-hover:scale-[1.04]"
                    />
                  ) : null}
                  <div className="photo-scrim absolute inset-0 -z-10" />
                  <div className="flex h-full flex-col justify-end p-6 text-white sm:p-7">
                    <p className="text-[0.7rem] font-bold tracking-[0.22em] text-white/80 uppercase">
                      {e.years}
                    </p>
                    <p className="font-display mt-1 text-4xl">{e.name}</p>
                    <p className="mt-2 text-sm text-white/85">
                      {e.count} car{e.count === 1 ? "" : "s"} to rent →
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </Container>
        </section>
      ) : null}

      {/* How it works, told plainly */}
      <section className="py-16 sm:py-24">
        <Container className="grid items-center gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl lg:aspect-[5/4]">
            <Image
              src="/images/photos/hero-2.webp"
              alt="Detail of a classic car parked in the sun"
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
          <div>
            <p className="eyebrow">How renting works</p>
            <H2 className="mt-3">A weekend in a classic, arranged with its owner.</H2>
            <ol className="mt-8 space-y-7">
              {[
                [
                  "Choose the car and your dates",
                  "Every listing shows the owner's price, the rules and the general area. Some cars book instantly; for others the owner confirms within 24 hours.",
                ],
                [
                  "Get approved once",
                  "Add your driver's licence the first time you book. The pickup address is shared only after your booking is confirmed.",
                ],
                [
                  "Pick up the keys and drive",
                  "Meet the owner, hear the car's story, and enjoy the road. Questions before or during the trip go through messages.",
                ],
              ].map(([t, d], i) => (
                <li key={t} className="grid grid-cols-[3rem_1fr] gap-4">
                  <span className="font-display text-accent text-4xl leading-none">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <p className="text-lg font-semibold">{t}</p>
                    <p className="text-textMuted mt-1 leading-relaxed">{d}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </Container>
      </section>

      {/* For sale */}
      {listings.length ? (
        <section className="border-border border-t py-16 sm:py-24">
          <Container>
            <SectionHead
              eyebrow="For sale by their owners"
              title="Bring one home"
              link={{ href: ROUTES.BUY, label: "See all cars for sale" }}
            />
            <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {listings.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          </Container>
        </section>
      ) : null}

      {/* Where the cars are (only cities that have cars) */}
      {cities.length ? (
        <section className="bg-muted/60 py-16 sm:py-20">
          <Container>
            <SectionHead eyebrow="Where to find them" title="Cars near you" />
            <ul className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-4">
              {cities.map((c) => (
                <li key={`${c.city}-${c.region}`}>
                  <Link
                    href={`${ROUTES.VEHICLES}?where=${encodeURIComponent(c.city)}`}
                    className="border-text/10 hover:text-primary group flex items-baseline justify-between gap-3 border-b py-3.5"
                  >
                    <span className="font-display text-xl">
                      {c.city}
                      <span className="text-textMuted ml-2 font-sans text-sm">{c.region}</span>
                    </span>
                    <span className="text-textMuted text-sm group-hover:text-current">
                      {c.count} car{c.count === 1 ? "" : "s"}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Container>
        </section>
      ) : null}

      {/* Owners */}
      <section className="relative isolate overflow-hidden">
        <Image
          src="/images/photos/hero-3.webp"
          alt="A classic car waiting on a quiet street"
          fill
          sizes="100vw"
          className="-z-10 object-cover"
        />
        <div className="photo-scrim absolute inset-0 -z-10" />
        <Container className="py-24 sm:py-32">
          <div className="max-w-xl text-white">
            <p className="text-[0.72rem] font-bold tracking-[0.24em] text-white/80 uppercase">
              For owners
            </p>
            <h2 className="font-display mt-3 text-4xl leading-tight sm:text-5xl">
              Your classic was built to be driven.
            </h2>
            <p className="mt-4 text-lg leading-relaxed text-white/90">
              Rent it to people who will treat it right, on your dates and at your price. Or list it
              for sale and talk to buyers directly.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/list-your-car"
                className="bg-surface text-text hover:bg-muted rounded-lg px-6 py-3 font-semibold"
              >
                List your car
              </Link>
              <Link
                href={ROUTES.SELLING_NEW}
                className="rounded-lg border border-white/60 px-6 py-3 font-semibold text-white hover:bg-white/10"
              >
                Sell your car
              </Link>
            </div>
          </div>
        </Container>
      </section>
    </PublicLayout>
  );
}
