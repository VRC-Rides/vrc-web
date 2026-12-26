import { headers } from "next/headers";

import { API_BASE_URL, STAGING_HEADERS } from "@/lib/constants";
import { createServerGet, visitorAddress } from "@/lib/server-fetch";

// Server-only settings (never NEXT_PUBLIC_): the key the API needs before it trusts the visitor
// address we pass, and how many proxies stand in front of this server (1 behind Caddy).
const VISITOR_KEY = process.env.VISITOR_FORWARD_SECRET ?? "";
const PROXY_HOPS = Number(process.env.TRUSTED_PROXY_HOPS ?? "0");

const cachedGet = createServerGet({ fetch: (url, init) => fetch(url, init) });

/**
 * Server-side GET for public pages. Answers are cached briefly in memory; each call to the API
 * carries the visitor's address so rate limits count visitors, not this server. Returns null when
 * the API cannot answer and there is no recent answer to show, so pages can show an empty state.
 */
export async function serverGet<T>(path: string, revalidate = 60): Promise<T | null> {
  const forwarded = VISITOR_KEY ? (await headers()).get("x-forwarded-for") : null;
  const address = visitorAddress(forwarded, PROXY_HOPS);
  return cachedGet<T>(`${API_BASE_URL}${path}`, revalidate, {
    cache: "no-store",
    headers: {
      ...STAGING_HEADERS,
      ...(address ? { "X-VRC-Visitor-IP": address, "X-VRC-Visitor-Key": VISITOR_KEY } : {}),
    },
  });
}

export function toQuery(params: Record<string, string | string[] | undefined>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    const value = Array.isArray(v) ? v[0] : v;
    if (value) sp.set(k, value);
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
}
