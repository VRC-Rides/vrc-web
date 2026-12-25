import { CardGridSkeleton, Skeleton } from "@/components/common/States";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Container } from "@/components/ui/Container";

export default function Loading(): JSX.Element {
  return (
    <PublicLayout>
      <div className="border-border border-b">
        <Container className="py-fl-s">
          <Skeleton className="h-[4.5rem] w-full rounded-2xl" />
        </Container>
      </div>
      <Container className="pt-fl-l pb-section space-y-fl-m">
        <Skeleton className="h-8 w-1/3" />
        <CardGridSkeleton count={8} />
      </Container>
    </PublicLayout>
  );
}
