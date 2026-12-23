import { initSentry } from "@/lib/sentry";

// Runs before the app hydrates. No-op without NEXT_PUBLIC_SENTRY_DSN.
initSentry({ runtime: "client" });
