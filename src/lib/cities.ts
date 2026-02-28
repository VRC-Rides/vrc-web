/** US cities (first 5). */
export const CURATED_CITIES_US = ["boise", "austin", "dallas", "houston", "san-francisco"] as const;

/** India cities. */
export const CURATED_CITIES_IN = ["hyderabad", "vijayawada", "visakhapatnam", "tirupati"] as const;

export const CURATED_CITIES = [...CURATED_CITIES_US, ...CURATED_CITIES_IN] as const;

export function slugToDisplayCity(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(" ");
}

export function cityToSlug(city: string): string {
  return city.trim().toLowerCase().replace(/\s+/g, "-");
}
