import type { MetadataRoute } from "next";

import { IS_PRODUCTION } from "@/lib/env";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export default function robots(): MetadataRoute.Robots {
  if (!IS_PRODUCTION) {
    // Staging and development: keep every crawler out.
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: {
      userAgent: "*",
      allow: "/",
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
