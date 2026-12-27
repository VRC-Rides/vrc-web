"use client";

import { CarCard } from "@/components/features/CarCards";
import { ShowMoreBar, useMoreRows } from "@/components/features/ShowMore";
import { PAGE_SIZE } from "@/lib/paging";
import { cars as carsApi, rows as pageRows, type Vehicle } from "@/lib/vrc";

/** The cars in one city, 24 at a time with "Show more". */
export function CityCars({
  cars,
  total,
  city,
}: {
  cars: Vehicle[];
  total: number;
  city: string;
}): JSX.Element {
  const { rows, hasMore, loading, failed, more } = useMoreRows(cars, total, async (offset) =>
    pageRows(
      (await carsApi.search({ city, limit: String(PAGE_SIZE), offset: String(offset) })).data,
    ),
  );
  return (
    <>
      <div className="grid-cards">
        {rows.map((vehicle, i) => (
          <CarCard key={vehicle.id} car={vehicle} eager={i < 3} />
        ))}
      </div>
      {hasMore ? (
        <ShowMoreBar
          className="pt-fl-m"
          shown={rows.length}
          total={total}
          loading={loading}
          failed={failed}
          onMore={more}
        />
      ) : null}
    </>
  );
}
