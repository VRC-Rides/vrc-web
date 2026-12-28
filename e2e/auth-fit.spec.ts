import { expect, test } from "@playwright/test";

/**
 * Sign-up and log-in: the whole form, up to the Create account / Log in button, is on the first
 * screen without scrolling at the three computer sizes and on a phone.
 */
const SIZES = [
  [1816, 940],
  [1536, 730],
  [1440, 780],
  [390, 844],
] as const;

for (const [width, height] of SIZES) {
  test.describe(`${width}x${height}`, () => {
    test.beforeEach(async ({ page }, info) => {
      test.skip(info.project.name !== "desktop", "sizes are set here");
      await page.setViewportSize({ width, height });
      // Nobody is signed in; no API needed for this page.
      await page.route("**/api/auth/me/", (r) =>
        r.fulfill({ status: 401, contentType: "application/json", body: "{}" }),
      );
      await page.route("**/api/auth/refresh/", (r) =>
        r.fulfill({ status: 401, contentType: "application/json", body: "{}" }),
      );
    });

    test("sign-up: every field, Terms and the button are on the first screen", async ({ page }) => {
      await page.goto("/login?mode=signup", { waitUntil: "load" });
      await page.getByRole("button", { name: "Create account" }).waitFor();
      await expect(page).toHaveTitle(/Sign up/);
      await expect(page.getByLabel("Mobile phone (optional)")).toHaveCount(0);
      await expect(page.getByLabel("Country")).toHaveCount(0);
      for (const target of [
        page.getByLabel("First name"),
        page.getByLabel("Password", { exact: true }),
        page.getByRole("checkbox"),
        page.getByRole("button", { name: "Create account" }),
      ]) {
        const box = (await target.boundingBox())!;
        expect(box.y + box.height, "bottom edge inside the screen").toBeLessThanOrEqual(height);
        expect(box.x + box.width).toBeLessThanOrEqual(width);
      }
      const link = (await page.getByRole("button", { name: "Log in" }).last().boundingBox())!;
      expect(link.y + link.height).toBeLessThanOrEqual(height);
    });

    test("log in: the form and the button are on the first screen", async ({ page }) => {
      await page.goto("/login", { waitUntil: "load" });
      await page.locator("form").getByRole("button", { name: "Log in" }).waitFor();
      await expect(page).toHaveTitle(/Log in/);
      const button = (await page
        .locator("form")
        .getByRole("button", { name: "Log in" })
        .boundingBox())!;
      expect(button.y + button.height).toBeLessThanOrEqual(height);
      const forgot = (await page.getByRole("link", { name: "Forgot password?" }).boundingBox())!;
      expect(forgot.y + forgot.height).toBeLessThanOrEqual(height);
    });
  });
}
