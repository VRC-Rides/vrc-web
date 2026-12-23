import type { Metadata } from "next";
import { Suspense } from "react";

import { Checkout } from "@/components/features/Checkout";
import { Loading } from "@/components/common/States";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default function PaymentPage(): JSX.Element {
  return (
    <PublicLayout>
      <Section>
        <Container>
          <Suspense fallback={<Loading />}>
            <Checkout />
          </Suspense>
        </Container>
      </Section>
    </PublicLayout>
  );
}
