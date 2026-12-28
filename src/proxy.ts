import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { AUTH_COOKIE_NAME, ROUTES, isProtectedPath } from "@/lib/constants";

export function proxy(request: NextRequest): NextResponse {
  const { pathname } = request.nextUrl;
  const accessCookie = request.cookies.get(AUTH_COOKIE_NAME)?.value;

  if (isProtectedPath(pathname) && !accessCookie) {
    const loginUrl = new URL(ROUTES.LOGIN, request.url);
    loginUrl.searchParams.set("next", pathname + request.nextUrl.search); // keep ?bookingId=…
    return NextResponse.redirect(loginUrl);
  }

  // Admin pages are also checked client-side and every admin API call is checked by the server.
  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*", "/booking/:path*"],
};
