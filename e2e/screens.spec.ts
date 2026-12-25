import { expect, test } from "@playwright/test";

import { login, open } from "./fixtures";

/** The main screens at desktop and phone size; screenshots go to e2e-screens/ (never committed). */
const PUBLIC = [
  ["home", "/"],
  ["rent", "/vehicles"],
  ["buy", "/buy"],
  ["sell-your-car", "/sell-your-car"],
  ["rent-out-your-car", "/list-your-car"],
  ["help", "/help"],
  ["about", "/about"],
  ["contact", "/contact"],
  ["photo-credits", "/photo-credits"],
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

const MENU = ["Rent a classic", "Buy a classic", "Sell your car", "Rent out your car", "Help"];

test("the menu has the same five links in the header, the phone menu and the footer", async ({
  page,
}, info) => {
  await open(page, "/");
  const names = async (scope: import("@playwright/test").Locator) =>
    (await scope.getByRole("link").allInnerTexts()).map((t) => t.trim());
  if (info.project.name === "phone") {
    await page.getByRole("button", { name: "Open menu" }).click();
    const menu = page.getByRole("navigation", { name: "Main menu" });
    expect((await names(menu)).slice(0, 5)).toEqual(MENU);
  } else {
    expect(await names(page.getByRole("navigation", { name: "Main" }))).toEqual(MENU);
  }
  const footer = await names(page.getByRole("contentinfo"));
  for (const label of MENU) expect(footer).toContain(label);
});

test("Sell your car goes through login and back to the new sale listing form", async ({ page }) => {
  await open(page, "/sell-your-car");
  await page.getByRole("link", { name: "List your car for sale" }).click();
  await expect(page).toHaveURL(/\/login\?next=%2Fdashboard%2Fselling%2Fnew/);
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Email").fill("owner@example.com");
  await page.getByLabel("Password").fill("Demo@1977");
  await page.locator("form").getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/dashboard\/selling\/new/, { timeout: 15_000 });
});
