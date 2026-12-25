import Image from "next/image";
import Link from "next/link";

import { CarCard, ListingCard } from "@/components/features/Cards";
import { HeroSearchForm } from "@/components/features/HeroSearchForm";
import { Rail } from "@/components/features/Rail";
import { buttonClass } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { ROUTES } from "@/lib/constants";
import { serverGet } from "@/lib/server-api";
import { rows, type Paged, type SaleListing, type Vehicle } from "@/lib/vrc";

/** The hero photograph: a wide, shallow frame with the whole car in view. */
export const HERO_PHOTO = {
  src: "/images/photos/hero-car.webp",
  alt: "A cream mid-1960s Chevrolet Chevy II Nova SS hardtop parked on a desert road, mountains behind",
  position: "50% 50%",
};

function SectionHead({
  title,
  intro,
  link,
}: {
  title: string;
  intro?: string;
  link?: { href: string; label: string };
}): JSX.Element {
  return (
    <div className="mb-fl-l flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
      <div className="measure">
        <h2 className="t-h2">{title}</h2>
        {intro ? <p className="text-textMuted mt-2">{intro}</p> : null}
      </div>
      {link ? (
        <Link href={link.href} className="link text-base no-underline hover:underline">
          {link.label} <span aria-hidden>→</span>
        </Link>
      ) : null}
    </div>
  );
}

const RENT_STEPS = [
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
] as const;

const BUY_STEPS = [
  [
    "Browse cars for sale",
    "Owners list their cars with photos, mileage and an asking price. Some are open to offers.",
  ],
  [
    "Ask questions or make an offer",
    "Message the seller directly, or send an offer. The seller can accept, decline or counter.",
  ],
  [
    "Agree the sale with the seller",
    "VRC Rides takes no payment on sales: you and the seller agree inspection, payment and paperwork directly.",
  ],
] as const;

function Steps({ steps }: { steps: readonly (readonly [string, string])[] }): JSX.Element {
  return (
    <ol className="space-y-fl-m">
      {steps.map(([t, d], i) => (
        <li key={t} className="grid grid-cols-[2.25rem_1fr] gap-x-4">
          <span className="border-text/80 tabular flex h-9 w-9 items-center justify-center rounded-full border text-base font-semibold">
            {i + 1}
          </span>
          <div>
            <h4 className="text-lg">{t}</h4>
            <p className="text-textMuted mt-1">{d}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

/** The home page: hero with search, cars to rent, cars for sale, how it works, list your car. */
export async function HomeView(): Promise<JSX.Element> {
  const [carData, saleData] = await Promise.all([
    serverGet<Paged<Vehicle>>("/api/vehicles/?sort=newest", 120),
    serverGet<Paged<SaleListing>>("/api/sale-listings/?status=active", 120),
  ]);
  const cars = rows(carData);
  const listings = rows(saleData);

  return (
    <>
      {/* Hero: words left, a wide shallow photo right, then one search row. */}
      <section className="bg-heroBg text-heroFg hero-shell">
        <Container className="py-fl-l">
          <div className="hero-grid">
            <div>
              <h1 className="t-hero">Drive the cars they don&rsquo;t make anymore.</h1>
              <p className="t-lead text-textMuted mt-fl-s max-w-[36ch]">
                Rent a classic for the weekend or buy one outright, straight from the people who
                keep them on the road.
              </p>
            </div>
            <div className="hero-photo bg-muted relative overflow-hidden rounded-2xl">
              <Image
                src={HERO_PHOTO.src}
                alt={HERO_PHOTO.alt}
                fill
                priority
                sizes="(min-width: 52rem) 60vw, 100vw"
                className="object-cover"
                style={{ objectPosition: HERO_PHOTO.position }}
              />
            </div>
          </div>
          <HeroSearchForm className="mt-fl-l" />
        </Container>
      </section>

      {/* Cars to rent */}
      <section className="pt-fl-l pb-section">
        <Container>
          <SectionHead
            title="Cars to rent"
            link={
              cars.length ? { href: ROUTES.VEHICLES, label: `See all ${cars.length}` } : undefined
            }
          />
          {cars.length ? (
            <Rail>
              {cars.slice(0, 8).map((car, i) => (
                <CarCard key={car.id} car={car} eager={i < 4} />
              ))}
            </Rail>
          ) : (
            <div className="bg-muted px-fl-m py-fl-xl rounded-xl text-center">
              <p className="t-h3">
                {carData === null
                  ? "We couldn't load cars just now."
                  : "The first cars are on their way."}
              </p>
              <p className="text-textMuted mx-auto mt-2 max-w-md">
                {carData === null
                  ? "Please refresh in a moment."
                  : "Own a classic? Be one of the first to list it."}
              </p>
              <Link href="/list-your-car" className={buttonClass("primary", "lg", "mt-fl-m")}>
                List your car
              </Link>
            </div>
          )}
        </Container>
      </section>

      {/* Cars for sale */}
      {listings.length ? (
        <section className="bg-muted section-y">
          <Container>
            <SectionHead
              title="Cars for sale"
              intro="Listed by their owners. Ask questions or make an offer directly."
              link={{ href: ROUTES.BUY, label: `See all ${listings.length}` }}
            />
            <Rail min="clamp(17rem, 11rem + 10vw, 26rem)">
              {listings.slice(0, 4).map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </Rail>
          </Container>
        </section>
      ) : null}

      {/* How it works */}
      <section className="section-y">
        <Container>
          <SectionHead title="How it works" />
          <div className="gap-fl-xl grid md:grid-cols-[1.1fr_1fr_1fr]">
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl md:aspect-auto md:min-h-full">
              <Image
                src="/images/photos/home-renting.webp"
                alt="An orange 1967 Chevrolet Camaro SS with grey stripes"
                fill
                sizes="(min-width: 48rem) 36vw, 100vw"
                className="object-cover"
              />
            </div>
            <div>
              <h3 className="t-h3 mb-fl-m">Renting</h3>
              <Steps steps={RENT_STEPS} />
              <Link href={ROUTES.VEHICLES} className="link mt-fl-m inline-block">
                Find a car to rent
              </Link>
            </div>
            <div>
              <h3 className="t-h3 mb-fl-m">Buying</h3>
              <Steps steps={BUY_STEPS} />
              <Link href={ROUTES.BUY} className="link mt-fl-m inline-block">
                See cars for sale
              </Link>
            </div>
          </div>
        </Container>
      </section>

      {/* List your car: text on a dark panel, the car whole in the photo beside it. */}
      <section className="pb-section">
        <Container>
          <div className="bg-ink grid overflow-hidden rounded-2xl text-white md:grid-cols-2">
            <div className="relative aspect-[16/10] md:order-2 md:aspect-auto md:min-h-[24rem]">
              <Image
                src="/images/photos/home-owners.webp"
                alt="A black 1966 Ford Thunderbird"
                fill
                sizes="(min-width: 48rem) 50vw, 100vw"
                className="object-cover"
              />
            </div>
            <div className="p-fl-xl flex items-center">
              <div className="max-w-xl">
                <h2 className="t-h2">Your classic was built to be driven.</h2>
                <p className="t-lead mt-fl-s text-white/85">
                  Rent it to people who will treat it right, on your dates and at your price. Or
                  list it for sale and talk to buyers directly.
                </p>
                <div className="mt-fl-l flex flex-wrap gap-3">
                  <Link href="/list-your-car" className={buttonClass("primary", "lg")}>
                    List your car
                  </Link>
                  <Link
                    href={ROUTES.SELLING_NEW}
                    className={buttonClass(
                      "secondary",
                      "lg",
                      "border-white/60 bg-transparent text-white hover:border-white hover:bg-white/10",
                    )}
                  >
                    Sell your car
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
