import { API_BASE_URL, STAGING_HEADERS } from "@/lib/constants";

/** Server-side GET for public pages (cached briefly). Returns null on any error so pages can show an empty state. */
export async function serverGet<T>(path: string, revalidate = 60): Promise<T | null> {
  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      headers: STAGING_HEADERS,
      next: { revalidate },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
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
