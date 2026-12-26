import { Skeleton } from "@/components/common/States";
import { PublicLayout } from "@/components/layout/PublicLayout";

/** Loading screen in the shape of the results: search box, filter row, heading and a row of cards. */
export function ResultsSkeleton(): JSX.Element {
  return (
    <PublicLayout clearBadge={false}>
      <div
        role="status"
        aria-label="Loading cars"
        className="px-gutter pt-[max(0.9rem,1.2vw)] pb-[max(2.5rem,3.6vw)]"
      >
        <div className="hidden min-[56rem]:block">
          <div className="flex gap-[0.3em]">
            <Skeleton className="h-[2.5em] w-[5em] rounded-b-none" />
            <Skeleton className="h-[2.5em] w-[5em] rounded-b-none" />
          </div>
          <Skeleton className="h-[4.6em] w-full rounded-tl-none" />
        </div>
        <Skeleton className="h-[3.5em] w-full min-[56rem]:hidden" />
        <div className="mt-[0.7em] flex gap-[0.45em]">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="hidden h-[2.6em] w-[7em] min-[56rem]:block" />
          ))}
          <Skeleton className="h-[2.6em] flex-1 min-[56rem]:hidden" />
          <Skeleton className="h-[2.6em] flex-1 min-[56rem]:hidden" />
        </div>
        <Skeleton className="mt-[0.8em] mb-[max(0.8rem,1vw)] h-8 w-56" />
        <div className="grid-cards">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="space-y-[0.6em]">
              <Skeleton className="aspect-[3/2] w-full" />
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ))}
        </div>
      </div>
    </PublicLayout>
  );
}
