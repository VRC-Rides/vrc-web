import type { Metadata } from "next";
import { Suspense } from "react";

import { PublicLayout } from "@/components/layout/PublicLayout";
import { AuthPageClient } from "@/components/common/AuthPageClient";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}): Promise<Metadata> {
  const { mode } = await searchParams;
  return { title: mode === "signup" ? "Sign up" : "Log in" };
}

export default function LoginPage(): JSX.Element {
  return (
    <PublicLayout>
      <Suspense fallback={null}>
        <AuthPageClient />
      </Suspense>
    </PublicLayout>
  );
}
