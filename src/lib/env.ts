/**
 * Public build-time settings. Only NEXT_PUBLIC_ENVIRONMENT=production is a live site: any
 * other value (staging, development, or unset) shows the TEST banner and stays out of search.
 */
export const IS_PRODUCTION = process.env.NEXT_PUBLIC_ENVIRONMENT === "production";

/** The QA test site (qa.<domain>, built with NEXT_PUBLIC_ENVIRONMENT=staging): open to anyone, sends no emails. */
export const IS_QA = process.env.NEXT_PUBLIC_ENVIRONMENT === "staging";

/** Banner text for non-production builds. "staging" is the QA test site (qa.<domain>). */
export const TEST_BANNER_TEXT =
  process.env.NEXT_PUBLIC_ENVIRONMENT === "staging"
    ? "QA test site, no real payments"
    : "TEST environment, no real payments";

/** Public map key; with no key the site shows lists only. */
export const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? "";
