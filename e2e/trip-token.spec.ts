import { expect, test } from "@playwright/test";

import { hasTripToken, setTripToken, tripHeaderFor } from "../src/lib/api";
import { adoptTrip, forgetTrip, rememberTrip } from "../src/lib/trip";

/** The trip link goes only to guest paths, and only while a guest page has it set. */
test("the Trip header goes only to guest paths", () => {
  for (const path of [
    "/api/guest/trip/",
    "/api/bookings/12/",
    "/api/bookings/12/cancel/",
    "/api/payments/",
    "/api/payments/3/status/",
    "/api/conversations/4/messages/",
    "/api/licenses/",
    "/api/booking-insurance/",
  ])
    expect(tripHeaderFor(path, "tok"), path).toEqual({ Authorization: "Trip tok" });
  for (const path of [
    "/api/auth/me/",
    "/api/auth/login/",
    "/api/auth/refresh/",
    "/api/vehicles/5/",
    "/api/favorites/",
    "/api/sale-listings/",
    "/api/offers/",
    "/api/users/1/",
    "/api/checkout/",
  ])
    expect(tripHeaderFor(path, "tok"), path).toEqual({});
  expect(tripHeaderFor("/api/guest/trip/", null)).toEqual({});
});

test("the token is set only while a guest page has adopted it, and cleared after", () => {
  // Remembering the token (checkout, after booking) does not switch the header on.
  const store: Record<string, string> = {};
  (globalThis as { window?: unknown }).window = {
    sessionStorage: {
      getItem: (k: string) => store[k] ?? null,
      setItem: (k: string, v: string) => void (store[k] = v),
      removeItem: (k: string) => void delete store[k],
    },
  };
  rememberTrip("abc", "/trip/abc");
  expect(store["vrc:trip-token"]).toBe("abc");
  expect(hasTripToken()).toBe(false);
  adoptTrip("abc"); // the trip page is open
  expect(hasTripToken()).toBe(true);
  setTripToken(null); // the trip page went away
  expect(hasTripToken()).toBe(false);
  adoptTrip("abc");
  forgetTrip();
  expect(hasTripToken()).toBe(false);
  expect(store["vrc:trip-token"]).toBeUndefined();
});
