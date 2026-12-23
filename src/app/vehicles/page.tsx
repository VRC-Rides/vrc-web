import type { Metadata } from "next";

import { CarCard } from "@/components/features/Cards";
import { SaveSearchButton } from "@/components/features/SaveSearchButton";
import { SearchFilters } from "@/components/features/SearchFilters";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { Section } from "@/components/ui/Section";
import { H1, Muted } from "@/components/ui/Typography";
import { serverGet, toQuery } from "@/lib/server-api";
import { rows, type Paged, type Vehicle } from "@/lib/vrc";

export const metadata: Metadata = {
  title: "Rent a classic car",
  description: "Rent vintage, classic and retro cars from verified owners in the US and Canada.",
};

export default async function VehiclesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<JSX.Element> {
  const raw = await searchParams;
  const params = Object.fromEntries(
    Object.entries(raw).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]),
  );
  const data = await serverGet<Paged<Vehicle>>(`/api/vehicles/${toQuery(raw)}`, 30);
  const cars = rows(data);

  return (
    <PublicLayout>
      <Section>
        <Container className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <H1>Rent a classic</H1>
              <Muted>
                {data === null
                  ? "Search is unavailable right now."
                  : `${cars.length} car${cars.length === 1 ? "" : "s"} available`}
              </Muted>
            </div>
            <SaveSearchButton kind="rent" params={params} />
          </div>
          <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
            <SearchFilters mode="rent" params={params} />
            {cars.length ? (
              <div className="grid content-start gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {cars.map((car) => (
                  <CarCard key={car.id} car={car} />
                ))}
              </div>
            ) : (
              <EmptyState
                message={
                  data === null
                    ? "We couldn't load cars. Please try again shortly."
                    : "No cars match these filters. Try other dates or clear some filters."
                }
                action={{ label: "Clear filters", href: "/vehicles" }}
              />
            )}
          </div>
        </Container>
      </Section>
    </PublicLayout>
  );
}
