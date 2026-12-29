import Link from "next/link";

import { PanelHero } from "@/components/layout/PanelHero";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { buttonClass } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { ROUTES } from "@/lib/constants";
import { ERAS } from "@/lib/search";

export const metadata = {
  title: "About",
  description:
    "VRC Rides is a marketplace for renting, buying and selling vintage, classic and retro cars in the United States and Canada.",
};

const ERA_LINES = ERAS.filter((e) => e.code !== "modern").map(
  (e) => [e.label, `Cars from ${e.years.replace(/^Before/, "before")}.`] as const,
);

const CHECKS = [
  [
    "Owners",
    "A car goes live only after the owner's identity and ownership are approved by our team, payouts are set up, and the listing has a price and photos.",
  ],
  [
    "Renters",
    "Anyone who drives a car themselves adds their driver's license first. It must be approved, valid through the return date, and meet the car's minimum age.",
  ],
  [
    "Insurance",
    "Every booking needs insurance on record: the owner's policy, or proof of the renter's own at checkout. A policy may not cover rentals, so check with the insurer. VRC Rides does not provide insurance.",
  ],
  [
    "Payments",
    "Rentals are paid through VRC Rides, with the full price, any tax and the deposit shown before you book. Sales are agreed directly between buyer and seller; we take no payment on them.",
  ],
] as const;

export default function AboutPage(): JSX.Element {
  return (
    <PublicLayout clearBadge={false}>
      <PanelHero
        photo={{
          src: "/images/photos/home-owners.webp",
          alt: "A black 1966 Ford Thunderbird",
          position: "50% 60%",
        }}
        ratio="2.2 / 1"
        phoneRatio="2.2 / 1"
        priority
      >
        <h1 className="t-h1 max-w-[16ch]">Cars worth keeping on the road</h1>
        <p className="mt-[0.95em] max-w-[44ch]">
          VRC Rides is a marketplace for vintage, classic and retro cars in the United States and
          Canada. Rent one for a weekend, buy one outright, or let your own earn its keep, straight
          between the people who love these cars.
        </p>
      </PanelHero>

      <Container className="section-y space-y-section">
        <section className="gap-fl-l grid md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <h2 className="t-h2">What you can do here</h2>
          <div className="measure space-y-fl-s">
            <p>
              <strong>Rent.</strong> Book a car by the day from its owner. Some cars book instantly;
              for others the owner confirms within 24 hours.
            </p>
            <p>
              <strong>List.</strong> Owners set their own daily and weekend prices, dates, rules and
              deposit. VRC Rides keeps 15% of the rental price; the rest is paid out 24 hours after
              the trip.
            </p>
            <p>
              <strong>Buy and sell.</strong> Listing a car for sale is free. Buyers ask questions or
              make offers, and the sale is completed between buyer and seller.
            </p>
          </div>
        </section>

        <section className="gap-fl-l grid md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <h2 className="t-h2">The cars</h2>
          <div>
            <p className="measure">We group cars by the year they were built:</p>
            <dl className="mt-fl-m gap-fl-m grid sm:grid-cols-3">
              {ERA_LINES.map(([name, years]) => (
                <div key={name} className="border-border pt-fl-xs border-t">
                  <dt className="text-lg font-semibold">{name}</dt>
                  <dd className="text-textMuted mt-1">{years}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="gap-fl-l grid md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <h2 className="t-h2">What we check</h2>
          <dl className="divide-border divide-y">
            {CHECKS.map(([title, text]) => (
              <div
                key={title}
                className="py-fl-s sm:gap-fl-m grid gap-1 first:pt-0 sm:grid-cols-[calc(10*var(--u))_1fr]"
              >
                <dt className="font-semibold">{title}</dt>
                <dd className="text-textMuted measure">{text}</dd>
              </div>
            ))}
          </dl>
        </section>

        <p className="text-textMuted text-sm">
          Place names and locations from{" "}
          <a href="https://www.geonames.org" className="link" rel="noreferrer">
            GeoNames
          </a>
          , CC BY 4.0.
        </p>
      </Container>

      <section className="bg-muted">
        <Container className="section-y gap-fl-m flex flex-wrap items-center justify-between">
          <div className="measure">
            <h2 className="t-h2">Questions?</h2>
            <p className="text-textMuted mt-2">
              Read how renting, listing and selling work, or send us a message.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href={ROUTES.HELP} className={buttonClass("secondary", "lg")}>
              How it works
            </Link>
            <Link href={ROUTES.CONTACT} className={buttonClass("primary", "lg")}>
              Contact us
            </Link>
          </div>
        </Container>
      </section>
    </PublicLayout>
  );
}
