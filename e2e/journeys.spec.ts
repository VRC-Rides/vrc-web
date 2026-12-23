import { expect, test } from "@playwright/test";

import { isoDay, login, mockStripe, open } from "./fixtures";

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
  await expect(page.getByRole("heading", { name: /1977 Chevrolet Corvette/ })).toBeVisible();
  await page.waitForLoadState("networkidle");

  const start = isoDay(21 + Math.floor(Math.random() * 200));
  const end = new Date(`${start}T12:00:00Z`);
  end.setUTCDate(end.getUTCDate() + 2);
  // Re-fill until the quote shows: a fill that lands before hydration finishes is lost.
  await expect(async () => {
    await page.getByLabel("Pickup").fill(start);
    await page.getByLabel("Return").fill(end.toISOString().slice(0, 10));
    await expect(page.getByText(/Total/).first()).toBeVisible({ timeout: 4_000 });
  }).toPass({ timeout: 30_000 });
  await page.getByRole("button", { name: "Book now" }).click();

  await expect(page).toHaveURL(/\/booking\/payment\?bookingId=\d+/);
  await page.getByRole("button", { name: "Continue to payment" }).click();
  await expect(page.getByTestId("fake-card")).toBeVisible();
  await page.getByRole("button", { name: "Pay now" }).click();
  await expect(page.getByText("Confirmed").first()).toBeVisible({ timeout: 30_000 });
});

test("make an offer on a car for sale; the seller sees it", async ({ page, browser }) => {
  await login(page, "renter@example.com");
  await open(page, "/buy");
  await page
    .getByRole("link", { name: /1977 Ford Bronco/ })
    .first()
    .click();
  await page.waitForLoadState("networkidle");
  await page.getByLabel(/Your offer/).fill("35500");
  await page.getByRole("button", { name: "Make an offer" }).click();
  await expect(page.getByText(/offer (was )?sent|your offer/i).first()).toBeVisible();

  const seller = await browser.newPage();
  await login(seller, "owner@example.com");
  await open(seller, "/dashboard/selling");
  await seller
    .getByRole("link", { name: /1977 Ford Bronco/ })
    .first()
    .click();
  await expect(seller.getByText(/35,500/).first()).toBeVisible();
  await seller.close();
});

test("admin sees the approvals and bookings queues", async ({ page }) => {
  await login(page, "admin@example.com");
  await page.goto("/admin");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.goto("/admin/bookings");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});
