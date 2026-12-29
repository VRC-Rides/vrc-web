import { expect, test, type Page } from "@playwright/test";

import { booking, mockApi } from "./mock-api";
import { expectOnePage, expectReachable, HEIGHTS, sweep, WIDTHS } from "./sweep";

/**
 * The payment step is as short as the steps before it: car, dates, total, deposit, time left, card and Pay on one
 * screen. The full trip page comes only after the card is accepted; a declined card stays on this step; a refresh
 * or the private link comes back to the same unpaid booking. Against a pretend API.
 */
test.beforeEach(({}, info) => {
  test.skip(info.project.name !== "desktop", "the sweep walks every size itself");
});

async function guestTrip(page: Page): Promise<{ outcome: () => string; payments: () => number }> {
  let outcome = "";
  let status = "pending";
  let payments = 0;
  await mockApi(page, {
    "GET /api/guest/trip/": () => ({
      body: {
        booking: booking({
          status: status === "authorized" ? "held" : "awaiting_payment",
          awaiting: ["license"],
          deposit_amount: "500.00",
          pickup_text: "Mar 8, 2026, 10:00 AM, Mountain time",
          return_text: "Mar 11, 2026, 10:00 AM, Mountain time",
          timezone_label: "Mountain time",
          expires_at: new Date(Date.now() + 15 * 60_000).toISOString(),
          hold_text:
            "We hold $690.00 now and charge it once your driver's license is checked. No owner approval is needed.",
        }),
        payment: null,
        license_status: null,
        insurance_status: null,
        conversation_id: null,
        can_cancel: true,
        can_add_password: false,
      },
    }),
    "GET /api/bookings/12/requirements/": {
      body: {
        licence_required: false,
        licence_status: null,
        insurance_required: false,
        insurance_ok: true,
        insurance_status: null,
        blockers: [],
      },
    },
    "POST /api/payments/": () => {
      payments += 1;
      return { body: { id: 30 + payments, status: "pending", provider_data: { test_mode: true } } };
    },
    "POST /api/payments/31/test_pay/": ({ body }) => {
      outcome = JSON.parse(body!).outcome;
      status = "failed";
      return { body: {} };
    },
    "POST /api/payments/32/test_pay/": ({ body }) => {
      outcome = JSON.parse(body!).outcome;
      status = "authorized";
      return { body: {} };
    },
    "GET /api/payments/31/status/": () => ({ body: { id: 31, status } }),
    "GET /api/payments/32/status/": () => ({ body: { id: 32, status } }),
    "GET /api/bookings/12/": () => ({
      body: booking({ status: status === "authorized" ? "held" : "awaiting_payment" }),
    }),
  });
  return { outcome: () => outcome, payments: () => payments };
}

test("the payment step shows car, dates, total, deposit, time left and Pay on one screen at every size", async ({
  page,
}) => {
  await guestTrip(page);
  await page.addInitScript(() => {
    sessionStorage.setItem("vrc:trip-token", "tok123");
    sessionStorage.setItem("vrc:trip-link", "/trip/tok123");
  });
  await page.goto("/trip/tok123");
  const step = page.getByTestId("payment-step");
  await expect(step).toBeVisible();
  await expect(page.getByTestId("payment-total")).toContainText("$690 total");
  // The time zone is said once, not after both dates.
  const when = (await page.getByTestId("payment-when").textContent()) ?? "";
  expect(when.match(/Mountain time/g)?.length, when).toBe(1);
  expect(when).toContain("Mar 8, 2026, 10:00 AM to Mar 11, 2026, 10:00 AM, Mountain time");
  // The QA link note breaks only inside the long link, never inside words.
  const note = page.getByTestId("qa-trip-link");
  await expect(note).toBeVisible();
  expect(await note.evaluate((el) => getComputedStyle(el).wordBreak)).not.toBe("break-all");
  await expect(page.getByTestId("payment-deposit")).toContainText("Deposit");
  await expect(page.getByTestId("time-left")).toContainText("left to pay");
  await expect(page.getByTestId("hold-text")).toContainText("No owner approval is needed");
  // The full trip page (price box, messages, cancel) is not shown before payment.
  await expect(page.getByTestId("guest-trip")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Price" })).toHaveCount(0);

  await sweep(
    page,
    async ({ width, height }) => {
      const what = `${width}x${height}`;
      await expectOnePage(page, what);
      const inner = await page.evaluate(() => {
        const el = document.querySelector<HTMLElement>(
          '[data-testid="payment-step"]',
        )!.parentElement!;
        return { sh: el.scrollHeight, ch: el.clientHeight };
      });
      expect(inner.sh, `${what}: the payment step scrolls`).toBeLessThanOrEqual(inner.ch + 1);
      await expectReachable(page, '[data-testid="test-payment-box"] button', `${what}: Pay button`);
    },
    // Normal phone and laptop windows; the shortest windows may scroll the one form by the rules.
    {
      widths: WIDTHS.filter((w) => w <= 1920),
      heights: HEIGHTS.filter((h) => h >= 600 && h <= 1080),
    },
  );
});

test("a declined card stays on the payment step with the dates; a refresh comes back to the same booking; paying opens the trip", async ({
  page,
}) => {
  const api = await guestTrip(page);
  await page.goto("/trip/tok123");
  await page.getByRole("button", { name: "Decline (test)" }).click();
  await expect(page.getByTestId("card-step").getByRole("alert")).toContainText(
    "Your card was declined, so nothing was charged.",
  );
  expect(api.outcome()).toBe("decline");
  await expect(page.getByTestId("payment-step")).toBeVisible();
  await expect(page.getByTestId("payment-when")).toBeVisible();

  await page.reload();
  await expect(page.getByTestId("payment-step")).toBeVisible();
  await expect(page.getByTestId("payment-total")).toContainText("$690 total");

  await page.getByTestId("test-payment-box").getByRole("button", { name: "Pay (test)" }).click();
  expect(api.outcome()).toBe("success");
  await expect(page.getByTestId("guest-trip")).toBeVisible();
  await expect(page.getByTestId("held-notice")).toContainText("No owner approval is needed");
});
