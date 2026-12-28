import type { Metadata } from "next";
import { Suspense } from "react";

import { Loading } from "@/components/common/States";
import { GuestTripView } from "@/components/features/GuestTrip";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";

// The link is private: never indexed, never sent on to another site.
export const metadata: Metadata = {
  title: "Your trip",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function TripPage(): JSX.Element {
  return (
    <PublicLayout>
      <Section>
        <Container>
          <Suspense fallback={<Loading />}>
            <GuestTripView />
          </Suspense>
        </Container>
      </Section>
    </PublicLayout>
  );
}
