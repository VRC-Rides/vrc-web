import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Gallery } from "@/components/features/Gallery";
import { FavoriteButton } from "@/components/features/FavoriteButton";
import { OfferWidget } from "@/components/features/OfferWidget";
import { StatusBadge } from "@/components/common/States";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Badge } from "@/components/ui/Badge";
import { Container } from "@/components/ui/Container";
import { ERA_LABEL } from "@/lib/format";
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
    ["Location", [listing.city, listing.state, listing.country].filter(Boolean).join(", ")],
  ];

  const pairs = (rowsIn: [string, string | number | null][]) => rowsIn.filter(([, v]) => v);
  const sellerLine = [
    listing.seller.verified ? "Identity verified" : null,
    listing.seller.rating
      ? `★ ${listing.seller.rating.toFixed(1)} (${listing.seller.review_count})`
      : null,
    listing.seller.member_since ? `Member since ${listing.seller.member_since}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <PublicLayout>
      <Container className="pt-fl-m">
        <nav aria-label="Breadcrumb" className="text-textMuted mb-4 text-sm">
          <Link href="/buy" className="hover:text-text">
            Cars for sale
          </Link>
          {listing.city ? (
            <>
              <span className="mx-2">/</span>
              <Link href={`/buy?q=${encodeURIComponent(listing.city)}`} className="hover:text-text">
                {listing.city}
              </Link>
            </>
          ) : null}
        </nav>
        <div className="mb-fl-m flex items-start justify-between gap-4">
          <div>
            <h1 className="t-h1 text-balance">{listing.title}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Badge className="capitalize">{listing.era}</Badge>
              {listing.status !== "active" ? <StatusBadge status={listing.status} /> : null}
              {listing.seller.verified ? <Badge variant="success">Identity verified</Badge> : null}
            </div>
          </div>
          <FavoriteButton listing={listing.id} />
        </div>
        <Gallery images={listing.images} title={listing.title} />
      </Container>

      <Container className="gap-fl-xl pb-section grid lg:grid-cols-[minmax(0,1fr)_minmax(22rem,26rem)]">
        <div>
          <dl className="py-fl-l grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-x-6 gap-y-5">
            {pairs(facts).map(([k, v]) => (
              <div key={k}>
                <dt className="text-textMuted text-sm">{k}</dt>
                <dd className="mt-1 text-lg font-medium">{v}</dd>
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
              <section key={label} className="border-border py-fl-l border-t">
                <h2 className="t-h3 mb-fl-s">{label}</h2>
                <p className="measure whitespace-pre-line">{text}</p>
              </section>
            ))}

          <section className="border-border py-fl-l border-t">
            <h2 className="t-h3 mb-fl-s">The seller</h2>
            <div className="flex items-center gap-4">
              <span
                aria-hidden
                className="bg-text flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-xl font-semibold text-white"
              >
                {listing.seller.first_name.slice(0, 1)}
              </span>
              <div>
                <p className="text-lg font-semibold">{listing.seller.first_name}</p>
                {sellerLine ? <p className="text-textMuted text-sm">{sellerLine}</p> : null}
              </div>
            </div>
            <p className="text-textMuted measure mt-4">
              Contact details and the seller&apos;s documents (title, inspection) are shared after
              your offer is accepted.
            </p>
            {listing.vehicle ? (
              <Link href={`/vehicles/${listing.vehicle}`} className="link mt-3 inline-block">
                Rent this car first
              </Link>
            ) : null}
          </section>
        </div>
        <aside className="lg:pt-fl-l">
          <OfferWidget listing={listing} />
        </aside>
      </Container>
    </PublicLayout>
  );
}
