import Link from "next/link";

import { BrowseByCity } from "@/components/features/BrowseByCity";
import { HeroSearchForm } from "@/components/features/HeroSearchForm";
import { VehicleCard } from "@/components/features/VehicleCard";
import { HomeHero } from "@/components/marketing/HomeHero";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { Section } from "@/components/ui/Section";
import { H1, H2, Lead, Muted, Text } from "@/components/ui/Typography";
import { ROUTES } from "@/lib/constants";
import { listVehicles, toVehicleCardVM } from "@/lib/vehicles";

export const revalidate = 300;

function ClassicCarIcon(): JSX.Element {
  return (
    <svg
      className="text-primary/80 mx-auto h-16 w-16"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      aria-hidden
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.25}
        d="M8 17h8M6 17v-2a2 2 0 012-2h8a2 2 0 012 2v2M5 11l1.5-4h11L19 11M6 11h12M7 7h10l-1-2H8L7 7z"
      />
    </svg>
  );
}

export default async function HomePage(): Promise<JSX.Element> {
  const vehicles = await listVehicles();
  const featuredVehicles = vehicles
    .filter((vehicle) => vehicle.is_active)
    .slice(0, 6)
    .map(toVehicleCardVM);
  return (
    <PublicLayout>
      <HomeHero>
        <div className="mx-auto max-w-3xl space-y-5 text-center lg:mx-0 lg:max-w-2xl lg:text-left">
          <p className="text-accent font-sans text-xs font-semibold tracking-[0.2em] uppercase">
            Curated classics · US &amp; India
          </p>
          <H1 className="text-balance">Vintage, Retro &amp; Classic Rides — On Demand</H1>
          <Lead className="text-textMuted max-w-xl text-balance lg:mx-0">
            Book unforgettable drives from verified hosts. Search by city, lock your dates, and hit
            the road.
          </Lead>
        </div>
        <HeroSearchForm />
      </HomeHero>

      <Section className="bg-bg">
        <Container className="space-y-8">
          <div className="space-y-2">
            <H2>Featured vehicles</H2>
            <Muted>Freshly listed classics from verified hosts.</Muted>
          </div>

          {featuredVehicles.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featuredVehicles.map((vehicle) => (
                <VehicleCard key={vehicle.id} vehicle={vehicle} />
              ))}
            </div>
          ) : (
            <EmptyState
              message="We’re lining up stunning listings. Browse all vehicles to see what’s available near you today."
              action={{ label: "Browse all rides", href: ROUTES.VEHICLES }}
              icon={<ClassicCarIcon />}
              className="border-primary/15 from-muted/40 to-surface border-2 border-dashed bg-gradient-to-b py-14 shadow-none hover:shadow-none"
            />
          )}
        </Container>
      </Section>

      <BrowseByCity />

      <Section className="bg-bg pb-20">
        <Container>
          <Card className="border-primary/25 relative overflow-hidden border-2 p-8 sm:p-10">
            <div
              className="bg-primary/15 pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full blur-3xl"
              aria-hidden
            />
            <div
              className="bg-accent/10 pointer-events-none absolute -bottom-20 -left-16 h-52 w-52 rounded-full blur-3xl"
              aria-hidden
            />
            <div className="relative space-y-5">
              <p className="text-primary font-sans text-xs font-semibold tracking-wider uppercase">
                For hosts
              </p>
              <H2>Earn by listing your vintage ride</H2>
              <Text className="text-textMuted max-w-xl leading-relaxed">
                Share a car you love with guests who appreciate the details. Create an account, add
                your vehicle, and start receiving booking requests from enthusiasts.
              </Text>
              <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                <Link href={`${ROUTES.LOGIN}?mode=signup&type=host`}>
                  <Button size="lg" className="w-full sm:w-auto">
                    Become a host
                  </Button>
                </Link>
                <Link href={ROUTES.VEHICLES}>
                  <Button variant="secondary" size="lg" className="w-full sm:w-auto">
                    Browse listings first
                  </Button>
                </Link>
              </div>
            </div>
          </Card>
        </Container>
      </Section>
    </PublicLayout>
  );
}
