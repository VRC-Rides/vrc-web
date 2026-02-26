import { PublicLayout } from "@/components/layout/PublicLayout";
import { Card } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";

export default function CityPageLoading(): JSX.Element {
  return (
    <PublicLayout>
      <Section>
        <Container className="space-y-4">
          <div className="bg-muted h-10 w-80 animate-pulse rounded-md" />
          <div className="bg-muted h-5 w-full max-w-3xl animate-pulse rounded-md" />
        </Container>
      </Section>

      <Section>
        <Container className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Card key={index} className="space-y-3 p-4">
              <div className="bg-muted aspect-[16/10] animate-pulse rounded-lg" />
              <div className="bg-muted h-5 w-2/3 animate-pulse rounded-md" />
              <div className="bg-muted h-4 w-1/2 animate-pulse rounded-md" />
              <div className="flex gap-2">
                <div className="bg-muted h-6 w-16 animate-pulse rounded-full" />
                <div className="bg-muted h-6 w-20 animate-pulse rounded-full" />
              </div>
            </Card>
          ))}
        </Container>
      </Section>
    </PublicLayout>
  );
}
