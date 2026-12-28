import type { Metadata } from "next";
import { Suspense } from "react";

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
    <Suspense fallback={null}>
      <AuthPageClient />
    </Suspense>
  );
}
