import type { Metadata } from "next";
import { Suspense } from "react";

import { PublicLayout } from "@/components/layout/PublicLayout";
import { AuthPageClient } from "@/components/common/AuthPageClient";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage(): JSX.Element {
  return (
    <PublicLayout>
      <Suspense fallback={null}>
        <AuthPageClient />
      </Suspense>
    </PublicLayout>
  );
}
