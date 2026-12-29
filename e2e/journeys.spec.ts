import { expect, test } from "@playwright/test";

import {
  API_URL,
  continueToCard,
  holdWithTestCard,
  isoDay,
  login,
  mockStripe,
  open,
  pickDates,
} from "./fixtures";

// Journeys run once (desktop); screens.spec.ts covers both sizes.
test.skip(({ viewport }) => (viewport?.width ?? 0) < 800, "journeys run on desktop only");

test("rent a 1977 car: dates, price breakdown, book, pay with (fake) Stripe, confirmed", async ({
  page,
}) => {
  await mockStripe(page);
  await login(page, "renter@example.com");
  await open(page, "/vehicles?era=classic");
  await page
    .getByRole("link", { name: /1977 Chevrolet Corvette/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/vehicles\/\d+/);
  await expect(page.getByRole("heading", { name: /1977 Chevrolet Corvette/ })).toBeVisible();
  await page.waitForLoadState("networkidle");

  // A random start, moved on past any days this car already has taken (earlier runs book it too).
  const carId = page.url().match(/\/vehicles\/(\d+)/)![1];
  const taken = (await (await fetch(`${API_URL}/api/vehicles/${carId}/calendar/`)).json()) as {
    start_date: string;
    end_date: string;
  }[];
  let offset = 21 + Math.floor(Math.random() * 200);
  const clashes = (o: number) =>
    taken.some((t) => isoDay(o) <= t.end_date && isoDay(o + 2) >= t.start_date);
  while (clashes(offset)) offset += 1;
  const start = isoDay(offset);
  const end = new Date(`${start}T12:00:00Z`);
  end.setUTCDate(end.getUTCDate() + 2);
  // Retry until the quote shows: a click that lands before hydration finishes is lost.
  await expect(async () => {
    await pickDates(page, /Pickup date/, start, end.toISOString().slice(0, 10));
    await expect(page.getByText(/Total/).first()).toBeVisible({ timeout: 4_000 });
  }).toPass({ timeout: 30_000 });
  await page.getByRole("button", { name: "Book this car" }).click();

  // Checkout is a few short steps, then the card step.
  await continueToCard(page);
  await expect(page.getByTestId("fake-card")).toBeVisible();
  await page.getByRole("button", { name: "Pay now" }).click();
  await expect(page.getByText("Confirmed").first()).toBeVisible({ timeout: 30_000 });
});

test("make an offer on a car for sale; the seller sees it", async ({ page, browser }) => {
  await login(page, "renter@example.com");
  await open(page, "/buy");
  await page
    .getByRole("link", { name: /1977 Cadillac DeVille/ })
    .first()
    .click();
  await page.waitForLoadState("networkidle");
  // The form opens from its button; sending stays off until there is an amount.
  await page.locator("#offer").getByRole("button", { name: "Make an offer" }).click();
  const send = page.locator("#offer").getByRole("button", { name: "Send offer" });
  await expect(send).toBeDisabled();
  await page.getByLabel(/Your offer/).fill("14200");
  await send.click();
  await expect(page.getByText(/offer (was )?sent|your offer/i).first()).toBeVisible();

  const seller = await browser.newPage();
  await login(seller, "owner@example.com");
  await open(seller, "/dashboard/selling");
  await seller
    .getByRole("link", { name: /1977 Cadillac DeVille/ })
    .first()
    .click();
  await expect(seller.getByText(/14,200/).first()).toBeVisible();
  await seller.close();
});

test("admin sees the approvals and bookings queues", async ({ page }) => {
  await login(page, "admin@example.com");
  await page.goto("/admin");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.goto("/admin/bookings");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

/** Fulfil an API call from the test (cross-origin, so answer CORS too). */
async function mockApi(
  page: import("@playwright/test").Page,
  glob: string,
  handler: (method: string, body: string | null) => { status?: number; json: unknown },
): Promise<void> {
  await page.route(glob, async (route) => {
    const req = route.request();
    const cors = {
      "access-control-allow-origin": req.headers()["origin"] ?? "http://localhost:3000",
      "access-control-allow-credentials": "true",
      "access-control-allow-headers": "*",
      "access-control-allow-methods": "GET,POST,OPTIONS",
    };
    if (req.method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers: cors });
      return;
    }
    const out = handler(req.method(), req.postData());
    await route.fulfill({
      status: out.status ?? 200,
      headers: cors,
      contentType: "application/json",
      body: JSON.stringify(out.json),
    });
  });
}

test("admin resolves a failed refund: note required, confirm, link rejects bad id", async ({
  page,
}) => {
  const refund = {
    id: 7,
    booking_id: 12,
    amount: "100.00",
    currency: "USD",
    reason: "cancelled",
    status: "failed",
    last_error: "card_declined",
    attempts: 3,
    next_retry_at: null,
    stripe_refund_id: "",
    created_at: new Date().toISOString(),
  };
  let resolved = false;
  const sent: string[] = [];
  await login(page, "admin@example.com");
  await mockApi(page, "**/api/refunds/unresolved_count/", () => ({
    json: { count: resolved ? 0 : 1 },
  }));
  await mockApi(page, "**/api/refunds/7/retry/", (_m, body) => {
    sent.push(body ?? "");
    resolved = true;
    return { json: { ok: true } };
  });
  await mockApi(page, "**/api/refunds/?status=failed", () => ({
    json: { results: resolved ? [] : [refund] },
  }));
  await open(page, "/admin/refunds");
  await expect(page.getByText("Failed refunds block the owner")).toBeVisible();
  await expect(page.getByText("card_declined")).toBeVisible();
  await expect(page.getByTestId("menu-count-money")).toHaveText("1");

  // Note is required.
  await page.getByRole("button", { name: "Retry" }).click();
  await expect(page.getByText("Add a note for the audit log.")).toBeVisible();

  // Link needs an id starting with re_.
  await page.getByLabel("Note for the audit log").fill("checked in Stripe");
  await page.getByLabel("Existing Stripe refund ID").fill("pi_123");
  await page.getByRole("button", { name: "Link to Stripe refund" }).click();
  await expect(page.getByText("must start with re_")).toBeVisible();

  // Retry asks for confirmation; cancelling sends nothing.
  page.once("dialog", (d) => void d.dismiss());
  await page.getByRole("button", { name: "Retry" }).click();
  expect(sent).toHaveLength(0);
  page.once("dialog", (d) => {
    expect(d.message()).toContain("may refund");
    void d.accept();
  });
  await page.getByRole("button", { name: "Retry" }).click();
  await expect(page.getByText("No failed refunds.")).toBeVisible();
  expect(JSON.parse(sent[0])).toEqual({ note: "checked in Stripe" });
});

test("payout setup states, 503 on onboarding, and refresh on return", async ({ page }) => {
  await login(page, "owner@example.com"); // one login: sign-in is throttled to 10 a minute
  const base = { id: 1, organization: 1, stripe_account_country: "US" };
  const serve = async (status: string, extra: object = {}): Promise<void> => {
    await page.unroute("**/api/org-payouts/");
    await mockApi(page, "**/api/org-payouts/", () => ({
      json: {
        results: [
          {
            ...base,
            payouts_ready: status === "ready",
            stripe_account_id: status === "not_started" ? "" : "acct_x",
            onboarding_status: status,
            requirements_due: ["Add a bank account"],
            status_checked_at: null,
            ...extra,
          },
        ],
      },
    }));
  };
  for (const [status, text] of [
    ["not_started", "Set up payouts"],
    ["in_progress", "Continue setup"],
    ["action_needed", "Update details"],
    ["ready", "Payouts are set up"],
    ["unavailable", "Payout setup is temporarily unavailable"],
  ] as const) {
    await serve(status);
    await open(page, "/dashboard/payouts");
    await expect(page.getByTestId(`payout-status-${status}`)).toContainText(text);
    if (status === "action_needed") {
      await expect(page.getByText("Add a bank account")).toBeVisible();
    }
    if (status === "unavailable") {
      await expect(page.getByRole("button", { name: /setup|details/i })).toHaveCount(0);
    }
  }

  // Stripe refuses the link: show the notice, not a generic error.
  await serve("not_started");
  await mockApi(page, "**/api/org-payouts/1/connect_onboarding/", () => ({
    status: 503,
    json: { detail: "Payout setup is temporarily unavailable", code: "payout_setup_unavailable" },
  }));
  await open(page, "/dashboard/payouts");
  await page.getByRole("button", { name: "Set up payouts" }).click();
  await expect(page.getByTestId("payout-status-unavailable")).toBeVisible();

  // Back from Stripe: status is refreshed.
  await serve("in_progress");
  await mockApi(page, "**/api/org-payouts/1/refresh_status/", () => ({
    json: { ...base, stripe_account_id: "acct_x", payouts_ready: true, onboarding_status: "ready" },
  }));
  await open(page, "/dashboard/payouts?stripe=return");
  await expect(page.getByTestId("payout-status-ready")).toBeVisible();
});

test("request to book opens the trip at the top, header and TEST bar showing", async ({ page }) => {
  await mockStripe(page);
  await login(page, "renter@example.com");
  // The Cadillac needs the owner's approval, so booking it is a request, with no payment step.
  await open(page, "/vehicles/2");
  await page.waitForLoadState("networkidle");
  const start = isoDay(30 + Math.floor(Math.random() * 300));
  const end = new Date(`${start}T12:00:00Z`);
  end.setUTCDate(end.getUTCDate() + 2);
  await expect(async () => {
    await pickDates(page, /Pickup date/, start, end.toISOString().slice(0, 10));
    await expect(page.locator("#book").getByText(/Total/).first()).toBeVisible({ timeout: 4_000 });
  }).toPass({ timeout: 30_000 });
  await page.locator("#book").getByRole("button", { name: "Request to book" }).click();
  // A request goes through the short checkout steps and holds the card (nothing is charged until the
  // owner accepts); then the trip page opens at the top with the header and the TEST bar showing.
  await continueToCard(page);
  await holdWithTestCard(page);
  // Once the card is accepted the booking page opens by itself (no extra click).
  await expect(page).toHaveURL(/\/dashboard\/bookings\/\d+/);
  await expect(page.getByText(/Card held\. Waiting for: owner/i).first()).toBeVisible();
  await expect(page.getByRole("banner")).toBeVisible();
  await expect(page.getByText(/TEST environment/)).toBeVisible();
  await page.waitForLoadState("networkidle");
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});
