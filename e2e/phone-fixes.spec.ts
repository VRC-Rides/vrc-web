import { expect, test, type Page } from "@playwright/test";

import { login, open } from "./fixtures";

// Small-screen fixes: run in the phone project, at 360 and 390 wide.
test.skip(({ viewport }) => (viewport?.width ?? 0) >= 800, "phone checks");

async function noSidewaysScroll(page: Page): Promise<void> {
  const over = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(over, "page scrolls sideways").toBeLessThanOrEqual(1);
}

test("payouts: each payment is a block of label and value pairs, not a squeezed table", async ({
  page,
}) => {
  await login(page, "owner@example.com");
  // The demo owner has no payments, so the list is served from a sample (display only).
  const sample = {
    id: 9001,
    booking: 4242,
    amount: "1234.00",
    currency: "USD",
    status: "succeeded",
    refunded_amount: "0.00",
    host_payout_amount: "1048.90",
    payout_status: "pending",
    payout_due_at: "2027-01-05T10:00:00Z",
    payout_hold: false,
    created_at: "2026-12-20T10:00:00Z",
  };
  await page.route(/\/api\/payments\/(\?.*)?$/, (route) =>
    route.request().method() === "GET"
      ? route.fulfill({ json: { count: 1, next: null, previous: null, results: [sample] } })
      : route.continue(),
  );
  for (const width of [360, 390]) {
    await page.setViewportSize({ width, height: 800 });
    await open(page, "/dashboard/payouts");
    await expect(page.getByRole("heading", { name: "Payments" })).toBeVisible();
    await expect(page.locator("table")).toBeHidden();
    const block = page.locator("main li dl").first();
    await expect(block).toBeVisible();
    for (const label of ["Booking", "Date", "Charged", "Refunded", "Status", "Payout"]) {
      await expect(block.getByText(label, { exact: true })).toBeVisible();
    }
    await expect(block.getByText("#4242")).toBeVisible();
    await noSidewaysScroll(page);
  }
});

for (const [name, path] of [
  ["my cars", "/dashboard/my-cars"],
  ["selling", "/dashboard/selling"],
] as const) {
  test(`${name}: long car names wrap instead of being cut`, async ({ page }) => {
    await login(page, "owner@example.com");
    await page.setViewportSize({ width: 360, height: 800 });
    await open(page, path);
    await page.waitForLoadState("networkidle");
    const names = page.locator("main .t-card");
    const count = await names.count();
    expect(count, "the owner has items here").toBeGreaterThan(0);
    for (let i = 0; i < count; i++) {
      const style = await names.nth(i).evaluate((el) => {
        const s = getComputedStyle(el);
        return { overflow: s.textOverflow, space: s.whiteSpace };
      });
      expect(style.overflow).not.toBe("ellipsis");
      expect(style.space).not.toBe("nowrap");
    }
    await noSidewaysScroll(page);
  });
}

test("sign-up says 'One account' only once", async ({ page }) => {
  await open(page, "/signup");
  await expect(page.getByText(/One account/)).toHaveCount(1);
});

test("bookings and refunds: an empty refund list says so", async ({ page }) => {
  await login(page, "admin@example.com");
  await open(page, "/admin/bookings");
  const section = page.locator("section", {
    has: page.getByRole("heading", { name: "Recent refunds" }),
  });
  await page.waitForLoadState("networkidle");
  const items = await section.locator("li").count();
  if (items === 0) await expect(section.getByText("No refunds yet.")).toBeVisible();
  else await expect(section.getByText("No refunds yet.")).toHaveCount(0);
});
