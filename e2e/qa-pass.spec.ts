import { expect, test } from "@playwright/test";

import { allowQaApi } from "./qa-cors";
import { API_URL, pickDates } from "./fixtures";
import { booking, checkoutInfo, mockApi } from "./mock-api";

/** Fixes from the pass over the live QA site: guest trip wording and the taken-dates screen. */
test.beforeEach(({}, info) => {
  test.skip(info.project.name !== "desktop", "one size is enough for these");
});

const trip = (b: Record<string, unknown>): Record<string, unknown> => ({
  booking: b,
  payment: null,
  license_status: "approved",
  insurance_status: null,
  conversation_id: null,
  can_cancel: true,
  can_add_password: false,
});
const req = {
  licence_required: false,
  licence_status: null,
  insurance_required: false,
  insurance_ok: true,
  insurance_status: null,
  blockers: [],
};
// The full trip page shows before payment only while something blocks the card (a document to add); otherwise the
// guest sees the short payment step (payment-step.spec.ts).
const blockedReq = { ...req, blockers: ["Add your driver's license first."] };

test("an owner-approval car does not show Accepted as done before the card is given", async ({
  page,
}) => {
  await mockApi(page, {
    "GET /api/guest/trip/": {
      body: trip(booking({ status: "awaiting_payment", instant_book: false, accepted_at: null })),
    },
    "GET /api/bookings/12/requirements/": { body: blockedReq },
  });
  await page.goto("/trip/tok123");
  await expect(page.getByTestId("trip-stage-now")).toContainText("Payment");
  const stages = page.getByTestId("trip-stages").getByRole("listitem");
  await expect(stages.nth(0)).toContainText("done"); // Requested
  await expect(stages.nth(1)).toContainText("not yet"); // Accepted: no owner has said yes
  await expect(stages.nth(2)).toContainText("now"); // Payment
});

test("an instant-book trip has no Requested or Accepted steps: no owner had to accept", async ({
  page,
}) => {
  await mockApi(page, {
    "GET /api/guest/trip/": {
      body: trip(booking({ status: "awaiting_payment", instant_book: true })),
    },
    "GET /api/bookings/12/requirements/": { body: blockedReq },
  });
  await page.goto("/trip/tok123");
  const stages = page.getByTestId("trip-stages").getByRole("listitem");
  await expect(stages).toHaveCount(5);
  await expect(page.getByTestId("trip-stages")).not.toContainText("Requested");
  await expect(page.getByTestId("trip-stages")).not.toContainText("Accepted");
  await expect(stages.nth(0)).toContainText("Payment");
  await expect(stages.nth(0)).toContainText("now");
});

test("a canceled trip says who canceled and the refund in plain words", async ({ page }) => {
  await mockApi(page, {
    "GET /api/guest/trip/": {
      body: trip(
        booking({
          status: "cancelled",
          instant_book: true,
          cancelled_by: "renter",
          viewer_role: "renter",
          confirmed_at: new Date().toISOString(),
          refund_amount: "450.00",
        }),
      ),
    },
    "GET /api/bookings/12/requirements/": { body: req },
  });
  await page.goto("/trip/tok123");
  await expect(
    page.getByText(
      "You canceled this trip. Refund: $450 to your original payment method. It may take a few business days to appear on your statement.",
    ),
  ).toBeVisible();
  await expect(page.getByText(/Canceled by/)).toHaveCount(0);
  // Payment was done before the cancel; the instant trip still has no Requested step.
  await expect(page.getByTestId("trip-stages")).not.toContainText("Requested");
});

test("after canceling, the price card no longer lists a deposit as held", async ({ page }) => {
  await mockApi(page, {
    "GET /api/guest/trip/": {
      body: trip(
        booking({
          status: "cancelled",
          cancelled_by: "renter",
          deposit_amount: "500.00",
          refund_amount: "0.00",
        }),
      ),
    },
    "GET /api/bookings/12/requirements/": { body: req },
  });
  await page.goto("/trip/tok123");
  await expect(page.getByText("No deposit is held.")).toBeVisible();
  await expect(page.getByText("Deposit, held not charged")).toHaveCount(0);
});

test("cancel preview with nothing charged says it once", async ({ page }) => {
  await mockApi(page, {
    "GET /api/guest/trip/": {
      body: trip(booking({ status: "held", instant_book: false, deposit_amount: "500.00" })),
    },
    "GET /api/bookings/12/requirements/": { body: req },
    "GET /api/bookings/12/cancel_preview/": {
      body: {
        refund_percent: "0",
        refund_amount: "0.00",
        paid_amount: "0.00",
        currency: "USD",
        rule: "Nothing has been charged yet: no refund needed.",
      },
    },
  });
  await page.goto("/trip/tok123");
  await page.getByRole("button", { name: "See refund before canceling" }).click();
  const note = page.getByText(/nothing has been charged/i);
  await expect(note).toHaveCount(1);
});

test("taken dates show the free dates and other cars before the three choices, in plain dates", async ({
  page,
}) => {
  await mockApi(page, {
    "GET /api/checkout/": {
      body: checkoutInfo({
        available: false,
        problems: ["This car is already booked for some of these dates and times."],
        nearest: [
          {
            start_date: "2027-01-16",
            start_time: "09:00",
            end_date: "2027-01-17",
            end_time: "09:00",
            text: "2027-01-16 to 2027-01-17",
            when: "before",
          },
        ],
        alternatives: [],
      }),
    },
  });
  await page.goto("/checkout?vehicle=5&start_date=2027-01-18&end_date=2027-01-19");
  await expect(page.getByTestId("unavailable")).toBeVisible();
  await expect(page.getByRole("button", { name: "Continue as guest" })).toHaveCount(0);
  const w = page.getByTestId("nearest-window");
  await expect(w).toContainText("Jan 16 to Jan 17, 2027");
  await expect(w).not.toContainText("2027-01-16");
});

test("Back from the checkout to the car page keeps the dates and times that were chosen", async ({
  page,
}) => {
  await allowQaApi(page);
  const list = await (await page.request.get(`${API_URL}/api/vehicles/?limit=1`)).json();
  const id = (Array.isArray(list) ? list : list.results)[0].id;
  const day = (n: number): string => {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return d.toISOString().slice(0, 10);
  };
  await page.goto(`/vehicles/${id}`, { waitUntil: "networkidle" });
  await pickDates(page, /Pickup date/, day(61), day(63));
  const pickup = page.locator("select").first();
  const options = await pickup
    .locator("option")
    .evaluateAll((o) => o.map((x) => (x as HTMLOptionElement).value));
  await pickup.selectOption(options[2]);
  await page
    .getByRole("button", { name: /Request to book|Book now|Book/ })
    .last()
    .click();
  await expect(page).toHaveURL(/\/checkout\?/);
  await page.goBack();
  await expect(page).toHaveURL(new RegExp(`/vehicles/${id}`));
  await expect(page.getByRole("button", { name: /Pickup date/ })).toContainText(/\d/);
  await expect(page.locator("select").first()).toHaveValue(options[2]);
});
