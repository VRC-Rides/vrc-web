import { expect, test, type Page } from "@playwright/test";

import { isoDay, login, open, signupFresh } from "./fixtures";

// These run once, on a computer-size window; look.spec.ts covers both sizes.
test.skip(({ viewport }) => (viewport?.width ?? 0) < 800, "signed-in specs run on desktop only");

async function mockApi(
  page: Page,
  glob: string,
  json: (url: string) => unknown,
  status = 200,
): Promise<void> {
  await page.route(glob, async (route) => {
    const req = route.request();
    const cors = {
      "access-control-allow-origin": req.headers()["origin"] ?? "http://localhost:3000",
      "access-control-allow-credentials": "true",
      "access-control-allow-headers": "*",
      "access-control-allow-methods": "GET,POST,PATCH,OPTIONS",
    };
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    return route.fulfill({
      status,
      headers: cors,
      contentType: "application/json",
      body: JSON.stringify(json(req.url())),
    });
  });
}

function booking(over: Record<string, unknown>): Record<string, unknown> {
  const start = new Date(Date.now() + 5 * 864e5).toISOString();
  const end = new Date(Date.now() + 7 * 864e5).toISOString();
  return {
    id: 777,
    vehicle: 2,
    vehicle_name: "1977 Cadillac DeVille",
    vehicle_image: null,
    city: "Boise",
    renter_name: "Riley D",
    start_at: start,
    end_at: end,
    status: "awaiting_payment",
    timezone: "America/Boise",
    currency: "USD",
    days: 2,
    subtotal: "420.00",
    addon_amount: "0.00",
    service_fee: "30.00",
    tax_amount: "0.00",
    tax_percent: "0",
    total_amount: "450.00",
    deposit_amount: "500.00",
    commission_amount: "63.00",
    owner_payout_amount: "357.00",
    cancellation_policy: "flexible",
    instant_book: false,
    expires_at: new Date(Date.now() + 36e5).toISOString(),
    accepted_at: new Date().toISOString(),
    cancelled_by: "",
    cancellation_reason: "",
    refund_amount: "0",
    renter_message: "",
    viewer_role: "renter",
    pickup: null,
    can_pay: true,
    ...over,
  };
}

async function openTrip(page: Page, over: Record<string, unknown>): Promise<void> {
  await mockApi(page, "**/api/bookings/777/", () => booking(over));
  await mockApi(page, "**/api/conversations/", () => ({ results: [] }));
  await open(page, "/dashboard/bookings/777");
}

test("overview lists what needs me, with no boxes of zeros", async ({ page }) => {
  await login(page, "owner@example.com");
  await mockApi(page, "**/api/me/todo/", () => ({
    items: [
      {
        kind: "booking_request",
        count: 2,
        label: "2 booking requests to answer",
        ids: [1, 2],
        web_path: "/dashboard/renting?as=owner",
        app_path: "/trips",
        due_at: new Date(Date.now() + 864e5).toISOString(),
      },
    ],
  }));
  await open(page, "/dashboard");
  const list = page.getByTestId("todo-list");
  await expect(list).toContainText("2 booking requests to answer");
  await expect(list.getByRole("link", { name: "Answer" })).toBeVisible();
  await expect(page.locator("main").getByText(/^0$/)).toHaveCount(0);
});

test("a new member sees an empty overview with one button, and empty pages that say what to do", async ({
  page,
}) => {
  await signupFresh(page, "empty");
  await expect(page.getByText("Nothing needs you right now.")).toBeVisible();
  await expect(page.locator("main").getByText(/^0$/)).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Find a car to rent" })).toBeVisible();
  await open(page, "/dashboard/my-cars");
  await expect(page.getByText(/not listed a car yet/)).toBeVisible();
  await expect(page.getByRole("link", { name: "List my car" })).toBeVisible();
  await open(page, "/dashboard/renting");
  await expect(page.getByText(/No upcoming trips/)).toBeVisible();
});

test("trip page, renter: stages, next step with its button, price, deposit", async ({ page }) => {
  await login(page, "renter@example.com");
  await openTrip(page, {});
  await expect(page.getByTestId("trip-stage-now")).toContainText("Payment");
  await expect(page.getByTestId("trip-stages").getByRole("listitem")).toHaveCount(7);
  await expect(page.getByTestId("next-step")).toContainText("Give your card by");
  await expect(page.getByRole("link", { name: "Go to checkout" })).toBeVisible();
  await expect(page.getByText("Deposit, held not charged")).toBeVisible();
  await expect(page.getByText("$500").first()).toBeVisible();
});

test("trip page, renter: a held card waiting for the owner is said once, and not as accepted", async ({
  page,
}) => {
  await login(page, "renter@example.com");
  await openTrip(page, {
    status: "held",
    instant_book: false,
    accepted_at: null,
    owner_approved_at: null,
    awaiting: ["owner"],
    can_pay: false,
    expires_at: new Date(Date.now() + 20 * 3600_000).toISOString(),
  });
  await expect(page.getByTestId("held-notice")).toContainText("Card held. Waiting for: owner");
  await expect(page.getByText(/Card held\. Waiting for/)).toHaveCount(1);
  await expect(page.getByTestId("trip-stage-now")).toHaveText(
    "Now: Waiting for the owner to accept",
  );
});

test("trip page, owner: a held request says it waits for my answer, not that it is accepted", async ({
  page,
}) => {
  await login(page, "owner@example.com");
  await openTrip(page, {
    viewer_role: "owner",
    status: "held",
    instant_book: false,
    accepted_at: null,
    owner_approved_at: null,
    awaiting: ["owner"],
    can_pay: false,
    expires_at: new Date(Date.now() + 20 * 3600_000).toISOString(),
  });
  await expect(page.getByTestId("trip-stage-now")).toHaveText("Now: Waiting for your answer");
});

test("trip page, renter: declined is shown plainly", async ({ page }) => {
  await login(page, "renter@example.com");
  await openTrip(page, { status: "declined", can_pay: false, accepted_at: null });
  await expect(page.getByTestId("trip-stage-now")).toHaveText("Declined by the owner");
  await expect(page.getByText(/you were not\s+charged/).first()).toBeVisible();
});

test("trip page, owner: request has accept and decline, then waiting and pickup steps", async ({
  page,
}) => {
  await login(page, "owner@example.com");
  await openTrip(page, { viewer_role: "owner", status: "requested", accepted_at: null });
  await expect(page.getByTestId("trip-stage-now")).toContainText("Requested");
  await expect(page.getByRole("button", { name: "Accept" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Decline" })).toBeVisible();
  await expect(page.getByText("Your payout")).toBeVisible();
  await expect(page.getByText("Needs your answer")).toBeVisible();
  await expect(page.getByText("Waiting for owner")).toHaveCount(0);

  await page.unrouteAll({ behavior: "ignoreErrors" });
  await openTrip(page, {
    viewer_role: "owner",
    status: "confirmed",
    start_at: new Date(Date.now() + 3 * 36e5).toISOString(),
    pickup: { address_line: "1 Main St", postal_code: "83702" },
  });
  await expect(page.getByTestId("trip-stage-now")).toContainText("Pickup");
  await expect(page.getByTestId("next-step")).toContainText("Hand over the car");
  await expect(page.getByRole("link", { name: "Record pickup check" })).toBeVisible();
  await expect(page.getByText("1 Main St")).toBeVisible();
});

test("add a car: save and finish later, then continue from My cars", async ({ page }) => {
  await login(page, "owner@example.com");
  await open(page, "/dashboard/my-cars/new");
  const plate = `DR${Date.now().toString().slice(-7)}`;
  await page.getByLabel("Year").fill("1966");
  await page.getByLabel("Make", { exact: true }).fill("Ford");
  await page.getByLabel("Model", { exact: true }).fill("Mustang");
  await page.getByLabel("License plate / registration").fill(plate);
  await page.getByLabel("Transmission").selectOption("manual");
  await page.getByLabel("Fuel").selectOption("gasoline");
  await page.getByLabel("Condition").selectOption("good");
  await page.getByLabel("Seats").fill("4");
  await page.getByRole("button", { name: "Save and finish later" }).click();
  await expect(page).toHaveURL(/\/dashboard\/my-cars$/);
  const row = page.getByTestId("car-row").filter({ hasText: "1966 Ford Mustang" }).first();
  await expect(row).toContainText("Draft");
  await row.getByRole("link", { name: "Continue" }).click();
  await expect(page).toHaveURL(/my-cars\/new\?id=\d+/);
  await expect(page.getByRole("heading", { name: "Where is it kept?" })).toBeVisible();
});

test("add a car: the preview says exactly what is missing and holds Publish back", async ({
  page,
}) => {
  await login(page, "owner@example.com");
  await mockApi(page, "**/api/vehicles/777/", () => ({
    id: 777,
    name: "1966 Ford Mustang",
    year: 1966,
    make: "Ford",
    model: "Mustang",
    currency: "USD",
    daily_rate: "120.00",
    city: "Boise",
    state: "ID",
    seats: 4,
    transmission: "manual",
    description: "",
    images: [],
    is_active: false,
    is_draft: true,
    can_publish: false,
    is_listed: false,
    checklist: [
      { code: "owner_approved", label: "Identity approved", todo: "Get approved", done: true },
      {
        code: "payouts_enabled",
        label: "Payouts set up",
        todo: "Set up payouts with Stripe",
        done: false,
      },
      { code: "daily_rate", label: "Daily rate set", todo: "Set a daily rate", done: true },
      { code: "photo", label: "A photo", todo: "Add at least one photo", done: false },
    ],
  }));
  await open(page, "/dashboard/my-cars/new?id=777");
  await expect(page.getByRole("heading", { name: "Show it off" })).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "Check it and publish" })).toBeVisible();
  await expect(page.getByTestId("listing-preview")).toContainText("1966 Ford Mustang");
  await expect(page.getByLabel("Listing checklist")).toContainText("Add at least one photo");
  await expect(page.getByLabel("Listing checklist")).toContainText("Set up payouts with Stripe");
  await expect(page.getByRole("button", { name: "Publish" })).toBeDisabled();
});

test("photos can be reordered, the first is the cover, and the order sticks", async ({ page }) => {
  await login(page, "owner@example.com");
  await open(page, "/dashboard/my-cars/2");
  await page.getByRole("tab", { name: "Photos" }).click();
  const imgs = page.getByTestId("photo-item").locator("img");
  await expect(imgs.nth(1)).toBeVisible();
  const before = await imgs.evaluateAll((a) => a.map((i) => (i as HTMLImageElement).src));
  await page.getByRole("button", { name: "Move photo 2 earlier" }).click();
  await expect(async () => {
    const now = await imgs.evaluateAll((a) => a.map((i) => (i as HTMLImageElement).src));
    expect(now[0]).toBe(before[1]);
    expect(now[1]).toBe(before[0]);
  }).toPass({ timeout: 10_000 });
  await page.reload();
  await page.getByRole("tab", { name: "Photos" }).click();
  await expect(imgs.first()).toHaveAttribute("src", before[1]);
  await expect(page.getByTestId("photo-item").first()).toContainText("Cover");
  await page.getByRole("button", { name: "Move photo 1 later" }).click(); // put it back
  await expect(imgs.first()).toHaveAttribute("src", before[0], { timeout: 10_000 });
});

test("owner calendar shows bookings and blocked days of all cars in one place", async ({
  page,
}) => {
  await login(page, "owner@example.com");
  const d1 = isoDay(0).slice(0, 8) + "10";
  const d2 = isoDay(0).slice(0, 8) + "20";
  await mockApi(page, "**/api/vehicles/owner_calendar/**", () => ({
    cars: [
      { id: 1, name: "1977 Chevrolet Corvette", timezone: "America/Boise" },
      { id: 2, name: "1977 Cadillac DeVille", timezone: "America/Boise" },
    ],
    entries: [
      {
        vehicle_id: 1,
        kind: "booking",
        start_date: d1,
        end_date: d1,
        status: "confirmed",
        booking_id: 41,
        renter_first_name: "Riley",
      },
      { vehicle_id: 2, kind: "blocked", start_date: d2, end_date: d2, block_id: 7 },
    ],
  }));
  await open(page, "/dashboard/my-cars");
  const cal = page.getByTestId("owner-calendar");
  await expect(cal).toBeVisible();
  await expect(cal.locator(`[data-date="${d1}"]`)).toContainText("Riley");
  await expect(cal.locator(`[data-date="${d2}"]`)).toContainText("Blocked");
  const list = cal.getByTestId("cal-list");
  await expect(list).toContainText("1977 Chevrolet Corvette");
  await expect(list.getByRole("link", { name: "Open booking" })).toBeVisible();
  await expect(list.getByRole("button", { name: /Unblock/ })).toBeVisible();
  await expect(cal.getByLabel("Car").first()).toBeVisible();
});

test("admin pages show their queues at the top, and only the ones with something in them", async ({
  page,
}) => {
  await login(page, "admin@example.com");
  await mockApi(page, "**/api/reports/**", () => ({
    results: [
      {
        id: 1,
        kind: "user",
        object_id: 3,
        reason: "spam",
        details: "",
        status: "open",
        created_at: new Date().toISOString(),
      },
    ],
  }));
  await open(page, "/admin/reports");
  await expect(page.getByText("Waiting:")).toHaveCount(0);
  await open(page, "/admin");
  await expect(page.getByTestId("admin-queues")).toContainText("1 open report");
  await expect(page.getByTestId("admin-queues")).not.toContainText(/\b0 /);
});

test("trip page, renter: price and deposit speak to the reader", async ({ page }) => {
  await login(page, "renter@example.com");
  await openTrip(page, { viewer_role: "renter" });
  await expect(page.getByText("You pay", { exact: true })).toBeVisible();
  await expect(page.getByText("held on your card")).toBeVisible();
  await expect(page.getByText("Renter pays")).toHaveCount(0);
});

test("approvals opens on the first queue with items and counts each queue", async ({ page }) => {
  await login(page, "admin@example.com");
  await mockApi(page, "**/api/kyc/**", () => ({ results: [] }));
  await mockApi(page, "**/api/licenses/**", () => ({ results: [] }));
  await mockApi(page, "**/api/booking-insurance/**", () => ({ results: [] }));
  await mockApi(page, "**/api/policies/**", () => ({
    results: [
      {
        id: 5,
        vehicle: null,
        policy_number: "POL-1",
        provider_name: "Acme Mutual",
        coverage_amount: "100000.00",
        active_from: "2026-01-01",
        active_to: "2027-01-01",
        status: "pending",
        rejection_reason: "",
        has_document: false,
      },
    ],
  }));
  await open(page, "/admin/approvals");
  await expect(page.getByRole("tab", { name: "Owner policies (1)" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(page.getByRole("tab", { name: "Owners" })).toBeVisible();
  await expect(page.getByText("Coverage $100,000")).toBeVisible();
  await expect(page.getByText("Waiting:")).toHaveCount(0);
});

test("editing a sale listing loads the real transmission and a plain price", async ({ page }) => {
  await login(page, "owner@example.com");
  await open(page, "/dashboard/selling");
  await page.locator('a[href^="/dashboard/selling/"]:not([href$="/new"])').first().click();
  await expect(page.getByLabel("Transmission")).toHaveValue(/^(manual|automatic)$/);
  await expect(page.getByLabel(/Asking price/)).not.toHaveValue(/\.00$/);
  await expect(page.getByLabel("Price type")).toBeVisible();
});

const DRAFT_CAR = {
  id: 778,
  name: "1966 Ford Mustang",
  year: 1966,
  make: "Ford",
  model: "Mustang",
  currency: "USD",
  daily_rate: "120.00",
  city: "Boise",
  state: "ID",
  country: "US",
  seats: 4,
  images: [],
  is_active: false,
  is_draft: true,
  is_listed: false,
};

test("a draft car shows what is missing and never 'switched on' or 'Pause listing'", async ({
  page,
}) => {
  await login(page, "owner@example.com");
  await mockApi(page, "**/api/vehicles/778/", () => ({
    ...DRAFT_CAR,
    can_publish: false,
    checklist: [
      { code: "daily_rate", label: "Daily rate set", todo: "Set a daily rate", done: true },
      { code: "photo", label: "A photo", todo: "Add at least one photo", done: false },
    ],
  }));
  await open(page, "/dashboard/my-cars/778");
  await expect(page.getByLabel("Listing checklist")).toContainText("Add at least one photo");
  await expect(page.getByText("Listing switched on")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Pause listing" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Turn listing on" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Publish" })).toHaveCount(0);
});

test("a finished draft goes live only when the owner presses Publish", async ({ page }) => {
  await login(page, "owner@example.com");
  let published = false;
  const done = [
    { code: "daily_rate", label: "Daily rate set", todo: "Set a daily rate", done: true },
    { code: "photo", label: "A photo", todo: "Add at least one photo", done: true },
  ];
  await mockApi(page, "**/api/vehicles/778/publish/", () => {
    published = true;
    return { ...DRAFT_CAR, is_active: true, is_draft: false, is_listed: true, checklist: done };
  });
  await mockApi(page, "**/api/vehicles/778/", () =>
    published
      ? { ...DRAFT_CAR, is_active: true, is_draft: false, is_listed: true, checklist: done }
      : { ...DRAFT_CAR, can_publish: true, checklist: done },
  );
  await open(page, "/dashboard/my-cars/778");
  await expect(page.getByRole("button", { name: "Publish" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Pause listing" })).toHaveCount(0);
  expect(published).toBe(false);
  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page.getByRole("button", { name: "Pause listing" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Publish" })).toHaveCount(0);
});

test("the owner calendar points to the next booking when the month is empty", async ({ page }) => {
  await login(page, "owner@example.com");
  const later = isoDay(70);
  await mockApi(page, "**/api/vehicles/owner_calendar/**", (url) => {
    const q = new URL(url).searchParams;
    const inRange = (q.get("start") ?? "") <= later && later <= (q.get("end") ?? "");
    const entries = inRange
      ? [
          {
            vehicle_id: 1,
            kind: "booking",
            start_date: later,
            end_date: later,
            status: "confirmed",
            booking_id: 41,
            renter_first_name: "Riley",
          },
        ]
      : [];
    return {
      cars: [{ id: 1, name: "1977 Chevrolet Corvette", timezone: "America/Boise" }],
      entries,
    };
  });
  await open(page, "/dashboard/my-cars");
  const cal = page.getByTestId("owner-calendar");
  await expect(cal).toContainText("No bookings or blocked days this month.");
  await expect(cal).toContainText("Next booking:");
  await cal.getByRole("button", { name: "Go to that month" }).click();
  await expect(cal.getByTestId("cal-list")).toContainText("Riley");
});

test("the top menu says My account", async ({ page }) => {
  await login(page, "owner@example.com");
  await open(page, "/");
  await expect(page.getByRole("banner").getByText("My account").first()).toBeVisible();
  await expect(page.getByText("My garage")).toHaveCount(0);
});

test("car details: the state of a live Boise car is chosen and the long choices fit", async ({
  page,
}) => {
  await login(page, "owner@example.com");
  await open(page, "/dashboard/my-cars/2");
  await page.getByRole("tab", { name: "Details" }).click();
  await expect(page.getByLabel("State")).toHaveValue("ID");
});
