/* eslint-disable @next/next/no-img-element -- photos come from the API's media host */
import { cn } from "@/lib/utils";

/**
 * How a car or a car for sale looks in search, shown to its owner before it is published:
 * the cover photo, the name, the price, the place and two facts, then the start of the description.
 */
export function ListingPreview({
  title,
  cover,
  price,
  per,
  where,
  facts,
  description,
  photoCount,
  className,
}: {
  title: string;
  cover?: string | null;
  price: string;
  per?: string;
  where: string;
  facts: string[];
  description?: string;
  photoCount: number;
  className?: string;
}): JSX.Element {
  return (
    <div
      className={cn("border-border max-w-md border p-3", className)}
      data-testid="listing-preview"
    >
      <div className="bg-muted relative aspect-[3/2] overflow-hidden rounded-md">
        {cover ? (
          <img src={cover} alt={`Cover photo of ${title}`} className="h-full w-full object-cover" />
        ) : (
          <div className="text-textMuted flex h-full items-center justify-center p-6 text-center">
            No photo yet
          </div>
        )}
        {photoCount > 1 ? (
          <span className="tabular text-text absolute bottom-[0.6em] left-[0.6em] rounded-md bg-white/95 px-[0.55em] py-[0.15em] text-sm font-semibold">
            1 / {photoCount}
          </span>
        ) : null}
      </div>
      <div className="mt-[0.7em] flex items-baseline justify-between gap-4">
        <h3 className="t-card min-w-0 break-words">{title}</h3>
        <span className="price shrink-0 text-lg font-semibold whitespace-nowrap">
          {price}
          {per ? <span className="text-textMuted text-base font-normal"> {per}</span> : null}
        </span>
      </div>
      <p className="text-textMuted mt-[0.15em]">{where}</p>
      {facts.some(Boolean) ? (
        <p className="text-textMuted">{facts.filter(Boolean).join(", ")}</p>
      ) : null}
      {description ? <p className="mt-2 line-clamp-3 text-sm break-words">{description}</p> : null}
    </div>
  );
}
