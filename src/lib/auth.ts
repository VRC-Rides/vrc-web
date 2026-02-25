import { apiGet, apiPost } from "@/lib/api";
import type { User } from "@/types/user";

interface LoginPayload {
  email: string;
  password: string;
}

interface TokenResponse {
  access?: string;
  refresh?: string;
}

export async function login(payload: LoginPayload): Promise<TokenResponse | null> {
  const response = await apiPost<TokenResponse, LoginPayload>("/api/token/", payload);
  // TODO: Production should rely on httpOnly auth cookies set by backend.
  // If backend returns body tokens for local/dev, keep handling only in memory.
  return response.data;
}

export async function refreshToken(): Promise<TokenResponse | null> {
  const response = await apiPost<TokenResponse>("/api/token/refresh/");
  // TODO: In cookie-based auth, refresh endpoint should rotate cookies server-side.
  return response.data;
}

export async function logout(): Promise<void> {
  // TODO: Confirm backend logout endpoint and cookie clearing behavior.
  await apiPost<unknown>("/api/logout/");
}

export async function getCurrentUser(): Promise<User | null> {
  // TODO: Confirm `/api/me/` response shape with backend contract.
  const response = await apiGet<User>("/api/me/");
  return response.data;
}
