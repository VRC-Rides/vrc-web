import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { AUTH_COOKIE_NAME, ROUTES } from "@/lib/constants";

const protectedPrefixes = ["/customer", "/host", "/admin"];

function isProtectedPath(pathname: string): boolean {
  return protectedPrefixes.some((prefix) => pathname.startsWith(prefix));
}

export function middleware(request: NextRequest): NextResponse {
  const { pathname } = request.nextUrl;
  const accessCookie = request.cookies.get(AUTH_COOKIE_NAME)?.value;

  if (isProtectedPath(pathname) && !accessCookie) {
    const loginUrl = new URL(ROUTES.LOGIN, request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // TODO: Role gating placeholder.
  // Middleware cannot safely call backend `/api/me/` on every request.
  // Consider signed role claims in cookie/JWT or edge-safe lightweight validation.
  // Example:
  // - read `role` cookie
  // - restrict route namespaces based on role

  return NextResponse.next();
}

export const config = {
  matcher: ["/customer/:path*", "/host/:path*", "/admin/:path*"],
};
