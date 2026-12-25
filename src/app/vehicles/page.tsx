import type { Metadata } from "next";
import Link from "next/link";

import { CarResults } from "@/components/features/CarResults";
import { SaveSearchButton } from "@/components/features/SaveSearchButton";
import { SearchFilters } from "@/components/features/SearchFilters";
import { SortSelect } from "@/components/features/SortSelect";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Container } from "@/components/ui/Container";
import { serverGet, toQuery } from "@/lib/server-api";
import { rows, type Paged, type Vehicle } from "@/lib/vrc";

export const metadata: Metadata = {
  title: "Rent a classic car",
  description: "Rent vintage, classic and retro cars from their owners in the US and Canada.",
};

const DEFAULT_RADIUS_KM = "160";

export default async function VehiclesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<JSX.Element> {
  const raw = await searchParams;
  const params = Object.fromEntries(
    Object.entries(raw).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]),
  ) as Record<string, string | undefined>;
  const { where, ...rest } = params;
  const place = where?.trim();

  // One box for "where": search around that place; if we don't know the place, match the city name.
  let data: Paged<Vehicle> | Vehicle[] | null;
  let matchedByName = false;
  if (place) {
    data = await serverGet<Paged<Vehicle>>(
      `/api/vehicles/${toQuery({ ...rest, near: place, radius_km: rest.radius_km || DEFAULT_RADIUS_KM })}`,
      30,
    );
    if (data === null) {
      matchedByName = true;
      data = await serverGet<Paged<Vehicle>>(
        `/api/vehicles/${toQuery({ ...rest, city: place })}`,
        30,
      );
    }
  } else {
    data = await serverGet<Paged<Vehicle>>(`/api/vehicles/${toQuery(rest)}`, 30);
  }
  const cars = rows(data);
  const count = cars.length;
  const heading = place
    ? `${count} ${count === 1 ? "car" : "cars"} ${matchedByName ? "in" : "near"} ${place}`
    : rest.lat && rest.lng
      ? `${count} ${count === 1 ? "car" : "cars"} near you`
      : `${count} ${count === 1 ? "car" : "cars"} to rent`;

  return (
    <PublicLayout>
      <div className="border-border bg-bg/95 supports-[backdrop-filter]:bg-bg/85 sticky top-[4.5rem] z-30 border-b backdrop-blur-md sm:top-[5.25rem]">
        <Container className="py-3 sm:py-4">
          <SearchFilters mode="rent" params={params} />
        </Container>
      </div>
      <Container className="pt-6 pb-20 sm:pt-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div>
            <p className="eyebrow">Rent a classic</p>
            <h1 className="font-display mt-1.5 text-3xl tracking-[-0.015em] sm:text-4xl">
              {data === null ? "Search is unavailable right now" : heading}
            </h1>
          </div>
          {count ? (
            <div className="flex items-center gap-3">
              <SaveSearchButton kind="rent" params={params} />
              <SortSelect value={params.sort} />
            </div>
          ) : null}
        </div>
        {count ? (
          <CarResults cars={cars} />
        ) : (
          <div className="border-border bg-surface rounded-2xl border px-6 py-16 text-center">
            <p className="font-display text-2xl">
              {data === null ? "We couldn't load cars." : "No cars match yet."}
            </p>
            <p className="text-textMuted mx-auto mt-2 max-w-md">
              {data === null
                ? "Please try again in a moment."
                : place
                  ? `Nothing within reach of ${place} with these filters. Try a larger distance, other dates or fewer filters.`
                  : "Try other dates or fewer filters."}
            </p>
            <Link
              href="/vehicles"
              className="bg-primary mt-6 inline-flex rounded-lg px-6 py-3 font-semibold text-white"
            >
              See every car
            </Link>
          </div>
        )}
      </Container>
    </PublicLayout>
  );
}
