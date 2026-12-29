import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { API_BASE_URL } from "@/lib/constants";
import { safeNextPath } from "@/lib/safe-next";

/**
 * Opens a private file from the API (ID photos, licenses, claim photos, sale documents). The proxy
 * has already renewed the session cookies by the time this runs, so the browser arrives at the API
 * signed in. Only API file paths are accepted; anything else goes to the dashboard.
 */
export function GET(request: NextRequest): NextResponse {
  const path = safeNextPath(request.nextUrl.searchParams.get("path"));
  const api = new URL(API_BASE_URL);
  const target = path ? new URL(path, api) : null;
  if (!target || target.origin !== api.origin || !target.pathname.startsWith("/api/")) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }
  const response = NextResponse.redirect(target, 302);
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}
