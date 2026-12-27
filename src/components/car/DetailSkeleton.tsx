import { Skeleton } from "@/components/common/States";
import { PublicLayout } from "@/components/layout/PublicLayout";

/**
 * Loading screen in the shape of a car or sale page: the photo with its thumbnails at the left
 * (on a computer), the name, facts and the price box at the right.
 */
export function DetailSkeleton({ label }: { label: string }): JSX.Element {
  return (
    <PublicLayout>
      <div role="status" aria-label={label} className="px-gutter pb-[max(1.5rem,2vw)]">
        <Skeleton className="mb-[calc(0.5*var(--u))] h-4 w-32" />
        <div className="grid items-start gap-[max(1.1rem,2.4vw)] min-[56rem]:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <div className="-mx-gutter min-[56rem]:mx-0">
            <Skeleton className="listing-stage rounded-none min-[56rem]:rounded-md" />
            <div className="mt-[0.5em] hidden gap-[0.5em] min-[56rem]:flex">
              {Array.from({ length: 4 }, (_, i) => (
                <Skeleton key={i} className="listing-thumb flex-1" />
              ))}
            </div>
          </div>
          <div className="space-y-[calc(0.8*var(--u))]">
            <Skeleton className="h-[max(2rem,1.4rem+1.2vw)] w-[min(calc(24*var(--u)),90%)]" />
            <Skeleton className="h-4 w-40" />
            <div className="grid grid-cols-[repeat(auto-fill,minmax(7.5em,1fr))] gap-x-4 gap-y-3">
              {Array.from({ length: 6 }, (_, i) => (
                <div key={i} className="space-y-1.5">
                  <Skeleton className="h-3.5 w-16" />
                  <Skeleton className="h-5 w-20" />
                </div>
              ))}
            </div>
            <div className="border-border space-y-4 border border-t-[calc(0.35*var(--u))] border-t-[hsl(var(--panel))] bg-white p-[max(1rem,1.3vw)]">
              <Skeleton className="h-8 w-32" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
