/**
 * Public build-time settings. Only NEXT_PUBLIC_ENVIRONMENT=production is a live site: any
 * other value (staging, development, or unset) shows the TEST banner and stays out of search.
 */
export const IS_PRODUCTION = process.env.NEXT_PUBLIC_ENVIRONMENT === "production";

/** Public map key; with no key the site shows lists only. */
export const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? "";
