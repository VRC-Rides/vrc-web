import { apiGet, apiPost } from "@/lib/api";
import type { User } from "@/types/user";

interface LoginPayload {
  email: string;
  password: string;
}

interface LoginResponse {
  detail?: string;
}

interface RefreshResponse {
  detail?: string;
}

interface LogoutResponse {
  detail?: string;
}

export async function login(payload: LoginPayload): Promise<LoginResponse | null> {
  const response = await apiPost<LoginResponse, LoginPayload>("/api/auth/login/", payload);
  return response.data;
}

export async function refreshToken(): Promise<RefreshResponse | null> {
  const response = await apiPost<RefreshResponse>("/api/auth/refresh/");
  return response.data;
}

export async function logout(): Promise<void> {
  await apiPost<LogoutResponse>("/api/auth/logout/");
}

export async function getCurrentUser(): Promise<User | null> {
  const response = await apiGet<User>("/api/auth/me/");
  return response.data;
}
