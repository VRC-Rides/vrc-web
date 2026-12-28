import { expect, test } from "@playwright/test";

import { allowQaApi } from "./qa-cors";
import { expectOnePage, expectReachable, expectStepFits, sweep } from "./sweep";

/**
 * The same window sweeps as auth-fit and checkout-steps, run against the real QA site (no pretend API).
 * Only when E2E_LIVE=1 and E2E_WEB_URL points at the QA site. Nothing is booked: the steps are opened
 * by address, with made-up dates far ahead.
 */
test.beforeEach(async ({ page }, info) => {
  test.skip(process.env.E2E_LIVE !== "1", "runs against the QA site only (E2E_LIVE=1)");
  test.skip(info.project.name !== "desktop", "the window is resized in the test");
  await allowQaApi(page);
});

const CAR = process.env.E2E_LIVE_CAR ?? "21";
const GUEST = `/checkout?vehicle=${CAR}&start_date=2027-02-02&end_date=2027-02-04&start_time=09:00&end_time=09:00&guest=1`;

for (const [name, url] of [
  ["log in", "/login"],
  ["sign-up", "/login?mode=signup"],
] as const) {
  test(`live ${name}: every window size fits one screen, button reachable`, async ({ page }) => {
    test.setTimeout(420_000);
    await page.goto(url, { waitUntil: "load" });
    await page.getByTestId("wizard-content").waitFor();
    await sweep(page, async () => {
      await expectOnePage(page, name);
      await expectReachable(page, 'form[data-testid$="-form"] button[type="submit"]', "button");
      await expectStepFits(page, name);
    });
  });
}

for (const step of ["details", "license", "insurance", "message"]) {
  test(`live guest checkout, step ${step}: every window size fits, button reachable`, async ({
    page,
  }) => {
    test.setTimeout(420_000);
    await page.goto(`${GUEST}&step=${step}`, { waitUntil: "load" });
    await page.getByTestId("wizard-content").waitFor();
    await sweep(page, async ({ width, height }) => {
      const what = `${step} ${width}x${height}`;
      await expectOnePage(page, what);
      await expectReachable(page, 'form[data-testid="checkout-form"] button[type="submit"]', what);
      await expectStepFits(page, what);
      await expect(page.getByTestId("checkout-summary"), `${what}: summary`).toBeVisible();
    });
  });
}

for (const [name, url] of [
  ["log in", "/login"],
  ["sign-up", "/login?mode=signup"],
  ["guest details", `${GUEST}&step=details`],
] as const) {
  test(`live ${name}: large text keeps every question reachable and the button on screen`, async ({
    page,
  }) => {
    test.setTimeout(300_000);
    await page.goto(url, { waitUntil: "load" });
    await page.getByTestId("wizard-content").waitFor();
    await page.addStyleTag({ content: "html{font-size:200% !important}" });
    await sweep(
      page,
      async ({ width, height }) => {
        const what = `${name} ${width}x${height} large text`;
        const sideways = await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        );
        expect(sideways, `${what}: sideways scroll`).toBe(true);
        await expectReachable(page, 'form[data-testid$="-form"] button[type="submit"]', what);
      },
      { widths: [320, 480, 768, 1280], heights: [480, 640, 900] },
    );
  });
}
