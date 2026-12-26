import { Skeleton } from "@/components/common/States";
import { PublicLayout } from "@/components/layout/PublicLayout";

/** Loading screen in the shape of a car or sale page: title, gallery, details and the price box. */
export function DetailSkeleton({ label }: { label: string }): JSX.Element {
  return (
    <PublicLayout>
      <div role="status" aria-label={label}>
        <div className="px-gutter space-y-3 pb-[clamp(1.1rem,1.5vw,2rem)]">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-[clamp(2rem,1.4rem+1.75vw,3.9rem)] w-[min(32rem,80%)]" />
          <Skeleton className="h-4 w-48" />
        </div>
        <div className="grid gap-[clamp(0.3rem,0.4vw,0.6rem)] md:grid-cols-[minmax(0,1.62fr)_minmax(0,1fr)]">
          <Skeleton className="aspect-[3/2] w-full rounded-none" />
          <div className="hidden grid-rows-2 gap-[inherit] md:grid">
            <Skeleton className="h-full w-full rounded-none" />
            <Skeleton className="h-full w-full rounded-none" />
          </div>
        </div>
        <div className="px-gutter grid items-start gap-[clamp(2rem,5vw,8rem)] pt-[clamp(1.8rem,2.6vw,4rem)] pb-[clamp(2.5rem,3.6vw,6rem)] lg:grid-cols-[minmax(0,1fr)_minmax(20rem,28%)]">
          <div className="space-y-8">
            <div className="grid grid-cols-[repeat(auto-fit,minmax(8em,1fr))] gap-x-6 gap-y-5">
              {Array.from({ length: 4 }, (_, i) => (
                <div key={i} className="space-y-2">
                  <Skeleton className="h-4 w-16" />
                  <Skeleton className="h-6 w-24" />
                </div>
              ))}
            </div>
            <div className="space-y-3">
              <Skeleton className="h-7 w-48" />
              <Skeleton className="h-4 w-full max-w-[40rem]" />
              <Skeleton className="h-4 w-full max-w-[36rem]" />
              <Skeleton className="h-4 w-2/3 max-w-[28rem]" />
            </div>
          </div>
          <div className="border-border space-y-4 border border-t-[0.35rem] border-t-[hsl(var(--panel))] bg-white p-[clamp(1.2rem,1.6vw,2.2rem)]">
            <Skeleton className="h-9 w-36" />
            <Skeleton className="h-4 w-52" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
