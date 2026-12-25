import Link from "next/link";

import { CarCard, ListingCard, photoUrl } from "@/components/features/Cards";
import { HeroSearchForm } from "@/components/features/HeroSearchForm";
import { PanelHero, SectionHead } from "@/components/layout/PanelHero";
import { buttonClass } from "@/components/ui/Button";
import { ROUTES } from "@/lib/constants";
import { serverGet } from "@/lib/server-api";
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
  const [carData, saleData] = await Promise.all([
    serverGet<Paged<Vehicle>>("/api/vehicles/?sort=newest", 120),
    serverGet<Paged<SaleListing>>("/api/sale-listings/?status=active", 120),
  ]);
  const allCars = rows(carData);
  const allListings = rows(saleData);
  const cars = allCars.filter((c) => photoUrl(c.images)).slice(0, 3);
  const listings = allListings.filter((l) => photoUrl(l.images)).slice(0, 3);
  const carCount = total(carData, allCars.length);
  const saleCount = total(saleData, allListings.length);

  return (
    <>
      <PanelHero photo={HERO_PHOTO} priority>
        <h1 className="t-hero">Drive the cars they don&rsquo;t make anymore.</h1>
        <p className="mt-[0.95em] max-w-[40ch] text-[length:calc(var(--step-0)*1.1)] text-balance">
          Rent a classic for the weekend, buy one from its owner, or sell yours to someone who will
          love it.
        </p>
      </PanelHero>

      <HeroSearchForm />

      <section className="px-gutter pt-[clamp(2.2rem,3.1vw,5.5rem)] pb-[clamp(2.5rem,3.6vw,6rem)]">
        <SectionHead
          title="Cars to rent"
          link={cars.length ? { href: ROUTES.VEHICLES, label: seeAll(carCount) } : undefined}
        />
        {cars.length ? (
          <div className="grid-cards">
            {cars.map((car, i) => (
              <CarCard key={car.id} car={car} eager={i < 3} />
            ))}
          </div>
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
            <p>Add your driver&rsquo;s licence the first time you book.</p>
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
    <div className="grid items-center gap-x-[clamp(1rem,2vw,3rem)] gap-y-4 border-t border-white/25 py-[clamp(1rem,1.4vw,2rem)] min-[56rem]:grid-cols-[1fr_auto]">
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
