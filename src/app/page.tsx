import Link from "next/link";

import { BrowseByCity } from "@/components/features/BrowseByCity";
import { CarCard, ListingCard } from "@/components/features/Cards";
import { HeroSearchForm } from "@/components/features/HeroSearchForm";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { HomeHero } from "@/components/marketing/HomeHero";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { Section } from "@/components/ui/Section";
import { H1, H2, Lead, Muted, Text } from "@/components/ui/Typography";
import { ROUTES } from "@/lib/constants";
import { serverGet } from "@/lib/server-api";
import { rows, type Paged, type SaleListing, type Vehicle } from "@/lib/vrc";

export const revalidate = 300;

export default async function HomePage(): Promise<JSX.Element> {
  const [carData, saleData] = await Promise.all([
    serverGet<Paged<Vehicle>>("/api/vehicles/?sort=newest", 300),
    serverGet<Paged<SaleListing>>("/api/sale-listings/?status=active", 300),
  ]);
  const cars = rows(carData).slice(0, 6);
  const listings = rows(saleData).slice(0, 3);

  return (
    <PublicLayout>
      <HomeHero>
        <div className="mx-auto max-w-3xl space-y-5 text-center lg:mx-0 lg:max-w-2xl lg:text-left">
          <p className="text-accent text-xs font-semibold tracking-[0.2em] uppercase">
            Vintage · Classic · Retro · USA &amp; Canada
          </p>
          <H1 className="text-balance">Rent, buy and sell collector cars</H1>
          <Lead className="text-textMuted max-w-xl text-balance">
            Drive a 1960s convertible this weekend, list your own classic at your price, or find the
            car you have always wanted, from verified owners.
          </Lead>
        </div>
        <HeroSearchForm />
      </HomeHero>

      <Section className="bg-bg">
        <Container className="space-y-8">
          <div className="space-y-2">
            <H2>Cars to rent</H2>
            <Muted>Freshly listed by verified owners.</Muted>
          </div>
          {cars.length ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {cars.map((car) => (
                <CarCard key={car.id} car={car} />
              ))}
            </div>
          ) : (
            <EmptyState
              message="New cars are being listed. Browse all cars to see what is available near you."
              action={{ label: "Browse cars to rent", href: ROUTES.VEHICLES }}
            />
          )}
        </Container>
      </Section>

      {listings.length ? (
        <Section className="bg-bg">
          <Container className="space-y-8">
            <div className="flex items-end justify-between gap-4">
              <div className="space-y-2">
                <H2>For sale</H2>
                <Muted>Make an offer directly to the owner.</Muted>
              </div>
              <Link href={ROUTES.BUY} className="text-primary text-sm underline">
                See all cars for sale
              </Link>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {listings.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          </Container>
        </Section>
      ) : null}

      <BrowseByCity />

      <Section className="bg-bg pb-20">
        <Container>
          <Card className="border-primary/25 border-2 p-8 sm:p-10">
            <div className="space-y-5">
              <p className="text-primary text-xs font-semibold tracking-wider uppercase">
                For owners
              </p>
              <H2>List your car at your own price</H2>
              <Text className="text-textMuted max-w-xl leading-relaxed">
                Set your daily and weekend rates, choose instant book or approve each request, and
                get paid 24 hours after each trip. Thinking of selling? List it for sale too, with
                no listing fee.
              </Text>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Link href={ROUTES.MY_CARS_NEW}>
                  <Button size="lg" className="w-full sm:w-auto">
                    List my car
                  </Button>
                </Link>
                <Link href={ROUTES.HELP}>
                  <Button variant="secondary" size="lg" className="w-full sm:w-auto">
                    How it works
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
