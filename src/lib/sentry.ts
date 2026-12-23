/**
 * Error reporting with @sentry/nextjs. Off unless a DSN is set
 * (NEXT_PUBLIC_SENTRY_DSN for the browser, SENTRY_DSN or NEXT_PUBLIC_SENTRY_DSN for
 * the server). Errors only: no tracing, no session replay, no default PII, and every
 * event and breadcrumb is scrubbed (see sentry-scrub.ts).
 */
import * as Sentry from "@sentry/nextjs";

import { scrubBreadcrumb, scrubEvent } from "@/lib/sentry-scrub";

type Runtime = "client" | "server" | "edge";

let enabled = false;

function dsnFor(runtime: Runtime): string | undefined {
  if (runtime === "client") return process.env.NEXT_PUBLIC_SENTRY_DSN || undefined;
  return process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN || undefined;
}

export function initSentry({ runtime }: { runtime: Runtime }): void {
  const dsn = dsnFor(runtime);
  if (!dsn || enabled) return;
  Sentry.init({
    dsn,
    environment: process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT || process.env.NODE_ENV,
    // Collect nothing beyond the error itself; the scrubber below is a second guard.
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
      stackFrameVariables: false,
      databaseQueryData: false,
    },
    tracesSampleRate: 0,
    beforeSend: (event) => scrubEvent(event as never) as typeof event | null,
    beforeBreadcrumb: (crumb) => scrubBreadcrumb(crumb as never) as typeof crumb | null,
  });
  enabled = true;
}

export function sentryEnabled(): boolean {
  return enabled;
}

export function captureException(err: unknown): void {
  console.error(err);
  if (enabled) Sentry.captureException(err);
}
