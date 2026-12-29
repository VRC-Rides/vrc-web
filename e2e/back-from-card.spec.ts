import { expect, test, type Page } from "@playwright/test";

import { booking, checkoutInfo, mockApi } from "./mock-api";

/**
 * Back from the payment step (2026-12-29): the guest's own unpaid booking holds the dates, so the API now says
 * they are taken. Back must still show the message and terms step with everything kept, continuing must return to
 * the same unpaid booking (never a second one), changed dates release the old booking, and a booking whose time ran
 * out is said plainly. Against a pretend API.
 */
test.beforeEach(({}, info) => {
  test.skip(info.project.name !== "desktop", "one size is enough for these");
});

const CHECKOUT = "/checkout?vehicle=5&start_date=2026-03-08&end_date=2026-03-11";
const TAKEN = "This car is already booked for some of these dates and times.";

async function walkToCard(page: Page): Promise<void> {
  const text: Record<string, string> = {
    "First name": "Sam",
    "Last name": "Guest",
    Email: "sam@example.com",
    "Mobile phone": "2085550100",
    "Message to the owner (optional)": "See you at ten.",
  };
  for (let i = 0; i < 8; i++) {
    await expect(page.locator("[data-part][data-on]").first()).toBeVisible();
    const id = (await page.getByTestId("checkout-form").getAttribute("data-step")) ?? "";
    for (const [label, value] of Object.entries(text)) {
      const f = page.getByLabel(label, { exact: true });
      if ((await f.count()) && (await f.isVisible()) && (await f.isEnabled())) await f.fill(value);
    }
    const box = page.getByRole("checkbox");
    if ((await box.count()) && (await box.first().isVisible())) await box.first().check();
    const done = page.getByRole("button", { name: "Continue to card", exact: true });
    if (await done.isVisible()) {
      await done.click();
      return;
    }
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await expect(page.getByTestId("checkout-form")).not.toHaveAttribute("data-step", id);
  }
  throw new Error("never reached the card");
}

async function guestFlow(page: Page) {
  const state = { booked: 0, status: "awaiting_payment", cancels: 0 };
  const calls = await mockApi(page, {
    "GET /api/checkout/": () => ({
      body: checkoutInfo({
        needs: { license: false, insurance: false, phone: true, name: true },
        // Once the guest's own booking exists, the API (which cannot tell it is theirs) says the dates are taken.
        ...(state.booked && state.status === "awaiting_payment"
          ? { available: false, problems: [TAKEN], nearest: [], alternatives: [] }
          : {}),
      }),
    }),
    "POST /api/guest/bookings/": () => {
      state.booked += 1;
      return {
        status: 201,
        body: { booking: booking(), trip_token: "tok123", payment_window_minutes: 20 },
      };
    },
    "GET /api/bookings/12/": () => ({ body: booking({ status: state.status }) }),
    "POST /api/bookings/12/cancel/": () => {
      state.cancels += 1;
      state.status = "cancelled";
      return { body: { ok: true, refund_amount: "0.00" } };
    },
    "GET /api/guest/trip/": () => ({
      body: {
        booking: booking({ status: state.status }),
        payment: null,
        license_status: "approved",
        insurance_status: null,
        conversation_id: null,
        can_cancel: true,
        can_add_password: true,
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
    "POST /api/payments/": {
      body: { id: 3, status: "pending", provider_data: { test_mode: true } },
    },
  });
  return { state, calls };
}

test("Back from the card returns to the last step with everything kept, and continuing reuses the same booking", async ({
  page,
}) => {
  const { state } = await guestFlow(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`${CHECKOUT}&guest=1&step=details`);
  await walkToCard(page);
  await expect(page).toHaveURL(/\/trip\/tok123$/, { timeout: 30_000 });
  // The payment step has the same progress bar and a Back button.
  await expect(page.getByTestId("payment-step").getByTestId("wizard-progress")).toContainText(
    /Step (\d) of \1: Card/,
  );
  await expect(page.getByRole("button", { name: "Back", exact: true })).toBeVisible();

  // The browser's Back: the message and terms step, not "These dates are taken".
  await page.goBack();
  await expect(page.getByTestId("checkout-form")).toBeVisible();
  await expect(page.getByText("These dates are taken")).toHaveCount(0);
  await expect(page.getByLabel("Message to the owner (optional)")).toHaveValue("See you at ten.");
  await expect(page.getByRole("checkbox").first()).toBeChecked();

  // Continuing returns to the same unpaid booking; no second booking.
  await page.getByRole("button", { name: "Continue to card", exact: true }).click();
  await expect(page).toHaveURL(/\/trip\/tok123$/, { timeout: 30_000 });
  expect(state.booked).toBe(1);

  // The on-screen Back does the same; a refresh there keeps it; Forward comes back to the card.
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await expect(page.getByTestId("checkout-form")).toBeVisible();
  await page.reload();
  await expect(page.getByTestId("checkout-form")).toBeVisible();
  await expect(page.getByText("These dates are taken")).toHaveCount(0);
  await page.goBack();
  await page.goForward();
  await expect(page.getByTestId("checkout-form")).toBeVisible();
  expect(state.booked).toBe(1);
  expect(state.cancels).toBe(0);
});

test("a second tab opened from this one comes back to the same booking", async ({
  page,
  context,
}) => {
  const { state } = await guestFlow(page);
  await page.goto(`${CHECKOUT}&guest=1&step=details`);
  await walkToCard(page);
  await expect(page).toHaveURL(/\/trip\/tok123$/, { timeout: 30_000 });
  await page.goBack();
  await expect(page.getByTestId("checkout-form")).toBeVisible();
  // A duplicated tab carries this tab's session (that is how browsers duplicate tabs).
  const saved = await page.evaluate(() => JSON.stringify(Object.entries(sessionStorage)));
  const second = await context.newPage();
  const { state: other } = await guestFlow(second);
  other.booked = 1; // the booking exists: the API says the dates are taken
  await second.addInitScript((entries) => {
    for (const [k, v] of JSON.parse(entries) as [string, string][]) sessionStorage.setItem(k, v);
  }, saved);
  await second.goto(page.url());
  await expect(second.getByTestId("checkout-form")).toBeVisible();
  await second.getByRole("button", { name: "Continue to card", exact: true }).click();
  await expect(second).toHaveURL(/\/trip\/tok123$/);
  expect(state.booked + other.booked).toBe(2); // one booking each mock saw made, none new in the second tab
});

test("changed dates release the old unpaid booking before a new one is made", async ({ page }) => {
  const { state } = await guestFlow(page);
  await page.goto(`${CHECKOUT}&guest=1&step=details`);
  await walkToCard(page);
  await expect(page).toHaveURL(/\/trip\/tok123$/, { timeout: 30_000 });
  await page.goto(
    "/checkout?vehicle=5&start_date=2026-03-09&end_date=2026-03-12&guest=1&step=message",
  );
  await expect(page.getByTestId("checkout-form")).toBeVisible();
  expect(state.cancels).toBe(1);
});

test("when the time to pay ran out, Back says so and lets the person carry on", async ({
  page,
}) => {
  const { state } = await guestFlow(page);
  await page.goto(`${CHECKOUT}&guest=1&step=details`);
  await walkToCard(page);
  await expect(page).toHaveURL(/\/trip\/tok123$/, { timeout: 30_000 });
  state.status = "expired";
  await page.goBack();
  await expect(page.getByTestId("time-ran-out")).toHaveText(
    "Your time to pay ran out, so these dates were released. Check them and continue.",
  );
  await expect(page.getByTestId("checkout-form")).toBeVisible();
});

test("a pickup time already past is not called taken", async ({ page }) => {
  // Live QA, Dec 2026: "These dates are taken" above "Pickup must be in the future."
  await mockApi(page, {
    "GET /api/checkout/": () => ({
      body: checkoutInfo({
        available: false,
        problems: ["Pickup must be in the future."],
        taken: false,
        nearest: [],
        alternatives: [],
      }),
    }),
  });
  await page.goto(`${CHECKOUT}&guest=1`);
  await expect(page.getByTestId("unavailable")).toContainText("Pickup must be in the future.");
  await expect(page.getByRole("heading", { name: "Choose another time" })).toBeVisible();
  await expect(page.getByText("These dates are taken")).toHaveCount(0);
  await expect(page.getByText(/No other free dates or cars/)).toHaveCount(0);
});
