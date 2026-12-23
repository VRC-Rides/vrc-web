import * as Sentry from "@sentry/nextjs";

import { initSentry, sentryEnabled } from "@/lib/sentry";

export function register(): void {
  if (process.env.NEXT_RUNTIME === "nodejs") initSentry({ runtime: "server" });
  if (process.env.NEXT_RUNTIME === "edge") initSentry({ runtime: "edge" });
}

export const onRequestError: typeof Sentry.captureRequestError = (...args) => {
  if (sentryEnabled()) Sentry.captureRequestError(...args);
};
