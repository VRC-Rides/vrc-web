import type { Metadata } from "next";

import { ForgotPasswordForm } from "@/components/common/PasswordForms";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Container } from "@/components/ui/Container";

export const metadata: Metadata = { title: "Forgot your password" };

export default function ForgotPasswordPage(): JSX.Element {
  return (
    <PublicLayout>
      <Container className="py-14">
        <ForgotPasswordForm />
      </Container>
    </PublicLayout>
  );
}
