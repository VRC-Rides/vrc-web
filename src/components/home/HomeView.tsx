/* eslint-disable @next/next/no-img-element -- listing photos come from the API's media host */
import Image from "next/image";
import Link from "next/link";

import { CarCard, ListingCard, photoUrl } from "@/components/features/Cards";
import { HeroSearchForm } from "@/components/features/HeroSearchForm";
import { Rail } from "@/components/features/Rail";
import { Container } from "@/components/ui/Container";
import { ROUTES } from "@/lib/constants";
import { serverGet } from "@/lib/server-api";
import { rows, type Paged, type SaleListing, type Vehicle } from "@/lib/vrc";

const ERAS = [
  { key: "vintage", name: "Vintage", years: "Before 1946" },
  { key: "classic", name: "Classic", years: "1946 to 1979" },
  { key: "retro", name: "Retro", years: "1980 to 2000" },
] as const;

/** The hero photograph: the whole car sits in the right part of the frame. */
export const HERO_PHOTO = {
  src: "/images/photos/hero-home.webp",
  alt: "A blue 1966 Volkswagen Beetle parked in the desert below a mountain",
  position: "52% 62%",
};

const CITIES_SHOWN = 6;

function SectionHead({
  title,
  link,
}: {
  title: string;
  link?: { href: string; label: string };
}): JSX.Element {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-2 sm:mb-8">
      <h2 className="font-display t-h2">{title}</h2>
      {link ? (
        <Link
          href={link.href}
          className="text-primary text-base font-semibold underline-offset-4 hover:underline"
        >
          {link.label} →
        </Link>
      ) : null}
    </div>
  );
}

/**
 * The home page body, shared by "/" and the design previews under /design. `carHrefBase`
 * lets a preview link its cards to its own car page.
 */
export async function HomeView({
  carHrefBase = "/vehicles",
}: {
  carHrefBase?: string;
}): Promise<JSX.Element> {
  const [carData, saleData] = await Promise.all([
    serverGet<Paged<Vehicle>>("/api/vehicles/?sort=newest", 120),
    serverGet<Paged<SaleListing>>("/api/sale-listings/?status=active", 120),
  ]);
  const cars = rows(carData);
  const listings = rows(saleData).slice(0, 3);

  // Only places and eras that really have cars right now.
  const cities = Object.values(
    cars.reduce<Record<string, { city: string; region: string; count: number }>>((acc, c) => {
      const key = `${c.city}|${c.state}`;
      acc[key] ??= { city: c.city, region: c.state, count: 0 };
      acc[key].count += 1;
      return acc;
    }, {}),
  ).sort((a, b) => b.count - a.count || a.city.localeCompare(b.city));
  const eras = ERAS.map((e) => {
    const inEra = cars.filter((c) => c.era === e.key);
    const cover = inEra.find((c) => photoUrl(c.images));
    return { ...e, count: inEra.length, cover: cover ? photoUrl(cover.images) : null };
  }).filter((e) => e.count >= 2); // an era with a single car looks thin

  const cityLink = (c: { city: string; region: string; count: number }): JSX.Element => (
    <Link
      href={`${ROUTES.VEHICLES}?where=${encodeURIComponent(c.city)}`}
      className="border-border hover:text-primary group flex items-baseline justify-between gap-3 border-b py-3"
    >
      <span className="text-lg font-semibold">
        {c.city}
        <span className="text-textMuted ml-2 text-sm font-normal">{c.region}</span>
      </span>
      <span className="text-textMuted text-sm group-hover:text-current">
        {c.count} car{c.count === 1 ? "" : "s"}
      </span>
    </Link>
  );

  return (
    <>
      {/* Hero: fills the first screen, the car whole on the right, words and search on the left. */}
      <section className="bg-heroBg text-heroFg relative overflow-hidden">
        <div className="hero-fill flex flex-col lg:flex-row lg:items-center">
          <div className="hero-photo relative aspect-[16/10] w-full sm:aspect-[2/1]">
            <Image
              src={HERO_PHOTO.src}
              alt={HERO_PHOTO.alt}
              fill
              priority
              sizes="(min-width: 1024px) 60vw, 100vw"
              className="object-cover"
              style={{ objectPosition: HERO_PHOTO.position }}
            />
          </div>
          <Container className="relative flex flex-1 flex-col justify-center py-6 sm:py-10 lg:py-12">
            <div className="hero-text">
              <h1 className="font-display t-hero text-balance">
                Drive the cars they don&rsquo;t make anymore.
              </h1>
              <p className="t-lead text-heroFg/80 mt-4 max-w-[34rem] sm:mt-5 sm:text-lg">
                Rent a classic for the weekend or buy one outright, straight from the people who
                keep them on the road.
              </p>
              <HeroSearchForm className="mt-6 sm:mt-8" />
            </div>
          </Container>
        </div>
      </section>

      {/* Cars available now */}
      <section className="pt-10 pb-12 sm:pt-14 sm:pb-20">
        <Container>
          <SectionHead
            title="On the road this season"
            link={
              cars.length
                ? { href: ROUTES.VEHICLES, label: `See all ${cars.length} cars` }
                : undefined
            }
          />
          {cars.length ? (
            <Rail cols={4}>
              {cars.slice(0, 8).map((car, i) => (
                <CarCard key={car.id} car={car} eager={i < 4} href={`${carHrefBase}/${car.id}`} />
              ))}
            </Rail>
          ) : (
            <div className="border-border bg-muted rounded-xl border px-6 py-12 text-center">
              <p className="font-display t-h3">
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

      {/* Eras (tablet and up; phones get the rail above and search instead) */}
      {eras.length > 1 ? (
        <section className="bg-muted hidden py-16 sm:block sm:py-20">
          <Container>
            <SectionHead title="Pick an era" />
            <div
              className={`grid gap-5 ${eras.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}
            >
              {eras.map((e) => (
                <Link
                  key={e.key}
                  href={`${ROUTES.VEHICLES}?era=${e.key}`}
                  className="group bg-ink relative isolate block aspect-[16/9] overflow-hidden rounded-xl"
                >
                  {e.cover ? (
                    <img
                      src={e.cover}
                      alt=""
                      loading="lazy"
                      className="absolute inset-0 -z-10 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                    />
                  ) : null}
                  <div className="photo-scrim absolute inset-0 -z-10" />
                  <div className="flex h-full flex-col justify-end p-6 text-white">
                    <p className="font-display t-h2">{e.name}</p>
                    <p className="mt-1 text-base text-white/90">
                      {e.years} · {e.count} car{e.count === 1 ? "" : "s"} →
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </Container>
        </section>
      ) : null}

      {/* How renting works */}
      <section className="py-12 sm:py-20">
        <Container className="grid items-center gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
          <div className="relative hidden aspect-[4/3] overflow-hidden rounded-xl sm:block">
            <Image
              src="/images/photos/home-renting.webp"
              alt="An orange 1967 Chevrolet Camaro SS with grey stripes"
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
          <div>
            <h2 className="font-display t-h2">How renting works</h2>
            <ol className="mt-6 space-y-6 sm:mt-8">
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
                  "Meet the owner, hear the car's story and enjoy the road. Questions before or during the trip go through messages.",
                ],
              ].map(([t, d], i) => (
                <li key={t} className="grid grid-cols-[2.5rem_1fr] gap-4">
                  <span className="bg-primary flex h-9 w-9 items-center justify-center rounded-full text-base font-bold text-white">
                    {i + 1}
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
        <section className="bg-muted py-12 sm:py-20">
          <Container>
            <SectionHead
              title="For sale by their owners"
              link={{ href: ROUTES.BUY, label: "See all for sale" }}
            />
            <Rail cols={3}>
              {listings.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </Rail>
          </Container>
        </section>
      ) : null}

      {/* Where the cars are: only cities that have cars, top six, then the rest on request. */}
      {cities.length ? (
        <section className="py-12 sm:py-20">
          <Container>
            <SectionHead title="Where the cars are" />
            <ul className="grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
              {cities.slice(0, CITIES_SHOWN).map((c) => (
                <li key={`${c.city}-${c.region}`}>{cityLink(c)}</li>
              ))}
            </ul>
            {cities.length > CITIES_SHOWN ? (
              <details className="group mt-2">
                <summary className="text-primary inline-flex cursor-pointer list-none items-center py-3 text-base font-semibold underline-offset-4 hover:underline [&::-webkit-details-marker]:hidden">
                  <span className="group-open:hidden">See all {cities.length} cities</span>
                  <span className="hidden group-open:inline">Show fewer</span>
                </summary>
                <ul className="grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
                  {cities.slice(CITIES_SHOWN).map((c) => (
                    <li key={`${c.city}-${c.region}`}>{cityLink(c)}</li>
                  ))}
                </ul>
              </details>
            ) : null}
          </Container>
        </section>
      ) : null}

      {/* Owners: text on a dark panel, the car whole in the photo beside it. */}
      <section className="bg-ink text-white">
        <div className="grid lg:grid-cols-2">
          <div className="relative aspect-[16/9] lg:order-2 lg:aspect-auto lg:min-h-[26rem]">
            <Image
              src="/images/photos/home-owners.webp"
              alt="A black 1966 Ford Thunderbird"
              fill
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="object-cover"
            />
          </div>
          <div className="flex items-center px-4 py-12 sm:px-6 lg:py-20 lg:pr-16 lg:pl-[max(2rem,calc((100vw-80rem)/2+2rem))]">
            <div className="max-w-xl">
              <h2 className="font-display t-h2">Your classic was built to be driven.</h2>
              <p className="t-lead mt-3 text-white/85">
                Rent it to people who will treat it right, on your dates and at your price. Or list
                it for sale and talk to buyers directly.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href="/list-your-car"
                  className="bg-primary hover:bg-primaryHover rounded-lg px-6 py-3 font-semibold text-white"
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
          </div>
        </div>
      </section>
    </>
  );
}
