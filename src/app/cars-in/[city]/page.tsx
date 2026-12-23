import type { Metadata } from "next";
import Link from "next/link";

import { CarCard } from "@/components/features/Cards";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { Section } from "@/components/ui/Section";
import { H1, H2, Muted, Text } from "@/components/ui/Typography";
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

export const revalidate = 300;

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
      <Section>
        <Container className="space-y-4">
          <H1 className="text-balance">Classic car rentals in {cityDisplay}</H1>
          <Text className="text-textMuted max-w-3xl">
            Rent vintage, classic and retro cars from verified local owners in {cityDisplay}. Prices
            are set by each owner and shown in the car&apos;s local currency.
          </Text>
        </Container>
      </Section>

      <Section>
        <Container className="space-y-6">
          <H2>Available rides</H2>

          {activeVehicles.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {activeVehicles.map((vehicle) => (
                <CarCard key={vehicle.id} car={vehicle} />
              ))}
            </div>
          ) : (
            <EmptyState
              message={`No vehicles are listed in ${cityDisplay} yet. Try another city or check back later.`}
              action={{ label: "Browse all cities", href: "/" }}
            />
          )}
        </Container>
      </Section>

      <Section className="pb-16">
        <Container className="space-y-3">
          <Muted>Explore more cities</Muted>
          <div className="flex flex-wrap gap-2">
            {otherCities.map((slug) => (
              <Link
                key={slug}
                href={`/cars-in/${slug}`}
                className="border-border bg-surface text-text hover:bg-muted rounded-full border px-4 py-2 text-sm font-medium transition"
              >
                {slugToDisplayCity(slug)}
              </Link>
            ))}
          </div>
        </Container>
      </Section>
    </PublicLayout>
  );
}
