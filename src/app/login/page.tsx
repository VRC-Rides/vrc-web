import { Suspense } from "react";

import { PublicLayout } from "@/components/layout/PublicLayout";
import { AuthPageClient } from "@/components/common/AuthPageClient";

export default function LoginPage(): JSX.Element {
  return (
    <PublicLayout>
      <Suspense fallback={null}>
        <AuthPageClient />
      </Suspense>
    </PublicLayout>
  );
}
