"use client";

import Link from "next/link";
import { useEffect } from "react";

import { Button } from "@/components/ui/Button";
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
    void captureException(error);
  }, [error]);

  return (
    <main
      id="main-content"
      className="bg-bg flex min-h-[60vh] items-center justify-center px-6 py-20"
    >
      <div className="max-w-md space-y-4 text-center">
        <h1 className="text-3xl font-semibold">Something went wrong</h1>
        <p className="text-textMuted">
          We hit an unexpected error loading this page. You can retry, or head back to browse
          vehicles.
        </p>
        {error.digest ? <p className="text-textMuted text-xs">Reference: {error.digest}</p> : null}
        <div className="flex flex-wrap justify-center gap-2">
          <Button onClick={reset}>Try again</Button>
          <Link href={ROUTES.VEHICLES}>
            <Button variant="secondary">Browse vehicles</Button>
          </Link>
        </div>
      </div>
    </main>
  );
}
