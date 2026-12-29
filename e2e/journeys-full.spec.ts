import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

import {
  FRESH_PASSWORD,
  apiAs,
  PASSWORD,
  bookFromCarPage,
  holdWithTestCard,
  bookingIdFrom,
  emailFor,
  freshDates,
  loginPatient,
  loginWith,
  mockStripe,
  open,
  pathIn,
  payWithTestCard,
  personPage,
  photoFile,
  signupFresh,
  makeCarFor,
  makeListingFor,
  retireMade,
  testHelper,
} from "./fixtures";

/**
 * Every journey from start to finish, at computer (1280x800) and phone (390x844) size, against the real
 * API. PAYMENT IS SIMULATED: the API runs with a fake Stripe (E2E_FAKE_STRIPE) and Stripe.js is replaced
 * in the browser, so no card, key or real charge is involved. Emails are read from the API's in-memory
 * outbox. Each test makes its own car or listing, so no test shares dates with another.
 */
test.setTimeout(180_000);
test.afterEach(async ({ request }) => retireMade(request));

const RENTER = "renter@example.com";
const OWNER = "owner@example.com";

interface Offer {
  listing: number;
  status: string;
}

interface Made {
  id: number;
  name: string;
}

async function makeCar(
  request: APIRequestContext,
  over: Record<string, unknown> = {},
): Promise<Made> {
  return makeCarFor(request, over);
}

/** The renter books an instant car and pays with the simulated card. Returns the booking id. */
async function paidTrip(
  page: Page,
  request: APIRequestContext,
  over: Record<string, unknown> = {},
): Promise<{ car: Made; id: number }> {
  const car = await makeCar(request, { instant: true, ...over });
  await mockStripe(page);
  await loginPatient(page, RENTER);
  await bookFromCarPage(page, car.id, freshDates(page), "Book this car");
  await expect(page).toHaveURL(/\/booking\/payment\?bookingId=\d+/);
  const id = bookingIdFrom(page.url());
  await payWithTestCard(page);
  return { car, id };
}

async function shift(request: APIRequestContext, id: number, hours: number): Promise<void> {
  await testHelper(request, "shift-booking", { booking_id: id, hours_until_pickup: hours });
}

/** Record pickup or return in the new form: mileage, fuel level, photos of the car and of the mileage reading. */
async function record(page: Page, mileage: number, step: "pickup" | "return"): Promise<void> {
  const form = page.getByRole("form", { name: `Record the ${step}` });
  await form.getByLabel("Mileage", { exact: true }).fill(String(mileage));
  await form.getByLabel("Fuel level").selectOption({ label: "1/2 (50%)" });
  await form
    .getByLabel("Photos of the car")
    .setInputFiles([photoFile("front.png"), photoFile("side.png")]);
  await form.getByLabel("Photo of the mileage reading").setInputFiles([photoFile("dial.png")]);
  await form.getByRole("button", { name: `Record the ${step}` }).click();
  if (step === "return") {
    // The trip was booked for days; handing the car back now is an early return the person confirms.
    await page.getByRole("button", { name: "Confirm early return" }).click();
  }
  await expect(page.getByTestId(`step-${step}`).getByTestId("side-renter")).toContainText(
    mileage.toLocaleString("en-US"),
  );
}

test("instant booking (simulated payment): book, pay, confirmed; renter and owner are emailed", async ({
  page,
  browser,
  request,
}) => {
  const { id } = await paidTrip(page, request);
  const paid = await emailFor(request, RENTER, "is confirmed", {
    has: `/dashboard/bookings/${id}`,
  });
  expect(paid.body).toMatch(/We charged the \$\d[\d,]*\.\d\d/);
  expect(paid.body).not.toContain("USD");
  const confirmed = await emailFor(request, OWNER, "confirmed", {
    has: `/dashboard/bookings/${id}`,
  });
  expect(confirmed.body).toMatch(/payout of \$\d/);

  await open(page, `/dashboard/bookings/${id}`);
  await expect(page.getByTestId("next-step")).toContainText("Pickup is on");
  const owner = await personPage(browser, page, OWNER);
  await open(owner, `/dashboard/bookings/${id}`);
  await expect(owner.getByText("Your payout")).toBeVisible();
  await expect(owner.getByTestId("next-step")).toContainText("picks up on");
  await owner.context().close();
});

test("request: the card is held, the owner accepts, the booking is confirmed (simulated payment)", async ({
  page,
  browser,
  request,
}) => {
  const car = await makeCar(request, { instant: false });
  await mockStripe(page);
  await loginPatient(page, RENTER);
  await bookFromCarPage(page, car.id, freshDates(page), "Request to book");
  await expect(page).toHaveURL(/\/booking\/payment\?bookingId=\d+/);
  const id = bookingIdFrom(page.url());
  await expect(page.getByTestId("hold-text")).toContainText("You are charged only when");
  await holdWithTestCard(page);
  await expect(page.getByTestId("held-notice")).toContainText("Waiting for: owner");
  const asked = await emailFor(request, OWNER, "New booking request", {
    has: `/dashboard/bookings/${id}`,
  });
  expect(asked.body).toMatch(/\w{3} \d{1,2}, \d{4} to \w{3} \d{1,2}, \d{4}/);

  const owner = await personPage(browser, page, OWNER);
  await open(owner, `/dashboard/bookings/${id}`);
  await expect(owner.getByText("Decide by")).toBeVisible();
  await owner.getByRole("button", { name: "Accept" }).click();
  await expect(owner.getByTestId("next-step")).toContainText("picks up on");
  await owner.context().close();

  await emailFor(request, RENTER, "is confirmed", { has: `/dashboard/bookings/${id}` });
  await emailFor(request, OWNER, "confirmed", { has: `/dashboard/bookings/${id}` });
  await open(page, `/dashboard/bookings/${id}`);
  await expect(page.getByText("Confirmed").first()).toBeVisible();
});

test("owner declines a request: the renter sees it, is told why, and is not charged", async ({
  page,
  browser,
  request,
}) => {
  const car = await makeCar(request, { instant: false });
  await loginPatient(page, RENTER);
  await mockStripe(page);
  await bookFromCarPage(page, car.id, freshDates(page), "Request to book");
  const id = bookingIdFrom(page.url());
  await holdWithTestCard(page);
  const owner = await personPage(browser, page, OWNER);
  await open(owner, `/dashboard/bookings/${id}`);
  await owner
    .getByLabel(/Note to the renter if you decline/)
    .fill("The car is in the workshop that week.");
  await owner.getByRole("button", { name: "Decline" }).click();
  await expect(owner.getByText(/declined/i).first()).toBeVisible();
  await owner.context().close();

  await open(page, `/dashboard/bookings/${id}`);
  await expect(page.getByText(/This booking was refused/)).toBeVisible();
  await expect(page.getByText(/not charged/).first()).toBeVisible();
  const mail = await emailFor(request, RENTER, "Booking not approved");
  expect(mail.body).toContain("The car is in the workshop that week.");
  expect(mail.body).toContain("You were not charged");
});

test("renter cancels a paid trip: the refund shown is the policy refund, and the email says the same", async ({
  page,
  browser,
  request,
}) => {
  const { id } = await paidTrip(page, request, { policy: "flexible" });
  await open(page, `/dashboard/bookings/${id}`);
  await page.getByRole("button", { name: "See refund before canceling" }).click();
  const preview = page.getByText(/^Refund:/).first();
  await expect(preview).toBeVisible();
  const text = (await preview.textContent()) ?? "";
  const m = text.match(/Refund:\s*\$([\d,.]+)\s*\((\d+)% of \$([\d,.]+)\)/);
  expect(m, text).toBeTruthy();
  expect(m?.[2]).toBe("100"); // flexible, more than a day before pickup
  expect(m?.[1]).toBe(m?.[3]);
  await page.getByLabel(/Reason/).fill("My plans changed");
  await page.getByRole("button", { name: "Cancel booking" }).click();
  await expect(page.getByText(/You canceled this trip\./)).toBeVisible();
  await expect(
    page.getByText(`Refund: $${m?.[1]} to your original payment method`).first(),
  ).toBeVisible();

  const mine = await emailFor(request, RENTER, `Booking #${id} canceled`);
  expect(mine.body).toContain("You canceled");
  expect(mine.body).toContain(`Refund: $${m?.[1]}`);
  const theirs = await emailFor(request, OWNER, `Booking #${id} canceled`);
  expect(theirs.body).toContain("The renter canceled");
  expect(theirs.body).toContain("My plans changed");
  expect(theirs.body).not.toContain("Refund");

  const owner = await personPage(browser, page, OWNER);
  await open(owner, `/dashboard/bookings/${id}`);
  await expect(owner.getByText(/The renter canceled this trip\./)).toBeVisible();
  await owner.context().close();
});

test("inside 24 hours the refund is half, and the cancel button agrees with the policy", async ({
  page,
  request,
}) => {
  const { id } = await paidTrip(page, request, { policy: "flexible" });
  await shift(request, id, 10);
  await open(page, `/dashboard/bookings/${id}`);
  await page.getByRole("button", { name: "See refund before canceling" }).click();
  const text =
    (await page
      .getByText(/^Refund:/)
      .first()
      .textContent()) ?? "";
  const m = text.match(/Refund:\s*\$([\d,.]+)\s*\((\d+)% of \$([\d,.]+)\)/);
  expect(m, text).toBeTruthy();
  expect(m?.[2]).toBe("50");
  const paid = Number((m as RegExpMatchArray)[3].replace(",", ""));
  expect(Number((m as RegExpMatchArray)[1].replace(",", ""))).toBeCloseTo(paid / 2, 2);
  await page.getByRole("button", { name: "Cancel booking" }).click();
  await expect(page.getByText(/You canceled this trip\./)).toBeVisible();
  const mail = await emailFor(request, RENTER, `Booking #${id} canceled`);
  expect(mail.body).toContain(`Refund: $${m?.[1]}`);
});

test("owner cancels a paid trip: the renter gets everything back and is told the owner canceled", async ({
  page,
  browser,
  request,
}) => {
  const { id } = await paidTrip(page, request, { policy: "strict" });
  const owner = await personPage(browser, page, OWNER);
  await open(owner, `/dashboard/bookings/${id}`);
  await owner.getByRole("button", { name: "See refund before canceling" }).click();
  const text =
    (await owner
      .getByText(/^Refund:/)
      .first()
      .textContent()) ?? "";
  const m = text.match(/Refund:\s*\$([\d,.]+)\s*\((\d+)% of \$([\d,.]+)\)/);
  expect(m, text).toBeTruthy();
  expect(m?.[2]).toBe("100"); // an owner cancel always refunds in full
  await owner.getByRole("button", { name: "Cancel booking" }).click();
  await expect(owner.getByText(/You canceled this trip\./)).toBeVisible();
  await owner.context().close();

  const mine = await emailFor(request, RENTER, `Booking #${id} canceled`);
  expect(mine.body).toContain("The owner canceled");
  expect(mine.body).toContain(`Refund: $${m?.[1]}`);
  const theirs = await emailFor(request, OWNER, `Booking #${id} canceled`);
  expect(theirs.body).toContain("You canceled");
  await open(page, `/dashboard/bookings/${id}`);
  await expect(page.getByText(/The owner canceled this trip\./)).toBeVisible();
});

test("pickup and return from both sides, reviews, then a damage claim the renter answers and the admin decides", async ({
  page,
  browser,
  request,
}) => {
  const { id } = await paidTrip(page, request);
  await shift(request, id, 1); // pickup is inside the window when the check opens
  await open(page, `/dashboard/bookings/${id}`);
  await expect(page.getByRole("link", { name: "Record pickup check" })).toBeVisible();
  await record(page, 41_000, "pickup");
  await expect(page.getByTestId("step-pickup").getByRole("link", { name: "Car 1" })).toBeVisible();
  await expect(page.getByTestId("missing-pickup")).toContainText(
    "Waiting for the owner to confirm the pickup",
  );

  // The owner sees the renter's record and confirms it instead of recording their own.
  const owner = await personPage(browser, page, OWNER);
  await open(owner, `/dashboard/bookings/${id}`);
  await expect(owner.getByTestId("step-pickup").getByTestId("side-renter")).toContainText("41,000");
  const href = await owner.getByRole("link", { name: "Car 1" }).first().getAttribute("href");
  expect((await owner.request.get(href as string)).status()).toBe(200);
  await owner.getByRole("button", { name: "Confirm these readings" }).click();
  await expect(owner.getByTestId("step-pickup").getByTestId("side-owner")).toContainText(
    "Confirmed the other side",
  );

  await open(page, `/dashboard/bookings/${id}`);
  await expect(page.getByTestId("next-step")).toContainText("Return the car by");
  await record(page, 41_300, "return");
  await open(owner, `/dashboard/bookings/${id}`);
  await owner.getByRole("button", { name: "Confirm these readings" }).click();
  // The car is back well before the planned time: the server asks first, the page asks the person.
  await expect(owner.getByTestId("early-message")).toContainText("before the planned return time");
  await owner.getByRole("button", { name: "Confirm early return" }).click();
  await expect(owner.getByTestId("next-step")).toContainText("Trip finished");

  // Reviews, both ways.
  await open(page, `/dashboard/bookings/${id}`);
  await page.getByLabel("Comment (public)").fill("Lovely car, easy handover.");
  await page.getByRole("button", { name: "Post review" }).click();
  await expect(page.getByText("Your review")).toBeVisible();
  await owner.reload();
  await owner.getByRole("button", { name: "4 stars" }).click();
  await owner.getByLabel("Comment (public)").fill("Careful renter.");
  await owner.getByRole("button", { name: "Post review" }).click();
  await expect(owner.getByText("Your review")).toBeVisible();

  // Damage claim: the owner opens it with a photo, the renter answers, the admin previews and decides.
  await owner.reload();
  const claimForm = owner.getByRole("form", { name: "Report damage" });
  await claimForm.getByRole("button", { name: "Send the claim" }).click();
  await expect(claimForm.getByRole("alert")).toContainText("Say what happened");
  await claimForm.getByLabel("What happened").fill("Scratch on the left door.");
  await claimForm.getByLabel(/Amount asked/).fill("150");
  await claimForm.getByRole("button", { name: "Send the claim" }).click();
  await expect(claimForm.getByRole("alert")).toContainText("at least one photo");
  await claimForm.getByLabel("Photos of the damage").setInputFiles([photoFile("scratch.png")]);
  await claimForm.getByRole("button", { name: "Send the claim" }).click();
  await expect(owner.getByTestId("claim")).toContainText("Scratch on the left door.");
  await expect(owner.getByTestId("claim-due")).toContainText("The renter can answer until");

  await open(page, `/dashboard/bookings/${id}`);
  await expect(page.getByTestId("claim-due")).toContainText("Answer by");
  await page.getByLabel("Your answer").fill("It was there when I picked it up.");
  await page.getByRole("button", { name: "Send my answer" }).click();
  await expect(page.getByTestId("claim-answer")).toContainText("It was there when I picked it up.");

  const admin = await personPage(browser, page, "admin@example.com");
  await open(admin, "/admin/claims");
  await admin.getByRole("link", { name: new RegExp(`Booking #${id}, asks`) }).click();
  await expect(admin.getByTestId("claim-answer")).toContainText(
    "It was there when I picked it up.",
  );
  await expect(admin.getByTestId("case-pickup")).toContainText("41,000");
  const decision = admin.getByTestId("decision-panel");
  await decision.getByLabel("Reject").check();
  await decision.getByRole("button", { name: "See what this means" }).click();
  await expect(admin.getByTestId("decision-preview")).toContainText("$0");
  await decision.getByRole("button", { name: "Confirm the decision" }).click();
  await expect(decision.getByRole("alert")).toContainText("reason");
  await decision.getByLabel(/Reason/).fill("Photos show the scratch was there before.");
  await decision.getByRole("button", { name: "Confirm the decision" }).click();
  await expect(admin.getByTestId("claim-decision")).toContainText("Rejected. Nothing is taken");
  await admin.context().close();

  await open(page, `/dashboard/bookings/${id}`);
  await expect(page.getByTestId("claim-decision")).toContainText(
    "Photos show the scratch was there before.",
  );
  await owner.reload();
  await expect(owner.getByTestId("claim-decision")).toContainText("Rejected");
  await owner.context().close();
  for (const who of [OWNER, RENTER]) {
    await emailFor(request, who, "Damage claim decided", { has: `/dashboard/bookings/${id}` });
  }
});

test("sale: offer, seller counters, buyer accepts, seller marks sold; every email goes to the right person", async ({
  page,
  browser,
  request,
}) => {
  const title = `1977 Ford Bronco ${Date.now()}`;
  const listing = await makeListingFor(request, {
    title,
    price: "30000",
  });
  await loginPatient(page, RENTER);
  await open(page, `/buy/${listing.id}`);
  await page.locator("#offer").getByRole("button", { name: "Make an offer" }).click();
  await page.getByLabel(/Your offer/).fill("24000");
  await page.locator("#offer").getByRole("button", { name: "Send offer" }).click();
  await expect(page.getByText(/Offer sent/)).toBeVisible();
  const received = await emailFor(request, OWNER, `New offer on ${title}`);
  expect(received.body).toContain("$24,000.00");
  expect(received.body).toContain(`/dashboard/selling/${listing.id}`);

  const seller = await personPage(browser, page, OWNER);
  await open(seller, `/dashboard/selling/${listing.id}`);
  await seller.getByRole("button", { name: "Counter" }).click();
  await seller.getByLabel(/Counter amount/).fill("27000");
  await seller.getByRole("button", { name: "Send", exact: true }).click();
  await expect(seller.getByText(/Your counter-offer: \$27,000/)).toBeVisible();
  const countered = await emailFor(request, RENTER, `Counter-offer on ${title}`);
  expect(countered.body).toContain("$27,000.00");
  expect(countered.body).toContain("/dashboard/buying");

  await open(page, "/dashboard/buying");
  const card = page
    .locator("div")
    .filter({ hasText: title })
    .filter({ has: page.getByRole("button", { name: "Accept" }) })
    .last();
  await expect(card).toContainText("Seller's counter-offer: $27,000");
  await card.getByRole("button", { name: "Accept" }).click();
  await expect(page.getByText("Offer accepted. Contact each other").first()).toBeVisible();
  // That text can belong to an earlier run's offer, so wait for this listing's offer itself.
  await expect
    .poll(async () => {
      const mine = await apiAs<{ results?: Offer[] } | Offer[]>(page, "GET", "/api/offers/");
      const offers = Array.isArray(mine.data) ? mine.data : (mine.data.results ?? []);
      return offers.some((o) => o.listing === listing.id && o.status === "accepted");
    })
    .toBe(true);
  const toBuyer = await emailFor(request, RENTER, `Offer accepted: ${title}`);
  expect(toBuyer.body).toContain("$27,000.00");
  expect(toBuyer.body).toContain("does not handle payment");
  const toSeller = await emailFor(request, OWNER, `You accepted an offer: ${title}`);
  expect(toSeller.body).toContain("$27,000.00");

  await seller.reload();
  await expect(seller.getByText(/You accepted an offer/)).toBeVisible();
  await seller.getByRole("button", { name: "Mark as sold" }).click();
  await expect(seller.getByRole("button", { name: "Mark as sold" })).toHaveCount(0);
  await seller.context().close();
  const after = await apiAs<{ status: string }>(page, "GET", `/api/sale-listings/${listing.id}/`);
  expect(after.data.status).toBe("sold");
});

test("a question to a seller starts a message thread both can read, with an email each way", async ({
  page,
  browser,
  request,
}) => {
  const title = `1977 Ford Bronco ${Date.now()}`;
  const listing = await makeListingFor(request, { title });
  await loginPatient(page, RENTER);
  await open(page, `/buy/${listing.id}`);
  await page.locator("#offer").getByRole("button", { name: "Ask a question" }).click();
  await page.getByLabel("Ask the seller a question").fill("Does it have the original engine?");
  await page.getByRole("button", { name: "Send question" }).click();
  await expect(page).toHaveURL(/\/dashboard\/messages\/\d+/);
  const thread = page.url().match(/messages\/(\d+)/)?.[1] as string;
  await expect(page.getByText("Does it have the original engine?")).toBeVisible();
  const got = await emailFor(request, OWNER, "New message from Riley", {
    has: `/dashboard/messages/${thread}`,
  });
  expect(got.body).toContain("Does it have the original engine?");

  const seller = await personPage(browser, page, OWNER);
  await open(seller, pathIn(got, "/dashboard/messages"));
  await expect(seller.getByText("Does it have the original engine?")).toBeVisible();
  await seller.getByLabel("Message").fill("Yes, the numbers match.");
  await seller.getByRole("button", { name: "Send", exact: true }).click();
  await expect(seller.getByText("Yes, the numbers match.")).toBeVisible();
  await seller.context().close();
  const back = await emailFor(request, RENTER, "New message from Sam", {
    has: `/dashboard/messages/${thread}`,
  });
  expect(back.body).toContain("Yes, the numbers match.");
  await page.reload();
  await expect(page.getByText("Yes, the numbers match.")).toBeVisible();
});

test("saved search: save it from the results, switch its email alerts off and on, delete it", async ({
  page,
}) => {
  await loginPatient(page, RENTER);
  const q = "Corvette"; // the demo car that matches, so the results (and the save button) show
  await open(page, `/vehicles?era=classic&q=${q}`);
  await page
    .getByRole("button", { name: /Save search/ })
    .first()
    .click();
  await expect(page.getByText(/Saved\. We.ll email you/)).toBeVisible();

  await open(page, "/dashboard/buying");
  const row = page
    .locator("div")
    .filter({ hasText: q })
    .filter({ has: page.getByTestId("alerts-state") })
    .last();
  await expect(row.getByTestId("alerts-state")).toHaveText("Email alerts on");
  await row.getByRole("button", { name: "Turn alerts off" }).click();
  await expect(row.getByTestId("alerts-state")).toHaveText("Email alerts off");
  await page.reload();
  await expect(row.getByTestId("alerts-state")).toHaveText("Email alerts off");
  await row.getByRole("button", { name: "Turn alerts on" }).click();
  await expect(row.getByTestId("alerts-state")).toHaveText("Email alerts on");
  await row.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText(q)).toHaveCount(0);
});

test("saved search keeps the distance and the trip dates, shows them and re-opens with them", async ({
  page,
}) => {
  // Dates 40 to 43 days ahead: inside every car's booking window, past anything other tests book.
  const day = (n: number) => new Date(Date.now() + n * 86_400_000);
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  const shown = (d: Date) =>
    d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    });
  const [from, to] = [day(40), day(43)];
  await loginPatient(page, RENTER);
  await open(
    page,
    `/vehicles?where=Boise&radius_km=80&start_date=${iso(from)}&end_date=${iso(to)}`,
  );
  const save = page.getByRole("button", { name: /Save search/ }).first();
  await expect(save).toBeVisible();
  await save.click();
  await expect(page.getByText(/Saved\. We.ll email you/)).toBeVisible();
  await open(page, "/dashboard/buying");
  await expect(
    page.getByTestId("saved-extra").filter({ hasText: "miles of Boise" }).first(),
  ).toBeVisible();
  await expect(page.getByText(`${shown(from)} to ${shown(to)}`).first()).toBeVisible();
  await page
    .getByRole("link", { name: /Rent: .*Boise/ })
    .first()
    .click();
  await expect(page).toHaveURL(/where=Boise/);
  await expect(page).toHaveURL(new RegExp(`start_date=${iso(from)}`));
  await open(page, "/dashboard/buying");
  await page.getByRole("button", { name: "Delete" }).first().click();
});

test("password reset: the emailed link sets a new password once, the old one stops working", async ({
  page,
  browser,
  request,
}, info) => {
  // Forgot and reset are rate limited (5 an hour), so this runs on the computer size only.
  test.skip(info.project.name !== "desktop", "reset emails are rate limited: one run");
  const email = await signupFresh(page, "reset");
  const other = await browser.newContext();
  const visitor = await other.newPage();
  await visitor.goto("/forgot-password", { waitUntil: "networkidle" });
  await visitor.getByLabel("Email").fill(email);
  await visitor.getByRole("button", { name: "Send reset link" }).click();
  await expect(visitor.getByTestId("forgot-sent")).toContainText("If an account exists");
  const mail = await emailFor(request, email, /password/i, { has: "/reset-password?uid=" });
  const link = pathIn(mail, "/reset-password");
  const next = "Brand@2027new";
  await visitor.goto(link, { waitUntil: "networkidle" });
  await visitor.getByLabel("New password", { exact: true }).fill(next);
  await visitor.getByLabel("Confirm new password").fill(next);
  await visitor.getByRole("button", { name: "Change password" }).click();
  await expect(visitor.getByTestId("reset-done")).toBeVisible();
  await loginWith(visitor, email, FRESH_PASSWORD);
  await expect(visitor.getByText("Invalid email or password")).toBeVisible();
  await loginWith(visitor, email, next);
  await expect(visitor).toHaveURL(/\/dashboard/);
  // The same link cannot be used twice.
  await visitor.goto(link, { waitUntil: "networkidle" });
  await visitor.getByLabel("New password", { exact: true }).fill("Another@2027pass");
  await visitor.getByLabel("Confirm new password").fill("Another@2027pass");
  await visitor.getByRole("button", { name: "Change password" }).click();
  await expect(visitor.getByTestId("reset-invalid")).toBeVisible();
  await other.close();
  void PASSWORD;
});

test("delete account: password and DELETE, signed out, the login no longer works", async ({
  page,
}) => {
  const email = await signupFresh(page, "gone");
  await open(page, "/dashboard/settings");
  await page.getByRole("button", { name: "Delete my account" }).click();
  const dialog = page.getByRole("dialog", { name: /Delete your account/ });
  await dialog.getByLabel("Your password").fill(FRESH_PASSWORD);
  await dialog.getByLabel("Type DELETE to confirm").fill("DELETE");
  await dialog.getByRole("button", { name: "Permanently delete" }).click();
  await expect(page).toHaveURL(/\/$/);
  await loginWith(page, email, FRESH_PASSWORD);
  await expect(page.getByText("Invalid email or password")).toBeVisible();
});
