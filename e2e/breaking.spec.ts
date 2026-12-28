import { expect, test, type APIRequestContext } from "@playwright/test";

import {
  apiAs,
  bookFromCarPage,
  continueToCard,
  holdWithTestCard,
  bookingIdFrom,
  emailFor,
  freshDates,
  isoDay,
  loginPatient,
  mockStripe,
  noSideScroll,
  open,
  personPage,
  photoFile,
  pickDates,
  makeCarFor,
  makeListingFor,
  retireMade,
  testHelper,
} from "./fixtures";

/**
 * Trying to break it, at computer and phone size. PAYMENT IS SIMULATED (fake Stripe on the API and a
 * stand-in Stripe.js in the browser); nothing real is charged.
 */
test.setTimeout(180_000);
test.afterEach(async ({ request }) => retireMade(request));

const RENTER = "renter@example.com";
const OWNER = "owner@example.com";
const OWNER_CA = "owner.ca@example.com";

interface Made {
  id: number;
  name: string;
}
const makeCar = (request: APIRequestContext, over: Record<string, unknown> = {}): Promise<Made> =>
  makeCarFor(request, over);

interface Row {
  id: number;
  status: string;
  vehicle: number;
}
async function myBookings(page: import("@playwright/test").Page, car: number): Promise<Row[]> {
  const res = await apiAs<{ results?: Row[] } | Row[]>(page, "GET", "/api/bookings/?as=renter");
  const all = Array.isArray(res.data) ? res.data : (res.data.results ?? []);
  return all.filter((b) => b.vehicle === car);
}

test("double clicks on Book, Continue to card and Pay now make one booking and one payment", async ({
  page,
  request,
}) => {
  const car = await makeCar(request, { instant: true });
  await mockStripe(page);
  await loginPatient(page, RENTER);
  const dates = freshDates(page);
  await open(page, `/vehicles/${car.id}`);
  await expect(async () => {
    await pickDates(page, /Pickup date/, dates.start, dates.end);
    await expect(page.locator("#book").getByText(/Total/).first()).toBeVisible({ timeout: 4_000 });
  }).toPass({ timeout: 30_000 });
  await page.locator("#book").getByRole("button", { name: "Book this car" }).dblclick();
  await expect(page).toHaveURL(/\/checkout\?/);
  await expect(page.getByRole("button", { name: "Continue to card" })).toBeVisible();
  const phone = page.getByLabel("Mobile phone");
  if (await phone.count()) await phone.fill("2085550123");
  await page.getByRole("button", { name: "Continue to card" }).dblclick();
  // Creating the booking and opening the card step took over 5 s once under the full suite's load.
  await expect(page).toHaveURL(/\/booking\/payment\?bookingId=\d+/, { timeout: 30_000 });
  const id = bookingIdFrom(page.url());
  expect(await myBookings(page, car.id)).toHaveLength(1);

  await expect(page.getByTestId("fake-card")).toBeVisible();
  await page.getByRole("button", { name: "Pay now" }).dblclick();
  await expect(page.getByText("Confirmed").first()).toBeVisible({ timeout: 30_000 });
  const payments = await apiAs<{ results?: unknown[] } | unknown[]>(
    page,
    "GET",
    `/api/payments/?booking=${id}`,
  );
  const list = Array.isArray(payments.data) ? payments.data : (payments.data.results ?? []);
  expect(list).toHaveLength(1);
  expect(await myBookings(page, car.id)).toHaveLength(1);
});

test("double click on Accept accepts once and sends one email", async ({
  page,
  browser,
  request,
}) => {
  const car = await makeCar(request, { instant: false });
  await mockStripe(page);
  await loginPatient(page, RENTER);
  await bookFromCarPage(page, car.id, freshDates(page), "Request to book");
  const id = bookingIdFrom(page.url());
  await holdWithTestCard(page);
  const owner = await personPage(browser, page, OWNER);
  await open(owner, `/dashboard/bookings/${id}`);
  await owner.getByRole("button", { name: "Accept" }).dblclick();
  await expect(owner.getByTestId("next-step")).toContainText("picks up on");
  await expect(owner.getByText(/Only pending requests|cannot be accepted/)).toHaveCount(0);
  await owner.context().close();
  await emailFor(request, RENTER, "is confirmed", { has: `/dashboard/bookings/${id}` });
  const sent = await request.get(
    `${process.env.E2E_API_URL ?? "http://localhost:8000"}/__e2e__/outbox/`,
    {
      params: { to: RENTER },
    },
  );
  const confirmed = (
    (await sent.json()) as { messages: { subject: string; body: string }[] }
  ).messages.filter(
    (m) => m.subject.includes("is confirmed") && m.body.includes(`/dashboard/bookings/${id}`),
  );
  expect(confirmed).toHaveLength(1);
});

test("double click on Send offer makes one offer", async ({ page, request }) => {
  const listing = await makeListingFor(request, {
    title: `1977 Ford Bronco ${Date.now()}`,
  });
  await loginPatient(page, RENTER);
  await open(page, `/buy/${listing.id}`);
  await page.locator("#offer").getByRole("button", { name: "Make an offer" }).click();
  await page.getByLabel(/Your offer/).fill("21000");
  await page.locator("#offer").getByRole("button", { name: "Send offer" }).dblclick();
  await expect(page.getByText(/Offer sent/)).toBeVisible();
  const res = await apiAs<{ results?: { listing: number }[] } | { listing: number }[]>(
    page,
    "GET",
    "/api/offers/",
  );
  const all = Array.isArray(res.data) ? res.data : (res.data.results ?? []);
  expect(all.filter((o) => o.listing === listing.id)).toHaveLength(1);
});

test("back button and refresh around paying never charge twice or show a pay button again", async ({
  page,
  request,
}) => {
  const car = await makeCar(request, { instant: true });
  await mockStripe(page);
  await loginPatient(page, RENTER);
  await bookFromCarPage(page, car.id, freshDates(page), "Book this car");
  await expect(page).toHaveURL(/\/booking\/payment\?bookingId=\d+/);
  const id = bookingIdFrom(page.url());

  // Refresh with the card form open: the card step starts again, with the same payment.
  await expect(page.getByTestId("fake-card")).toBeVisible();
  await page.reload();
  await expect(page.getByTestId("fake-card")).toBeVisible();
  await page.getByRole("button", { name: "Pay now" }).click();
  await expect(page.getByText("Confirmed").first()).toBeVisible({ timeout: 30_000 });

  // Refresh on the page after paying, then the back button: still confirmed, nothing to pay.
  await page.reload();
  await expect(page.getByText("Confirmed").first()).toBeVisible();
  await page.goBack();
  await expect(page.getByText("Confirmed").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Pay now" })).toHaveCount(0);
  const payments = await apiAs<{ results?: unknown[] } | unknown[]>(
    page,
    "GET",
    `/api/payments/?booking=${id}`,
  );
  const list = Array.isArray(payments.data) ? payments.data : (payments.data.results ?? []);
  expect(list).toHaveLength(1);
});

test("a login that ends mid-journey: the person signs in again and carries on to pay", async ({
  page,
  request,
}) => {
  const car = await makeCar(request, { instant: true });
  await mockStripe(page);
  await loginPatient(page, RENTER);
  await bookFromCarPage(page, car.id, freshDates(page), "Book this car");
  await expect(page).toHaveURL(/\/booking\/payment\?bookingId=\d+/);
  const checkout = new URL(page.url()).pathname + new URL(page.url()).search;
  await expect(page.getByTestId("fake-card")).toBeVisible();
  await page.context().clearCookies(); // the session is gone, as after a long wait
  await page.reload(); // the signed-in page needs a login again
  await expect(page).toHaveURL(/\/login\?/);
  await page.getByLabel("Email").fill(RENTER);
  await page.getByLabel("Password").fill("Demo@1977");
  await page.locator("form").getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL(new RegExp(checkout.split("?")[0]));
  await expect(page.getByTestId("fake-card")).toBeVisible();
  await page.getByRole("button", { name: "Pay now" }).click();
  await expect(page.getByText("Confirmed").first()).toBeVisible({ timeout: 30_000 });
});

test("only the short login token ending is renewed quietly, with no sign-in", async ({
  page,
  request,
}) => {
  const car = await makeCar(request, { instant: true });
  await mockStripe(page);
  await loginPatient(page, RENTER);
  const dates = freshDates(page);
  await open(page, `/vehicles/${car.id}`);
  await expect(async () => {
    await pickDates(page, /Pickup date/, dates.start, dates.end);
    await expect(page.locator("#book").getByText(/Total/).first()).toBeVisible({ timeout: 4_000 });
  }).toPass({ timeout: 30_000 });
  await page.locator("#book").getByRole("button", { name: "Book this car" }).click();
  await expect(page.getByRole("button", { name: "Continue to card" })).toBeVisible();
  // The short token ends while the form is open (the long one stays): no sign-in page.
  const cookies = await page.context().cookies();
  await page.context().clearCookies();
  await page.context().addCookies(cookies.filter((c) => c.name !== "access"));
  await continueToCard(page);
  await expect(page.getByTestId("fake-card")).toBeVisible();
  await expect(page).toHaveURL(/\/booking\/payment/);
});

test("losing the connection while booking shows a plain message, and trying again works once", async ({
  page,
  request,
}) => {
  const car = await makeCar(request, { instant: true });
  await loginPatient(page, RENTER);
  const dates = freshDates(page);
  await open(page, `/vehicles/${car.id}`);
  await expect(async () => {
    await pickDates(page, /Pickup date/, dates.start, dates.end);
    await expect(page.locator("#book").getByText(/Total/).first()).toBeVisible({ timeout: 4_000 });
  }).toPass({ timeout: 30_000 });
  await page.locator("#book").getByRole("button", { name: "Book this car" }).click();
  await expect(page).toHaveURL(/\/checkout\?/);
  await expect(page.getByRole("button", { name: "Continue to card" })).toBeVisible();
  const phone = page.getByLabel("Mobile phone");
  if (await phone.count()) await phone.fill("2085550123");
  await page.context().setOffline(true);
  await page.getByRole("button", { name: "Continue to card" }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "No connection. Check your internet" }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/checkout\?/);
  await page.context().setOffline(false);
  await page.getByRole("button", { name: "Continue to card" }).click();
  await expect(page).toHaveURL(/\/booking\/payment\?bookingId=\d+/);
  expect(await myBookings(page, car.id)).toHaveLength(1);
});

test("two people booking the same days: the second is refused with a clear message", async ({
  page,
  browser,
  request,
}) => {
  const car = await makeCar(request, { instant: true });
  await loginPatient(page, RENTER);
  const dates = freshDates(page, 3);
  const other = await personPage(browser, page, OWNER_CA);
  // Both press Book in the same moment: exactly one booking holds the days.
  const body = { vehicle: car.id, start_date: dates.start, end_date: dates.end };
  const [a, b] = await Promise.all([
    apiAs<{ detail?: string }>(page, "POST", "/api/bookings/", body),
    apiAs<{ detail?: string }>(other, "POST", "/api/bookings/", body),
  ]);
  expect([a.status, b.status].sort()).toEqual([201, 400]);
  const refused = a.status === 400 ? a : b;
  expect(JSON.stringify(refused.data)).toMatch(/already booked/);

  // The one left out sees the dates as taken on the car page, and cannot press Book.
  const loser = a.status === 400 ? page : other;
  await open(loser, `/vehicles/${car.id}`);
  await loser
    .getByRole("button", { name: /Pickup date/ })
    .first()
    .click();
  const dialog = loser.getByRole("dialog");
  const day = dialog.locator(`[data-date="${dates.start}"]`);
  for (let i = 0; i < 24 && !(await day.isVisible()); i++) {
    await dialog.getByRole("button", { name: "Next month" }).click();
  }
  await expect(day).toBeDisabled();
  await other.context().close();
});

test("pickup tomorrow works; pickup today either works or says why not", async ({
  page,
  request,
}) => {
  const car = await makeCar(request, { instant: true });
  await mockStripe(page);
  await loginPatient(page, RENTER);
  await bookFromCarPage(page, car.id, { start: isoDay(1), end: isoDay(3) }, "Book this car");
  await expect(page).toHaveURL(/\/booking\/payment\?bookingId=\d+/);
  // Today: the pickup time (10:00 at the car) has either passed or not. Either way the answer is plain.
  const todayCar = await makeCar(request, { instant: true });
  const today = await apiAs<{ id?: number; detail?: string }>(page, "POST", "/api/bookings/", {
    vehicle: todayCar.id,
    start_date: isoDay(0),
    end_date: isoDay(2),
  });
  expect([201, 400]).toContain(today.status);
  if (today.status === 400) expect(JSON.stringify(today.data)).toMatch(/future/);
});

test("a Canadian car across the March clock change: CA$ on the car page, checkout, trip and emails; prices match", async ({
  page,
  request,
}) => {
  const car = await makeCar(request, {
    owner: OWNER_CA,
    country: "CA",
    instant: true,
    rate: "180.00",
  });
  await mockStripe(page);
  await loginPatient(page, RENTER);
  // The Saturday before the second Sunday of March, two nights: one of them is 23 hours long.
  const now = new Date(isoDay(20));
  const year = now.getUTCMonth() >= 2 ? now.getUTCFullYear() + 1 : now.getUTCFullYear();
  const first = new Date(Date.UTC(year, 2, 1));
  const secondSunday = 1 + ((7 - first.getUTCDay()) % 7) + 7;
  const pad = (n: number): string => String(n).padStart(2, "0");
  const start = `${year}-03-${pad(secondSunday - 1)}`;
  const end = `${year}-03-${pad(secondSunday + 1)}`;
  await bookFromCarPage(page, car.id, { start, end }, "Book this car");
  await expect(page).toHaveURL(/\/booking\/payment\?bookingId=\d+/);
  const id = bookingIdFrom(page.url());
  await expect(page.getByTestId("fake-card")).toBeVisible();
  const checkout = await page.locator("main").innerText();
  expect(checkout).toContain("CA$");
  expect(checkout).not.toMatch(/(^|[^A])\$\d/);
  const total = checkout.match(/Total\s*(CA\$[\d,.]+)/)?.[1];
  expect(total).toBeTruthy();
  expect(checkout).toMatch(/2 days/);
  await page.getByRole("button", { name: "Pay now" }).click();
  await expect(page.getByText("Confirmed").first()).toBeVisible({ timeout: 30_000 });
  await open(page, `/dashboard/bookings/${id}`);
  const trip = await page.locator("main").innerText();
  expect(trip).toContain(String(total));
  expect(trip).toContain("Eastern time");
  expect(trip).not.toContain("America/");
  expect(trip).toMatch(/2 days/);
  const paid = await emailFor(request, RENTER, "is confirmed", {
    has: `/dashboard/bookings/${id}`,
  });
  expect(paid.body).toContain(String(total));
  expect(paid.body).not.toContain("CAD");
  const ownerMail = await emailFor(request, OWNER_CA, "confirmed", {
    has: `/dashboard/bookings/${id}`,
  });
  expect(ownerMail.body).toContain("CA$");
});

test("a 60-character name and a very long car name do not break the pages", async ({
  page,
  browser,
  request,
}) => {
  const car = await makeCar(request, {
    instant: false,
    make: "Rolls-Royce",
    model: "Silver Shadow II Long Wheelbase Executive Limousine Special",
  });
  const first = "Maximiliana-Alexandrina";
  const last = "Featherstonehaugh-Cholmondeley-Smythe";
  const email = `e2e-long-${Date.now()}@example.com`;
  await page.goto("/login?mode=signup", { waitUntil: "networkidle" });
  await page.getByLabel("First name").fill(first);
  await page.getByLabel("Last name").fill(last);
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill("Fresh@2026pass");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await testHelper(request, "verify-user", { email });
  await page.reload();
  expect(await noSideScroll(page)).toBe(true);

  await open(page, `/vehicles/${car.id}`);
  await expect(
    page.getByRole("heading", { name: /Silver Shadow II Long Wheelbase/ }),
  ).toBeVisible();
  expect(await noSideScroll(page)).toBe(true);
  await open(page, "/vehicles?q=Silver+Shadow");
  await expect(page.getByRole("link", { name: /Silver Shadow II/ }).first()).toBeVisible();
  expect(await noSideScroll(page)).toBe(true);
  await mockStripe(page);
  await bookFromCarPage(page, car.id, freshDates(page), "Request to book");
  const id = bookingIdFrom(page.url());
  await holdWithTestCard(page);
  expect(await noSideScroll(page)).toBe(true);

  const owner = await personPage(browser, page, OWNER);
  await open(owner, `/dashboard/bookings/${id}`);
  await expect(owner.getByText(/Maximiliana/).first()).toBeVisible();
  expect(await noSideScroll(owner)).toBe(true);
  await open(owner, "/dashboard/renting?as=owner");
  expect(await noSideScroll(owner)).toBe(true);
  await open(owner, "/dashboard/my-cars");
  expect(await noSideScroll(owner)).toBe(true);
  await owner.context().close();
  await emailFor(request, OWNER, "New booking request", { has: `/dashboard/bookings/${id}` });
});

test("a car with no photos is never public, and its owner is told to add one", async ({
  page,
  browser,
  request,
}) => {
  const car = await makeCar(request, { photos: 0, model: "NoPhoto Firebird", instant: true });
  await open(page, `/vehicles/${car.id}`);
  await expect(page.getByRole("heading", { name: /We can.t find that page/ })).toBeVisible();
  await open(page, "/vehicles?q=NoPhoto");
  await expect(page.locator(`a[href="/vehicles/${car.id}"]`)).toHaveCount(0);
  const owner = await personPage(browser, page, OWNER);
  await open(owner, `/dashboard/my-cars/${car.id}`);
  await expect(owner.getByLabel("Listing checklist")).toContainText("Add at least one photo");
  await owner.context().close();
});

test("a car with 20 photos: all show, the 21st is refused, and the viewer opens", async ({
  page,
  browser,
  request,
}) => {
  const car = await makeCar(request, { photos: 20, model: "Twenty Firebird", instant: true });
  const owner = await personPage(browser, page, OWNER);
  await open(owner, `/dashboard/my-cars/${car.id}`);
  await owner.getByRole("tab", { name: "Photos" }).click();
  await expect(owner.getByTestId("photo-item")).toHaveCount(20);
  await owner
    .locator('input[type="file"]')
    .first()
    .setInputFiles([photoFile("one-too-many.png")]);
  await expect(owner.getByText(/at most 20/)).toBeVisible();
  await expect(owner.getByTestId("photo-item")).toHaveCount(20);
  await owner.getByRole("button", { name: "Move photo 20 earlier" }).click();
  await expect(owner.getByRole("button", { name: "Move photo 20 later" })).toBeDisabled();
  await expect(owner.getByRole("button", { name: "Move photo 1 earlier" })).toBeDisabled();
  await owner.context().close();

  await open(page, "/vehicles?q=Twenty+Firebird");
  await page.getByTestId("card-photos").first().locator("button").first().click();
  await expect(page.getByTestId("photo-viewer")).toBeVisible();
  expect(await noSideScroll(page)).toBe(true);
});
