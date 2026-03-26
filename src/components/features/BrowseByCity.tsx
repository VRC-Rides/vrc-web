"use client";

import Link from "next/link";

import { useAuth } from "@/providers/AuthProvider";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { H2, H3, Muted } from "@/components/ui/Typography";
import { CURATED_CITIES_IN, CURATED_CITIES_US, slugToDisplayCity } from "@/lib/cities";

export function BrowseByCity(): JSX.Element {
  const { user } = useAuth();
  const country = user?.country;

  // Logged in: show only their country. Not logged in: show both.
  const showUS = country !== "IN";
  const showIndia = country !== "US";

  return (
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
          {showUS && (
            <div className="space-y-2">
              <H3 className="text-textMuted text-lg">United States</H3>
              <div className="flex flex-wrap gap-2">
                {CURATED_CITIES_US.map((city) => (
                  <Link
                    key={city}
                    href={`/cars-in/${city}`}
                    className="border-border bg-surface text-text hover:border-primary/60 hover:bg-muted rounded-full border px-4 py-2.5 text-sm font-medium shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
                  >
                    {slugToDisplayCity(city)}
                  </Link>
                ))}
              </div>
            </div>
          )}
          {showIndia && (
            <div className="space-y-2">
              <H3 className="text-textMuted text-lg">India</H3>
              <div className="flex flex-wrap gap-2">
                {CURATED_CITIES_IN.map((city) => (
                  <Link
                    key={city}
                    href={`/cars-in/${city}`}
                    className="border-border bg-surface text-text hover:border-primary/60 hover:bg-muted rounded-full border px-4 py-2.5 text-sm font-medium shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
                  >
                    {slugToDisplayCity(city)}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </Container>
    </Section>
  );
}
