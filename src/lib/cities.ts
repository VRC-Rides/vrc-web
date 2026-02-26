export const CURATED_CITIES = [
  "boise",
  "austin",
  "dallas",
  "houston",
  "san-francisco",
  "hyderabad",
  "vijayawada",
  "visakhapatnam",
  "tirupati",
] as const;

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
