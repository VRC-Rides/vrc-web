import { expect, test, type Page } from "@playwright/test";

import { API_URL } from "./fixtures";
import { booking, mockApi } from "./mock-api";
import { addDaysIso, freeEndSlots, freeStartSlots, hourSlots, stretchFree } from "../src/lib/times";

/**
 * Pickup and return times, taken days and hours, the day rule, the remembered place and the pickup
 * address on trips. Car pages come from the real test API; availability is answered by the test.
 */
test.beforeEach(({}, info) => {
  test.skip(info.project.name !== "desktop", "one size is enough; layout is swept elsewhere");
});

const API = API_URL;

async function firstCarId(page: Page): Promise<number> {
  const res = await page.request.get(`${API}/api/vehicles/?limit=1`);
  const data = await res.json();
  return (Array.isArray(data) ? data : data.results)[0].id;
}

const today = (): string => addDaysIso(new Date().toISOString().slice(0, 10), 0);

test("time lists: taken hours are left out, a trip cannot run over a busy stretch", () => {
  const slots = hourSlots({ start: "09:00", end: "18:00" });
  expect(slots[0]).toBe("09:00");
  expect(slots.at(-1)).toBe("18:00");
  expect(slots).toContain("14:15");
  const busy = [{ start: "2027-06-03T08:00:00-05:00", end: "2027-06-03T12:00:00-05:00" }];
  const start = freeStartSlots(slots, "2027-06-03", busy);
  expect(start).not.toContain("09:00");
  expect(start).not.toContain("11:45");
  expect(start[0]).toBe("12:00");
  // Returning on the 2nd at 10:00 is fine; on the 4th it would cover the busy morning of the 3rd.
  expect(stretchFree(busy, "2027-06-01", "10:00", "2027-06-02", "10:00")).toBe(true);
  expect(stretchFree(busy, "2027-06-02", "10:00", "2027-06-03", "09:00")).toBe(false);
  expect(freeEndSlots(slots, "2027-06-02", "10:00", "2027-06-03", busy)).toEqual([]);
  // Each started 24 hours is one day: the rule is on the page (see the next test).
});

test("car page: day rule beside the price, times in the owner's hours, taken hours and days cannot be picked", async ({
  page,
}) => {
  const id = await firstCarId(page);
  const d1 = addDaysIso(today(), 20);
  const d2 = addDaysIso(today(), 22);
  const taken = addDaysIso(today(), 24);
  await page.route(`**/api/vehicles/${id}/availability/**`, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      headers: {
        "access-control-allow-origin": route.request().headers().origin ?? "http://localhost:3000",
        "access-control-allow-credentials": "true",
      },
      body: JSON.stringify({
        timezone: "America/Boise",
        pickup_hours: { start: "09:00", end: "18:00" },
        turnaround_hours: 2,
        busy: [
          { start: `${d1}T08:00:00-06:00`, end: `${d1}T12:00:00-06:00` },
          { start: `${taken}T00:00:00-06:00`, end: `${taken}T23:59:00-06:00` },
        ],
        days: { [d1]: "partial", [taken]: "taken" },
      }),
    }),
  );
  await page.goto(`/vehicles/${id}?start_date=${d1}&end_date=${d2}`, { waitUntil: "networkidle" });
  await expect(page.getByTestId("day-rule")).toHaveText("Each started 24 hours counts as one day.");
  const pick = page.locator("#book-start-time");
  await expect(pick).toBeVisible();
  await expect
    .poll(async () => (await pick.locator("option").allTextContents())[0])
    .toBe("12:00 PM");
  const opts = await pick.locator("option").allTextContents();
  expect(opts, "taken morning hours are not offered").not.toContain("9:00 AM");
  expect(opts).not.toContain("11:45 AM");
  expect(opts[0]).toBe("12:00 PM");
  expect(opts.at(-1)).toBe("6:00 PM");
  const back = await page.locator("#book-end-time").locator("option").allTextContents();
  expect(back[0]).toBe("9:00 AM");
  await expect(page.getByTestId("hours-note")).toContainText("9:00 AM and 6:00 PM");
  // A taken day cannot be picked in the calendar.
  await page.getByRole("button", { name: /Pickup date/ }).click();
  const day = page.getByRole("button", { name: new RegExp(`, booked$`) }).first();
  await expect(day).toBeDisabled();
});

test("car page: only the area as a circle, with the line about the exact address", async ({
  page,
}) => {
  const id = await firstCarId(page);
  await page.goto(`/vehicles/${id}`, { waitUntil: "networkidle" });
  await expect(page.getByTestId("car-where")).toContainText(/\w/);
  await expect(page.getByTestId("address-note")).toHaveText(
    "Exact address after your booking is confirmed.",
  );
  await expect(page.getByTestId("public-address")).toHaveCount(0);
  const html = await page.content();
  expect(html).not.toContain("address_line");
});

test("place: use a typed place, it is remembered as typed, distances are asked for with from_near", async ({
  page,
}) => {
  const urls: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/api/vehicles/")) urls.push(r.url());
  });
  await page.goto("/vehicles", { waitUntil: "networkidle" });
  await page.getByPlaceholder("Address, ZIP or postal code").fill("83702");
  await page.getByRole("button", { name: "Show distances" }).click();
  await expect(page).toHaveURL(/from_near=83702/);
  await expect(page).toHaveURL(/sort=nearest/);
  await expect(page.getByTestId("place-current")).toContainText("Distances from 83702");
  expect(await page.evaluate(() => localStorage.getItem("vrc.place"))).toBe('{"near":"83702"}');
  // Remembered: a fresh visit to the list uses it.
  await page.goto("/vehicles", { waitUntil: "networkidle" });
  await expect(page).toHaveURL(/from_near=83702/);
  await page.getByRole("button", { name: "Clear" }).click();
  await expect(page).not.toHaveURL(/from_near/);
  expect(await page.evaluate(() => localStorage.getItem("vrc.place"))).toBeNull();
  void urls;
});

test("place: my location is kept rounded to two decimals", async ({ page, context }) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: 43.61234567, longitude: -116.20198765 });
  await page.goto("/vehicles", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Use my location" }).click();
  await expect(page).toHaveURL(/lat=43.61/);
  await expect(page).toHaveURL(/lng=-116.20/);
  expect(await page.evaluate(() => localStorage.getItem("vrc.place"))).toBe(
    '{"lat":43.61,"lng":-116.2}',
  );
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

test("guest trip: pickup address, map link, notes and owner contact only when the server sends them", async ({
  page,
}) => {
  let current: Record<string, unknown> = booking({ status: "confirmed", approved_by: "owner" });
  await mockApi(page, {
    "GET /api/guest/trip/": () => ({ body: trip(current) }),
    "GET /api/bookings/12/requirements/": { body: req },
    "GET /api/bookings/12/checks/": { body: [] },
  });
  await page.goto("/trip/tok123");
  await expect(page.getByText("The owner approved")).toBeVisible();
  await expect(page.getByTestId("pickup-address")).toHaveCount(0); // no pickup sent: no address line
  current = booking({
    status: "confirmed",
    approved_by: "owner",
    deposit_text: "We hold the $500 deposit on your card 24 hours before pickup.",
    pickup: {
      address: "123 Main St, Boise, ID",
      map_url: "https://maps.example/?q=123",
      notes: "Gate code 1234",
      owner_name: "Olive Owner",
      owner_phone: "208 555 0100",
    },
  });
  await page.reload();
  await expect(page.getByTestId("pickup-address")).toHaveText("123 Main St, Boise, ID");
  await expect(page.getByRole("link", { name: "Open in maps" })).toHaveAttribute(
    "href",
    "https://maps.example/?q=123",
  );
  await expect(page.getByTestId("pickup-notes")).toHaveText("Gate code 1234");
  await expect(page.getByTestId("pickup-owner")).toContainText("Olive Owner");
  await expect(page.getByTestId("deposit-text")).toContainText("$500 deposit");
  // An instant-book car: nobody "approved" it.
  current = booking({ status: "confirmed", approved_by: "instant" });
  await page.reload();
  await expect(page.getByText("The owner approved")).toHaveCount(0);
  await expect(page.getByText("You are booked.")).toBeVisible();
  // After cancelling: no deposit, never an address.
  current = booking({ status: "cancelled", cancelled_by: "renter", pickup: null });
  await page.reload();
  await expect(page.getByText("No deposit is held.")).toBeVisible();
  await expect(page.getByTestId("pickup-address")).toHaveCount(0);
});

test("trip stages say Payment before the card is held, never Paid", async ({ page }) => {
  await mockApi(page, {
    "GET /api/guest/trip/": { body: trip(booking({ status: "awaiting_payment" })) },
    "GET /api/bookings/12/requirements/": { body: req },
    "POST /api/payments/": {
      body: { id: 3, status: "pending", provider_data: { test_mode: true } },
    },
  });
  await page.goto("/trip/tok123");
  await expect(page.getByTestId("trip-stage-now")).toContainText("Payment");
  await expect(page.getByTestId("trip-stage-now")).not.toContainText("Paid");
});

test("car page: when the server answers with an error, the page never says there is no connection", async ({
  page,
}) => {
  const id = await firstCarId(page);
  for (const status of [404, 500]) {
    await page.route(`**/api/vehicles/${id}/availability/**`, (route) =>
      route.fulfill({
        status,
        contentType: "application/json",
        headers: {
          "access-control-allow-origin":
            route.request().headers().origin ?? "http://localhost:3000",
          "access-control-allow-credentials": "true",
        },
        body: JSON.stringify({ detail: "Not found." }),
      }),
    );
    await page.goto(`/vehicles/${id}`, { waitUntil: "networkidle" });
    await expect(page.locator("#book")).toBeVisible();
    await expect(page.getByText("No connection")).toHaveCount(0);
    await page.unroute(`**/api/vehicles/${id}/availability/**`);
  }
});
