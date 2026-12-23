import type { Metadata } from "next";

import { ListingCard } from "@/components/features/Cards";
import { SaveSearchButton } from "@/components/features/SaveSearchButton";
import { SearchFilters } from "@/components/features/SearchFilters";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { Section } from "@/components/ui/Section";
import { H1, Muted } from "@/components/ui/Typography";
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

  return (
    <PublicLayout>
      <Section>
        <Container className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <H1>Cars for sale</H1>
              <Muted>Sold by their owners. You and the seller complete the sale yourselves.</Muted>
            </div>
            <SaveSearchButton kind="buy" params={params} />
          </div>
          <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
            <SearchFilters mode="buy" params={params} />
            {listings.length ? (
              <div className="grid content-start gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {listings.map((listing) => (
                  <ListingCard key={listing.id} listing={listing} />
                ))}
              </div>
            ) : (
              <EmptyState
                message={
                  data === null
                    ? "We couldn't load listings. Please try again shortly."
                    : "No cars for sale match these filters yet."
                }
                action={{ label: "Clear filters", href: "/buy" }}
              />
            )}
          </div>
        </Container>
      </Section>
    </PublicLayout>
  );
}
