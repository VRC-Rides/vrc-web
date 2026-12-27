"use client";

import Link from "next/link";
import { useEffect } from "react";

import { Button, buttonClass } from "@/components/ui/Button";
import { ROUTES } from "@/lib/constants";
import { captureException } from "@/lib/sentry";

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalRouteError({ error, reset }: ErrorPageProps): JSX.Element {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") {
      console.error("Route error:", error);
    }
    // Forward to Sentry. No-op if DSN isn't configured.
    captureException(error);
  }, [error]);

  return (
    <main
      id="main-content"
      className="bg-bg px-gutter py-section flex min-h-[60vh] items-center justify-center"
    >
      <div className="max-w-xl text-center">
        <h1 className="t-h1 text-balance">Something went wrong</h1>
        <p className="text-textMuted t-lead mt-3">
          We hit an unexpected problem loading this page. Nothing has been charged or changed. You
          can try again, or go back to searching.
        </p>
        {error.digest ? (
          <p className="text-textMuted mt-3 text-sm">Reference: {error.digest}</p>
        ) : null}
        <div className="mt-fl-m flex flex-wrap justify-center gap-3">
          <Button size="lg" onClick={reset}>
            Try again
          </Button>
          <Link href={ROUTES.VEHICLES} className={buttonClass("secondary", "lg")}>
            Search cars to rent
          </Link>
          <Link href={ROUTES.HOME} className={buttonClass("ghost", "lg")}>
            Home
          </Link>
        </div>
      </div>
    </main>
  );
}
