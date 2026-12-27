import { CardGridSkeleton, Skeleton } from "@/components/common/States";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Container } from "@/components/ui/Container";

export default function CityPageLoading(): JSX.Element {
  return (
    <PublicLayout>
      <Container className="py-section space-y-fl-l">
        <div className="space-y-fl-s">
          <Skeleton className="h-10 w-2/3 max-w-xl" />
          <Skeleton className="max-w-measure h-5 w-full" />
        </div>
        <CardGridSkeleton count={6} />
      </Container>
    </PublicLayout>
  );
}
