import type { MetadataRoute } from "next";

import { CURATED_CITIES } from "@/lib/cities";
import { IS_PRODUCTION } from "@/lib/env";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export default function sitemap(): MetadataRoute.Sitemap {
  if (!IS_PRODUCTION) return []; // staging is never listed

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${SITE_URL}/`,
      changeFrequency: "daily",
      priority: 1,
    },
    { url: `${SITE_URL}/vehicles`, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/buy`, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/help`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/login`, changeFrequency: "weekly", priority: 0.5 },
  ];

  const cityRoutes: MetadataRoute.Sitemap = CURATED_CITIES.map((city) => ({
    url: `${SITE_URL}/cars-in/${city}`,
    changeFrequency: "daily",
    priority: 0.8,
  }));

  return [...staticRoutes, ...cityRoutes];
}
