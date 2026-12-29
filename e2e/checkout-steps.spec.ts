import { expect, test, type Page } from "@playwright/test";

import { booking, checkoutInfo, mockApi, type Table } from "./mock-api";
import { expectOnePage, expectReachable, expectStepFits, sweep } from "./sweep";

/**
 * Guest checkout in short steps, against a pretend API: every step fits the space there is, Back goes
 * one step at a time, a refresh keeps the dates and the step, and nothing about the driver's license is
 * ever kept in the address or in the browser.
 */
test.beforeEach(({}, info) => {
  test.skip(info.project.name !== "desktop", "the window is resized in the tests");
});

const BASE = "/checkout?vehicle=5&start_date=2026-03-08&end_date=2026-03-11";
const GUEST = `${BASE}&start_time=10:00&end_time=10:00&guest=1`;
const NEEDS_ALL = { license: true, insurance: true, phone: true, name: true };

function table(over: Table = {}, needs = NEEDS_ALL): Table {
  return {
    "GET /api/checkout/": { body: checkoutInfo({ needs }) },
    "POST /api/guest/bookings/": {
      status: 201,
      body: {
        booking: booking(),
        trip_token: "tok123",
        trip_link: "/trip/tok123",
        payment_window_minutes: 20,
      },
    },
    "GET /api/guest/trip/": {
      body: {
        booking: booking(),
        payment: null,
        license_status: "approved",
        insurance_status: "verified",
        conversation_id: null,
        can_cancel: true,
        can_add_password: true,
      },
    },
    "GET /api/bookings/12/requirements/": {
      body: {
        licence_required: true,
        licence_status: "approved",
        insurance_required: true,
        insurance_ok: true,
        insurance_status: "verified",
        blockers: [],
      },
    },
    "POST /api/payments/": {
      body: { id: 3, status: "pending", provider_data: { test_mode: true } },
    },
    ...over,
  };
}

const png = {
  name: "license.png",
  mimeType: "image/png",
  buffer: Buffer.from("89504e470d0a1a0a", "hex"),
};

async function stepId(page: Page): Promise<string> {
  return (await page.getByTestId("checkout-form").getAttribute("data-step")) ?? "";
}
async function next(page: Page, label = "Continue"): Promise<void> {
  const before = await stepId(page);
  await page.getByRole("button", { name: label, exact: true }).click();
  await expect(page.getByTestId("checkout-form")).not.toHaveAttribute("data-step", before);
}

/** Answers whatever questions are on screen, then goes on. Returns the labels it answered. */
async function answerHere(page: Page): Promise<string[]> {
  const done: string[] = [];
  await page.getByTestId("wizard-content").waitFor();
  await expect(page.locator("[data-part][data-on]").first()).toBeVisible();
  const text: Record<string, string> = {
    "First name": "Sam",
    "Last name": "Guest",
    Email: "sam@example.com",
    "Mobile phone": "2085550100",
    "Driver's license number": "D1234567",
    "Issuing state or province": "ID",
    "Expiry date": "2031-05-01",
    "Date of birth": "1990-02-03",
    Insurer: "Acme Mutual",
    "Policy number": "POL-998877",
    "Message to the owner (optional)": "See you Saturday",
  };
  for (const [label, value] of Object.entries(text)) {
    const f = page.getByLabel(label, { exact: true });
    if ((await f.count()) && (await f.isVisible())) {
      await f.fill(value);
      done.push(label);
    }
  }
  for (const label of [
    "Front of driver's license",
    "Back of driver's license",
    "Insurance card or policy document",
  ]) {
    const f = page.getByLabel(label);
    if ((await f.count()) && (await f.isVisible())) {
      await f.setInputFiles(png);
      done.push(label);
    }
  }
  const terms = page.getByRole("checkbox");
  if ((await terms.count()) && (await terms.isVisible())) {
    await terms.check();
    done.push("Terms");
  }
  return done;
}

test("every step fits at every window size, with the car, dates and total on each", async ({
  page,
}) => {
  test.setTimeout(420_000);
  await mockApi(page, table());
  for (const step of ["details", "license", "insurance", "message"]) {
    await page.goto(`${GUEST}&step=${step}`, { waitUntil: "load" });
    await page.getByTestId("wizard-content").waitFor();
    await sweep(
      page,
      async ({ width, height }) => {
        const what = `${step} ${width}x${height}`;
        await expectOnePage(page, what);
        await expectReachable(
          page,
          'form[data-testid="checkout-form"] button[type="submit"]',
          what,
        );
        await expectStepFits(page, what);
        const sum = page.getByTestId("checkout-summary");
        await expect(sum, `${what}: summary`).toBeVisible();
        await expect(sum).toContainText("1965 Ford Mustang");
        await expect(sum).toContainText("$690");
        // The dates with their times, never a placeholder; and only one header on the page.
        await expect(sum, `${what}: dates`).toContainText("Mar 8, 2026, 10:00 AM");
        await expect(sum).toContainText("Mar 11, 2026, 10:00 AM");
        expect(
          await page.locator('header, [role="banner"]').count(),
          `${what}: more than one header`,
        ).toBe(1);
        // The step's button is inside the window, without scrolling.
        const box = await page
          .locator('form[data-testid="checkout-form"] button[type="submit"]')
          .boundingBox();
        expect(box, `${what}: button`).not.toBeNull();
        expect(box!.y + box!.height, `${what}: button below the window`).toBeLessThanOrEqual(
          height,
        );
      },
      {
        widths: [320, 400, 520, 700, 900, 1200, 1600, 2560],
        heights: [480, 560, 640, 760, 900, 1100, 1440],
      },
    );
  }
});

test("steps in order, with progress; Back goes one step at a time and keeps what was typed", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await mockApi(page, table());
  // The car page, then the three choices, then the steps.
  await page.goto("/login", { waitUntil: "load" });
  await page.goto(BASE + "&start_time=10:00&end_time=10:00", { waitUntil: "load" });
  await expect(page.getByRole("heading", { name: "How do you want to continue?" })).toBeVisible();
  await page.getByRole("button", { name: "Continue as guest" }).click();

  const order = [
    ["details", "Step 1 of 5: Your details"],
    ["license", "Step 2 of 5: Driver's license"],
    ["insurance", "Step 3 of 5: Insurance"],
    ["message", "Step 4 of 5: Message and terms"],
  ];
  for (let i = 0; i < order.length; i++) {
    await expect(page.getByTestId("checkout-form")).toHaveAttribute("data-step", order[i][0]);
    await expect(page.getByTestId("wizard-progress")).toContainText(order[i][1]);
    await expect(page.getByTestId("checkout-summary")).toContainText("1965 Ford Mustang");
    await answerHere(page);
    if (i < order.length - 1) await next(page);
  }
  // Back, in the browser: message -> insurance -> license -> details -> chooser.
  for (const [id] of [...order].reverse().slice(1)) {
    await page.goBack();
    await expect(page.getByTestId("checkout-form")).toHaveAttribute("data-step", id);
  }
  await expect(page.getByLabel("First name")).toHaveValue("Sam");
  await page.goBack();
  await expect(page.getByRole("heading", { name: "How do you want to continue?" })).toBeVisible();
  // Dates and times are still in the address.
  const q = new URL(page.url()).searchParams;
  expect([q.get("start_date"), q.get("start_time"), q.get("end_time")]).toEqual([
    "2026-03-08",
    "10:00",
    "10:00",
  ]);
  // Forward again: the details are still filled in.
  await page.goForward();
  await expect(page.getByLabel("First name")).toHaveValue("Sam");
  await expect(page.getByLabel("Email")).toHaveValue("sam@example.com");
  // The button on the page goes back one step too.
  await next(page);
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await expect(page.getByTestId("checkout-form")).toHaveAttribute("data-step", "details");
});

test("refresh keeps the dates and the step; the license is in neither the address nor the browser", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await mockApi(page, table());
  await page.goto(`${GUEST}&step=details`, { waitUntil: "load" });
  await answerHere(page);
  await next(page);
  await answerHere(page); // license: number, state, dates, both photos
  await expect(page.getByLabel("Driver's license number")).toHaveValue("D1234567");
  const dump = async (): Promise<string> =>
    page.evaluate(() =>
      JSON.stringify({
        url: location.href,
        local: { ...localStorage },
        session: { ...sessionStorage },
      }),
    );
  for (const secret of ["D1234567", "2031-05-01", "1990-02-03", "license.png"]) {
    expect(await dump(), `${secret} must not be kept`).not.toContain(secret);
  }
  // Name, email and phone may be kept in this tab.
  expect(await dump()).toContain("sam@example.com");
  await page.reload({ waitUntil: "load" });
  await expect(page.getByTestId("checkout-form")).toHaveAttribute("data-step", "license");
  const kept = new URL(page.url()).searchParams;
  expect([kept.get("start_date"), kept.get("start_time")]).toEqual(["2026-03-08", "10:00"]);
  await expect(page.getByTestId("checkout-summary")).toContainText("1965 Ford Mustang");
  await expect(page.getByLabel("Driver's license number")).toHaveValue(""); // never remembered
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await expect(page.getByLabel("First name")).toHaveValue("Sam");
});

test("the last step books, sends the times, and lands on the card page; Back does not book twice", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  const calls = await mockApi(page, table());
  await page.goto(`${GUEST}&step=details`, { waitUntil: "load" });
  for (let i = 0; i < 3; i++) {
    await answerHere(page);
    await next(page);
  }
  await answerHere(page);
  await page.getByRole("button", { name: "Continue to card" }).click();
  await expect(page).toHaveURL(/\/trip\/tok123$/, { timeout: 30_000 });
  await expect(page.getByTestId("card-step-label")).toHaveText("Step 5 of 5: Card");
  const post = calls.log.filter((c) => c.key === "POST /api/guest/bookings/");
  expect(post).toHaveLength(1);
  expect(post[0].body).toContain("10:00");
  await page.goBack();
  await expect(page.getByTestId("checkout-form")).toBeVisible();
  await page.getByRole("button", { name: "Continue to card" }).click();
  await expect(page).toHaveURL(/\/trip\/tok123$/, { timeout: 30_000 });
  expect(calls.log.filter((c) => c.key === "POST /api/guest/bookings/")).toHaveLength(1);
});

test("Terms must be ticked before the last button works", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await mockApi(page, table({}, { license: false, insurance: false, phone: true, name: true }));
  await page.goto(`${GUEST}&step=message`, { waitUntil: "load" });
  await expect(page.getByLabel("Message to the owner (optional)")).toBeVisible();
  await expect(page.getByRole("button", { name: "Continue to card" })).toBeDisabled();
  await page.getByRole("checkbox").check();
  await expect(page.getByRole("button", { name: "Continue to card" })).toBeEnabled();
});

test("a small window shares the license over more steps, with every question kept", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 460 });
  await mockApi(page, table());
  await page.goto(`${GUEST}&step=license`, { waitUntil: "load" });
  await expect(page.getByTestId("wizard-progress")).toContainText("Driver's license (1 of");
  const seen = new Set<string>();
  for (let i = 0; i < 12; i++) {
    for (const l of await answerHere(page)) seen.add(l);
    const progress = await page.getByTestId("wizard-progress").innerText();
    if (!progress.includes("Driver's license")) break;
    await next(page);
  }
  for (const l of [
    "Driver's license number",
    "Issuing state or province",
    "Expiry date",
    "Date of birth",
    "Front of driver's license",
    "Back of driver's license",
  ])
    expect(seen.has(l), `${l} was asked`).toBe(true);
});

test("the taken dates page offers the nearest free dates and other cars, and keeps the times", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await mockApi(page, {
    "GET /api/checkout/": ({ url }) => {
      const free = url.searchParams.get("start_date") === "2026-03-15";
      return {
        body: checkoutInfo(
          free
            ? {}
            : {
                available: false,
                problems: ["This car is already booked for part of that time."],
                nearest: [
                  {
                    start_date: "2026-03-01",
                    start_time: "10:00",
                    end_date: "2026-03-04",
                    end_time: "10:00",
                    text: "Mar 1 to Mar 4",
                    when: "before",
                  },
                  {
                    start_date: "2026-03-15",
                    start_time: "10:00",
                    end_date: "2026-03-18",
                    end_time: "10:00",
                    text: "Mar 15 to Mar 18",
                    when: "after",
                  },
                ],
                alternatives: [
                  {
                    id: 9,
                    name: "1972 Chevrolet C10",
                    city: "Nampa",
                    neighborhood: "Old Town",
                    distance_text: "5 miles from this car",
                    daily_rate: "150.00",
                    currency: "USD",
                    total: "540.00",
                    images: [],
                  },
                ],
              },
        ),
      };
    },
  });
  await page.goto(`${GUEST}&step=details`, { waitUntil: "load" });
  await expect(page.getByTestId("unavailable")).toContainText("already booked");
  await expect(page.getByTestId("nearest-window")).toHaveCount(2);
  const car = page.getByTestId("alternative-car");
  await expect(car).toContainText("1972 Chevrolet C10");
  await expect(car).toContainText("5 miles from this car");
  await expect(car).toContainText("$150 a day");
  const href = (await car.getAttribute("href"))!;
  const alt = new URL(href, "http://x");
  expect(alt.pathname).toBe("/vehicles/9");
  expect([
    alt.searchParams.get("start_date"),
    alt.searchParams.get("start_time"),
    alt.searchParams.get("end_time"),
  ]).toEqual(["2026-03-08", "10:00", "10:00"]);
  // One click on a free window loads the checkout for it.
  await page.getByTestId("nearest-window").nth(1).click();
  await expect(page).toHaveURL(/start_date=2026-03-15/);
  await expect(page.getByTestId("checkout-form")).toBeVisible();
});
