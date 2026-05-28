export const APP_NAME = "VRC Rides";

export const ROUTES = {
  HOME: "/",
  VEHICLES: "/vehicles",
  LOGIN: "/login",
  SIGNUP: "/signup",
  BOOKING_REQUEST: "/booking/request",
  BOOKING_CONFIRM: "/booking/confirm",
  BOOKING_PAYMENT: "/booking/payment",
  CUSTOMER_DASHBOARD: "/customer",
  CUSTOMER_BOOKINGS: "/customer/bookings",
  CUSTOMER_TRANSACTIONS: "/customer/transactions",
  HOST_DASHBOARD: "/host",
  HOST_BOOKINGS: "/host/bookings",
  ADMIN_DASHBOARD: "/admin",
  ADMIN_BOOKINGS: "/admin/bookings",
  ADMIN_KYC: "/admin/kyc",
  HOST_VEHICLES: "/host/vehicles",
  HOST_VEHICLES_NEW: "/host/vehicles/new",
  HOST_KYC: "/host/kyc",
  HOST_PAYOUTS: "/host/payouts",
  ABOUT: "/about",
  CONTACT: "/contact",
  PRIVACY: "/privacy",
  TERMS: "/terms",
} as const;

export const AUTH_COOKIE_NAME = "access";
export const ROLE_COOKIE_NAME = "role";
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:8000";

/**
 * Stripe publishable key for client-side Stripe.js. Always safe to expose.
 * The backend returns the matching key inside provider_data on payment create,
 * but having an env-level fallback makes local dev simpler.
 */
export const STRIPE_PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? "";
