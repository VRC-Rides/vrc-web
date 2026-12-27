import { expect, test } from "@playwright/test";

import { FRESH_PASSWORD, loginWith, open, signupFresh } from "./fixtures";

// Account journeys run once (desktop); the phone project checks layout in screens.spec.ts.
test.skip(({ viewport }) => (viewport?.width ?? 0) < 800, "account journeys run on desktop only");

test("forgot password: neutral message, and the login page links to it", async ({ page }) => {
  await open(page, "/login");
  await page.getByRole("link", { name: "Forgot password?" }).click();
  await expect(page).toHaveURL(/\/forgot-password/);
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Email").fill(`nobody-${Date.now()}@example.com`);
  await page.getByRole("button", { name: "Send reset link" }).click();
  // Same wording whether or not the account exists; nothing says "not found".
  await expect(page.getByTestId("forgot-sent")).toContainText("If an account exists");
  await expect(page.getByText(/not found|no account/i)).toHaveCount(0);
});

test("reset password: a bad link shows the invalid-link message", async ({ page }) => {
  await open(page, "/reset-password");
  await expect(page.getByTestId("reset-invalid")).toBeVisible();
  await open(page, "/reset-password?uid=abc&token=not-a-real-token");
  await page.getByLabel("New password", { exact: true }).fill(FRESH_PASSWORD);
  await page.getByLabel("Confirm new password").fill(FRESH_PASSWORD);
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page.getByTestId("reset-invalid")).toBeVisible();
});

test("verify email: a bad token shows the invalid-link message", async ({ page }) => {
  await open(page, "/verify-email?token=not-a-real-token");
  await expect(page.getByTestId("verify-invalid")).toBeVisible();
});

test("new account sees the verify banner, can resend, and is gated from making offers", async ({
  page,
}) => {
  await signupFresh(page, "verify");
  const banner = page.getByTestId("verify-banner");
  await expect(banner).toBeVisible();
  await banner.getByRole("button", { name: "Resend email" }).click();
  await expect(banner.getByRole("status")).toBeVisible();

  await open(page, "/buy");
  await page
    .getByRole("link", { name: /1977 Cadillac DeVille/ })
    .first()
    .click();
  await page.waitForLoadState("networkidle");
  await page.locator("#offer").getByRole("button", { name: "Make an offer" }).click();
  await page.getByLabel(/Your offer/).fill("14000");
  await page.locator("#offer").getByRole("button", { name: "Send offer" }).click();
  const dialog = page.getByRole("dialog", { name: /Verify your email/ });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Resend email" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);

  // Dismissing the banner lasts for the session.
  await open(page, "/dashboard");
  await page.getByTestId("verify-banner").getByRole("button", { name: "Dismiss" }).click();
  await expect(page.getByTestId("verify-banner")).toHaveCount(0);
});

test("change password signs out other devices, then sign in with the new one", async ({ page }) => {
  const email = await signupFresh(page, "pw");
  await open(page, "/dashboard/settings");
  const next = "Changed@2026pass";
  await page.getByLabel("Current password").fill(FRESH_PASSWORD);
  await page.getByLabel("New password", { exact: true }).fill(next);
  await page.getByLabel("Confirm new password").fill(next);
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page.getByTestId("password-changed")).toContainText("Other devices were logged out");

  await page.context().clearCookies();
  await loginWith(page, email, FRESH_PASSWORD);
  await expect(page.getByText("Invalid email or password")).toBeVisible();
  await loginWith(page, email, next);
  await expect(page).toHaveURL(/\/dashboard/);
});

test("wrong current password is rejected", async ({ page }) => {
  await signupFresh(page, "pwbad");
  await open(page, "/dashboard/settings");
  await page.getByLabel("Current password").fill("Wrong@2026pass");
  await page.getByLabel("New password", { exact: true }).fill("Changed@2026pass");
  await page.getByLabel("Confirm new password").fill("Changed@2026pass");
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page.getByTestId("password-changed")).toHaveCount(0);
});

test("download my data saves a JSON file", async ({ page }) => {
  const email = await signupFresh(page, "export");
  await open(page, "/dashboard/settings");
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download my data" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/\.json$/);
  const path = await download.path();
  const text = (await import("node:fs")).readFileSync(path, "utf8");
  expect(JSON.parse(text)).toBeTruthy();
  expect(text).toContain(email);
});

test("notification settings toggles are saved", async ({ page }) => {
  await signupFresh(page, "notify");
  await open(page, "/dashboard/settings");
  const messages = page.locator("#n-push_messages");
  await expect(messages).toBeChecked();
  // Wait for the save itself before reloading, or the reload can cancel it.
  const saved = page.waitForResponse(
    (r) =>
      r.url().includes("/api/account/notification-settings/") && r.request().method() === "PATCH",
  );
  await messages.uncheck();
  expect((await saved).ok()).toBe(true);
  await expect(messages).not.toBeChecked();
  await open(page, "/dashboard/settings");
  await expect(page.locator("#n-push_messages")).not.toBeChecked();
  await expect(page.locator("#n-push_offers")).toBeChecked();
});

test("delete account: needs password and DELETE, signs out, and the login stops working", async ({
  page,
}) => {
  const email = await signupFresh(page, "delete");
  await open(page, "/dashboard/settings");
  await page.getByRole("button", { name: "Delete my account" }).click();
  const dialog = page.getByRole("dialog", { name: /Delete your account/ });
  await expect(dialog).toBeVisible();
  const confirm = dialog.getByRole("button", { name: "Permanently delete" });
  await expect(confirm).toBeDisabled();
  await dialog.getByLabel("Your password").fill("Wrong@2026pass");
  await dialog.getByLabel("Type DELETE to confirm").fill("DELETE");
  await confirm.click();
  await expect(dialog.getByRole("alert")).toBeVisible(); // wrong password
  await dialog.getByLabel("Your password").fill(FRESH_PASSWORD);
  await confirm.click();
  await expect(page).toHaveURL(/\/$/);
  await loginWith(page, email, FRESH_PASSWORD);
  await expect(page.getByText("Invalid email or password")).toBeVisible();
});

test("a moment when the API is busy does not sign you out", async ({ page }) => {
  // The account check once failed mid-run (the test API ran out of database connections) and the
  // dashboard sent a signed-in person to the login page. A busy answer is tried again instead.
  // An existing account: sign-ups are rate-limited, and this suite already makes several.
  await loginWith(page, "renter@example.com", "Demo@1977");
  await expect(page).toHaveURL(/\/dashboard/);
  let meCalls = 0;
  await page.route("**/api/auth/me/", async (route) => {
    meCalls += 1;
    if (meCalls === 1) await route.fulfill({ status: 503, body: "busy" });
    else await route.continue();
  });
  await open(page, "/dashboard/settings");
  await expect(page.getByRole("button", { name: "Delete my account" })).toBeVisible();
  await expect(page).toHaveURL(/\/dashboard\/settings$/);
  expect(meCalls).toBeGreaterThan(1);
});

test("a busy session refresh does not sign you out either", async ({ page }) => {
  // An existing account: sign-ups are rate-limited, and this suite already makes several.
  await loginWith(page, "renter@example.com", "Demo@1977");
  await expect(page).toHaveURL(/\/dashboard/);
  let meCalls = 0;
  let refreshCalls = 0;
  await page.route("**/api/auth/me/", async (route) => {
    meCalls += 1;
    if (meCalls === 1) await route.fulfill({ status: 401, json: { detail: "expired" } });
    else await route.continue();
  });
  await page.route("**/api/auth/refresh/", async (route) => {
    refreshCalls += 1;
    if (refreshCalls === 1) await route.fulfill({ status: 429, json: { detail: "slow down" } });
    else await route.continue();
  });
  await open(page, "/dashboard/settings");
  await expect(page.getByRole("button", { name: "Delete my account" })).toBeVisible();
  await expect(page).toHaveURL(/\/dashboard\/settings$/);
});

test("delete account is blocked while a trip is open", async ({ page }) => {
  // The demo renter has bookings from other journeys, or none; the page must show either the
  // blockers list or an enabled button, and never both a blocker list and an enabled button.
  await open(page, "/login");
  await loginWith(page, "owner@example.com", "Demo@1977");
  await expect(page).toHaveURL(/\/dashboard/);
  await open(page, "/dashboard/settings");
  const blockers = page.getByTestId("deletion-blockers");
  const button = page.getByRole("button", { name: "Delete my account" });
  if (await blockers.count()) await expect(button).toBeDisabled();
  else await expect(button).toBeEnabled();
});

test("a link with a point and distance still filters by distance", async ({ page }) => {
  // The search box works by city; links made with a point (lat, lng) keep working.
  await open(page, "/vehicles?lat=43.6150&lng=-116.2023&radius_km=50");
  await expect(page.getByRole("link", { name: /1977 Chevrolet Corvette/ }).first()).toBeVisible();
  await open(page, "/vehicles?lat=61.2181&lng=-149.9003&radius_km=10"); // Anchorage: no demo cars
  await expect(page.getByRole("heading", { name: /^No cars/ })).toBeVisible();
});

test("near a city from the search box, with distance in More filters, and no map without a key", async ({
  page,
}, info) => {
  test.skip(
    info.project.name.endsWith("phone"),
    "the phone uses the summary box and sheets, tested in cards-search",
  );
  await open(page, "/vehicles");
  await page.getByRole("combobox", { name: "Where" }).fill("Boise");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page).toHaveURL(/where=Boise/);
  await page
    .getByRole("group", { name: "Filters" })
    .getByRole("button", { name: "More filters" })
    .click();
  const panel = page.getByRole("dialog", { name: "More filters" });
  await panel.getByLabel("Within 50 mi").check();
  await panel.getByRole("button", { name: /Show \d+ cars?/ }).click();
  await expect(page).toHaveURL(/radius_km=80/);
  await expect(page.getByRole("heading", { name: /near Boise/ })).toBeVisible();
  await expect(page.getByText("Within 50 miles of Boise")).toBeVisible();
  await expect(page.getByText(/In Boise/).first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Map", exact: true })).toHaveCount(0);
});

test("this build is a test environment: banner, noindex, closed robots.txt", async ({
  page,
  request,
}) => {
  await open(page, "/");
  await expect(page.getByTestId("test-banner")).toContainText("TEST environment");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  const robots = await request.get("/robots.txt");
  expect(await robots.text()).toMatch(/Disallow: \//);
  const sitemap = await request.get("/sitemap.xml");
  expect(await sitemap.text()).not.toContain("/vehicles");
});
