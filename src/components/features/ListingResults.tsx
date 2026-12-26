"use client";

import { ListingCard } from "@/components/features/Cards";
import type { PlaceContext } from "@/components/features/CarCards";
import { ShowMoreBar, useMoreRows } from "@/components/features/ShowMore";
import { PAGE_SIZE } from "@/lib/paging";
import { market, rows as pageRows, type SaleListing } from "@/lib/vrc";

/** Cars for sale as cards, with "Show more" for the rest of the matches. */
export function ListingResults({
  listings,
  total,
  query,
  place,
  unit,
  from,
}: {
  listings: SaleListing[];
  total: number;
  /** The search as the API understands it, to ask for the next page. */
  query: Record<string, string | undefined>;
} & PlaceContext): JSX.Element {
  const { rows, hasMore, loading, failed, more } = useMoreRows(listings, total, async (offset) =>
    pageRows(
      (await market.search({ ...query, limit: String(PAGE_SIZE), offset: String(offset) })).data,
    ),
  );
  return (
    <>
      <div className="grid-cards">
        {rows.map((listing, i) => (
          <ListingCard
            key={listing.id}
            listing={listing}
            eager={i < 3}
            place={place}
            unit={unit}
            from={from}
          />
        ))}
      </div>
      {hasMore ? (
        <ShowMoreBar
          className="mt-fl-l"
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
