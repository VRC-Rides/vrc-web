import Link from "next/link";

import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { H2, H3, Muted } from "@/components/ui/Typography";
import { CURATED_CITIES_CA, CURATED_CITIES_US, slugToDisplayCity } from "@/lib/cities";

const GROUPS = [
  { title: "United States", cities: CURATED_CITIES_US },
  { title: "Canada", cities: CURATED_CITIES_CA },
];

export function BrowseByCity(): JSX.Element {
  return (
    <Section>
      <Container className="space-y-6">
        <div className="space-y-2">
          <H2>Browse by city</H2>
          <Muted>Collector cars available near you.</Muted>
        </div>
        {GROUPS.map((group) => (
          <div key={group.title} className="space-y-2">
            <H3 className="text-textMuted text-lg">{group.title}</H3>
            <div className="flex flex-wrap gap-2">
              {group.cities.map((city) => (
                <Link
                  key={city}
                  href={`/cars-in/${city}`}
                  className="border-border bg-surface hover:border-primary/60 hover:bg-muted rounded-full border px-4 py-2.5 text-sm font-medium shadow-sm transition-colors"
                >
                  {slugToDisplayCity(city)}
                </Link>
              ))}
            </div>
          </div>
        ))}
      </Container>
    </Section>
  );
}
