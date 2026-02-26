import { apiGet, apiPost } from "@/lib/api";
import type { UserMe } from "@/types/user";

interface LoginPayload {
  email: string;
  password: string;
}

interface LoginResponse {
  ok?: boolean;
  user?: UserMe;
  detail?: string;
}

interface RefreshResponse {
  ok?: boolean;
  detail?: string;
}

interface LogoutResponse {
  ok?: boolean;
  detail?: string;
}

export async function login(
  email: string,
  password: string,
): Promise<{ ok: boolean; user: UserMe }> {
  const payload: LoginPayload = { email, password };
  const response = await apiPost<LoginResponse, LoginPayload>("/api/auth/login/", payload);
  const responseUser = response.data?.user;
  if (!responseUser) {
    throw {
      message: "Login response did not include user data.",
      status: response.status,
      details: response.data,
    };
  }
  return {
    ok: response.data?.ok ?? true,
    user: responseUser,
  };
}

export async function refresh(): Promise<{ ok: boolean }> {
  const response = await apiPost<RefreshResponse>("/api/auth/refresh/");
  return { ok: response.data?.ok ?? true };
}

export async function logout(): Promise<{ ok: boolean }> {
  const response = await apiPost<LogoutResponse>("/api/auth/logout/");
  return { ok: response.data?.ok ?? true };
}

export async function me(): Promise<UserMe> {
  const response = await apiGet<UserMe>("/api/auth/me/");
  return response.data;
}
