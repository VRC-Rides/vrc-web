"use client";

import { useEffect, useState } from "react";

import { AreaMap } from "@/components/features/AreaMap";
import { ShowMoreBar, useMoreRows } from "@/components/features/ShowMore";
import { PAGE_SIZE } from "@/lib/paging";
import { toArea } from "@/lib/map";
import { CarCard, type PlaceContext } from "@/components/features/CarCards";
import { MAPBOX_TOKEN } from "@/lib/env";
import { cn } from "@/lib/utils";
import { cars as carsApi, rows as pageRows, type MapPin, type Vehicle } from "@/lib/vrc";

/**
 * Cars as a list, 24 at a time with "Show more"; with a map key, also a map of approximate areas
 * (list is the default and the fallback). The map shows every match, fetched as light pins when it
 * is first opened, not just the cars listed so far.
 */
export function CarResults({
  cars,
  total,
  query,
  place,
  unit,
  from,
}: {
  cars: Vehicle[];
  /** How many cars match in all; defaults to the cars given. */
  total?: number;
  /** The search as the API understands it, to ask for more cars and for the map pins. */
  query?: Record<string, string | undefined>;
} & PlaceContext): JSX.Element {
  const [view, setView] = useState<"list" | "map">("list");
  const [pins, setPins] = useState<MapPin[] | null>(null);
  const all = total ?? cars.length;
  const { rows, hasMore, loading, failed, more } = useMoreRows(cars, all, async (offset) => {
    if (!query) return [];
    return pageRows(
      (await carsApi.search({ ...query, limit: String(PAGE_SIZE), offset: String(offset) })).data,
    );
  });
  const canMap = Boolean(MAPBOX_TOKEN);

  useEffect(() => {
    if (view !== "map" || pins !== null || !query) return;
    let live = true;
    carsApi
      .pins(query)
      .then((r) => live && setPins(r.data))
      .catch(() => live && setPins([]));
    return () => {
      live = false;
    };
  }, [view, pins, query]);

  const areas = (
    pins ??
    cars.map((c) => ({
      id: c.id,
      name: `${c.year} ${c.make} ${c.model}`,
      approx_latitude: c.approx_latitude,
      approx_longitude: c.approx_longitude,
    }))
  )
    .map((c) => toArea(c.id, c.approx_latitude, c.approx_longitude, c.name, `/vehicles/${c.id}`))
    .filter((a) => a !== null);

  return (
    <div className="space-y-fl-s">
      {canMap ? (
        <div role="group" aria-label="Results view" className="inline-flex gap-[1.6em]">
          {(["list", "map"] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => setView(v)}
              className={cn(
                "min-h-10 border-b-[3px] py-[0.35em] capitalize",
                view === v
                  ? "border-primary font-bold"
                  : "text-textMuted border-transparent font-medium",
              )}
            >
              {v}
            </button>
          ))}
        </div>
      ) : null}
      {canMap && view === "map" ? (
        <div className="space-y-2">
          <AreaMap areas={areas} height="clamp(18rem, 60dvh, 40rem)" />
          <p className="text-textMuted text-sm">
            Circles show the general area (about 1 km). Exact addresses are shared after a booking
            is confirmed.
          </p>
        </div>
      ) : (
        <>
          <div className="grid-cards">
            {rows.map((car, i) => (
              <CarCard key={car.id} car={car} eager={i < 3} place={place} unit={unit} from={from} />
            ))}
          </div>
          {hasMore ? (
            <ShowMoreBar
              className="pt-fl-m"
              shown={rows.length}
              total={all}
              loading={loading}
              failed={failed}
              onMore={more}
            />
          ) : null}
        </>
      )}
    </div>
  );
}
