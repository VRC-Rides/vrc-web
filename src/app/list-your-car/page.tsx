import type { Metadata } from "next";
import Link from "next/link";

import { PanelHero } from "@/components/layout/PanelHero";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { buttonClass } from "@/components/ui/Button";
import { ROUTES } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Rent out your classic car",
  description:
    "Rent your vintage, classic or retro car to drivers whose driver's license is checked, on your dates and at your price. US and Canada.",
};

const PHOTO = {
  src: "/images/photos/rent-out-toronado.webp",
  alt: "A red 1966 Oldsmobile Toronado on a lawn, trees behind",
  position: "50% 55%",
};

const FAQ = [
  ["What does it cost?", "Listing your car is free. You can pause or remove it at any time."],
  [
    "What do I decide?",
    "Your daily rate and weekend rate, the days the car is free, the minimum renter age, the daily distance, the minimum trip length and the deposit held on the renter's card.",
  ],
  [
    "Who can rent my car?",
    "Renters add their driver's license and are approved before their first trip. You can let them book instantly, or accept or decline each request within 24 hours.",
  ],
  [
    "Do I need special insurance?",
    "A booking needs insurance on record. Add your policy on your car's page, or renters upload proof of their own. Check with your insurer that it covers renting out your car: many policies may not cover rentals. VRC Rides does not provide insurance.",
  ],
  [
    "When do I get paid?",
    "The renter pays when the booking is confirmed. Your payout is sent 24 hours after the trip ends.",
  ],
  [
    "What if I need the car back?",
    "Block dates on your calendar at any time. If you cancel a confirmed booking, the renter gets a full refund.",
  ],
  [
    "Where do renters pick it up?",
    "Search shows only the general area. Your exact address is shared with the renter after their booking is confirmed.",
  ],
] as const;

export default function RentOutYourCarPage(): JSX.Element {
  return (
    <PublicLayout clearBadge={false}>
      <PanelHero photo={PHOTO} ratio="2.5 / 1" phoneRatio="2.05 / 1" priority>
        <h1 className="t-hero">Rent out your classic.</h1>
        <p className="mt-[0.95em] max-w-[40ch] text-[length:calc(var(--step-0)*1.1)] text-balance">
          Rent it to drivers whose driver&apos;s license is checked on the dates you choose, at the
          price you set.
        </p>
        <Link
          href={ROUTES.MY_CARS_NEW}
          className={buttonClass(
            "primary",
            "md",
            "text-panel mt-[1.4em] bg-white hover:bg-white/90",
          )}
        >
          Start your listing
        </Link>
      </PanelHero>

      <section className="px-gutter section-y">
        <h2 className="t-h2 mb-[0.9em]">How renting out works</h2>
        <ol className="steps">
          <li>
            <h3>List your car</h3>
            <p>
              Add photos, details and your price. We check your identity and ownership before it
              goes live.
            </p>
          </li>
          <li>
            <h3>Set up payouts</h3>
            <p>Tell us where to send your money. Then your car appears in search.</p>
          </li>
          <li>
            <h3>Hand over the keys</h3>
            <p>Meet the renter at pickup. Your payout is sent 24 hours after the trip ends.</p>
          </li>
        </ol>
      </section>

      <section className="bg-muted px-gutter section-y grid gap-[max(1.5rem,4vw)] min-[56rem]:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
        <h2 className="t-h2">Good to know</h2>
        <div className="faq">
          {FAQ.map(([q, a]) => (
            <details key={q} open>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="px-gutter section-y">
        <h2 className="t-h2">Want to sell it instead?</h2>
        <p className="text-textMuted mt-[0.5em] max-w-[52ch]">
          List it for sale for free, take offers and agree the sale directly with the buyer. A car
          can be for rent and for sale at the same time.
        </p>
        <Link href={ROUTES.SELL_YOUR_CAR} className="link mt-[1em] inline-block">
          How selling works
        </Link>
      </section>
    </PublicLayout>
  );
}
