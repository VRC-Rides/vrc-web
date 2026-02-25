export const APP_NAME = "VRCRides";

export const ROUTES = {
  HOME: "/",
  LOGIN: "/login",
  CUSTOMER_DASHBOARD: "/customer",
  HOST_DASHBOARD: "/host",
  ADMIN_DASHBOARD: "/admin",
} as const;

export const AUTH_COOKIE_NAME = "access";
export const ROLE_COOKIE_NAME = "role";
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:8000";
