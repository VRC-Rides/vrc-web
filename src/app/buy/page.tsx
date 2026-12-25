import type { Metadata } from "next";

import { ListingCard } from "@/components/features/Cards";
import { SaveSearchButton } from "@/components/features/SaveSearchButton";
import { SearchFilters } from "@/components/features/SearchFilters";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { serverGet, toQuery } from "@/lib/server-api";
import { rows, type Paged, type SaleListing } from "@/lib/vrc";

export const metadata: Metadata = {
  title: "Classic cars for sale",
  description: "Vintage, classic and retro cars for sale by their owners in the US and Canada.",
};

export default async function BuyPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<JSX.Element> {
  const raw = await searchParams;
  const params = Object.fromEntries(
    Object.entries(raw).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]),
  );
  const data = await serverGet<Paged<SaleListing>>(`/api/sale-listings/${toQuery(raw)}`, 30);
  const listings = rows(data);

  const count = listings.length;

  return (
    <PublicLayout>
      <div className="border-border bg-bg/95 supports-[backdrop-filter]:bg-bg/85 top-header z-30 border-b backdrop-blur-md [@media(min-height:48rem)]:sticky">
        <Container className="py-fl-s">
          <SearchFilters mode="buy" params={params} />
        </Container>
      </div>
      <Container className="pt-fl-l pb-section">
        <div className="mb-fl-m flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div>
            <h1 className="t-h2">
              {data === null
                ? "Search is unavailable right now"
                : `${count} ${count === 1 ? "car" : "cars"} for sale`}
            </h1>
            <p className="text-textMuted mt-1">
              Sold by their owners. You and the seller complete the sale yourselves.
            </p>
          </div>
          <SaveSearchButton kind="buy" params={params} />
        </div>
        {count ? (
          <div className="grid-cards">
            {listings.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        ) : (
          <EmptyState
            message={
              data === null
                ? "We couldn't load listings. Please try again shortly."
                : "No cars for sale match these filters yet. Try fewer filters."
            }
            action={{ label: data === null ? "Try again" : "Clear filters", href: "/buy" }}
          />
        )}
      </Container>
    </PublicLayout>
  );
}
