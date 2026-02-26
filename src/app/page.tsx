import Link from "next/link";

import { HeroSearchForm } from "@/components/features/HeroSearchForm";
import { VehicleCard } from "@/components/features/VehicleCard";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { H1, H2, H3, Muted, Text } from "@/components/ui/Typography";
import { CURATED_CITIES, slugToDisplayCity } from "@/lib/cities";
import { listVehicles, toVehicleCardVM } from "@/lib/vehicles";

export const revalidate = 300;

const HOW_IT_WORKS_STEPS = [
  {
    title: "Search",
    description: "Choose your city and dates to discover unique vintage rides near you.",
  },
  {
    title: "Book",
    description: "Confirm your ride with verified hosts and clear pickup details.",
  },
  {
    title: "Drive",
    description: "Enjoy your retro experience with flexible hosting support.",
  },
] as const;

export default async function HomePage(): Promise<JSX.Element> {
  const vehicles = await listVehicles();
  const featuredVehicles = vehicles
    .filter((vehicle) => vehicle.active)
    .slice(0, 6)
    .map(toVehicleCardVM);
  const usCities = CURATED_CITIES.slice(0, 5);
  const indiaCities = CURATED_CITIES.slice(5);

  return (
    <PublicLayout>
      <Section className="bg-bg">
        <Container className="space-y-8">
          <div className="mx-auto max-w-3xl space-y-4 text-center">
            <H1 className="text-balance">Vintage, Retro &amp; Classic Rides — On Demand</H1>
            <Text className="text-textMuted text-lg">
              Book unique rides from verified hosts across the US and India.
            </Text>
          </div>
          <HeroSearchForm />
        </Container>
      </Section>

      <Section>
        <Container className="space-y-6">
          <div className="space-y-2">
            <H2>Featured vehicles</H2>
            <Muted>Freshly listed classics from verified hosts.</Muted>
          </div>

          {featuredVehicles.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {featuredVehicles.map((vehicle) => (
                <VehicleCard key={vehicle.id} vehicle={vehicle} />
              ))}
            </div>
          ) : (
            <Card className="text-center">
              <Text>No featured vehicles yet. Check back soon for new listings.</Text>
            </Card>
          )}
        </Container>
      </Section>

      <Section>
        <Container className="space-y-6">
          <div className="space-y-2">
            <H2>Browse by city</H2>
            <Muted>
              Explore city pages built for local discovery and faster search visibility for vintage
              rides.
            </Muted>
          </div>

          <div className="space-y-4">
            <div className="space-y-3">
              <H3 className="text-xl">United States</H3>
              <div className="flex flex-wrap gap-2">
                {usCities.map((city) => (
                  <Link
                    key={city}
                    href={`/cars-in/${city}`}
                    className="border-border bg-surface text-text hover:bg-muted rounded-full border px-4 py-2 text-sm font-medium transition"
                  >
                    {slugToDisplayCity(city)}
                  </Link>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <H3 className="text-xl">India</H3>
              <div className="flex flex-wrap gap-2">
                {indiaCities.map((city) => (
                  <Link
                    key={city}
                    href={`/cars-in/${city}`}
                    className="border-border bg-surface text-text hover:bg-muted rounded-full border px-4 py-2 text-sm font-medium transition"
                  >
                    {slugToDisplayCity(city)}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </Container>
      </Section>

      <Section>
        <Container className="space-y-6">
          <div className="space-y-2">
            <H2>How it works</H2>
            <Muted>Three simple steps from discovery to your vintage drive.</Muted>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {HOW_IT_WORKS_STEPS.map((step, index) => (
              <Card key={step.title} className="space-y-2">
                <p className="text-primary text-sm font-semibold">Step {index + 1}</p>
                <H3 className="text-xl">{step.title}</H3>
                <Text className="text-textMuted text-sm">{step.description}</Text>
              </Card>
            ))}
          </div>
        </Container>
      </Section>

      <Section className="pb-16">
        <Container>
          <Card className="space-y-4">
            <H2>Earn by listing your vintage ride</H2>
            <Text className="text-textMuted">
              Join VRCRides as a host and start receiving bookings from enthusiasts in your city.
            </Text>
            <div>
              <Link href="/login?next=/host">
                <Button size="lg">Become a host</Button>
              </Link>
            </div>
          </Card>
        </Container>
      </Section>
    </PublicLayout>
  );
}
