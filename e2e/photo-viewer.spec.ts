import { expect, test, type Page } from "@playwright/test";

import { mockApi, type Table } from "./mock-api";

/**
 * Photos on a claim page: small previews, a viewer on the same page (next, previous, zoom, close), pickup and
 * return side by side for admin, and the admin overview and bookings telling the same story about waiting work.
 */
test.beforeEach(({}, info) => {
  test.skip(info.project.name !== "desktop", "the window is resized gradually inside the test");
});

const ADMIN = {
  id: "11111111-1111-4111-8111-111111111111",
  email: "admin@example.com",
  first_name: "Ada",
  last_name: "Admin",
  phone_number: "",
  role: "admin",
  is_admin: true,
  is_owner: false,
  country: "US",
  organizations: [],
  email_verified: true,
};
const COUNTS = {
  approvals: 0,
  bookings: 0,
  waiting_owner: 1,
  claims: 1,
  reports: 0,
  people: 0,
  cars: 0,
  listings: 0,
  money: 0,
  alerts: 0,
  is_super_admin: false,
};
// A one pixel picture is enough: the page only needs something to show.
const PIXEL = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

const rec = (id: number, n: number) => ({
  id,
  odometer: 1000 + id,
  fuel_level: 80,
  confirms_other: false,
  original_odometer: null,
  correction_note: "",
  difference_accepted: false,
  created_at: "2026-12-20T17:00:00Z",
  photos: Array.from({ length: n }, (_, i) => ({ id: id * 10 + i, kind: "car" })),
});

const CLAIM = {
  id: 8,
  booking: 15,
  description: "Scratch on the left door",
  amount_requested: "235.00",
  currency: "CAD",
  status: "open",
  status_text: "Open",
  capture_amount: null,
  decision_note: "",
  decided_at: null,
  created_at: "2026-12-21T10:00:00Z",
  photo_ids: [],
  photos: [{ id: 91, by: "owner" }],
  answer_due_at: null,
  answer_due_text: "",
  renter_answer: "",
  renter_answered_at: null,
  deposit_takeable: "500.00",
  can_decide: true,
  case: {
    booking: { id: 15, status: "completed", start_text: "Dec 18", end_text: "Dec 20" },
    car: { id: 3, name: "1967 Shelby GT500" },
    renter: { name: "Riley", email: "r@example.com" },
    owner: { name: "Olive", email: "o@example.com" },
    deposit: null,
    checks: {
      pickup: { renter: rec(1, 2), owner: rec(2, 1) },
      return: { renter: rec(3, 1) },
    },
    messages: [],
  },
};

async function openClaim(page: Page, extra: Table = {}): Promise<{ served: string[] }> {
  const served: string[] = [];
  await mockApi(page, {
    "GET /api/auth/me/": { body: ADMIN },
    "GET /api/admin/counts/": { body: COUNTS },
    "GET /api/damage-claims/8/": { body: CLAIM },
    ...extra,
  });
  await page.route("**/api/trip-photos/**", (route) => {
    served.push(new URL(route.request().url()).pathname);
    return route.fulfill({
      status: 200,
      contentType: "image/png",
      body: PIXEL,
      headers: {
        "access-control-allow-origin": route.request().headers().origin ?? "*",
        "access-control-allow-credentials": "true",
      },
    });
  });
  await page.context().addCookies([{ name: "access", value: "x", domain: "localhost", path: "/" }]);
  await page.goto("/admin/claims/8");
  return { served };
}

test("claim photos are previews that open in a viewer on the same page", async ({ page }) => {
  const { served } = await openClaim(page);
  const compare = page.getByTestId("compare-photos");
  await expect(compare).toBeVisible();
  const pickup = page.getByTestId("compare-pickup").getByRole("button");
  const back = page.getByTestId("compare-return").getByRole("button");
  await expect(pickup).toHaveCount(3);
  await expect(back).toHaveCount(1);
  // They are read through the API (session), never as a plain public file.
  expect(served.every((p) => p.startsWith("/api/trip-photos/"))).toBe(true);

  const url = page.url();
  await pickup.first().click();
  const viewer = page.getByTestId("photo-viewer");
  await expect(viewer).toBeVisible();
  await expect(viewer).toContainText("Pickup, renter, Car 1");
  await expect(viewer).toContainText("1 of 4");
  await expect(page.getByRole("button", { name: "Previous photo" })).toBeDisabled();

  await page.getByRole("button", { name: "Next photo" }).click();
  await expect(viewer).toContainText("2 of 4");
  await page.keyboard.press("ArrowRight");
  await expect(viewer).toContainText("3 of 4");
  await page.keyboard.press("ArrowRight");
  await expect(viewer).toContainText("Return, renter, Car 1");
  await expect(page.getByRole("button", { name: "Next photo" })).toBeDisabled();
  await page.getByRole("button", { name: "Previous photo" }).click();
  await expect(viewer).toContainText("3 of 4");

  // Zoom: the picture grows, double click toggles, the buttons stop at the ends.
  const img = viewer.locator("img");
  await expect(img).toBeVisible();
  const fit = (await img.boundingBox())!.width;
  await page.getByRole("button", { name: "Zoom in" }).click();
  await expect.poll(async () => (await img.boundingBox())!.width).toBeGreaterThan(fit);
  await page.getByRole("button", { name: "Zoom out" }).click();
  await expect(page.getByRole("button", { name: "Zoom out" })).toBeDisabled();
  await img.dblclick();
  await expect.poll(async () => (await img.boundingBox())!.width).toBeGreaterThan(fit);

  // Close with Escape, and again with the button; the page never changed.
  await page.keyboard.press("Escape");
  await expect(viewer).toBeHidden();
  expect(page.url()).toBe(url);
  await back.first().click();
  await expect(viewer).toContainText("4 of 4");
  await page.getByRole("button", { name: "Close" }).click();
  await expect(viewer).toBeHidden();
});

test("pickup and return sit side by side and stack on a narrow window, at every width", async ({
  page,
}) => {
  await openClaim(page);
  const left = page.getByTestId("compare-pickup");
  const right = page.getByTestId("compare-return");
  await expect(left).toBeVisible();
  let sawSide = false;
  let sawStack = false;
  for (let w = 1600; w >= 280; w -= 120) {
    await page.setViewportSize({ width: w, height: 900 });
    const a = (await left.boundingBox())!;
    const b = (await right.boundingBox())!;
    if (Math.abs(a.y - b.y) < 4) {
      sawSide = true;
      expect(a.x + a.width).toBeLessThanOrEqual(b.x + 1);
    } else {
      sawStack = true;
      expect(b.y).toBeGreaterThanOrEqual(a.y + a.height - 1);
    }
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow, `no sideways scroll at ${w}`).toBe(false);
  }
  expect(sawSide && sawStack).toBe(true);
  // The viewer fits the smallest window too.
  await left.getByRole("button").first().click();
  const viewer = page.getByTestId("photo-viewer");
  const box = (await viewer.boundingBox())!;
  expect(box.width).toBeLessThanOrEqual(280 + 1);
  await expect(page.getByRole("button", { name: "Close" })).toBeInViewport();
});

test("overview and bookings agree: an owner-only request is not red work for admin", async ({
  page,
}) => {
  await mockApi(page, {
    "GET /api/auth/me/": { body: ADMIN },
    "GET /api/admin/counts/": { body: COUNTS },
    "GET /api/admin/suspended-trips/": { body: [] },
    "GET /api/admin/overview/": {
      body: {
        counts: COUNTS,
        urgent: [],
        waiting_for_owner: [
          {
            id: 15,
            car: "1967 Shelby GT500",
            renter: "Riley",
            since: "2026-12-29T10:00:00Z",
            link: "",
          },
        ],
        starting_today: [],
        returning_today: [],
        failures: { deposits: 0, payments: 0 },
        figures: { days: 30, bookings: 1, currencies: [] },
      },
    },
    "GET /api/bookings/": { body: { count: 0, page: 1, pages: 1, results: [] } },
  });
  await page.context().addCookies([{ name: "access", value: "x", domain: "localhost", path: "/" }]);
  await page.goto("/admin");
  await expect(page.getByTestId("queues-empty")).toHaveText("Nothing waits for you.");
  const owner = page.getByTestId("waiting-owner");
  await expect(owner).toContainText("Waiting for the owner");
  await expect(owner).toContainText("Booking #15");
  // No red number beside Bookings in the menu.
  const menu = page.getByRole("link", { name: /^Bookings/ }).first();
  await expect(menu).not.toContainText("1");
  await page.goto("/admin/bookings");
  await expect(page.getByTestId("waiting-owner-link")).toHaveText("1 waiting for the owner");
});

test("admin shows Canadian money as CA$", async ({ page }) => {
  await mockApi(page, {
    "GET /api/auth/me/": { body: ADMIN },
    "GET /api/admin/counts/": { body: COUNTS },
    "GET /api/admin/cars/": {
      body: {
        count: 1,
        page: 1,
        pages: 1,
        results: [
          {
            id: 3,
            name: "1971 Volvo P1800 (Halifax)",
            owner: "Olive",
            owner_id: "o",
            city: "Halifax",
            state: "listed",
            hidden_reason: "",
            daily_rate: "235.00",
            currency: "CAD",
            owner_suspended: false,
          },
        ],
      },
    },
  });
  await page.context().addCookies([{ name: "access", value: "x", domain: "localhost", path: "/" }]);
  await page.goto("/admin/cars");
  await expect(page.getByText("CA$235").first()).toBeVisible();
  await expect(page.getByText("$235", { exact: true })).toHaveCount(0);
});
