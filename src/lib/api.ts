import type { ApiError, ApiResponse, HttpMethod } from "@/types/api";
import { API_BASE_URL, ROUTES, isProtectedPath } from "@/lib/constants";

/** Paths where a 401 must not trigger refresh (avoid loops / wrong semantics). */
const AUTH_PATHS_NO_REFRESH = new Set([
  "/api/auth/login/",
  "/api/auth/register/",
  "/api/auth/logout/",
  "/api/auth/refresh/",
]);

/** Event dispatched when the access token can't be refreshed (session expired). */
export const AUTH_EXPIRED_EVENT = "vrc:auth-expired";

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

async function tryRefreshAccessToken(): Promise<boolean> {
  try {
    const r = await fetch(`${API_BASE_URL}/api/auth/refresh/`, {
      method: "POST",
      credentials: "include",
    });
    if (r.ok) {
      sessionExpiredHandled = false;
      return true;
    }
    dispatchSessionExpired();
    return false;
  } catch {
    dispatchSessionExpired();
    return false;
  }
}

interface RequestConfig extends Omit<RequestInit, "body" | "method"> {
  method?: HttpMethod;
  body?: unknown;
}

async function request<T>(
  path: string,
  config: RequestConfig = {},
  isRetryAfterRefresh = false,
): Promise<ApiResponse<T>> {
  const { method = "GET", body, headers, ...rest } = config;
  const url = `${API_BASE_URL}${path}`;

  const response = await fetch(url, {
    method,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    ...rest,
  });

  const contentType = response.headers.get("content-type");
  const isJson = contentType?.includes("application/json");
  const payload = isJson ? await response.json() : null;

  if (
    response.status === 401 &&
    !isRetryAfterRefresh &&
    !AUTH_PATHS_NO_REFRESH.has(path) &&
    (await tryRefreshAccessToken())
  ) {
    return request<T>(path, config, true);
  }

  if (!response.ok) {
    const normalizedError: ApiError = {
      message:
        (payload as { detail?: string; message?: string } | null)?.detail ??
        (payload as { detail?: string; message?: string } | null)?.message ??
        "Request failed.",
      status: response.status,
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

/** POST with FormData (e.g. file upload). Do not set Content-Type so browser sets multipart boundary. */
export async function apiPostFormData<T>(
  path: string,
  formData: FormData,
  config?: Omit<RequestConfig, "body">,
  isRetryAfterRefresh = false,
): Promise<ApiResponse<T>> {
  const { headers, ...rest } = config ?? {};
  const url = `${API_BASE_URL}${path}`;
  const response = await fetch(url, {
    method: "POST",
    credentials: "include",
    headers: headers as HeadersInit,
    body: formData,
    ...rest,
  });
  const contentType = response.headers.get("content-type");
  const isJson = contentType?.includes("application/json");
  const payload = isJson ? await response.json() : null;

  if (
    response.status === 401 &&
    !isRetryAfterRefresh &&
    !AUTH_PATHS_NO_REFRESH.has(path) &&
    (await tryRefreshAccessToken())
  ) {
    return apiPostFormData<T>(path, formData, config, true);
  }

  if (!response.ok) {
    const normalizedError: ApiError = {
      message: (payload as { detail?: string } | null)?.detail ?? "Request failed.",
      status: response.status,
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
