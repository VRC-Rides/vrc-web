export const APP_NAME = "VRCRides";

export const ROUTES = {
  HOME: "/",
  VEHICLES: "/vehicles",
  LOGIN: "/login",
  BOOKING_REQUEST: "/booking/request",
  BOOKING_CONFIRM: "/booking/confirm",
  BOOKING_PAYMENT: "/booking/payment",
  CUSTOMER_DASHBOARD: "/customer",
  CUSTOMER_BOOKINGS: "/customer/bookings",
  HOST_DASHBOARD: "/host",
  HOST_BOOKINGS: "/host/bookings",
  ADMIN_DASHBOARD: "/admin",
  ADMIN_BOOKINGS: "/admin/bookings",
} as const;

export const AUTH_COOKIE_NAME = "access";
export const ROLE_COOKIE_NAME = "role";
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:8000";
