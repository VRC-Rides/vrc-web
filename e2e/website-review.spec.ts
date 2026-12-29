import { expect, test, type Page } from "@playwright/test";

import {
  API_URL,
  apiAs,
  bookFromCarPage,
  bookingIdFrom,
  freshDates,
  isoDay,
  login,
  loginPatient,
  makeCarFor,
  makeListingFor,
  mockStripe,
  open,
  payWithTestCard,
  personPage,
  retireMade,
  signupFresh,
  testHelper,
} from "./fixtures";

test.setTimeout(180_000);
test.afterEach(async ({ request }) => retireMade(request));

const isPhone = ({ viewport }: { viewport: { width: number } | null }): boolean =>
  (viewport?.width ?? 1280) < 800;

/** The renter books a fresh instant car and pays with the simulated card. */
async function paidTrip(
  page: Page,
  request: import("@playwright/test").APIRequestContext,
): Promise<{ car: { id: number; name: string }; id: number }> {
  const car = await makeCarFor(request, { instant: true });
  await mockStripe(page);
  await loginPatient(page, "renter@example.com");
  await bookFromCarPage(page, car.id, freshDates(page), "Book this car");
  await expect(page).toHaveURL(/\/booking\/payment\?bookingId=\d+/);
  const id = bookingIdFrom(page.url());
  await payWithTestCard(page);
  return { car, id };
}

/** Small fixes found in a fresh review of the website: wording, names and layout. */

interface Paged<T> {
  results?: T[];
}
const list = <T>(d: Paged<T> | T[]): T[] => (Array.isArray(d) ? d : (d.results ?? []));

/** Start (or find) a message thread from the signed-in page; returns its id. */
async function threadFor(
  page: Page,
  subject: { sale_listing?: number; booking?: number },
): Promise<number> {
  const made = await apiAs<{ id: number }>(page, "POST", "/api/conversations/", {
    ...subject,
    body: "Hello",
  });
  if (made.status === 201 || made.status === 200) return made.data.id;
  const all = await apiAs<
    Paged<{ id: number; booking: number | null; sale_listing: number | null }>
  >(page, "GET", "/api/conversations/");
  const found = list(all.data).find((c) =>
    subject.booking ? c.booking === subject.booking : c.sale_listing === subject.sale_listing,
  );
  expect(found, `no thread for ${JSON.stringify(subject)} (${made.status})`).toBeTruthy();
  return (found as { id: number }).id;
}

test("the top menu says My account", async ({ page }) => {
  test.skip(isPhone(test.info().project.use as never), "the menu folds on a phone");
  await login(page, "owner@example.com");
  await open(page, "/");
  const banner = page.getByRole("banner");
  await expect(banner.getByRole("link", { name: "My account" })).toHaveAttribute(
    "href",
    "/dashboard",
  );
  await expect(banner.getByText("My cars")).toHaveCount(0);
});

test("a sale thread has a sale line and the plain car name; a rental thread keeps the rental line", async ({
  page,
  request,
}) => {
  await login(page, "renter@example.com");
  const sales = await apiAs<Paged<{ id: number; title: string }>>(
    page,
    "GET",
    "/api/sale-listings/?search=Cougar",
  );
  const cougar = list(sales.data).find((l) => l.title.includes("Cougar"));
  expect(cougar, "the Cougar for sale is in the demo data").toBeTruthy();
  const sale = await threadFor(page, { sale_listing: (cougar as { id: number }).id });
  await open(page, `/dashboard/messages/${sale}`);
  await expect(page.getByText("VRC Rides takes no payment on sales.")).toBeVisible();
  await expect(page.getByText(/Never pay or share card details/)).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: "1979 Mercury Cougar XR-7", exact: true }),
  ).toBeVisible();

  const trip = await paidTrip(page, request);
  const rental = await threadFor(page, { booking: trip.id });
  await open(page, `/dashboard/messages/${rental}`);
  await expect(
    page.getByText("Never pay or share card details outside VRC Rides for a rental."),
  ).toBeVisible();
  await expect(page.getByText(/takes no payment on sales/)).toHaveCount(0);
});

test("a sale listing is named by its own title, in the seller's list too", async ({ page }) => {
  await login(page, "owner.ca@example.com");
  await open(page, "/dashboard/selling");
  await expect(page.getByText("1979 Mercury Cougar XR-7", { exact: true }).first()).toBeVisible();
});

test("payouts name the car and the trip dates, not only a number", async ({ page, request }) => {
  const trip = await paidTrip(page, request);
  await login(page, "owner@example.com");
  await open(page, "/dashboard/payouts");
  await expect(
    page.getByRole("link", { name: new RegExp(`^${trip.car.name}, .+ to .+`) }).first(),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: /^#\d+$/ })).toHaveCount(0);
});

test("trips page subtitle covers both lists", async ({ page }) => {
  await login(page, "owner@example.com");
  for (const url of ["/dashboard/renting", "/dashboard/renting?as=owner"]) {
    await open(page, url);
    await expect(
      page.getByText("Cars you have booked, bookings of your cars, and what to do next."),
    ).toBeVisible();
  }
});

test("empty saved cars offers cars for sale, not only rentals", async ({ page }) => {
  await signupFresh(page, "saved");
  await open(page, "/dashboard/buying");
  const saved = page.locator("section", { has: page.getByRole("heading", { name: "Saved cars" }) });
  await expect(saved.getByRole("link", { name: "Browse cars for sale" })).toHaveAttribute(
    "href",
    "/buy",
  );
  await expect(page.getByRole("link", { name: "Browse cars to rent" })).toHaveCount(0);
});

test("admin menu: Failed refunds, next to Bookings & refunds", async ({ page }) => {
  test.skip(isPhone(test.info().project.use as never), "desktop layout");
  await login(page, "admin@example.com");
  await open(page, "/admin/bookings");
  const side = page.getByRole("navigation").filter({ hasText: "Bookings & refunds" }).first();
  await expect(side.getByRole("link", { name: "Failed refunds" })).toBeVisible();
  await expect(side.getByRole("link", { name: "Refunds", exact: true })).toHaveCount(0);
});

test("admin bookings: refund where something can be refunded, 'Fully refunded' where not", async ({
  page,
  request,
}) => {
  test.skip(isPhone(test.info().project.use as never), "desktop layout");
  const trip = await paidTrip(page, request);
  const card = (p: Page) =>
    p.getByRole("link", { name: new RegExp(`^#${trip.id} `) }).locator("xpath=ancestor::div[2]");

  await login(page, "admin@example.com");
  await open(page, "/admin/bookings");
  await expect(card(page)).toBeVisible();
  await expect(card(page).getByRole("button", { name: /^Refund/ })).toHaveCount(1);

  // The renter cancels in good time: everything is refunded, so there is nothing left to refund.
  await login(page, "renter@example.com");
  const cancelled = await apiAs(page, "POST", `/api/bookings/${trip.id}/cancel/`, {
    reason: "Plans changed",
  });
  expect(cancelled.status).toBe(200);
  await login(page, "admin@example.com");
  await open(page, "/admin/bookings");
  await expect(card(page)).toContainText("Fully refunded");
  await expect(card(page).getByRole("button", { name: /^Refund/ })).toHaveCount(0);
});

test("vehicle page says how the car is driven in plain words", async ({ page }) => {
  await open(page, "/vehicles");
  const href = await page.locator("a[href^='/vehicles/']").first().getAttribute("href");
  await open(page, href as string);
  await expect(page.getByText("Who drives")).toHaveCount(0);
  await expect(page.getByText(/^(Self-drive|The owner drives)$/).first()).toBeVisible();
});

test("owner overview with cars but nothing booked says what to do next", async ({ page }) => {
  await login(page, "owner.ca@example.com");
  const empty = { status: 200, contentType: "application/json" };
  await page.route("**/api/me/todo/", (r) => r.fulfill({ ...empty, body: '{"items":[]}' }));
  await page.route("**/api/bookings/?*", (r) =>
    r.fulfill({ ...empty, body: '{"count":0,"next":null,"previous":null,"results":[]}' }),
  );
  await open(page, "/dashboard");
  await expect(page.getByText("Nothing needs you right now.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Find a car to rent" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Rent it out" })).toBeVisible();
});

test("forgot password: heading and the line under it have a gap", async ({ page }) => {
  await open(page, "/forgot-password");
  const head = await page.getByRole("heading", { name: "Forgot your password?" }).boundingBox();
  const line = await page.locator("main p").first().boundingBox();
  expect(head && line).toBeTruthy();
  const gap =
    (line as { y: number }).y - ((head as { y: number }).y + (head as { height: number }).height);
  expect(gap).toBeGreaterThanOrEqual(3);
});

/* ---------- Second review (W2) ---------- */

test("a buyer's open offer shows on the sale page, with no second Make an offer", async ({
  page,
  request,
  browser,
}) => {
  const listing = await makeListingFor(request, { price: "30000" });
  await login(page, "renter@example.com");
  const made = await apiAs<{ id: number }>(
    page,
    "POST",
    `/api/sale-listings/${listing.id}/offers/`,
    { amount: "27000", message: "" },
  );
  expect(made.status).toBe(201);
  await open(page, `/buy/${listing.id}`);
  const box = page.locator("#offer");
  await expect(box.getByText("Your offer of $27,000 is waiting for the seller.")).toBeVisible();
  await expect(box.getByRole("button", { name: "Withdraw" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Make an offer" })).toHaveCount(0);

  const seller = await personPage(browser, page, "owner@example.com");
  const countered = await apiAs(seller, "POST", `/api/offers/${made.data.id}/counter/`, {
    amount: "29000",
    message: "",
  });
  expect(countered.status).toBe(200);
  await seller.context().close();

  await open(page, `/buy/${listing.id}`);
  await expect(box.getByText("The seller countered: $29,000.")).toBeVisible();
  await expect(box.getByRole("link", { name: "Answer" })).toHaveAttribute(
    "href",
    "/dashboard/buying",
  );
  await expect(page.getByRole("button", { name: "Make an offer" })).toHaveCount(0);
});

test("the seller on their own sale page sees their listing, not buyer buttons", async ({
  page,
  request,
}) => {
  const listing = await makeListingFor(request);
  await login(page, "owner@example.com");
  await open(page, `/buy/${listing.id}`);
  const box = page.locator("#offer");
  await expect(box.getByText("This is your listing.")).toBeVisible();
  await expect(box.getByRole("link", { name: /^Manage listing/ })).toHaveAttribute(
    "href",
    `/dashboard/selling/${listing.id}`,
  );
  await expect(page.getByRole("button", { name: "Make an offer" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Ask a question" })).toHaveCount(0);
  // The seller still sees the price and whether offers are welcome, and cannot save their own car.
  await expect(box.locator(".price")).toBeVisible();
  await expect(box.getByText(/^(Open to offers|Fixed price)$/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Save", exact: true })).toHaveCount(0);
});

test("a sale car that is also for rent says so plainly", async ({ page }) => {
  await open(page, "/buy");
  const ids = await page.evaluate(async (api) => {
    const res = await fetch(`${api}/api/sale-listings/`);
    const data = (await res.json()) as { results?: { id: number; vehicle: number | null }[] };
    return (data.results ?? []).filter((l) => l.vehicle).map((l) => l.id);
  }, API_URL);
  expect(ids.length, "a demo car is for sale and for rent").toBeGreaterThan(0);
  await open(page, `/buy/${ids[0]}`);
  await expect(page.getByRole("link", { name: "Also for rent: try it first" })).toBeVisible();
  await expect(page.getByText("Rent this car first")).toHaveCount(0);
});

test("a confirmed trip shows the pickup address and notes; the owner sees the renter's card text", async ({
  page,
  request,
}) => {
  const car = await makeCarFor(request, { instant: true, deposit: "500" });
  await login(page, "owner@example.com");
  const patched = await apiAs(page, "PATCH", `/api/vehicles/${car.id}/`, {
    address_line: "42 Maple Street",
    postal_code: "83702",
    pickup_instructions: "Ring the bell at the side gate.",
  });
  expect(patched.status).toBe(200);
  await mockStripe(page);
  await loginPatient(page, "renter@example.com");
  await bookFromCarPage(page, car.id, freshDates(page), "Book this car");
  await expect(page).toHaveURL(/\/booking\/payment\?bookingId=\d+/);
  const id = bookingIdFrom(page.url());
  await payWithTestCard(page);
  await open(page, `/dashboard/bookings/${id}`);
  await expect(page.getByText(/^42 Maple Street, [^,]+, [^,]+,? 83702$/)).toBeVisible();
  await expect(page.getByText("Ring the bell at the side gate.")).toBeVisible();
  await expect(page.getByText("The owner has not added the pickup address yet")).toHaveCount(0);

  // The owner in the same window: the log in page sends a person who is already in straight to their account.
  await page.context().clearCookies();
  await login(page, "owner@example.com");
  await open(page, `/dashboard/bookings/${id}`);
  await expect(page.getByText(/deposit on the renter's card/)).toBeVisible();
  await expect(page.locator("body")).not.toContainText("&apos;");
});

test("a confirmed trip with no address says so; the pickup check opens only shortly before pickup", async ({
  page,
  request,
}) => {
  const trip = await paidTrip(page, request);
  await open(page, `/dashboard/bookings/${trip.id}`);
  await expect(
    page.getByText("The owner has not added the pickup address yet. Message them."),
  ).toBeVisible();
  await expect(page.getByLabel("Mileage", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Record the pickup" })).toHaveCount(0);
  await expect(page.getByText(/Pickup check opens at /).first()).toBeVisible();

  await testHelper(request, "shift-booking", { booking_id: trip.id, hours_until_pickup: 1 });
  await open(page, `/dashboard/bookings/${trip.id}`);
  await expect(page.getByLabel("Mileage", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Record the pickup" })).toBeVisible();
});

test("selling form: honest subtitle, and Canada defaults for a Canadian owner", async ({
  page,
}) => {
  await login(page, "owner.ca@example.com");
  await open(page, "/dashboard/selling/new");
  await expect(
    page.getByText("Fill in the car, save a draft, then add photos and publish."),
  ).toBeVisible();
  await expect(page.getByText("Saved as a draft.")).toHaveCount(0);
  await expect(page.getByLabel("Country")).toHaveValue("CA");
  await expect(page.getByLabel(/^Asking price/)).toBeVisible();
  await expect(page.getByText("Asking price (CA$)")).toBeVisible();
  await page.getByLabel("Country").selectOption("US");
  await expect(page.getByText("Asking price (US$)")).toBeVisible();

  await login(page, "owner@example.com");
  await open(page, "/dashboard/selling/new");
  await expect(page.getByLabel("Country")).toHaveValue("US");
});

test("payouts: dashes for empty cells; a renter sees Your payments and no payout setup", async ({
  page,
  request,
}) => {
  await paidTrip(page, request);
  await login(page, "owner@example.com");
  await open(page, "/dashboard/payouts");
  await expect(page.getByText("None", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Payments", exact: true })).toBeVisible();

  await login(page, "renter@example.com");
  await open(page, "/dashboard/payouts");
  await expect(page.getByRole("heading", { name: "Your payments" })).toBeVisible();
  await expect(page.getByText("List a car first")).toHaveCount(0);
  await expect(page.getByText("None", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("columnheader", { name: "Payout" })).toHaveCount(0);
});

test("trips: the 'Bookings of my cars' tab shows only for people with cars", async ({ page }) => {
  await login(page, "renter@example.com");
  await open(page, "/dashboard/renting");
  await expect(page.getByRole("heading", { name: "Trips" })).toBeVisible();
  await expect(page.getByRole("tab", { name: "Bookings of my cars" })).toHaveCount(0);
  await open(page, "/dashboard/renting?as=owner");
  await expect(page.getByRole("tab", { name: "Bookings of my cars" })).toHaveCount(0);

  await login(page, "owner@example.com");
  await open(page, "/dashboard/renting");
  await expect(page.getByRole("tab", { name: "Bookings of my cars" })).toBeVisible();
});

test("admin bookings: filter words are the same as the card words", async ({ page }) => {
  test.skip(isPhone(test.info().project.use as never), "desktop layout");
  await login(page, "admin@example.com");
  await open(page, "/admin/bookings");
  const options = await page.getByLabel("Status").locator("option").allTextContents();
  expect(options).toEqual([
    "All",
    "Waiting for owner",
    "Awaiting payment",
    "Card held",
    "Confirmed",
    "On trip",
    "Completed",
    "Canceled",
    "Expired",
    "Declined",
  ]);
});

test("admin approvals: a Canadian policy shows its cover in CA$", async ({ page }) => {
  test.skip(isPhone(test.info().project.use as never), "desktop layout");
  await login(page, "owner.ca@example.com");
  const mine = await apiAs<{ id: number }[]>(page, "GET", "/api/vehicles/mine/");
  const car = (Array.isArray(mine.data) ? mine.data : list(mine.data as never))[0] as {
    id: number;
  };
  const number = `CA-W2-${Date.now()}`;
  const made = await apiAs<{ id: number }>(page, "POST", "/api/policies/", {
    vehicle: car.id,
    policy_number: number,
    provider_name: "Maple Mutual",
    coverage_amount: "100000",
    active_from: isoDay(-5),
    active_to: isoDay(300),
  });
  expect(made.status).toBe(201);
  await login(page, "admin@example.com");
  await open(page, "/admin/approvals");
  await page.getByRole("tab", { name: /^Owner policies/ }).click();
  await expect(page.getByText(number)).toBeVisible();
  const row = page.locator("div", { hasText: number }).last();
  await expect(row.getByText(/Coverage CA\$100,000/)).toBeVisible();
  await apiAs(page, "POST", `/api/policies/${made.data.id}/reject/`, { reason: "Test policy" });
});

test.describe("phone", () => {
  test.skip(({ viewport }) => (viewport?.width ?? 1280) >= 800, "phone only");

  test("Help: the contents list comes first", async ({ page }) => {
    await open(page, "/help");
    const toc = await page.getByRole("navigation", { name: "On this page" }).boundingBox();
    const first = await page.locator("main section").first().boundingBox();
    expect(toc && first).toBeTruthy();
    expect((toc as { y: number }).y).toBeLessThan((first as { y: number }).y);
  });

  test("a trip with no messages has one Message button", async ({ page, request }) => {
    const trip = await paidTrip(page, request);
    await open(page, `/dashboard/bookings/${trip.id}`);
    await expect(page.getByTestId("trip-messages")).toBeVisible();
    await expect(page.getByRole("button", { name: /^Message / })).toHaveCount(1);
  });
});

test("mileage fields say miles for a US car and km for a Canadian one", async ({ page }) => {
  await login(page, "owner@example.com");
  await open(page, "/dashboard/selling/new");
  await expect(page.getByLabel(/^Mileage \(miles/)).toBeVisible();
  await open(page, "/dashboard/my-cars/new");
  await expect(page.getByLabel(/^Mileage \(miles/)).toBeVisible();
  await login(page, "owner.ca@example.com");
  await open(page, "/dashboard/selling/new");
  await expect(page.getByLabel(/^Mileage \(km/)).toBeVisible();
});
