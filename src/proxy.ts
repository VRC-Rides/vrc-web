import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import {
  API_BASE_URL,
  AUTH_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
  ROUTES,
  STAGING_HEADERS,
  isProtectedPath,
} from "@/lib/constants";
import { visitorAddress } from "@/lib/server-fetch";
import { cookiesFromSetCookie, createRenewer, mergeCookieHeader } from "@/lib/session-renew";

// The API counts sign-in renewals per visitor, so pass the visitor's address like server-api.ts.
const VISITOR_KEY = process.env.VISITOR_FORWARD_SECRET ?? "";
const PROXY_HOPS = Number(process.env.TRUSTED_PROXY_HOPS ?? "0");

const renew = createRenewer({ fetch: (url, init) => fetch(url, init) });

function toLogin(request: NextRequest, reason?: string): NextResponse {
  const loginUrl = new URL(ROUTES.LOGIN, request.url);
  loginUrl.searchParams.set("next", request.nextUrl.pathname + request.nextUrl.search); // keep ?bookingId=…
  if (reason) loginUrl.searchParams.set("reason", reason);
  return NextResponse.redirect(loginUrl);
}

function visitorHeaders(request: NextRequest): Record<string, string> {
  if (!VISITOR_KEY) return {};
  const address = visitorAddress(request.headers.get("x-forwarded-for"), PROXY_HOPS);
  return address ? { "X-VRC-Visitor-IP": address, "X-VRC-Visitor-Key": VISITOR_KEY } : {};
}

/**
 * Signed-in pages. With the short access cookie the page simply opens. When it has run out but
 * the refresh cookie is there, the session is renewed here first and the page asked for opens
 * (the new cookies go to the browser and to the page render). The login form is shown only when
 * there is no refresh cookie or the API says it is no longer valid. A busy API lets the page
 * through: the browser renews by itself and never signs anyone out over a busy moment.
 */
export async function proxy(request: NextRequest): Promise<NextResponse> {
  if (!isProtectedPath(request.nextUrl.pathname)) return NextResponse.next();
  if (request.cookies.get(AUTH_COOKIE_NAME)?.value) return NextResponse.next();

  const refreshToken = request.cookies.get(REFRESH_COOKIE_NAME)?.value;
  if (!refreshToken) return toLogin(request);

  const cookieHeader = request.headers.get("cookie") ?? "";
  const result = await renew(`${API_BASE_URL}/api/auth/refresh/`, refreshToken, cookieHeader, {
    ...STAGING_HEADERS,
    ...visitorHeaders(request),
  });

  if (result.kind === "busy") return NextResponse.next();

  if (result.kind === "expired") {
    // The API's answer removes both cookies, so the login page does not send the person back here.
    const response = toLogin(request, "expired");
    for (const line of result.setCookies) response.headers.append("set-cookie", line);
    return response;
  }

  const headers = new Headers(request.headers);
  headers.set("cookie", mergeCookieHeader(cookieHeader, cookiesFromSetCookie(result.setCookies)));
  const response = NextResponse.next({ request: { headers } });
  for (const line of result.setCookies) response.headers.append("set-cookie", line);
  // Admin pages are also checked client-side and every admin API call is checked by the server.
  return response;
}

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*", "/booking/:path*"],
};
