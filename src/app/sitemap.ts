import type { MetadataRoute } from "next";

import { CURATED_CITIES } from "@/lib/cities";
import { API_BASE_URL, STAGING_HEADERS } from "@/lib/constants";
import { IS_PRODUCTION } from "@/lib/env";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

// Rebuilt at most once an hour.
export const revalidate = 3600;

const MAX_SALE_PAGES = 50; // 100 a page: plenty for now, and a slow API cannot hold the sitemap up for long

async function getJson<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      headers: STAGING_HEADERS,
      next: { revalidate },
    });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

/** Every listed car, from the light map pins list (one request). */
async function carIds(): Promise<number[]> {
  const pins = await getJson<{ id: number }[]>("/api/vehicles/pins/");
  return Array.isArray(pins) ? pins.map((p) => p.id) : [];
}

/** Every published sale listing, page by page. */
async function saleIds(): Promise<number[]> {
  const ids: number[] = [];
  for (let page = 0; page < MAX_SALE_PAGES; page++) {
    const data = await getJson<{ results: { id: number }[]; next: string | null }>(
      `/api/sale-listings/?limit=100&offset=${page * 100}`,
    );
    if (!data?.results) break;
    ids.push(...data.results.map((r) => r.id));
    if (!data.next) break;
  }
  return ids;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!IS_PRODUCTION) return []; // staging is never listed

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/vehicles`, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/buy`, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/list-your-car`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/sell-your-car`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/about`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/help`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/contact`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${SITE_URL}/terms`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE_URL}/privacy`, changeFrequency: "yearly", priority: 0.3 },
  ];

  const cityRoutes: MetadataRoute.Sitemap = CURATED_CITIES.map((city) => ({
    url: `${SITE_URL}/cars-in/${city}`,
    changeFrequency: "daily",
    priority: 0.8,
  }));

  const [cars, sales] = await Promise.all([carIds(), saleIds()]);
  const carRoutes: MetadataRoute.Sitemap = cars.map((id) => ({
    url: `${SITE_URL}/vehicles/${id}`,
    changeFrequency: "weekly",
    priority: 0.7,
  }));
  const saleRoutes: MetadataRoute.Sitemap = sales.map((id) => ({
    url: `${SITE_URL}/buy/${id}`,
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  return [...staticRoutes, ...cityRoutes, ...carRoutes, ...saleRoutes];
}
