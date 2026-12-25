import type { Metadata } from "next";
import { Suspense } from "react";

import { VerifyEmailResult } from "@/components/common/PasswordForms";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Container } from "@/components/ui/Container";

export const metadata: Metadata = { title: "Verify your email" };

export default function VerifyEmailPage(): JSX.Element {
  return (
    <PublicLayout>
      <Container className="py-14">
        <Suspense fallback={null}>
          <VerifyEmailResult />
        </Suspense>
      </Container>
    </PublicLayout>
  );
}
