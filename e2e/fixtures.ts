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
