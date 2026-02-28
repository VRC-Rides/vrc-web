import { apiGet, apiPost } from "@/lib/api";
import type { UserMe } from "@/types/user";

export type RegisterRole = "customer" | "host_staff";
export type RegisterCountry = "US" | "IN";

export interface RegisterPayload {
  email: string;
  password: string;
  role: RegisterRole;
  country: RegisterCountry;
  first_name?: string;
  last_name?: string;
  organization_name?: string;
}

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

interface RegisterResponse {
  ok?: boolean;
  user?: UserMe;
  detail?: string;
  email?: string[];
  password?: string[];
  role?: string[];
  country?: string[];
  organization_name?: string[];
}

export async function register(payload: RegisterPayload): Promise<{ ok: boolean; user: UserMe }> {
  const response = await apiPost<RegisterResponse, RegisterPayload>("/api/auth/register/", payload);
  const responseUser = response.data?.user;
  if (!responseUser) {
    const details = response.data as Record<string, unknown>;
    const firstError =
      (Array.isArray(details?.email) && details.email[0]) ||
      (Array.isArray(details?.password) && details.password[0]) ||
      (Array.isArray(details?.organization_name) && details.organization_name[0]) ||
      (typeof details?.detail === "string" && details.detail) ||
      "Registration failed.";
    throw {
      message: typeof firstError === "string" ? firstError : "Registration failed.",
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
