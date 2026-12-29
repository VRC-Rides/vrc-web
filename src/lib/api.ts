import type { ApiError, ApiResponse, HttpMethod } from "@/types/api";
import { API_BASE_URL, ROUTES, STAGING_HEADERS, isProtectedPath } from "@/lib/constants";
import { isSuspendedRefusal, setSuspendedText } from "@/lib/suspension";

/** Paths where a 401 must not trigger refresh (avoid loops / wrong semantics). */
const AUTH_PATHS_NO_REFRESH = new Set([
  "/api/auth/login/",
  "/api/auth/register/",
  "/api/auth/logout/",
  "/api/auth/refresh/",
]);

/** Event dispatched when the access token can't be refreshed (session expired). */
export const AUTH_EXPIRED_EVENT = "vrc:auth-expired";

/** Event dispatched when the API says the account must verify its email (403 email_not_verified). */
export const EMAIL_NOT_VERIFIED_EVENT = "vrc:email-not-verified";

function notifySuspended(status: number, payload: unknown): void {
  const detail = (payload as { detail?: string } | null)?.detail;
  if (isSuspendedRefusal(status, detail)) setSuspendedText(detail as string);
}

function notifyIfEmailNotVerified(status: number, payload: unknown): void {
  const code = (payload as { code?: string } | null)?.code;
  if (status === 403 && code === "email_not_verified" && typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(EMAIL_NOT_VERIFIED_EVENT));
  }
}

let sessionExpiredHandled = false;

function dispatchSessionExpired(): void {
  if (typeof window === "undefined" || sessionExpiredHandled) {
    return;
  }
  sessionExpiredHandled = true;
  // Let any listeners (AuthProvider) clear in-memory user state first.
  window.dispatchEvent(new CustomEvent(AUTH_EXPIRED_EVENT));
  // Then bounce to login with a return path, but only from pages that need a
  // session: an anonymous visitor on a public page simply stays signed out.
  if (isProtectedPath(window.location.pathname)) {
    const next = encodeURIComponent(window.location.pathname + window.location.search);
    window.location.assign(`${ROUTES.LOGIN}?next=${next}&reason=expired`);
  }
}

/**
 * Renew the session. "expired" only when the API says the session is over (401/403); a busy or
 * unreachable API (rate limit, server error, no connection) is "busy" and never signs anyone out.
 */
let refreshInFlight: Promise<"ok" | "expired" | "busy"> | null = null;

/**
 * One renewal at a time per tab: calls that hit 401 together wait for the same answer instead of
 * each asking the API. (Other tabs may renew at the same moment; the API keeps every issued
 * refresh token valid until it ends the session, so that never signs anyone out.)
 */
function tryRefreshAccessToken(): Promise<"ok" | "expired" | "busy"> {
  if (!refreshInFlight) {
    refreshInFlight = refreshOnce().finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

async function refreshOnce(): Promise<"ok" | "expired" | "busy"> {
  try {
    const r = await fetch(`${API_BASE_URL}/api/auth/refresh/`, {
      method: "POST",
      credentials: "include",
      headers: STAGING_HEADERS,
    });
    if (r.ok) {
      sessionExpiredHandled = false;
      return "ok";
    }
    if (r.status === 401 || r.status === 403) {
      dispatchSessionExpired();
      return "expired";
    }
    return "busy";
  } catch {
    return "busy";
  }
}

/**
 * A guest's private trip link: while set, every call carries "Authorization: Trip <token>" and
 * never tries to renew a login. Set by the guest pages; kept in sessionStorage by lib/trip.ts.
 */
let tripToken: string | null = null;

export function setTripToken(token: string | null): void {
  tripToken = token;
}

export function currentTripToken(): string | null {
  return tripToken;
}

export function hasTripToken(): boolean {
  return tripToken !== null;
}

/** The only API paths a guest trip link is for. Everything else (sign-in, account, selling) never gets it. */
const TRIP_PATHS = [
  "/api/guest/",
  "/api/bookings/",
  "/api/payments/",
  "/api/conversations/",
  "/api/licenses/",
  "/api/booking-insurance/",
  "/api/trip-photos/",
];

/** "Authorization: Trip <token>" for a guest path while a guest page has set a token; else nothing. */
export function tripHeaderFor(path: string, token: string | null): Record<string, string> {
  if (!token || !TRIP_PATHS.some((p) => path.startsWith(p))) return {};
  return { Authorization: `Trip ${token}` };
}

function tripHeaders(path = ""): Record<string, string> {
  return tripHeaderFor(path, tripToken);
}

/** What people read when the browser could not reach the service at all. */
export const OFFLINE_MESSAGE = "No connection. Check your internet and try again.";

/** fetch, but a lost connection becomes a plain message instead of "Failed to fetch". */
async function send(url: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(url, init);
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    const offline: ApiError = { message: OFFLINE_MESSAGE, status: 0 };
    throw offline;
  }
}

/** Thrown when the session could not be renewed because the API was busy, not because it ended. */
const BUSY_ERROR: ApiError = { message: "The service is busy. Try again.", status: 503 };

/* ------------------------------------------------------------------ */
/* CSRF: cookie-authenticated writes must send Django's token.         */
/* The API is on another origin, so the token comes from a JSON call   */
/* (GET /api/auth/csrf/) and is kept in memory, not read from a cookie. */
/* ------------------------------------------------------------------ */
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
let csrfToken: string | null = null;

async function csrfHeaders(method: string, force = false): Promise<Record<string, string>> {
  if (SAFE_METHODS.has(method.toUpperCase())) return {};
  if (!csrfToken || force) {
    try {
      const r = await fetch(`${API_BASE_URL}/api/auth/csrf/`, {
        credentials: "include",
        headers: STAGING_HEADERS,
      });
      csrfToken = r.ok ? (((await r.json()) as { csrfToken?: string }).csrfToken ?? null) : null;
    } catch {
      csrfToken = null;
    }
  }
  return csrfToken ? { "X-CSRFToken": csrfToken } : {};
}

function isCsrfFailure(status: number, payload: unknown): boolean {
  const detail = (payload as { detail?: string } | null)?.detail ?? "";
  return status === 403 && detail.startsWith("CSRF Failed");
}

interface RequestConfig extends Omit<RequestInit, "body" | "method"> {
  method?: HttpMethod;
  body?: unknown;
}

async function request<T>(
  path: string,
  config: RequestConfig = {},
  isRetryAfterRefresh = false,
  csrfRetried = false,
): Promise<ApiResponse<T>> {
  const { method = "GET", body, headers, ...rest } = config;
  const url = `${API_BASE_URL}${path}`;

  const response = await send(url, {
    method,
    credentials: "include",
    headers: {
      ...STAGING_HEADERS,
      "Content-Type": "application/json",
      ...tripHeaders(path),
      ...(await csrfHeaders(method, csrfRetried)),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    ...rest,
  });

  const contentType = response.headers.get("content-type");
  const isJson = contentType?.includes("application/json");
  const payload = isJson ? await response.json() : null;

  if (isCsrfFailure(response.status, payload) && !csrfRetried) {
    return request<T>(path, config, isRetryAfterRefresh, true); // token expired: fetch a new one once
  }

  if (
    response.status === 401 &&
    !tripToken &&
    !isRetryAfterRefresh &&
    !AUTH_PATHS_NO_REFRESH.has(path)
  ) {
    const renewed = await tryRefreshAccessToken();
    if (renewed === "ok") return request<T>(path, config, true);
    if (renewed === "busy") throw BUSY_ERROR;
  }

  if (!response.ok) {
    notifyIfEmailNotVerified(response.status, payload);
    notifySuspended(response.status, payload);
    const normalizedError: ApiError = {
      message:
        (payload as { detail?: string; message?: string } | null)?.detail ??
        (payload as { detail?: string; message?: string } | null)?.message ??
        "Request failed.",
      status: response.status,
      code: (payload as { code?: string } | null)?.code,
      details: payload,
    };
    throw normalizedError;
  }

  return {
    data: payload as T,
    status: response.status,
  };
}

export function apiGet<T>(path: string, config?: RequestConfig): Promise<ApiResponse<T>> {
  return request<T>(path, { ...config, method: "GET" });
}

export function apiPost<T, B = unknown>(
  path: string,
  body?: B,
  config?: RequestConfig,
): Promise<ApiResponse<T>> {
  return request<T>(path, { ...config, method: "POST", body });
}

/**
 * GET a file with the session cookie and return it as a Blob (e.g. "download my data").
 * Throws the same normalized error as other calls.
 */
export async function apiGetBlob(
  path: string,
  isRetryAfterRefresh = false,
): Promise<{ blob: Blob; filename: string | null }> {
  const response = await send(`${API_BASE_URL}${path}`, {
    credentials: "include",
    headers: { ...STAGING_HEADERS, ...tripHeaders(path) },
  });
  if (response.status === 401 && !tripToken && !isRetryAfterRefresh) {
    const renewed = await tryRefreshAccessToken();
    if (renewed === "ok") return apiGetBlob(path, true);
    if (renewed === "busy") throw BUSY_ERROR;
  }
  if (!response.ok) {
    let payload: { detail?: string } | null = null;
    try {
      payload = (await response.json()) as { detail?: string };
    } catch {
      payload = null;
    }
    const error: ApiError = {
      message: payload?.detail ?? "Request failed.",
      status: response.status,
      details: payload,
    };
    throw error;
  }
  const disposition = response.headers.get("content-disposition") ?? "";
  const match = /filename="?([^";]+)"?/.exec(disposition);
  return { blob: await response.blob(), filename: match ? match[1] : null };
}

/** POST with FormData (e.g. file upload). Do not set Content-Type so browser sets multipart boundary. */
export async function apiPostFormData<T>(
  path: string,
  formData: FormData,
  config?: Omit<RequestConfig, "body">,
  isRetryAfterRefresh = false,
  csrfRetried = false,
): Promise<ApiResponse<T>> {
  const { headers, ...rest } = config ?? {};
  const url = `${API_BASE_URL}${path}`;
  const response = await send(url, {
    method: "POST",
    credentials: "include",
    headers: {
      ...STAGING_HEADERS,
      ...tripHeaders(path),
      ...(await csrfHeaders("POST", csrfRetried)),
      ...(headers as Record<string, string>),
    },
    body: formData,
    ...rest,
  });
  const contentType = response.headers.get("content-type");
  const isJson = contentType?.includes("application/json");
  const payload = isJson ? await response.json() : null;

  if (isCsrfFailure(response.status, payload) && !csrfRetried) {
    return apiPostFormData<T>(path, formData, config, isRetryAfterRefresh, true);
  }

  if (
    response.status === 401 &&
    !tripToken &&
    !isRetryAfterRefresh &&
    !AUTH_PATHS_NO_REFRESH.has(path)
  ) {
    const renewed = await tryRefreshAccessToken();
    if (renewed === "ok") return apiPostFormData<T>(path, formData, config, true);
    if (renewed === "busy") throw BUSY_ERROR;
  }

  if (!response.ok) {
    notifyIfEmailNotVerified(response.status, payload);
    notifySuspended(response.status, payload);
    const normalizedError: ApiError = {
      message: (payload as { detail?: string } | null)?.detail ?? "Request failed.",
      status: response.status,
      code: (payload as { code?: string } | null)?.code,
      details: payload,
    };
    throw normalizedError;
  }
  return { data: payload as T, status: response.status };
}

export function apiPatch<T, B = unknown>(
  path: string,
  body?: B,
  config?: RequestConfig,
): Promise<ApiResponse<T>> {
  return request<T>(path, { ...config, method: "PATCH", body });
}

export function apiDelete<T>(path: string, config?: RequestConfig): Promise<ApiResponse<T>> {
  return request<T>(path, { ...config, method: "DELETE" });
}
