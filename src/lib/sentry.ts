/**
 * Error-reporting hook points. Sentry is not wired yet: @sentry/nextjs 8 does not
 * support Next 16 (see GO_LIVE_READINESS.md). Until then errors go to the console.
 */

interface InitOptions {
  runtime: "client" | "server" | "edge";
}

export async function initSentry(options: InitOptions): Promise<void> {
  void options;
  // No-op until a Next 16 compatible Sentry SDK is added.
}

export async function captureException(err: unknown): Promise<void> {
  console.error(err);
}
