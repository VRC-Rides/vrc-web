import { isIP } from "node:net";

/**
 * The visitor's address from X-Forwarded-For, counting `hops` trusted proxies in front of the web
 * server (1 behind Caddy). Each proxy appends the address it saw, so the entry `hops` from the end
 * is the one the outermost trusted proxy wrote; anything to its left could be typed by the visitor.
 * 0 hops (no proxy) = unknown.
 */
export function visitorAddress(
  forwardedFor: string | null | undefined,
  hops: number,
): string | null {
  if (!forwardedFor || !Number.isInteger(hops) || hops < 1) return null;
  const parts = forwardedFor
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  const address = parts[parts.length - hops];
  return address && isIP(address) ? address : null;
}

type Entry = { at: number; data: unknown };

export type ServerGetDeps = {
  fetch: (url: string, init: RequestInit) => Promise<Response>;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
  /** How long an answer may still be shown when the API is busy or down. */
  staleMs?: number;
  maxEntries?: number;
};

const RETRY_STATUSES = new Set([429, 502, 503, 504]);
const MAX_WAIT_MS = 1500;

/**
 * GET with a small in-memory cache: an answer is reused for `fresh` seconds. When the API is busy
 * (rate limit, gateway error, no connection) it waits briefly and tries once more; if that fails
 * too, the last answer for the same address is shown when it is recent enough. Otherwise null.
 */
export function createServerGet(deps: ServerGetDeps) {
  const now = deps.now ?? Date.now;
  const sleep = deps.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const staleMs = deps.staleMs ?? 15 * 60_000;
  const maxEntries = deps.maxEntries ?? 500;
  const cache = new Map<string, Entry>();

  function remember(url: string, data: unknown) {
    cache.delete(url);
    cache.set(url, { at: now(), data });
    while (cache.size > maxEntries) cache.delete(cache.keys().next().value as string);
  }

  async function attempt(
    url: string,
    init: RequestInit,
  ): Promise<{ data?: unknown; retry: number | null; notFound?: boolean }> {
    try {
      const res = await deps.fetch(url, init);
      if (res.ok) return { data: await res.json(), retry: null };
      if (res.status === 404) return { retry: null, notFound: true };
      if (!RETRY_STATUSES.has(res.status)) return { retry: null };
      const after = Number(res.headers.get("retry-after"));
      return {
        retry: Number.isFinite(after) && after > 0 ? Math.min(after * 1000, MAX_WAIT_MS) : 400,
      };
    } catch {
      return { retry: 400 };
    }
  }

  /** Like `get`, and says whether the API answered "not found" (so a page can return a real 404). */
  async function getResult<T>(
    url: string,
    fresh: number,
    init: RequestInit,
  ): Promise<{ data: T | null; notFound: boolean }> {
    const hit = cache.get(url);
    if (hit && now() - hit.at < fresh * 1000) return { data: hit.data as T, notFound: false };
    let result = await attempt(url, init);
    if (result.data === undefined && result.retry !== null) {
      await sleep(result.retry);
      result = await attempt(url, init);
    }
    if (result.data !== undefined) {
      remember(url, result.data);
      return { data: result.data as T, notFound: false };
    }
    if (result.notFound) cache.delete(url);
    if (result.retry !== null && hit && now() - hit.at < staleMs)
      return { data: hit.data as T, notFound: false };
    return { data: null, notFound: Boolean(result.notFound) };
  }

  async function get<T>(url: string, fresh: number, init: RequestInit): Promise<T | null> {
    return (await getResult<T>(url, fresh, init)).data;
  }

  return Object.assign(get, { result: getResult });
}
