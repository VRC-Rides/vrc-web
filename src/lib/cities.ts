/** Featured cities for the "cars in" pages (US and Canada only). */
export const CURATED_CITIES_US = [
  "boise",
  "austin",
  "dallas",
  "los-angeles",
  "miami",
  "phoenix",
] as const;
export const CURATED_CITIES_CA = ["toronto", "vancouver", "calgary", "montreal"] as const;

export const CURATED_CITIES = [...CURATED_CITIES_US, ...CURATED_CITIES_CA] as const;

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
