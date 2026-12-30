export const APP_NAME = "VRC Rides";

export const ROUTES = {
  HOME: "/",
  VEHICLES: "/vehicles",
  BUY: "/buy",
  LOGIN: "/login",
  SIGNUP: "/signup",
  BOOKING_PAYMENT: "/booking/payment",
  DASHBOARD: "/dashboard",
  RENTING: "/dashboard/renting",
  MY_CARS: "/dashboard/my-cars",
  MY_CARS_NEW: "/dashboard/my-cars/new",
  SELLING: "/dashboard/selling",
  SELLING_NEW: "/dashboard/selling/new",
  BUYING: "/dashboard/buying",
  OFFERS: "/dashboard/offers",
  MESSAGES: "/dashboard/messages",
  PAYOUTS: "/dashboard/payouts",
  IDENTITY: "/dashboard/identity",
  SETTINGS: "/dashboard/settings",
  FORGOT_PASSWORD: "/forgot-password",
  ADMIN: "/admin",
  ABOUT: "/about",
  CONTACT: "/contact",
  HELP: "/help",
  PRIVACY: "/privacy",
  TERMS: "/terms",
  SELL_YOUR_CAR: "/sell-your-car",
  RENT_OUT: "/list-your-car",
  PHOTO_CREDITS: "/photo-credits",
} as const;

/** The main menu: the same links in the header, the phone menu and the footer. */
export const MAIN_LINKS = [
  { href: ROUTES.VEHICLES, label: "Rent a classic" },
  { href: ROUTES.BUY, label: "Buy a classic" },
  { href: ROUTES.SELL_YOUR_CAR, label: "Sell your car" },
  { href: ROUTES.RENT_OUT, label: "Rent out your car" },
  { href: ROUTES.HELP, label: "Help" },
] as const;

export const bookingHref = (id: number | string): string => `/dashboard/bookings/${id}`;

export const AUTH_COOKIE_NAME = "access";
/** The week-long cookie the API renews the short access cookie with. */
export const REFRESH_COOKIE_NAME = "refresh";
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000";

/** Stripe publishable key for Stripe.js (safe to expose). The API also returns it with each payment. */
export const STRIPE_PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? "";

/** Pages that need a signed-in user (kept in step with the proxy matcher). */
export const PROTECTED_PREFIXES = ["/dashboard", "/admin", "/booking"] as const;

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

/**
 * Staging only: when NEXT_PUBLIC_STAGING_KEY is set, every API request carries it as
 * X-Staging-Key (the staging API refuses requests without it). Unset = no header.
 */
export const STAGING_KEY = process.env.NEXT_PUBLIC_STAGING_KEY ?? "";
export const STAGING_HEADERS: Record<string, string> = STAGING_KEY
  ? { "X-Staging-Key": STAGING_KEY }
  : {};

export const adminBookingHref = (id: number | string): string => `/admin/bookings/${id}`;
