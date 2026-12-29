"use client";

import { CarCard, ListingCard } from "@/components/features/CarCards";
import { Async, Empty, PageTitle } from "@/components/common/States";
import { useLoad } from "@/hooks/useLoad";
import { ROUTES } from "@/lib/constants";
import { cars, market, rows, saved, type SaleListing, type Vehicle } from "@/lib/vrc";

export default function SavedPage(): JSX.Element {
  const { data, loading, error, reload } = useLoad(async () => {
    const favorites = rows((await saved.favorites()).data);
    const loaded = await Promise.all(
      favorites.map(async (f) => {
        try {
          if (f.vehicle) return { car: (await cars.get(f.vehicle)).data as Vehicle };
          if (f.sale_listing)
            return { listing: (await market.get(f.sale_listing)).data as SaleListing };
        } catch {
          return null;
        }
        return null;
      }),
    );
    return { data: loaded.filter((x): x is NonNullable<typeof x> => x !== null) };
  });
  return (
    <div className="space-y-fl-m">
      <PageTitle title="Saved" subtitle="Cars you saved with the heart, to rent or to buy." />
      <Async loading={loading} error={error} data={data} onRetry={reload}>
        {(items) =>
          items.length ? (
            <div className="gap-fl-s grid grid-cols-[repeat(auto-fill,minmax(min(100%,calc(22*var(--u))),1fr))]">
              {items.map((x) =>
                "car" in x && x.car ? (
                  <CarCard key={`c${x.car.id}`} car={x.car} />
                ) : "listing" in x && x.listing ? (
                  <ListingCard key={`l${x.listing.id}`} listing={x.listing} />
                ) : null,
              )}
            </div>
          ) : (
            <Empty
              message="Nothing saved yet. Press the heart on a car to keep it here."
              action={{ label: "Find a car", href: ROUTES.VEHICLES }}
            />
          )
        }
      </Async>
    </div>
  );
}
