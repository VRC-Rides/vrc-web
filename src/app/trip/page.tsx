import type { Metadata } from "next";

import { LostTripLink } from "@/components/features/LostTripLink";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";

export const metadata: Metadata = { title: "Find your trip link", robots: { index: false } };

export default function FindTripPage(): JSX.Element {
  return (
    <PublicLayout>
      <Section>
        <Container>
          <LostTripLink />
        </Container>
      </Section>
    </PublicLayout>
  );
}
