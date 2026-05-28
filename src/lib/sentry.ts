/**
 * Thin wrapper around @sentry/nextjs so the rest of the app doesn't touch the
 * SDK directly. Loaded dynamically so the project type-checks before
 * `npm install` adds the dependency, and so Sentry is a true no-op when
 * NEXT_PUBLIC_SENTRY_DSN is empty (typical for local dev).
 */

interface SentryLike {
  init: (config: Record<string, unknown>) => void;
  captureException: (err: unknown) => void;
}

let sentry: SentryLike | null = null;

async function load(): Promise<SentryLike | null> {
  if (sentry) return sentry;
  try {
    const mod = (await import(/* webpackIgnore: true */ "@sentry/nextjs" as string)) as SentryLike;
    sentry = mod;
    return mod;
  } catch {
    return null;
  }
}

interface InitOptions {
  runtime: "client" | "server" | "edge";
}

export async function initSentry({ runtime }: InitOptions): Promise<void> {
  const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN ?? process.env.SENTRY_DSN ?? "";
  if (!dsn) return;
  const mod = await load();
  if (!mod) return;
  mod.init({
    dsn,
    environment: process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT ?? process.env.SENTRY_ENVIRONMENT,
    release: process.env.NEXT_PUBLIC_SENTRY_RELEASE ?? process.env.SENTRY_RELEASE,
    tracesSampleRate: Number(process.env.NEXT_PUBLIC_SENTRY_TRACES_SAMPLE_RATE ?? 0.1),
    // The client SDK pulls in replay; only enable on prod / staging.
    replaysSessionSampleRate:
      runtime === "client" ? Number(process.env.NEXT_PUBLIC_SENTRY_REPLAY_SAMPLE_RATE ?? 0) : 0,
    replaysOnErrorSampleRate: runtime === "client" ? 1.0 : 0,
  });
}

export async function captureException(err: unknown): Promise<void> {
  const mod = await load();
  mod?.captureException(err);
}
