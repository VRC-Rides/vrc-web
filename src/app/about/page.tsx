import { PublicLayout } from "@/components/layout/PublicLayout";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { H1, Lead } from "@/components/ui/Typography";

export const metadata = { title: "About", description: "About VRC Rides." };

export default function AboutPage(): JSX.Element {
  return (
    <PublicLayout>
      <Section>
        <Container className="mx-auto max-w-2xl space-y-6 text-center">
          <H1>About VRC Rides</H1>
          <Lead>
            We connect collector-car owners with people who want to drive or own one, in the US and
            Canada.
          </Lead>
        </Container>
      </Section>
    </PublicLayout>
  );
}
