"use client";

import { useState } from "react";

import { AreaMap } from "@/components/features/AreaMap";
import { toArea } from "@/lib/map";
import { CarCard, type PlaceContext } from "@/components/features/CarCards";
import { MAPBOX_TOKEN } from "@/lib/env";
import { cn } from "@/lib/utils";
import type { Vehicle } from "@/lib/vrc";

/** Cars as a list; with a map key, also a map of approximate areas (list is the default and the fallback). */
export function CarResults({
  cars,
  place,
  unit,
  from,
}: { cars: Vehicle[] } & PlaceContext): JSX.Element {
  const [view, setView] = useState<"list" | "map">("list");
  const areas = cars
    .map((c) =>
      toArea(
        c.id,
        c.approx_latitude,
        c.approx_longitude,
        `${c.year} ${c.make} ${c.model}`,
        `/vehicles/${c.id}`,
      ),
    )
    .filter((a) => a !== null);
  const canMap = Boolean(MAPBOX_TOKEN);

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
          <AreaMap areas={areas} height={480} />
          <p className="text-textMuted text-sm">
            Circles show the general area (about 1 km). Exact addresses are shared after a booking
            is confirmed.
          </p>
        </div>
      ) : (
        <div className="grid-cards">
          {cars.map((car, i) => (
            <CarCard key={car.id} car={car} eager={i < 3} place={place} unit={unit} from={from} />
          ))}
        </div>
      )}
    </div>
  );
}
