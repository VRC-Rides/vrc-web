import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { KeyFacts, ListingTop } from "@/components/car/ListingTop";
import { FavoriteButton } from "@/components/features/FavoriteButton";
import { JumpBar } from "@/components/features/JumpBar";
import { OfferWidget } from "@/components/features/OfferWidget";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { BOOKING_STATUS, money, placeName } from "@/lib/format";
import { photosOf } from "@/lib/photos";
import { serverGet, serverGetResult } from "@/lib/server-api";
import { ListingCard } from "@/components/features/Cards";
import type { SaleListing } from "@/lib/vrc";

type Props = {
  params: Promise<{ id: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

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
  const { data: listing, notFound: missing } = await serverGetResult<SaleListing>(
    `/api/sale-listings/${id}/`,
    60,
  );
  if (missing) notFound(); // search engines get a real 404 (metadata is resolved before the page streams)
  if (!listing) return { title: "Listing not found" };
  const title = `${listing.title} for sale`;
  const description = listing.description?.slice(0, 160);
  const photo = photosOf(listing.images)[0]?.large;
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      images: photo ? [{ url: photo }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: photo ? [photo] : undefined,
    },
  };
}

export default async function ListingPage({ params, searchParams }: Props): Promise<JSX.Element> {
  const { id } = await params;
  const sp = (await searchParams) ?? {};
  const from = typeof sp.from === "string" ? sp.from : undefined;
  const [{ data: listing, notFound: missing }, similarData] = await Promise.all([
    serverGetResult<SaleListing>(`/api/sale-listings/${id}/`, 30),
    serverGet<SaleListing[]>(`/api/sale-listings/${id}/similar/`, 120),
  ]);
  if (missing) notFound();
  // The API is busy and there is no recent copy: the error page offers to try again.
  if (!listing) throw new Error("The listing could not be loaded just now.");
  const similar = (similarData ?? []).slice(0, 3);
  const price = money(listing.asking_price, listing.currency);
  const facts: [string, string | number | null][] = [
    ["Year", listing.year],
    ["Make", listing.make],
    ["Model", [listing.model, listing.trim].filter(Boolean).join(" ")],
    ["Era", listing.era ? listing.era[0].toUpperCase() + listing.era.slice(1) : null],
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
      <ListingTop
        from={from}
        crumbs={[
          { href: "/buy", label: "Buy a classic" },
          ...(listing.city
            ? [{ href: `/buy?where=${encodeURIComponent(listing.city)}`, label: listing.city }]
            : []),
        ]}
        photos={photosOf(listing.images)}
        title={listing.title}
        price={price}
      >
        <div>
          <h1 className="t-h1">
            {name}
            {listing.trim ? <span className="text-textMuted"> {listing.trim}</span> : null}
          </h1>
          <div className="mt-[0.35em] flex items-center justify-between gap-3">
            <p className="text-textMuted">
              {placeName(listing.city, listing.state)}
              {listing.status !== "active" ? (
                <strong className="text-primary">
                  {" "}
                  {BOOKING_STATUS[listing.status]?.label ?? listing.status}
                </strong>
              ) : null}
            </p>
            <FavoriteButton listing={listing.id} />
          </div>
        </div>
        <KeyFacts
          facts={pairs(facts).filter(([k]) =>
            ["Mileage", "Transmission", "Title", "Era"].includes(k),
          )}
        />
        <p className="text-textMuted">
          Seller <strong className="text-text">{listing.seller.first_name}</strong>
          {seller ? `, ${seller}` : ""}
        </p>
        <aside id="offer">
          <OfferWidget listing={listing} />
        </aside>
      </ListingTop>

      <div className="px-gutter max-w-[calc(52*var(--u)+2*var(--gutter))] pb-[max(2.5rem,3.6vw)]">
        <div>
          {[
            ["About this car", listing.description],
            ["Condition", listing.condition_report],
            ["Service history", listing.service_history],
          ]
            .filter(([, text]) => text)
            .map(([label, text]) => (
              <section key={label} className="border-border border-t py-[max(1.4rem,1.8vw)]">
                <h2 className="t-h3 mb-[0.5em]">{label}</h2>
                <p className="measure whitespace-pre-line">{text}</p>
              </section>
            ))}

          <section className="border-border border-t py-[max(1.4rem,1.8vw)]">
            <h2 className="t-h3 mb-[0.5em]">Details</h2>
            <KeyFacts facts={pairs(facts)} />
          </section>
          <section className="border-border border-t py-[max(1.4rem,1.8vw)]">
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
          <section className="border-border border-t py-[max(1.4rem,1.8vw)]">
            <h2 className="t-h3 mb-[0.5em]">How the sale works</h2>
            <p className="measure">{listing.sale_note}</p>
          </section>
        </div>
      </div>
      {similar.length ? (
        <section className="bg-muted px-gutter section-y">
          <h2 className="t-h2 mb-[max(1.1rem,1.6vw)]">More cars for sale</h2>
          <div className="grid-cards">
            {similar.map((l) => (
              <ListingCard key={l.id} listing={l} from={from} />
            ))}
          </div>
        </section>
      ) : null}
      {listing.is_seller || listing.status === "active" || listing.status === "under_offer" ? (
        <JumpBar
          targetId="offer"
          price={price}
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
