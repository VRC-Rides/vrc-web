import Link from "next/link";
import type { ReactNode } from "react";

import { ListingPhotos } from "@/components/features/ListingPhotos";
import type { Photo } from "@/lib/photos";
import { safeBack } from "@/lib/search";

/**
 * The first screen of a listing page (rent and buy): a link back to the results, then on a
 * computer the photos at the left (a little over half) and the details and the box at the right.
 * On a phone: the photo edge to edge, then the details.
 */
export function ListingTop({
  from,
  crumbs,
  photos,
  title,
  price,
  children,
}: {
  from?: string;
  /** Shown when there are no results to go back to. */
  crumbs: { href: string; label: string }[];
  photos: Photo[];
  title: string;
  price: string;
  children: ReactNode;
}): JSX.Element {
  const back = safeBack(from);
  return (
    <div className="px-gutter pb-[max(1.5rem,2vw)]">
      <nav aria-label="Breadcrumb" className="text-textMuted mb-[calc(0.5*var(--u))] text-sm">
        {back ? (
          <Link href={back} className="hover:text-text font-medium underline underline-offset-4">
            &larr; Back to results
          </Link>
        ) : (
          crumbs.map((c, i) => (
            <span key={c.href}>
              {i ? " / " : null}
              <Link href={c.href} className="hover:text-text">
                {c.label}
              </Link>
            </span>
          ))
        )}
      </nav>
      <div className="grid items-start gap-[max(1.1rem,2.4vw)] min-[56rem]:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="-mx-gutter min-[56rem]:mx-0">
          <ListingPhotos photos={photos} title={title} price={price} />
        </div>
        <div className="min-w-0 space-y-[calc(0.8*var(--u))]">{children}</div>
      </div>
    </div>
  );
}

/** Key facts as a compact grid of label and value pairs. */
export function KeyFacts({
  facts,
}: {
  facts: [string, string | number | null | undefined][];
}): JSX.Element {
  return (
    <dl className="grid grid-cols-[repeat(auto-fill,minmax(7.5em,1fr))] gap-x-4 gap-y-[0.55em]">
      {facts
        .filter(([, v]) => v !== null && v !== undefined && v !== "")
        .map(([k, v]) => (
          <div key={k}>
            <dt className="text-textMuted text-sm">{k}</dt>
            <dd className="font-semibold">{v}</dd>
          </div>
        ))}
    </dl>
  );
}
