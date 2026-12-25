import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { PublicLayout } from "@/components/layout/PublicLayout";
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
      <section className="border-text/10 border-b">
        <Container className="grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-[1fr_1.05fr] lg:gap-16 lg:py-20">
          <div className="max-w-xl">
            <p className="eyebrow">For owners</p>
            <h1 className="font-display mt-3 text-[2.6rem] leading-[1.03] tracking-[-0.02em] text-balance sm:text-6xl">
              Share your classic. Keep it yours.
            </h1>
            <p className="text-textMuted mt-5 text-lg leading-relaxed sm:text-xl">
              Rent your car to licence-checked drivers on the dates you choose, at the price you
              set. Or list it for sale and deal with buyers directly.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href={START}
                className="bg-primary hover:bg-primaryHover rounded-lg px-6 py-3.5 font-semibold text-white"
              >
                Start your listing
              </Link>
              <Link
                href={ROUTES.SELLING_NEW}
                className="border-text/25 hover:border-text/60 rounded-lg border px-6 py-3.5 font-semibold"
              >
                Sell it instead
              </Link>
            </div>
            <p className="text-textMuted mt-4 text-sm">
              Listing is free. You can pause or remove your car at any time.
            </p>
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl lg:aspect-[5/4]">
            <Image
              src="/images/photos/hero-3.webp"
              alt="A classic car parked on a quiet street"
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
        </Container>
      </section>

      <section className="py-16 sm:py-24">
        <Container>
          <p className="eyebrow">You decide</p>
          <h2 className="font-display mt-3 max-w-2xl text-[2rem] leading-tight tracking-[-0.015em] sm:text-[2.6rem]">
            It&rsquo;s your car. The terms are yours too.
          </h2>
          <div className="mt-10 grid gap-x-10 gap-y-9 sm:grid-cols-2 lg:grid-cols-4">
            {DECIDE.map(([t, d]) => (
              <div key={t} className="border-accent border-t-2 pt-5">
                <p className="font-display text-2xl">{t}</p>
                <p className="text-textMuted mt-2 leading-relaxed">{d}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      <section className="bg-muted/60 py-16 sm:py-24">
        <Container className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
          <div>
            <p className="eyebrow">Getting listed</p>
            <h2 className="font-display mt-3 text-[2rem] leading-tight tracking-[-0.015em] sm:text-[2.6rem]">
              Four steps from garage to listing.
            </h2>
            <p className="text-textMuted mt-4 max-w-md leading-relaxed">
              Save your progress at any step and finish later. Your car goes live as soon as every
              step is done.
            </p>
            <Link
              href={START}
              className="bg-primary hover:bg-primaryHover mt-8 inline-flex rounded-lg px-6 py-3.5 font-semibold text-white"
            >
              Start your listing
            </Link>
          </div>
          <ol className="space-y-0">
            {STEPS.map(([t, d], i) => (
              <li
                key={t}
                className="border-text/10 grid grid-cols-[3.5rem_1fr] gap-4 border-b py-6 first:pt-0 last:border-0"
              >
                <span className="font-display text-accent text-[2.6rem] leading-none">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div>
                  <p className="text-xl font-semibold">{t}</p>
                  <p className="text-textMuted mt-1 leading-relaxed">{d}</p>
                </div>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      <section className="py-16 sm:py-24">
        <Container className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
          <div>
            <p className="eyebrow">Selling instead?</p>
            <h2 className="font-display mt-3 text-[2rem] leading-tight tracking-[-0.015em] sm:text-[2.6rem]">
              Find its next keeper.
            </h2>
            <p className="text-textMuted mt-4 max-w-md leading-relaxed">
              List your car for sale with photos and an asking price. Buyers make offers, you
              accept, counter or decline, and once you agree you both see each other&rsquo;s contact
              details. The sale itself happens between you: no money passes through VRC Rides.
            </p>
            <Link
              href={ROUTES.SELLING_NEW}
              className="border-text/25 hover:border-text/60 mt-8 inline-flex rounded-lg border px-6 py-3.5 font-semibold"
            >
              List a car for sale
            </Link>
          </div>
          <div>
            <p className="eyebrow">Questions owners ask</p>
            <div className="mt-4">
              {FAQ.map(([q, a]) => (
                <details key={q} className="group border-text/10 border-b py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-semibold">
                    {q}
                    <span className="text-textMuted text-2xl transition-transform group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="text-textMuted mt-3 max-w-[60ch] leading-relaxed">{a}</p>
                </details>
              ))}
            </div>
          </div>
        </Container>
      </section>
    </PublicLayout>
  );
}
