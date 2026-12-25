import { expect, test } from "@playwright/test";

import { login, open } from "./fixtures";

/** The main screens at desktop and phone size; screenshots go to e2e-screens/ (never committed). */
const PUBLIC = [
  ["home", "/"],
  ["rent", "/vehicles"],
  ["buy", "/buy"],
  ["help", "/help"],
  ["signup", "/signup"],
  ["login", "/login"],
  ["forgot-password", "/forgot-password"],
  ["reset-password", "/reset-password?uid=x&token=y"],
  ["verify-email", "/verify-email?token=x"],
] as const;
const MEMBER = [
  ["dashboard", "/dashboard"],
  ["renting", "/dashboard/renting"],
  ["my-cars", "/dashboard/my-cars"],
  ["list-my-car", "/dashboard/my-cars/new"],
  ["selling", "/dashboard/selling"],
  ["buying", "/dashboard/buying"],
  ["messages", "/dashboard/messages"],
  ["payouts", "/dashboard/payouts"],
  ["identity", "/dashboard/identity"],
  ["settings", "/dashboard/settings"],
] as const;

async function shoot(page: import("@playwright/test").Page, name: string, project: string) {
  await expect(page.locator("main").first()).toBeVisible();
  await expect(page.getByText(/something went wrong/i), `${name} shows an error`).toHaveCount(0);
  // No sideways scrolling at phone width.
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow, `${name} scrolls sideways`).toBeLessThanOrEqual(1);
  await page.screenshot({ path: `e2e-screens/${project}/${name}.png`, fullPage: true });
}

test("public screens", async ({ page }, info) => {
  for (const [name, path] of PUBLIC) {
    await open(page, path);
    await shoot(page, name, info.project.name);
  }
  await open(page, "/vehicles");
  await page
    .getByRole("link", { name: /1977 Chevrolet Corvette/ })
    .first()
    .click();
  await page.waitForLoadState("networkidle");
  await shoot(page, "car", info.project.name);
  await open(page, "/buy");
  await page
    .getByRole("link", { name: /1977 Cadillac DeVille/ })
    .first()
    .click();
  await page.waitForLoadState("networkidle");
  await shoot(page, "sale-listing", info.project.name);
});

test("member dashboard screens (owner of two 1977 cars)", async ({ page }, info) => {
  await login(page, "owner@example.com");
  for (const [name, path] of MEMBER) {
    await open(page, path);
    await shoot(page, name, info.project.name);
  }
});

test("admin screens", async ({ page }, info) => {
  await login(page, "admin@example.com");
  for (const path of [
    "/admin",
    "/admin/approvals",
    "/admin/bookings",
    "/admin/refunds",
    "/admin/disputes",
    "/admin/claims",
    "/admin/reports",
  ]) {
    await open(page, path);
    await shoot(page, `admin-${path.split("/")[2] ?? "overview"}`, info.project.name);
  }
});
