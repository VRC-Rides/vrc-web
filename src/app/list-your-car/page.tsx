import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { PublicLayout } from "@/components/layout/PublicLayout";
import { buttonClass } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { ROUTES } from "@/lib/constants";

export const metadata: Metadata = {
  title: "List your classic car",
  description:
    "Rent out your vintage, classic or retro car on your dates and at your price, or list it for sale. US and Canada.",
};

const START = ROUTES.MY_CARS_NEW;

const DECIDE = [
  [
    "Your price",
    "Set a daily rate and, if you like, a different weekend rate. Change it whenever you want.",
  ],
  ["Your calendar", "Block the days you want the car for yourself. Only open dates can be booked."],
  [
    "Who drives it",
    "Let licence-checked renters book instantly, or read each request and accept or decline within 24 hours.",
  ],
  [
    "Your rules",
    "Minimum renter age, daily distance, minimum trip length and the deposit held on the renter's card.",
  ],
] as const;

const STEPS = [
  ["Describe the car", "Year, make, model and what makes it special. About five minutes."],
  ["Add photos", "Good light, the whole car, the interior and the details owners love."],
  [
    "Get verified",
    "Upload your ID and proof of ownership. Add your insurance policy, or let renters bring their own proof.",
  ],
  [
    "Set up payouts",
    "Tell us where to send your money. Once that's done, your car appears in search.",
  ],
] as const;

const FAQ = [
  [
    "Do I need special insurance?",
    "A booking needs valid insurance. Add your own policy on your car's page, or renters upload proof of their own cover before the trip.",
  ],
  [
    "Who can rent my car?",
    "Renters add their driver's licence and are approved before their first trip. You set the minimum age, and you can choose to approve every request yourself.",
  ],
  [
    "When do I get paid?",
    "The renter pays when the booking is confirmed. Your payout is sent 24 hours after the trip ends.",
  ],
  [
    "What if I need the car back?",
    "Block dates on your calendar at any time. If you have to cancel a confirmed booking, the renter gets a full refund.",
  ],
  [
    "Where do renters pick it up?",
    "Search shows only the general area. Your exact address is shared with the renter after their booking is confirmed.",
  ],
] as const;

export default function ListYourCarPage(): JSX.Element {
  return (
    <PublicLayout>
      <section className="border-border border-b">
        <Container className="gap-fl-l py-fl-xl grid grid-cols-[repeat(auto-fit,minmax(min(100%,26rem),1fr))] items-center">
          <div className="space-y-fl-s">
            <h1 className="t-hero text-balance">Share your classic. Keep it yours.</h1>
            <p className="text-textMuted t-lead measure">
              Rent your car to licence-checked drivers on the dates you choose, at the price you
              set. Or list it for sale and deal with buyers directly.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link href={START} className={buttonClass("primary", "lg")}>
                Start your listing
              </Link>
              <Link href={ROUTES.SELLING_NEW} className={buttonClass("secondary", "lg")}>
                Sell it instead
              </Link>
            </div>
            <p className="text-textMuted text-sm">
              Listing is free. You can pause or remove your car at any time.
            </p>
          </div>
          <div className="relative aspect-[3/2] overflow-hidden rounded-2xl">
            <Image
              src="/images/photos/home-owners.webp"
              alt="A black 1966 Ford Thunderbird"
              fill
              priority
              sizes="(max-width: 64rem) 100vw, 50vw"
              className="object-cover"
            />
          </div>
        </Container>
      </section>

      <section className="section-y">
        <Container>
          <h2 className="t-h2 max-w-measure">It&rsquo;s your car. The terms are yours too.</h2>
          <div className="mt-fl-l gap-x-fl-l gap-y-fl-m grid grid-cols-[repeat(auto-fit,minmax(min(100%,15rem),1fr))]">
            {DECIDE.map(([t, d]) => (
              <div key={t} className="border-accent border-t-2 pt-4">
                <p className="t-h3">{t}</p>
                <p className="text-textMuted mt-2">{d}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      <section className="bg-muted section-y">
        <Container className="gap-fl-xl grid grid-cols-[repeat(auto-fit,minmax(min(100%,24rem),1fr))]">
          <div className="space-y-fl-s">
            <h2 className="t-h2">Four steps from garage to listing.</h2>
            <p className="text-textMuted measure">
              Save your progress at any step and finish later. Your car goes live as soon as every
              step is done.
            </p>
            <Link href={START} className={buttonClass("primary", "lg")}>
              Start your listing
            </Link>
          </div>
          <ol>
            {STEPS.map(([t, d], i) => (
              <li
                key={t}
                className="border-border grid grid-cols-[3rem_1fr] gap-4 border-b py-5 first:pt-0 last:border-0"
              >
                <span className="text-accent t-h2 price leading-none">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div>
                  <p className="t-card">{t}</p>
                  <p className="text-textMuted mt-1">{d}</p>
                </div>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      <section className="section-y">
        <Container className="gap-fl-xl grid grid-cols-[repeat(auto-fit,minmax(min(100%,24rem),1fr))]">
          <div className="space-y-fl-s">
            <h2 className="t-h2">Find its next keeper.</h2>
            <p className="text-textMuted measure">
              List your car for sale with photos and an asking price. Buyers make offers, you
              accept, counter or decline, and once you agree you both see each other&rsquo;s contact
              details. The sale itself happens between you: no money passes through VRC Rides.
            </p>
            <Link href={ROUTES.SELLING_NEW} className={buttonClass("secondary", "lg")}>
              List a car for sale
            </Link>
          </div>
          <div>
            {FAQ.map(([q, a]) => (
              <details key={q} className="group border-border border-b py-4">
                <summary className="t-card flex min-h-11 cursor-pointer list-none items-center justify-between gap-4">
                  {q}
                  <span className="text-textMuted text-2xl transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="text-textMuted measure mt-2">{a}</p>
              </details>
            ))}
          </div>
        </Container>
      </section>
    </PublicLayout>
  );
}
