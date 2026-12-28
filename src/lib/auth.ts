import { apiGet, apiPost } from "@/lib/api";
import type { UserMe } from "@/types/user";

export type RegisterCountry = "US" | "CA";

export interface RegisterPayload {
  email: string;
  password: string;
  country?: RegisterCountry;
  first_name?: string;
  last_name?: string;
  phone_number?: string;
  accept_terms: boolean;
}

interface LoginPayload {
  email: string;
  password: string;
  /** The 6-digit code from an authenticator app, sent when the API asked for it. */
  otp?: string;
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
  otp?: string,
): Promise<{ ok: boolean; user: UserMe }> {
  const payload: LoginPayload = otp ? { email, password, otp } : { email, password };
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
  country?: string[];
  accept_terms?: string[];
}

export async function register(payload: RegisterPayload): Promise<{ ok: boolean; user: UserMe }> {
  const response = await apiPost<RegisterResponse, RegisterPayload>("/api/auth/register/", payload);
  const responseUser = response.data?.user;
  if (!responseUser) {
    const details = response.data as Record<string, unknown>;
    const firstError =
      (Array.isArray(details?.email) && details.email[0]) ||
      (Array.isArray(details?.password) && details.password[0]) ||
      (Array.isArray(details?.accept_terms) && details.accept_terms[0]) ||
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
