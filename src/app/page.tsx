import Link from "next/link";

import { BrowseByCity } from "@/components/features/BrowseByCity";
import { HeroSearchForm } from "@/components/features/HeroSearchForm";
import { VehicleCard } from "@/components/features/VehicleCard";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { H1, H2, Lead, Muted, Text } from "@/components/ui/Typography";
import { listVehicles, toVehicleCardVM } from "@/lib/vehicles";
import { ROUTES } from "@/lib/constants";

export const revalidate = 300;

export default async function HomePage(): Promise<JSX.Element> {
  const vehicles = await listVehicles();
  const featuredVehicles = vehicles
    .filter((vehicle) => vehicle.is_active)
    .slice(0, 6)
    .map(toVehicleCardVM);
  return (
    <PublicLayout>
      <Section className="header-bg-subtle py-14 sm:py-20">
        <Container className="space-y-10">
          <div className="mx-auto max-w-3xl space-y-5 text-center">
            <H1 className="text-balance">Vintage, Retro &amp; Classic Rides — On Demand</H1>
            <Lead className="text-balance">
              Book unique rides from verified hosts. Search by city, choose your dates, and drive.
            </Lead>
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

      <BrowseByCity />

      <Section className="pb-16">
        <Container>
          <Card className="border-primary/30 bg-primary/5 space-y-5">
            <H2>Earn by listing your vintage ride</H2>
            <Text className="text-textMuted max-w-xl">
              New to VRC Rides? Sign up to create an account. Once you have an account, you can list
              your vehicle as a host and start receiving bookings.
            </Text>
            <div className="flex flex-wrap gap-3">
              <Link href={ROUTES.LOGIN}>
                <Button size="lg">Log in / Sign up</Button>
              </Link>
            </div>
          </Card>
        </Container>
      </Section>
    </PublicLayout>
  );
}
