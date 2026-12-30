import { expect, test, type BrowserContext, type Page } from "@playwright/test";

import { booking, mockApi } from "./mock-api";
import { carDistance } from "../src/lib/format";
import { notPast, nowIn } from "../src/lib/times";

/**
 * Late-booking and trip wording against a pretend API: a close pickup says the deposit is held now and what
 * canceling returns; a trip days away reads "Next: Pickup" and says when the deposit is held; one distance unit
 * per car page; today's time list drops the times that have passed in the car's zone.
 */
const LATE =
  "Pickup is less than 24 hours away. We hold the $300 deposit on your card now, and canceling returns 50% of what you paid.";

const trip = (over: Record<string, unknown>, steps: Record<string, unknown> = {}) => ({
  booking: booking({
    status: "confirmed",
    can_pay: false,
    deposit_amount: "300.00",
    deposit_state: "will_hold",
    deposit_text:
      "We will hold the $300 deposit on your card on Mar 7, 2026, 10:00 AM, Mountain time.",
    trip_steps: {
      pickup: {
        renter: null,
        owner: null,
        differ: false,
        missing: ["renter", "owner", "deposit"],
        open: false,
        opens_at: "2026-03-07T17:00:00Z",
        opens_text: "Mar 7, 2026, 10:00 AM, Mountain time",
        deposit_note: "We hold the deposit on Mar 7, 2026, 10:00 AM, Mountain time.",
        ...steps,
      },
      return: { renter: null, owner: null, differ: false, missing: [], open: false, early: false },
      photos_needed: { car: 2, odometer: 1 },
    },
    ...over,
  }),
  payment: null,
  license_status: "approved",
  insurance_status: null,
  conversation_id: null,
  can_cancel: true,
  can_add_password: true,
});

async function open(page: Page, body: unknown): Promise<void> {
  await mockApi(page, {
    "GET /api/guest/trip/": { body },
    "GET /api/guest/trip/requirements/": { body: {} },
  });
  await page.goto("/trip/tok123");
  await expect(page.getByTestId("trip-stage-now")).toBeVisible();
}

async function noSideways(page: Page): Promise<void> {
  const wide = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(wide).toBe(false);
}

test("a trip days away says Next: Pickup and when the deposit is held, not that the trip cannot start", async ({
  page,
}) => {
  await open(page, trip({}));
  await expect(page.getByTestId("trip-stage-now")).toContainText("Next: Pickup");
  await expect(page.getByTestId("trip-stage-now")).not.toContainText("Now:");
  await expect(page.locator("body")).toContainText("We hold the deposit on Mar 7, 2026");
  await expect(page.locator("body")).not.toContainText("The trip cannot start");
  await noSideways(page);
});

test("a close pickup says the deposit is held now and canceling returns 50%, never a full refund", async ({
  page,
}) => {
  await open(page, trip({ late_pickup_text: LATE }, { deposit_note: "" }));
  const rule = page.getByTestId("refund-rule");
  await expect(rule).toHaveText(LATE);
  await expect(rule).not.toContainText("full refund");
  await noSideways(page);
});

test("a trip further away keeps the policy line", async ({ page }) => {
  await open(page, trip({ late_pickup_text: "" }));
  await expect(page.getByTestId("refund-rule")).toContainText("full refund until 24 hours");
});

test("the text holds from 320 to 2560 wide", async ({ page }) => {
  await open(page, trip({ late_pickup_text: LATE }));
  for (const width of [320, 360, 390, 600, 768, 1024, 1280, 1920, 2560]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.getByTestId("refund-rule")).toBeVisible();
    await noSideways(page);
  }
});

test("one distance unit per car page, by the car's country", () => {
  expect(carDistance({ country: "US", distance_unit: "mi" }, 670)).toBe("670 mi");
  expect(carDistance({ country: "CA", distance_unit: "km" }, 823)).toBe("823 km");
  // A value saved in the other unit is converted, never shown beside the first.
  expect(carDistance({ country: "US", distance_unit: "km" }, 823)).toBe("511 mi");
  expect(carDistance({ country: "CA", distance_unit: "mi" }, 100)).toBe("161 km");
});

test("today's time list drops the times that have passed in the car's zone", () => {
  const slots = ["09:00", "09:15", "12:00", "17:45", "18:00"];
  // 2027-06-03 20:30 UTC is 14:30 in Boise (UTC-6 in June).
  const at = new Date("2027-06-03T20:30:00Z");
  const now = nowIn("America/Boise", at);
  expect(now).toEqual({ date: "2027-06-03", time: "14:30" });
  expect(notPast(slots, "2027-06-03", now)).toEqual(["17:45", "18:00"]);
  expect(notPast(slots, "2027-06-04", now)).toEqual(slots);
  expect(notPast(slots, "2027-06-02", now)).toEqual([]);
  expect(notPast(slots, "", now)).toEqual(slots);
  // The same moment in Toronto.
  expect(nowIn("America/Toronto", at).time).toBe("16:30");
  // Midnight reads 00:00, not 24:00.
  expect(nowIn("UTC", new Date("2027-06-03T00:05:00Z")).time).toBe("00:05");
});

const ME = {
  id: 7,
  email: "riley@example.com",
  role: "renter",
  first_name: "Riley",
  last_name: "Renter",
};

async function signedInTrip(
  context: BrowserContext,
  page: Page,
  over: Record<string, unknown>,
): Promise<void> {
  const base = new URL(test.info().project.use.baseURL ?? "http://localhost:3000");
  await context.addCookies([
    { name: "access", value: "x", domain: base.hostname, path: "/", httpOnly: true },
  ]);
  await mockApi(page, {
    "GET /api/auth/me/": { body: ME },
    "GET /api/me/todo/": { body: { items: [] } },
    "GET /api/bookings/12/": {
      body: booking({ is_guest: false, viewer_role: "renter", can_pay: false, ...over }),
    },
    "GET /api/bookings/12/requirements/": { body: { blockers: [] } },
    // The car's public owner block carries no name, so the page used to fall back to "the owner".
    "GET /api/vehicles/5/": { body: { id: 5, owner: null } },
  });
  await page.goto("/dashboard/bookings/12");
}

test("the owner's name shows once in the owner box, never beside the words the owner", async ({
  context,
  page,
}) => {
  await signedInTrip(context, page, {
    status: "confirmed",
    pickup: {
      address: "12 Main St, Boise, ID 83702",
      address_line: "12 Main St",
      map_url: "https://example.com/map",
      owner_name: "Sam C",
      owner_phone: "208-555-0100",
    },
  });
  const box = page.locator("h2", { hasText: "Owner" }).locator("..");
  await expect(box.getByText("Sam C")).toHaveCount(1);
  await expect(box).not.toContainText("the owner");
  await expect(box).toContainText("208-555-0100");
});

test("a canceled trip has no Pickup section and never says the address comes once the booking is confirmed", async ({
  context,
  page,
}) => {
  await signedInTrip(context, page, { status: "cancelled", cancelled_by: "renter" });
  await expect(page.getByRole("heading", { name: "Pickup" })).toHaveCount(0);
  await expect(page.locator("body")).not.toContainText("once the booking is confirmed");
});

test("a booking still waiting for payment keeps the address note", async ({ context, page }) => {
  await signedInTrip(context, page, { status: "awaiting_payment" });
  await expect(page.locator("body")).toContainText("once the booking is confirmed");
});
