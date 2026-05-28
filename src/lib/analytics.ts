/**
 * Lightweight, provider-agnostic analytics wrapper.
 *
 * Defaults to PostHog (privacy-friendly, generous free tier) but only loads
 * when NEXT_PUBLIC_POSTHOG_KEY is set — otherwise every call is a no-op, so
 * local dev and tests stay silent. Loaded dynamically so the project
 * type-checks before the dependency is installed.
 *
 * To enable: `npm install posthog-js` and set NEXT_PUBLIC_POSTHOG_KEY +
 * (optionally) NEXT_PUBLIC_POSTHOG_HOST.
 */

interface PostHogLike {
  init: (key: string, opts: Record<string, unknown>) => void;
  capture: (event: string, props?: Record<string, unknown>) => void;
  identify: (id: string, props?: Record<string, unknown>) => void;
  reset: () => void;
}

let client: PostHogLike | null = null;
let initialized = false;

async function load(): Promise<PostHogLike | null> {
  if (client) return client;
  try {
    const mod = (await import(/* webpackIgnore: true */ "posthog-js" as string)) as {
      default: PostHogLike;
    };
    client = mod.default;
    return client;
  } catch {
    return null;
  }
}

export async function initAnalytics(): Promise<void> {
  if (initialized || typeof window === "undefined") return;
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  if (!key) return;
  const ph = await load();
  if (!ph) return;
  ph.init(key, {
    api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://us.i.posthog.com",
    capture_pageview: true,
    person_profiles: "identified_only",
  });
  initialized = true;
}

export async function track(event: string, props?: Record<string, unknown>): Promise<void> {
  const ph = await load();
  ph?.capture(event, props);
}

export async function identify(id: string, props?: Record<string, unknown>): Promise<void> {
  const ph = await load();
  ph?.identify(id, props);
}

export async function resetAnalytics(): Promise<void> {
  const ph = await load();
  ph?.reset();
}
