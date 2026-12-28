import type { Metadata } from "next";
import { Suspense } from "react";

import { Loading } from "@/components/common/States";
import { BookingCheckout } from "@/components/features/BookingCheckout";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";

export const metadata: Metadata = { title: "Book", robots: { index: false } };

export default function CheckoutPage(): JSX.Element {
  return (
    <PublicLayout>
      <Section>
        <Container>
          <Suspense fallback={<Loading />}>
            <BookingCheckout />
          </Suspense>
        </Container>
      </Section>
    </PublicLayout>
  );
}
