import type { Metadata } from "next";
import Link from "next/link";

import { CarCard } from "@/components/features/Cards";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { CURATED_CITIES, slugToDisplayCity } from "@/lib/cities";
import { serverGet } from "@/lib/server-api";
import { rows, type Paged, type Vehicle } from "@/lib/vrc";

interface CityPageProps {
  params: Promise<{ city: string }>;
}

function cityFromSlug(slug: string): string {
  return slugToDisplayCity(slug.replace(/\s+/g, "-"));
}

export async function generateMetadata({ params }: CityPageProps): Promise<Metadata> {
  const { city } = await params;
  const cityDisplay = cityFromSlug(city);

  return {
    title: `Vintage Car Rentals in ${cityDisplay}`,
    description: `Rent vintage, classic and retro cars in ${cityDisplay} from verified owners.`,
  };
}

// Rendered per visit: the API call carries the visitor's address, and answers are cached briefly in memory.
export const dynamic = "force-dynamic";

export default async function CityPage({ params }: CityPageProps): Promise<JSX.Element> {
  const { city } = await params;
  const cityDisplay = cityFromSlug(city);
  const data = await serverGet<Paged<Vehicle>>(
    `/api/vehicles/?city=${encodeURIComponent(cityDisplay)}`,
    300,
  );
  const activeVehicles = rows(data);
  const otherCities = CURATED_CITIES.filter((slug) => slug !== city).slice(0, 8);

  return (
    <PublicLayout>
      <Container className="pt-fl-xl pb-section space-y-fl-xl">
        <header className="space-y-fl-s">
          <h1 className="t-h1 text-balance">Classic car rentals in {cityDisplay}</h1>
          <p className="text-textMuted t-lead measure">
            Rent vintage, classic and retro cars from local owners in {cityDisplay}. Prices are set
            by each owner and shown in the car&apos;s local currency.
          </p>
        </header>

        <section className="space-y-fl-m" aria-labelledby="city-cars">
          <h2 id="city-cars" className="t-h2">
            {activeVehicles.length > 0
              ? `${activeVehicles.length} ${activeVehicles.length === 1 ? "car" : "cars"} available`
              : "Available cars"}
          </h2>
          {activeVehicles.length > 0 ? (
            <div className="grid-cards">
              {activeVehicles.map((vehicle) => (
                <CarCard key={vehicle.id} car={vehicle} />
              ))}
            </div>
          ) : (
            <EmptyState
              message={`No cars are listed in ${cityDisplay} yet. Try another city or search everywhere.`}
              action={{ label: "Search all cars", href: "/vehicles" }}
            />
          )}
        </section>

        <section className="space-y-fl-s" aria-labelledby="more-cities">
          <h2 id="more-cities" className="t-h3">
            Explore more cities
          </h2>
          <div className="flex flex-wrap gap-2">
            {otherCities.map((slug) => (
              <Link
                key={slug}
                href={`/cars-in/${slug}`}
                className="border-border bg-surface text-text hover:bg-muted inline-flex min-h-10 items-center rounded-md border px-4 text-sm font-semibold transition-colors"
              >
                {slugToDisplayCity(slug)}
              </Link>
            ))}
          </div>
        </section>
      </Container>
    </PublicLayout>
  );
}
