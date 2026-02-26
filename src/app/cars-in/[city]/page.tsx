import type { Metadata } from "next";
import Link from "next/link";

import { VehicleCard } from "@/components/features/VehicleCard";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Card } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { H1, H2, Muted, Text } from "@/components/ui/Typography";
import { CURATED_CITIES, slugToDisplayCity } from "@/lib/cities";
import { listVehicles, toVehicleCardVM } from "@/lib/vehicles";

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
    title: `Vintage Car Rentals in ${cityDisplay} | VRCRides`,
    description: `Browse vintage, retro and classic rentals in ${cityDisplay}. Book from verified hosts with flexible pickup options.`,
  };
}

export const revalidate = 300;

export default async function CityPage({ params }: CityPageProps): Promise<JSX.Element> {
  const { city } = await params;
  const cityDisplay = cityFromSlug(city);
  const vehicles = await listVehicles({ city: cityDisplay });
  const activeVehicles = vehicles.filter((vehicle) => vehicle.active).map(toVehicleCardVM);
  const otherCities = CURATED_CITIES.filter((slug) => slug !== city).slice(0, 8);

  return (
    <PublicLayout>
      <Section>
        <Container className="space-y-4">
          <H1 className="text-balance">Vintage car rentals in {cityDisplay}</H1>
          <Text className="text-textMuted max-w-3xl">
            Browse retro and classic rides from trusted local hosts. Compare options, pick your
            style, and book your next memorable drive in {cityDisplay}.
          </Text>
        </Container>
      </Section>

      <Section>
        <Container className="space-y-6">
          <H2>Available rides</H2>

          {activeVehicles.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {activeVehicles.map((vehicle) => (
                <VehicleCard key={vehicle.id} vehicle={vehicle} />
              ))}
            </div>
          ) : (
            <Card className="space-y-4">
              <Text>No vehicles are listed in {cityDisplay} yet.</Text>
              <Link href="/" className="text-primary hover:text-primaryHover text-sm font-medium">
                Return to homepage
              </Link>
            </Card>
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
