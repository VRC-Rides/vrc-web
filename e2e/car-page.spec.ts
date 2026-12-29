import { expect, test, type Page, type Route } from "@playwright/test";

import { isoDay } from "./fixtures";
import { expectReachable, settle, sweep } from "./sweep";

/**
 * The car page: wording about charging, distances, what happens when the chosen dates are taken, and the
 * total with the button staying in view on a computer. The page itself comes from the real API; the
 * calendar and the free-dates answer are made up so a clash is certain.
 */
test.beforeEach(({}, info) => {
  test.skip(info.project.name !== "desktop", "the window is resized in the tests");
});

const INSTANT = 11;
const REQUEST = 17;
const A = isoDay(30);
const B = isoDay(33);

function cors(route: Route): Record<string, string> {
  const h = route.request().headers();
  return {
    "access-control-allow-origin": h.origin ?? "*",
    "access-control-allow-credentials": "true",
    "access-control-allow-headers": h["access-control-request-headers"] ?? "*",
  };
}

async function mockTaken(
  page: Page,
  opts: { alternatives?: unknown[]; nearest?: unknown[] } = {},
): Promise<void> {
  await page.route("**/api/vehicles/*/availability/**", (route) =>
    route.fulfill({
      headers: cors(route),
      json: {
        timezone: "America/Los_Angeles",
        pickup_hours: { start: "09:00", end: "18:00" },
        turnaround_hours: 0,
        busy: [{ start: `${isoDay(29)}T00:00:00-08:00`, end: `${isoDay(32)}T23:00:00-08:00` }],
        days: Object.fromEntries([29, 30, 31, 32].map((n) => [isoDay(n), "taken"])),
      },
    }),
  );
  await page.route("**/api/checkout/**", (route) =>
    route.fulfill({
      headers: cors(route),
      json: {
        available: false,
        problems: ["This car is not available on these dates."],
        nearest: opts.nearest ?? [
          {
            start_date: isoDay(34),
            end_date: isoDay(37),
            start_time: "10:00",
            end_time: "10:00",
            text: "later",
            when: "after",
          },
        ],
        alternatives: opts.alternatives ?? [],
      },
    }),
  );
}

const alt = (text: string): unknown => ({
  id: 13,
  name: "1965 Chevrolet Impala",
  neighborhood: "",
  city: "Milwaukee",
  images: [],
  daily_rate: "150.00",
  currency: "USD",
  total: "480.00",
  distance_text: text,
});

async function openCar(page: Page, id: number, dates = true): Promise<void> {
  const q = dates ? `?start_date=${A}&end_date=${B}&start_time=10:00&end_time=10:00` : "";
  await page.goto(`/vehicles/${id}${q}`, { waitUntil: "networkidle" });
}

test("instant and request cars each say how the card is charged", async ({ page }) => {
  await openCar(page, INSTANT, false);
  const box = page.locator("#book");
  await expect(box).toContainText("Instant booking: no owner approval");
  await expect(box).toContainText("charged when you book, or once your driver");
  await expect(box).not.toContainText("only when your booking is approved");
  await openCar(page, REQUEST, false);
  await expect(page.locator("#book")).toContainText(
    "We hold the total on your card when you book. You are charged only when the owner approves.",
  );
  await expect(page.locator("#book")).not.toContainText("Instant booking");
});

test("taken dates: nearest free dates, other cars, one tap applies a window", async ({ page }) => {
  await mockTaken(page, { alternatives: [alt("81 miles from this car")] });
  await openCar(page, INSTANT);
  const help = page.getByTestId("taken-help");
  await expect(help).toBeVisible();
  await expect(help.getByTestId("nearest-window")).toHaveCount(1);
  const car = help.getByTestId("alternative-car");
  await expect(car).toContainText("81 miles from this car");
  const href = (await car.getAttribute("href"))!;
  expect(href).toContain(`/vehicles/13?`);
  expect(href).toContain(`start_date=${A}`);
  expect(href).toContain(`end_date=${B}`);
  expect(href).toContain("start_time=10%3A00");
  // One tap: the dates in the widget and in the address change, the clash goes away.
  await page.unroute("**/api/vehicles/*/availability/**");
  await help.getByTestId("nearest-window").click();
  await expect(page).toHaveURL(new RegExp(`start_date=${isoDay(34)}`));
  await expect(page).toHaveURL(new RegExp(`end_date=${isoDay(37)}`));
  await expect(page.getByTestId("taken-help")).toHaveCount(0);
});

test("taken dates: the free dates are on the first screen of a laptop, right under the dates", async ({
  page,
}) => {
  await mockTaken(page, { alternatives: [alt("81 miles from this car")] });
  for (const [width, height] of [
    [1280, 720],
    [1366, 768],
    [1536, 864],
  ]) {
    await page.setViewportSize({ width, height });
    await openCar(page, INSTANT);
    const first = page.getByTestId("taken-help").getByTestId("nearest-window").first();
    await expect(first).toBeVisible();
    const box = (await first.boundingBox())!;
    expect(
      box.y + box.height,
      `${width}x${height}: nearest free dates below the screen`,
    ).toBeLessThanOrEqual(height);
    // Nothing covers it: the book bar does not float over the choices.
    const bar = (await page.getByTestId("book-bar").boundingBox())!;
    expect(
      bar.y >= box.y + box.height || bar.y + bar.height <= box.y,
      `${width}x${height}: book bar covers the nearest free dates`,
    ).toBe(true);
    // Empty time boxes ("No time free") are not shown while the dates are taken.
    await expect(page.getByText("No time free")).toHaveCount(0);
  }
});

test("taken dates: says plainly when no other car is free", async ({ page }) => {
  await mockTaken(page, { alternatives: [] });
  await openCar(page, INSTANT);
  await expect(page.getByTestId("no-alternatives")).toContainText("No other cars are free");
});

test("distance: 'from you' only with a place the visitor gave", async ({ page }) => {
  await mockTaken(page, { alternatives: [alt("5 miles from you")] });
  await openCar(page, INSTANT);
  await expect(page.getByTestId("alternative-car")).toBeVisible();
  await expect(page.getByTestId("alternative-car")).not.toContainText("from you");
  await expect(page.locator("body")).not.toContainText("from you");
  // With a remembered place, the line is allowed again.
  await page.addInitScript(() =>
    localStorage.setItem("vrc.place", JSON.stringify({ lat: 43.6, lng: -116.2 })),
  );
  await openCar(page, INSTANT);
  await expect(page.getByTestId("alternative-car")).toContainText("5 miles from you");
});

test("distance: more cars on the car page show the real distance from the visitor's place", async ({
  page,
}) => {
  await openCar(page, INSTANT, false);
  await expect(page.locator("body")).not.toContainText("from you");
  await page.addInitScript(() =>
    localStorage.setItem("vrc.place", JSON.stringify({ lat: 43.6, lng: -116.2 })),
  );
  await openCar(page, INSTANT, false);
  await expect(page.getByTestId("card-distance").first()).toContainText(/\d[\d,]* miles? from you/);
});

test("computer: the total and the button are in view at every laptop window size", async ({
  page,
}) => {
  test.setTimeout(240_000);
  await page.goto(
    `/vehicles/${INSTANT}?start_date=${isoDay(60)}&end_date=${isoDay(63)}&start_time=10:00&end_time=10:00`,
    { waitUntil: "networkidle" },
  );
  await expect(page.getByTestId("widget-total")).toBeVisible();
  await sweep(
    page,
    async () => {
      await settle(page);
      await expectReachable(page, '[data-testid="book-bar"] button', "Book this car");
      await expectReachable(page, '[data-testid="widget-total"]', "total");
    },
    { widths: [1024, 1180, 1280, 1440, 1600, 1920], heights: [650, 700, 768, 800, 900, 1000] },
  );
});
