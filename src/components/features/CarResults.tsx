"use client";

import { useState } from "react";

import { AreaMap } from "@/components/features/AreaMap";
import { toArea } from "@/lib/map";
import { CarCard } from "@/components/features/Cards";
import { MAPBOX_TOKEN } from "@/lib/env";
import { cn } from "@/lib/utils";
import type { Vehicle } from "@/lib/vrc";

/** Cars as a list; with a map key, also a map of approximate areas (list is the default and the fallback). */
export function CarResults({ cars }: { cars: Vehicle[] }): JSX.Element {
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
    <div className="space-y-4">
      {canMap ? (
        <div role="group" aria-label="Results view" className="bg-muted inline-flex rounded-lg p-1">
          {(["list", "map"] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => setView(v)}
              className={cn(
                "focus-visible:ring-primary/50 rounded-md px-4 py-1.5 text-sm font-medium capitalize focus-visible:ring-2 focus-visible:outline-none",
                view === v ? "bg-surface shadow-sm" : "text-textMuted",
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
          <p className="text-textMuted text-xs">
            Circles show the general area (about 1 km). Exact addresses are shared after a booking
            is confirmed.
          </p>
        </div>
      ) : (
        <div className="grid content-start gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {cars.map((car, i) => (
            <CarCard key={car.id} car={car} eager={i < 4} />
          ))}
        </div>
      )}
    </div>
  );
}
