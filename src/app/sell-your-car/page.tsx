import type { Metadata } from "next";
import Link from "next/link";

import { ListingCard, photoUrl } from "@/components/features/Cards";
import { PanelHero, SectionHead } from "@/components/layout/PanelHero";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { buttonClass } from "@/components/ui/Button";
import { ROUTES } from "@/lib/constants";
import { serverGet } from "@/lib/server-api";
import { rows, type Paged, type SaleListing } from "@/lib/vrc";

export const metadata: Metadata = {
  title: "Sell your classic car",
  description:
    "List your vintage, classic or retro car for sale for free and deal directly with buyers. US and Canada.",
};

// Per request, like the home page: the API answer is cached in serverGet, a failed render never is.
export const dynamic = "force-dynamic";

const PHOTO = {
  src: "/images/photos/sell-lincoln.webp",
  alt: "A cream 1962 Lincoln Continental sedan parked on grass",
  position: "50% 55%",
};

export default async function SellYourCarPage(): Promise<JSX.Element> {
  const data = await serverGet<Paged<SaleListing>>(
    "/api/sale-listings/?status=active&limit=6",
    120,
  );
  const all = rows(data);
  const listings = all.filter((l) => photoUrl(l.images)).slice(0, 3);
  const count =
    data && !Array.isArray(data) && typeof data.count === "number" ? data.count : all.length;

  return (
    <PublicLayout clearBadge={false}>
      <PanelHero photo={PHOTO} ratio="2.5 / 1" phoneRatio="2.3 / 1" priority>
        <h1 className="t-hero">Find its next keeper.</h1>
        <p className="mt-[0.95em] max-w-[40ch] text-[length:calc(var(--step-0)*1.1)] text-balance">
          List your classic for free and deal directly with people who want it.
        </p>
        <Link
          href={ROUTES.SELLING_NEW}
          className={buttonClass(
            "primary",
            "md",
            "text-panel mt-[1.4em] bg-white hover:bg-white/90",
          )}
        >
          List your car for sale
        </Link>
      </PanelHero>

      <section className="px-gutter section-y">
        <h2 className="t-h2 mb-[0.9em]">How selling works</h2>
        <ol className="steps">
          <li>
            <h3>List your car</h3>
            <p>
              Add photos, details and your asking price. We check your identity and ownership before
              it goes live.
            </p>
          </li>
          <li>
            <h3>Take offers</h3>
            <p>Answer questions, then accept, counter or decline each offer.</p>
          </li>
          <li>
            <h3>Agree the sale</h3>
            <p>
              Once you accept, you both see each other&rsquo;s contact details and complete the sale
              yourselves.
            </p>
          </li>
        </ol>
      </section>

      <section className="bg-muted px-gutter section-y grid gap-[max(1.5rem,4vw)] min-[56rem]:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
        <h2 className="t-h2">Good to know</h2>
        <div className="faq">
          <details open>
            <summary>What does it cost?</summary>
            <p>Listing a car for sale is free.</p>
          </details>
          <details open>
            <summary>Does VRC Rides handle the payment?</summary>
            <p>
              No. You and the buyer agree inspection, payment and paperwork directly. We do not hold
              money or transfer the title.
            </p>
          </details>
          <details open>
            <summary>Can I rent it out while it is for sale?</summary>
            <p>
              Yes, if the car is also listed for rent. People can rent it until you accept an offer.
              Then new rentals stop.
            </p>
          </details>
        </div>
      </section>

      {listings.length ? (
        <section className="px-gutter section-y">
          <SectionHead
            title="For sale now"
            link={{
              href: ROUTES.BUY,
              label: count === 1 ? "See the car" : `See all ${count} cars`,
            }}
          />
          <div className="grid-cards">
            {listings.map((l) => (
              <ListingCard key={l.id} listing={l} />
            ))}
          </div>
        </section>
      ) : null}
    </PublicLayout>
  );
}
