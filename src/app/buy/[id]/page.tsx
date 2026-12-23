/* eslint-disable @next/next/no-img-element -- photos come from the API's media host */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { photoUrl } from "@/components/features/Cards";
import { FavoriteButton } from "@/components/features/FavoriteButton";
import { OfferWidget } from "@/components/features/OfferWidget";
import { StatusBadge } from "@/components/common/States";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { H1, H2, Muted } from "@/components/ui/Typography";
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
    ["Era", ERA_LABEL[listing.era] ?? listing.era],
    [
      "Mileage",
      listing.mileage ? `${listing.mileage.toLocaleString()} ${listing.distance_unit}` : null,
    ],
    ["Transmission", listing.transmission],
    ["Title", TITLE_LABEL[listing.title_status] ?? listing.title_status],
    ["VIN", listing.vin_masked || null],
    ["Location", [listing.city, listing.state, listing.country].filter(Boolean).join(", ")],
  ];

  return (
    <PublicLayout>
      <Section>
        <Container className="grid gap-8 lg:grid-cols-[1fr_380px]">
          <div className="space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <H1>{listing.title}</H1>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Badge className="capitalize">{listing.era}</Badge>
                  {listing.status !== "active" ? <StatusBadge status={listing.status} /> : null}
                  {listing.seller.verified ? (
                    <Badge variant="success">Verified seller</Badge>
                  ) : null}
                </div>
              </div>
              <FavoriteButton listing={listing.id} />
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {(listing.images.length
                ? listing.images
                : [{ id: 0, url: photoUrl([], listing.era), position: 0 }]
              )
                .slice(0, 6)
                .map((img, i) => (
                  <img
                    key={img.id}
                    src={img.url}
                    alt={`${listing.title} photo ${i + 1}`}
                    className={`border-border w-full rounded-lg border object-cover ${i === 0 ? "aspect-[16/10] sm:col-span-2" : "aspect-[4/3]"}`}
                  />
                ))}
            </div>
            <Card>
              <H2 className="mb-3 text-xl">Details</H2>
              <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                {facts
                  .filter(([, v]) => v)
                  .map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-3">
                      <dt className="text-textMuted">{k}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
              </dl>
            </Card>
            {[
              ["Description", listing.description],
              ["Condition report", listing.condition_report],
              ["Service history", listing.service_history],
            ]
              .filter(([, text]) => text)
              .map(([label, text]) => (
                <Card key={label}>
                  <H2 className="mb-2 text-xl">{label}</H2>
                  <p className="leading-relaxed whitespace-pre-line">{text}</p>
                </Card>
              ))}
            <Card>
              <H2 className="mb-2 text-xl">Seller</H2>
              <p>{listing.seller.first_name}</p>
              <Muted>
                {listing.seller.rating
                  ? `★ ${listing.seller.rating.toFixed(1)} · ${listing.seller.review_count} reviews · `
                  : ""}
                Member since {listing.seller.member_since}
              </Muted>
              <p className="text-textMuted mt-2 text-sm">
                Contact details and the seller&apos;s documents (title, inspection) are shared after
                your offer is accepted.
              </p>
              {listing.vehicle ? (
                <Link
                  href={`/vehicles/${listing.vehicle}`}
                  className="text-primary mt-2 block text-sm underline"
                >
                  Rent this car first
                </Link>
              ) : null}
            </Card>
          </div>
          <div>
            <OfferWidget listing={listing} />
          </div>
        </Container>
      </Section>
    </PublicLayout>
  );
}
