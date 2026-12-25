import type { Metadata } from "next";
import { Suspense } from "react";

import { ResetPasswordForm } from "@/components/common/PasswordForms";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Container } from "@/components/ui/Container";

export const metadata: Metadata = { title: "Choose a new password" };

export default function ResetPasswordPage(): JSX.Element {
  return (
    <PublicLayout>
      <Container className="py-14">
        <Suspense fallback={null}>
          <ResetPasswordForm />
        </Suspense>
      </Container>
    </PublicLayout>
  );
}
