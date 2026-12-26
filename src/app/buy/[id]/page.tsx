import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Gallery } from "@/components/features/Gallery";
import { FavoriteButton } from "@/components/features/FavoriteButton";
import { JumpBar } from "@/components/features/JumpBar";
import { OfferWidget } from "@/components/features/OfferWidget";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { BOOKING_STATUS, ERA_LABEL, money, placeName } from "@/lib/format";
import { serverGet } from "@/lib/server-api";
import type { SaleListing } from "@/lib/vrc";

type Props = { params: Promise<{ id: string }> };

const TITLE_LABEL: Record<string, string> = {
  clean: "Clean",
  rebuilt: "Rebuilt / restored",
  salvage: "Salvage",
  bonded: "Bonded",
  none: "No title (bill of sale)",
  other: "Other",
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const listing = await serverGet<SaleListing>(`/api/sale-listings/${id}/`, 60);
  if (!listing) return { title: "Listing not found" };
  return { title: `${listing.title} for sale`, description: listing.description?.slice(0, 160) };
}

export default async function ListingPage({ params }: Props): Promise<JSX.Element> {
  const { id } = await params;
  const listing = await serverGet<SaleListing>(`/api/sale-listings/${id}/`, 30);
  if (!listing) notFound();
  const facts: [string, string | number | null][] = [
    ["Year", listing.year],
    ["Make", listing.make],
    ["Model", [listing.model, listing.trim].filter(Boolean).join(" ")],
    ["Era", ERA_LABEL[listing.era] ?? listing.era],
    [
      "Mileage",
      listing.mileage ? `${listing.mileage.toLocaleString()} ${listing.distance_unit}` : null,
    ],
    [
      "Transmission",
      listing.transmission
        ? listing.transmission.charAt(0).toUpperCase() + listing.transmission.slice(1)
        : null,
    ],
    ["Title", TITLE_LABEL[listing.title_status] ?? listing.title_status],
    ["VIN", listing.vin_masked || null],
  ];

  const pairs = (rowsIn: [string, string | number | null][]) => rowsIn.filter(([, v]) => v);
  const name = `${listing.year} ${listing.make} ${listing.model}`;
  const seller = [
    listing.seller.verified ? "identity verified" : null,
    listing.seller.member_since ? `on VRC Rides since ${listing.seller.member_since}` : null,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <PublicLayout>
      <div className="px-gutter flex items-end justify-between gap-4 pb-[clamp(1.1rem,1.5vw,2rem)]">
        <div>
          <nav aria-label="Breadcrumb" className="text-textMuted text-sm">
            <Link href="/buy" className="hover:text-text">
              Buy a classic
            </Link>
            {listing.city ? (
              <>
                {" / "}
                <Link
                  href={`/buy?q=${encodeURIComponent(listing.city)}`}
                  className="hover:text-text"
                >
                  {listing.city}
                </Link>
              </>
            ) : null}
          </nav>
          <h1 className="t-h1">
            {name}
            {listing.trim ? <span className="text-textMuted"> {listing.trim}</span> : null}
          </h1>
          <p className="text-textMuted">
            {placeName(listing.city, listing.state)}
            {listing.status !== "active" ? (
              <strong className="text-primary">
                {" "}
                {BOOKING_STATUS[listing.status]?.label ?? listing.status}
              </strong>
            ) : null}
          </p>
        </div>
        <FavoriteButton listing={listing.id} />
      </div>

      <Gallery images={listing.images} title={listing.title} />

      <div className="px-gutter grid items-start gap-[clamp(2rem,5vw,8rem)] pt-[clamp(1.8rem,2.6vw,4rem)] pb-[clamp(2.5rem,3.6vw,6rem)] lg:grid-cols-[minmax(0,1fr)_minmax(20rem,28%)]">
        <div>
          <dl className="grid grid-cols-[repeat(auto-fit,minmax(8em,1fr))] gap-x-6 gap-y-5 pb-7">
            {pairs(facts).map(([k, v]) => (
              <div key={k}>
                <dt className="text-textMuted text-sm">{k}</dt>
                <dd className="mt-[0.1em] text-lg font-semibold">{v}</dd>
              </div>
            ))}
          </dl>

          {[
            ["About this car", listing.description],
            ["Condition", listing.condition_report],
            ["Service history", listing.service_history],
          ]
            .filter(([, text]) => text)
            .map(([label, text]) => (
              <section
                key={label}
                className="border-border border-t py-[clamp(1.4rem,1.8vw,2.6rem)]"
              >
                <h2 className="t-h3 mb-[0.5em]">{label}</h2>
                <p className="measure whitespace-pre-line">{text}</p>
              </section>
            ))}

          <section className="border-border border-t py-[clamp(1.4rem,1.8vw,2.6rem)]">
            <h2 className="t-h3 mb-[0.5em]">The seller</h2>
            <p className="measure">
              <strong>{listing.seller.first_name}</strong>
              {seller ? `, ${seller}` : ""}. Contact details and the seller&apos;s documents (title,
              inspection) are shared after your offer is accepted.
            </p>
            {listing.vehicle ? (
              <Link href={`/vehicles/${listing.vehicle}`} className="link mt-3 inline-block">
                Rent this car first
              </Link>
            ) : null}
          </section>
        </div>
        <aside id="offer" className="lg:sticky lg:top-6">
          <OfferWidget listing={listing} />
        </aside>
      </div>
      {listing.is_seller || listing.status === "active" || listing.status === "under_offer" ? (
        <JumpBar
          targetId="offer"
          price={money(listing.asking_price, listing.currency)}
          label={
            listing.is_seller
              ? "Manage listing"
              : listing.negotiable
                ? "Make an offer"
                : "Offer asking price"
          }
        />
      ) : null}
    </PublicLayout>
  );
}
