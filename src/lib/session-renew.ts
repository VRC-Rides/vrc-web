/**
 * Quiet session renewal for the web server (used by src/proxy.ts).
 *
 * The access cookie lives a few minutes, the refresh cookie a week. When a signed-in person opens a
 * page after the access cookie ran out, the web server asks the API for a new pair with the refresh
 * cookie and passes the API's Set-Cookie lines on to the browser, so the page opens without the
 * login form. Only an API answer of 401/403 means the session is over; a busy or unreachable API
 * lets the page through and the browser renews on its own (src/lib/api.ts).
 *
 * Several tabs or prefetches can ask at the same moment with the same refresh cookie: they share
 * one call to the API, and its answer is reused for a few seconds. The API does not blacklist old
 * refresh tokens (a session ends through its session version), so two renewals from two tabs are
 * both valid and neither signs the other out.
 */

export type RenewResult =
  | { kind: "ok"; setCookies: string[] }
  | { kind: "expired"; setCookies: string[] }
  | { kind: "busy" };

export interface RenewDeps {
  fetch: (url: string, init: RequestInit) => Promise<Response>;
  now?: () => number;
  /** How long one answer is shared by requests carrying the same refresh cookie. */
  reuseMs?: number;
  timeoutMs?: number;
}

type Entry = { at: number; result: Promise<RenewResult> };

function setCookieLines(res: Response): string[] {
  const headers = res.headers as Headers & { getSetCookie?: () => string[] };
  if (typeof headers.getSetCookie === "function") return headers.getSetCookie();
  const one = res.headers.get("set-cookie");
  return one ? [one] : [];
}

export function createRenewer(deps: RenewDeps) {
  const now = deps.now ?? Date.now;
  const reuseMs = deps.reuseMs ?? 5_000;
  const timeoutMs = deps.timeoutMs ?? 5_000;
  const recent = new Map<string, Entry>();

  async function call(url: string, cookieHeader: string, headers: Record<string, string>) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await deps.fetch(url, {
        method: "POST",
        cache: "no-store",
        redirect: "manual",
        signal: controller.signal,
        headers: { ...headers, Cookie: cookieHeader, Accept: "application/json" },
      });
      if (res.ok) return { kind: "ok", setCookies: setCookieLines(res) } as RenewResult;
      if (res.status === 401 || res.status === 403)
        return { kind: "expired", setCookies: setCookieLines(res) } as RenewResult;
      return { kind: "busy" } as RenewResult;
    } catch {
      return { kind: "busy" } as RenewResult;
    } finally {
      clearTimeout(timer);
    }
  }

  /**
   * Renew with this refresh token. `cookieHeader` is the browser's Cookie header (forwarded as is,
   * so the API sees exactly what the browser sent).
   */
  return function renew(
    url: string,
    refreshToken: string,
    cookieHeader: string,
    headers: Record<string, string> = {},
  ): Promise<RenewResult> {
    const t = now();
    for (const [key, entry] of recent) if (t - entry.at > reuseMs) recent.delete(key);
    const hit = recent.get(refreshToken);
    if (hit) return hit.result;
    const result = call(url, cookieHeader, headers);
    recent.set(refreshToken, { at: t, result });
    // A busy answer is not worth sharing: the next request may well get through.
    void result.then((r) => {
      if (r.kind === "busy") recent.delete(refreshToken);
    });
    return result;
  };
}

/** The `name=value` part of each Set-Cookie line, with an empty value for a cookie being removed. */
export function cookiesFromSetCookie(lines: string[]): Map<string, string> {
  const out = new Map<string, string>();
  for (const line of lines) {
    const [pair, ...attrs] = line.split(";");
    const eq = pair.indexOf("=");
    if (eq <= 0) continue;
    const name = pair.slice(0, eq).trim();
    let value = pair.slice(eq + 1).trim();
    const removed = attrs.some((a) => {
      const [k, v] = a.split("=").map((s) => s.trim().toLowerCase());
      return (k === "max-age" && Number(v) <= 0) || (k === "expires" && Date.parse(v) < Date.now());
    });
    if (removed) value = "";
    out.set(name, value);
  }
  return out;
}

/** The browser's Cookie header with the renewed cookies swapped in (removed ones dropped). */
export function mergeCookieHeader(original: string, updates: Map<string, string>): string {
  const kept = original
    .split(";")
    .map((p) => p.trim())
    .filter(Boolean)
    .filter((p) => !updates.has(p.slice(0, p.indexOf("=")).trim()));
  for (const [name, value] of updates) if (value) kept.push(`${name}=${value}`);
  return kept.join("; ");
}
