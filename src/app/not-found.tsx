import Link from "next/link";
import type { Metadata } from "next";

import { PublicLayout } from "@/components/layout/PublicLayout";
import { buttonClass } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { ROUTES } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Page not found",
  description: "The page you requested could not be found.",
};

export default function NotFound(): JSX.Element {
  return (
    <PublicLayout>
      <Container className="py-section">
        <div className="mx-auto max-w-xl text-center">
          <p className="text-textMuted t-card">Error 404</p>
          <h1 className="t-h1 mt-2 text-balance">We can&apos;t find that page</h1>
          <p className="text-textMuted t-lead mt-3">
            The link may be old, or the car may no longer be listed. Start again from the home page
            or search for a classic.
          </p>
          <div className="mt-fl-m flex flex-wrap justify-center gap-3">
            <Link href={ROUTES.HOME} className={buttonClass("primary", "lg")}>
              Go to home page
            </Link>
            <Link href={ROUTES.VEHICLES} className={buttonClass("secondary", "lg")}>
              Search cars to rent
            </Link>
          </div>
        </div>
      </Container>
    </PublicLayout>
  );
}
