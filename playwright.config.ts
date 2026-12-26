import { defineConfig, devices } from "@playwright/test";

// Firefox and Safari's engine (WebKit) run only when asked: `--project=firefox --project=webkit-phone`.
const otherBrowsers = process.env.PW_ALL_BROWSERS === "1";

/**
 * Browser end-to-end tests against the real API run by `python manage.py e2e_server`
 * (fake Stripe, seeded with `seed_demo_data`). Stripe.js is mocked in the browser.
 * See e2e/README.md for how to run it.
 */
export default defineConfig({
  testDir: "e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : [["list"]],
  use: {
    baseURL: process.env.E2E_WEB_URL ?? "http://localhost:3000",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", use: { viewport: { width: 1280, height: 800 } } },
    {
      name: "phone",
      use: {
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
        deviceScaleFactor: 2,
      },
    },
    ...(otherBrowsers
      ? [
          {
            name: "firefox",
            use: { ...devices["Desktop Firefox"], viewport: { width: 1280, height: 800 } },
          },
          {
            name: "webkit",
            use: { ...devices["Desktop Safari"], viewport: { width: 1280, height: 800 } },
          },
          { name: "webkit-phone", use: { ...devices["iPhone 14"] } },
        ]
      : []),
  ],
});
