import { expect, type Page } from "@playwright/test";

export const PASSWORD = "Demo@1977";

/** Stand-in for https://js.stripe.com/v3: mounts a fake card field and "confirms" by redirecting. */
const FAKE_STRIPE_JS = `
window.Stripe = function () {
  return {
    elements: function () {
      return {
        create: function () {
          return {
            mount: function (target) {
              var el = typeof target === "string" ? document.querySelector(target) : target;
              el.innerHTML = '<div data-testid="fake-card">Test card 4242 4242 4242 4242 (fake Stripe)</div>';
            },
            unmount: function () {},
          };
        },
      };
    },
    confirmPayment: function (params) {
      var url = params.confirmParams.return_url;
      window.location.href = url + (url.indexOf("?") >= 0 ? "&" : "?") + "payment_intent=pi_fake";
      return new Promise(function () {});
    },
  };
};
`;

export async function mockStripe(page: Page): Promise<void> {
  await page.route("https://js.stripe.com/**", (route) =>
    route.fulfill({ status: 200, contentType: "application/javascript", body: FAKE_STRIPE_JS }),
  );
}

export async function login(page: Page, email: string): Promise<void> {
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.locator("form").getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/(dashboard|admin)/);
  await page.waitForLoadState("networkidle");
}

export function isoDay(offsetDays: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

/** Navigate and wait until the client has hydrated (forms filled earlier are reset). */
export async function open(page: Page, path: string): Promise<void> {
  await page.goto(path, { waitUntil: "load" });
  await page.waitForLoadState("networkidle", { timeout: 10_000 }).catch(() => undefined);
}

export const FRESH_PASSWORD = "Fresh@2026pass";

/** A new throwaway account (never a demo user): returns its email after sign-up lands on the dashboard. */
export async function signupFresh(page: Page, tag = "user"): Promise<string> {
  const email = `e2e-${tag}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  await page.goto("/login?mode=signup", { waitUntil: "networkidle" });
  await page.getByLabel("First name").fill("Test");
  await page.getByLabel("Last name").fill("Person");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(FRESH_PASSWORD);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await page.waitForLoadState("networkidle");
  return email;
}

export async function loginWith(page: Page, email: string, password: string): Promise<void> {
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.locator("form").getByRole("button", { name: "Sign in" }).click();
}

/**
 * Pick a date range in the site's date range picker: open it from its button, page forward to
 * each month, click the start and end days, then Done.
 */
export async function pickDates(
  page: Page,
  trigger: string | RegExp,
  start: string,
  end: string,
): Promise<void> {
  await page.getByRole("button", { name: trigger }).first().click();
  const dialog = page.getByRole("dialog");
  for (const iso of [start, end]) {
    const day = dialog.locator(`[data-date="${iso}"]`);
    for (let i = 0; i < 24 && !(await day.isVisible()); i++) {
      await dialog.getByRole("button", { name: "Next month" }).click();
    }
    await day.click();
  }
  await dialog.getByRole("button", { name: "Done" }).click();
}
