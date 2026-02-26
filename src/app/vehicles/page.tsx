import Link from "next/link";
import type { Metadata } from "next";

import { VehicleCard } from "@/components/features/VehicleCard";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { Input } from "@/components/ui/Input";
import { Section } from "@/components/ui/Section";
import { H1, H2, Muted, Text } from "@/components/ui/Typography";
import { ROUTES } from "@/lib/constants";
import { listVehicles, toVehicleCardVM } from "@/lib/vehicles";

export const metadata: Metadata = {
  title: "Browse Vehicles | VRCRides",
  description: "Search vintage, retro, and classic rides across supported cities.",
};

export const revalidate = 300;

const PAGE_SIZE = 9;
const VEHICLE_TYPES = ["any", "vintage", "retro", "classic"] as const;

interface VehiclesSearchPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function getFirstQueryValue(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? "";
  }
  return value ?? "";
}

function buildVehiclesHref(params: {
  city?: string;
  from?: string;
  to?: string;
  type?: string;
  page?: number;
}): string {
  const query = new URLSearchParams();
  if (params.city?.trim()) {
    query.set("city", params.city.trim());
  }
  if (params.from?.trim()) {
    query.set("from", params.from.trim());
  }
  if (params.to?.trim()) {
    query.set("to", params.to.trim());
  }
  if (params.type?.trim()) {
    query.set("type", params.type.trim());
  }
  if (params.page && params.page > 1) {
    query.set("page", String(params.page));
  }
  const queryString = query.toString();
  return `${ROUTES.VEHICLES}${queryString ? `?${queryString}` : ""}`;
}

export default async function VehiclesSearchPage({
  searchParams,
}: VehiclesSearchPageProps): Promise<JSX.Element> {
  const params = await searchParams;
  const city = getFirstQueryValue(params.city);
  const from = getFirstQueryValue(params.from);
  const to = getFirstQueryValue(params.to);
  const type = getFirstQueryValue(params.type).toLowerCase();
  const pageRaw = Number.parseInt(getFirstQueryValue(params.page), 10);
  const page = Number.isFinite(pageRaw) && pageRaw > 0 ? pageRaw : 1;

  const vehicles = await listVehicles({
    city: city || undefined,
    startDate: from || undefined,
    endDate: to || undefined,
  });
  const activeVehicles = vehicles.filter((vehicle) => vehicle.active);
  const typeFilteredVehicles =
    type && type !== "any"
      ? activeVehicles.filter((vehicle) =>
          (vehicle.category ?? "").toLowerCase().includes(type.toLowerCase()),
        )
      : activeVehicles;

  const totalResults = typeFilteredVehicles.length;
  const totalPages = Math.max(1, Math.ceil(totalResults / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const pagedVehicles = typeFilteredVehicles
    .slice(startIndex, startIndex + PAGE_SIZE)
    .map(toVehicleCardVM);

  const prevHref = buildVehiclesHref({ city, from, to, type, page: safePage - 1 });
  const nextHref = buildVehiclesHref({ city, from, to, type, page: safePage + 1 });

  return (
    <PublicLayout>
      <Section>
        <Container className="space-y-4">
          <H1>Browse vehicles</H1>
          <Text className="text-textMuted">
            Filter by city now. Date and type filters are included and pagination-ready for the next
            API iteration.
          </Text>
        </Container>
      </Section>

      <Section className="pt-0">
        <Container className="grid gap-6 lg:grid-cols-4">
          <div className="lg:col-span-1">
            <Card className="space-y-4 p-4">
              <H2 className="text-xl">Filters</H2>
              <form action={ROUTES.VEHICLES} method="get" className="space-y-3">
                <Input name="city" label="City" defaultValue={city} placeholder="Hyderabad" />
                <Input name="from" label="From" type="date" defaultValue={from} />
                <Input name="to" label="To" type="date" defaultValue={to} />
                <div className="w-full space-y-1.5">
                  <label htmlFor="vehicles-type" className="text-text text-sm font-medium">
                    Type
                  </label>
                  <select
                    id="vehicles-type"
                    name="type"
                    defaultValue={
                      VEHICLE_TYPES.includes(type as (typeof VEHICLE_TYPES)[number]) ? type : "any"
                    }
                    className="border-border bg-surface text-text focus-visible:ring-primary/50 h-10 w-full rounded-md border px-3 text-sm transition outline-none focus-visible:ring-2"
                  >
                    <option value="any">Any</option>
                    <option value="vintage">Vintage</option>
                    <option value="retro">Retro</option>
                    <option value="classic">Classic</option>
                  </select>
                </div>
                <Button type="submit" className="w-full">
                  Apply filters
                </Button>
              </form>
            </Card>
          </div>

          <div className="space-y-4 lg:col-span-3">
            <Card className="p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Muted>
                  {totalResults} result{totalResults === 1 ? "" : "s"}
                  {city ? ` in ${city}` : ""}
                </Muted>
                <Muted>
                  Page {safePage} of {totalPages}
                </Muted>
              </div>
            </Card>

            {pagedVehicles.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {pagedVehicles.map((vehicle) => (
                  <VehicleCard key={vehicle.id} vehicle={vehicle} />
                ))}
              </div>
            ) : (
              <Card className="space-y-3 text-center">
                <Text>No vehicles match these filters yet.</Text>
                <Link href={ROUTES.VEHICLES}>
                  <Button variant="secondary">Clear filters</Button>
                </Link>
              </Card>
            )}

            {totalResults > 0 ? (
              <Card className="p-4">
                <div className="flex items-center justify-between gap-3">
                  {safePage > 1 ? (
                    <Link href={prevHref}>
                      <Button variant="secondary">Previous</Button>
                    </Link>
                  ) : (
                    <Button variant="secondary" disabled>
                      Previous
                    </Button>
                  )}

                  {safePage < totalPages ? (
                    <Link href={nextHref}>
                      <Button>Next</Button>
                    </Link>
                  ) : (
                    <Button disabled>Next</Button>
                  )}
                </div>
              </Card>
            ) : null}
          </div>
        </Container>
      </Section>
    </PublicLayout>
  );
}
