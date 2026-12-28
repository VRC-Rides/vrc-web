import Link from "next/link";

import { CarCard, ListingCard, photoUrl } from "@/components/features/Cards";
import { FitCards } from "@/components/home/FitCards";
import Image from "next/image";

import { SearchPanel, type ModeOptions } from "@/components/search/SearchPanel";
import { PanelHero, SectionHead } from "@/components/layout/PanelHero";
import { buttonClass } from "@/components/ui/Button";
import { ROUTES } from "@/lib/constants";
import { serverGet } from "@/lib/server-api";
import type { SearchSummary } from "@/lib/search";
import { rows, type Paged, type SaleListing, type Vehicle } from "@/lib/vrc";

/** The hero photograph: one whole car, nothing else in the frame. */
export const HERO_PHOTO = {
  src: "/images/photos/hero-car.webp",
  alt: "A cream mid-1960s Chevrolet Chevy II Nova SS hardtop parked on a desert road, mountains behind",
  position: "50% 60%",
};

const OWNERS_PHOTO = {
  src: "/images/photos/home-owners.webp",
  alt: "A black 1966 Ford Thunderbird",
  position: "50% 60%",
};

function total<T>(data: Paged<T> | null, shown: number): number {
  return data && !Array.isArray(data) && typeof data.count === "number" ? data.count : shown;
}

function seeAll(n: number): string {
  return n === 1 ? "See the car" : `See all ${n} cars`;
}

/**
 * The home page. Cars are picked by one simple rule: the newest listings that have a photo,
 * three of each kind.
 */
export async function HomeView(): Promise<JSX.Element> {
  const [carData, saleData, rentOptions, buyOptions] = await Promise.all([
    serverGet<Paged<Vehicle>>("/api/vehicles/?sort=newest&limit=6", 120),
    serverGet<Paged<SaleListing>>("/api/sale-listings/?status=active&limit=6", 120),
    serverGet<SearchSummary>("/api/search/?mode=rent", 120),
    serverGet<SearchSummary>("/api/search/?mode=buy", 120),
  ]);
  const options: ModeOptions = {
    rent: { cities: rentOptions?.cities ?? [], makes: rentOptions?.makes ?? [] },
    buy: { cities: buyOptions?.cities ?? [], makes: buyOptions?.makes ?? [] },
  };
  const allCars = rows(carData);
  const allListings = rows(saleData);
  const cars = allCars.filter((c) => photoUrl(c.images)).slice(0, 6);
  const listings = allListings.filter((l) => photoUrl(l.images)).slice(0, 3);
  const carCount = total(carData, allCars.length);
  const saleCount = total(saleData, allListings.length);

  return (
    <>
      <section className="home-hero">
        <div className="home-hero-copy">
          <h1 className="t-hero max-w-none">Drive the cars they don&rsquo;t make anymore.</h1>
          <p className="mt-[0.35em] max-w-[60ch] text-[length:calc(var(--step-0)*1.1)]">
            Rent a classic for the weekend, buy one from its owner, or sell yours.
          </p>
        </div>
        <div className="home-hero-photo">
          <Image
            src={HERO_PHOTO.src}
            alt={HERO_PHOTO.alt}
            fill
            priority
            sizes="40vw"
            className="object-cover"
            style={{ objectPosition: HERO_PHOTO.position }}
          />
        </div>
      </section>

      <SearchPanel initialMode="rent" options={options} className="home-search px-gutter" />

      <section className="px-gutter pt-[calc(1.3*var(--u))] pb-[max(2.5rem,3.6vw)] min-[56rem]:pt-[calc(0.9*var(--u))]">
        <SectionHead
          title="Cars to rent"
          tight
          link={cars.length ? { href: ROUTES.VEHICLES, label: seeAll(carCount) } : undefined}
        />
        {cars.length ? (
          <FitCards>
            {cars.map((car, i) => (
              <CarCard key={car.id} car={car} eager={i < 3} />
            ))}
          </FitCards>
        ) : (
          <div className="bg-muted px-fl-m py-fl-xl">
            <p className="t-h3">
              {carData === null
                ? "We couldn't load cars just now."
                : "The first cars are on their way."}
            </p>
            <p className="text-textMuted mt-2">
              {carData === null
                ? "Please refresh in a moment."
                : "Own a classic? Be one of the first to rent it out."}
            </p>
            {carData === null ? null : (
              <Link href={ROUTES.RENT_OUT} className={buttonClass("primary", "md", "mt-fl-m")}>
                Rent out your car
              </Link>
            )}
          </div>
        )}
      </section>

      {listings.length ? (
        <section className="bg-muted px-gutter section-y">
          <SectionHead
            title="Cars for sale"
            link={{ href: ROUTES.BUY, label: seeAll(saleCount) }}
          />
          <div className="grid-cards">
            {listings.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        </section>
      ) : null}

      <PanelHero photo={OWNERS_PHOTO} photoLeft ratio="1.9 / 1">
        <h2 className="t-h2 mb-[0.8em]">Own a classic?</h2>
        <OwnerOption
          title="Sell your car"
          text="List it for free, take offers and agree the sale directly with the buyer."
          href={ROUTES.SELL_YOUR_CAR}
          label="Sell your car"
          solid
        />
        <OwnerOption
          title="Rent it out"
          text="Set your own price, dates and rules."
          href={ROUTES.RENT_OUT}
          label="Rent out your car"
        />
      </PanelHero>

      <section className="px-gutter section-y">
        <h2 className="t-h2 mb-[0.9em]">How renting works</h2>
        <ol className="steps">
          <li>
            <h3>Choose a car and dates</h3>
            <p>See the full price, deposit and refund rules before you book.</p>
          </li>
          <li>
            <h3>Get approved once</h3>
            <p>Add your driver&rsquo;s license the first time you book.</p>
          </li>
          <li>
            <h3>Meet the owner and drive</h3>
            <p>The pickup address is shared once your booking is confirmed.</p>
          </li>
        </ol>
      </section>
    </>
  );
}

function OwnerOption({
  title,
  text,
  href,
  label,
  solid = false,
}: {
  title: string;
  text: string;
  href: string;
  label: string;
  solid?: boolean;
}): JSX.Element {
  return (
    <div className="grid items-center gap-x-[max(1rem,2vw)] gap-y-4 border-t border-white/25 py-[max(1rem,1.4vw)] min-[56rem]:grid-cols-[1fr_auto]">
      <div>
        <h3 className="t-h3">{title}</h3>
        <p className="mt-[0.2em] max-w-[36ch]">{text}</p>
      </div>
      <Link
        href={href}
        className={buttonClass(
          "primary",
          "md",
          solid
            ? "text-panel min-w-[11.5em] bg-white hover:bg-white/90"
            : "min-w-[11.5em] bg-transparent shadow-[inset_0_0_0_1.5px_#fff] hover:bg-white/10",
        )}
      >
        {label}
      </Link>
    </div>
  );
}
