import type { ApiError, ApiResponse, HttpMethod } from "@/types/api";
import { API_BASE_URL } from "@/lib/constants";

interface RequestConfig extends Omit<RequestInit, "body" | "method"> {
  method?: HttpMethod;
  body?: unknown;
}

async function request<T>(path: string, config: RequestConfig = {}): Promise<ApiResponse<T>> {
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
