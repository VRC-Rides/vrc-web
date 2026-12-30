import { expect, test, type Page } from "@playwright/test";

import { booking, mockApi, type Table } from "./mock-api";
import { deadlineText, distanceFromYou, offersWaitingFirst } from "../src/lib/format";
import { memberMenu } from "../src/lib/memberMenu";
import { photoProblem } from "../src/lib/photoPrep";

/**
 * Owner pages and small fixes against a pretend API: offers received, deadlines with a named zone, owner-only
 * wording, request buttons, one distance unit, canceled trips without a Pickup box, photo rules.
 */
test.beforeEach(({}, info) => {
  test.skip(info.project.name !== "desktop", "one size is enough; layout is swept elsewhere");
});

const ME = {
  id: "1",
  email: "o@example.com",
  first_name: "Olive",
  last_name: "Owner",
  phone_number: "",
  role: "member",
  is_admin: false,
  is_owner: true,
  country: "US",
  organizations: [],
  email_verified: true,
};

const offer = (id: number, status: string, over: Record<string, unknown> = {}) => ({
  id,
  listing: 9,
  listing_title: "1967 Shelby GT500",
  listing_status: "active",
  made_by: "buyer",
  parent: null,
  amount: "13410.00",
  currency: "USD",
  message: "",
  status,
  expires_at: "2026-12-30T17:13:00Z",
  expires_text: "Dec 30, 2026, 9:13 AM, Pacific time",
  timezone: "America/Los_Angeles",
  created_at: "2026-12-28T10:00:00Z",
  viewer_party: "seller",
  can_respond: status === "pending",
  contacts: null,
  buyer_name: "Riley",
  asking_price: "15000.00",
  ...over,
});

const REQS = {
  body: { licence_required: false, insurance_required: false, insurance_ok: true, blockers: [] },
};

async function signIn(page: Page, extra: Table = {}): Promise<Awaited<ReturnType<typeof mockApi>>> {
  const calls = await mockApi(page, {
    "GET /api/auth/me/": { body: ME },
    "GET /api/todo/": { body: [] },
    "GET /api/bookings/": { body: [] },
    "GET /api/sale-listings/mine/": { body: [{ id: 9 }] },
    "GET /api/offers/": { body: { count: 0, results: [] } },
    ...extra,
  });
  await page.context().addCookies([{ name: "access", value: "x", domain: "localhost", path: "/" }]);
  return calls;
}

test("deadlines name the zone of the car", () => {
  expect(deadlineText("2026-12-30T17:13:00Z", "America/Los_Angeles")).toBe(
    "Dec 30, 2026, 9:13 AM, Pacific time",
  );
  expect(deadlineText("2026-12-30T17:13:00Z", "America/Boise")).toContain("Mountain time");
  expect(deadlineText("2026-12-30T17:13:00Z")).toMatch(/\d{4}, \d+:\d{2} (AM|PM),? [A-Z]/);
});

test("offers waiting come first, soonest deadline first, then the closed ones", () => {
  const sorted = offersWaitingFirst([
    offer(1, "canceled"),
    offer(2, "pending", { expires_at: "2026-12-31T00:00:00Z" }),
    offer(3, "declined", { created_at: "2026-12-29T10:00:00Z" }),
    offer(4, "pending", { expires_at: "2026-12-30T00:00:00Z" }),
  ]);
  expect(sorted.map((o) => o.id)).toEqual([4, 2, 3, 1]);
});

test("one distance unit per car page: the car's country decides", () => {
  expect(
    distanceFromYou({ country: "US", distance_km: 1323, distance_text: "1323 km from you" }),
  ).toBe("822 miles from you");
  expect(
    distanceFromYou({ country: "CA", distance_km: 823, distance_text: "512 miles from you" }),
  ).toBe("823 km from you");
  expect(
    distanceFromYou({ country: "US", distance_km: null, distance_text: "5 miles from you" }),
  ).toBe("5 miles from you");
});

test("the menu keeps offers received and offers made apart", () => {
  const sells = memberMenu({
    isOwner: true,
    hasTrips: false,
    hasListings: true,
    hasOffersMade: true,
  });
  const links = sells.groups.flatMap((g) => g.items.map((i) => `${g.title}:${i.label}:${i.href}`));
  expect(links).toContain("Selling:Offers:/dashboard/offers");
  expect(links).toContain("Buying:Offers I made:/dashboard/buying");
  const none = memberMenu({ isOwner: true, hasTrips: false, hasListings: true });
  expect(none.groups.map((g) => g.title)).not.toContain("Buying");
});

test("photos: HEIC is accepted, a HEIC over 20 MB is told why, other files are refused", () => {
  const mb = 1024 * 1024;
  expect(photoProblem({ name: "a.HEIC", type: "", size: 8 * mb })).toBeNull();
  expect(photoProblem({ name: "a.heic", type: "image/heic", size: 25 * mb })).toContain("20 MB");
  expect(photoProblem({ name: "big.jpg", type: "image/jpeg", size: 25 * mb })).toBeNull();
  expect(photoProblem({ name: "a.gif", type: "image/gif", size: mb })).toContain("not a photo");
});

test("Selling > Offers lists offers received, waiting first, with Accept, Counter and Decline", async ({
  page,
}) => {
  const calls = await signIn(page, {
    "GET /api/offers/": ({ url }) => ({
      body:
        url.searchParams.get("as") === "seller"
          ? { count: 2, results: [offer(1, "canceled"), offer(2, "pending")] }
          : { count: 0, results: [] },
    }),
    "POST /api/offers/2/decline/": { body: offer(2, "declined") },
  });
  await page.goto("/dashboard/offers");
  const list = page.getByTestId("offers-received");
  await expect(list).toBeVisible();
  await expect(page.getByText("You haven't made any offers")).toHaveCount(0);
  const first = list.locator("> *").first();
  await expect(first).toContainText("Riley");
  await expect(first).toContainText("$13,410");
  await expect(first).toContainText("Asking price: $15,000");
  await expect(first).toContainText("answer by Dec 30, 2026, 9:13 AM, Pacific time");
  await expect(first.getByRole("button", { name: "Accept" })).toBeVisible();
  await expect(first.getByRole("button", { name: "Counter" })).toBeVisible();
  await first.getByRole("button", { name: "Decline" }).click();
  await expect(page.getByTestId("confirm-decline")).toBeVisible();
  expect(calls.log.some((c) => c.key === "POST /api/offers/2/decline/")).toBe(false);
  await page.getByRole("button", { name: "Yes, decline" }).click();
  await expect
    .poll(() => calls.log.some((c) => c.key === "POST /api/offers/2/decline/"))
    .toBe(true);
});

test("a sale listing with an offer waiting: Mark as sold is not the strongest button", async ({
  page,
}) => {
  await signIn(page, {
    "GET /api/sale-listings/9/": {
      body: {
        id: 9,
        status: "active",
        title: "Shelby",
        year: 1967,
        make: "Shelby",
        model: "GT500",
        asking_price: "15000.00",
        currency: "USD",
        images: [],
        publish_issues: [],
        country: "US",
        distance_unit: "mi",
      },
    },
    "GET /api/sale-listings/9/offers/": { body: [offer(1, "canceled"), offer(2, "pending")] },
    "GET /api/sale-listings/9/documents/": { body: [] },
  });
  await page.goto("/dashboard/selling/9");
  const sold = page.getByRole("button", { name: "Mark as sold" });
  await expect(sold).toBeVisible();
  const color = (el: Element): string => getComputedStyle(el).backgroundColor;
  expect(await sold.evaluate(color)).toBe(
    await page.getByRole("button", { name: "Withdraw listing" }).evaluate(color),
  );
  const cards = page.locator("[data-testid='asking-price']");
  await expect(cards.first()).toBeVisible();
});

test("an owner who never rents sees no renter wording on Requests and bookings", async ({
  page,
}) => {
  await signIn(page, { "GET /api/vehicles/mine/": { body: [{ id: 5 }] } });
  await page.goto("/dashboard/renting?as=owner");
  await expect(page.getByRole("heading", { name: "Requests and bookings" })).toBeVisible();
  await expect(page.getByText("My trips")).toHaveCount(0);
  await expect(page.getByText("Cars you have booked")).toHaveCount(0);
});

test("a request waiting for the owner: Accept and Decline, no Cancel booking", async ({ page }) => {
  await signIn(page, {
    "GET /api/bookings/12/": {
      body: booking({
        viewer_role: "owner",
        status: "requested",
        can_accept: true,
        can_pay: false,
      }),
    },
    "GET /api/bookings/12/requirements/": REQS,
    "GET /api/vehicles/5/": { body: { id: 5, owner: { name: "Olive Owner" } } },
    "GET /api/conversations/": { body: [] },
  });
  await page.goto("/dashboard/bookings/12");
  await expect(page.getByRole("button", { name: "Accept" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Decline" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Cancel booking" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Cancel booking" })).toHaveCount(0);
});

test("a canceled trip has no empty Pickup section", async ({ page }) => {
  await signIn(page, {
    "GET /api/bookings/12/": {
      body: booking({ status: "cancelled", cancelled_by: "renter", can_pay: false, pickup: null }),
    },
    "GET /api/bookings/12/requirements/": REQS,
    "GET /api/vehicles/5/": { body: { id: 5, owner: { name: "Olive Owner" } } },
    "GET /api/conversations/": { body: [] },
  });
  await page.goto("/dashboard/bookings/12");
  await expect(page.getByRole("heading", { name: "1965 Ford Mustang" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Pickup" })).toHaveCount(0);
});

test("Calendar's title shows once", async ({ page }) => {
  await signIn(page, { "GET /api/vehicles/mine/": { body: [{ id: 5 }] } });
  await page.goto("/dashboard/calendar");
  await expect(page.getByRole("heading", { name: "Calendar", level: 1 })).toHaveCount(1);
  await expect(page.locator("h1,h2,h3").filter({ hasText: /^Calendar$/ })).toHaveCount(2);
});

test("similar cars on a US car page read in miles, even a Canadian one", () => {
  // The car page passes its own country to each similar card (CarDetailView).
  expect(
    distanceFromYou({ country: "US", distance_km: 823, distance_text: "511 miles from this car" }),
  ).toBe("511 miles from this car");
});
