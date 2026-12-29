import { expect, test, type Page } from "@playwright/test";

import { addDaysIso, todayIso } from "../src/lib/times";
import { localDate, localDay, todayLocal } from "../src/lib/format";
import { forgetMessage, saveMessage, savedMessage } from "../src/lib/checkoutFlow";
import { mockApi, type Table } from "./mock-api";

/**
 * Stage 3 web screens against a pretend API: owner payouts, booking pages for both sides, messages, the
 * calendar day, sale offers, the small fixes and the admin follow-ups. Nothing here uses a real login.
 * Run the calendar tests with TZ=America/Los_Angeles and again with TZ=Asia/Kolkata.
 */
const SHOTS = process.env.SHOTS_DIR ?? "";
const TZ = process.env.TZ || "America/Los_Angeles";

const ME = {
  id: "11111111-1111-4111-8111-111111111111",
  email: "sam@example.com",
  first_name: "Sam",
  last_name: "Member",
  phone_number: "",
  role: "member",
  is_admin: false,
  is_super_admin: false,
  suspended: false,
  is_owner: true,
  country: "US",
  organizations: [],
  email_verified: true,
};
const ADMIN = { ...ME, role: "admin", is_admin: true, is_owner: false };

const BOOKING = {
  id: 12,
  vehicle: 5,
  vehicle_name: "1965 Ford Mustang",
  vehicle_image: null,
  city: "Boise",
  renter_name: "Riley Renter",
  start_at: "2027-03-08T17:00:00Z",
  end_at: "2027-03-11T17:00:00Z",
  status: "requested",
  timezone: "America/Boise",
  timezone_label: "Mountain time",
  currency: "USD",
  days: 3,
  subtotal: "600.00",
  addon_amount: "0.00",
  service_fee: "60.00",
  tax_amount: "30.00",
  tax_percent: "5",
  total_amount: "690.00",
  deposit_amount: "0.00",
  commission_amount: "60.00",
  owner_payout_amount: "540.00",
  cancellation_policy: "flexible",
  instant_book: false,
  expires_at: "2027-03-01T18:00:00Z",
  expires_text: "Mar 1, 11:00 AM MST",
  cancelled_by: "",
  cancellation_reason: "",
  refund_amount: "0.00",
  renter_message: "",
  viewer_role: "owner",
  pickup: null,
  can_pay: false,
  can_accept: true,
  money_state: "due",
  outcome_text: "",
  renter_profile: {
    first_name: "Riley",
    is_guest: false,
    license_approved: true,
    past_trips: 3,
    rating: 4.8,
    reviews: 2,
    member_since: 2025,
  },
};
const asRenter = (over: Record<string, unknown> = {}): Record<string, unknown> => ({
  ...BOOKING,
  viewer_role: "renter",
  can_accept: false,
  renter_profile: null,
  ...over,
});

function base(over: Table = {}): Table {
  return {
    "GET /api/auth/me/": { body: ME },
    "GET /api/me/todo/": { body: [] },
    "GET /api/conversations/": { body: { results: [] } },
    "GET /api/bookings/12/requirements/": {
      body: { blockers: [], licence_required: false, insurance_required: false },
    },
    ...over,
  };
}

// The signed-in pages need the access cookie to open; the pretend API answers who it belongs to.
test.beforeEach(async ({ context }) => {
  const host = new URL(test.info().project.use.baseURL ?? "http://localhost:3000").hostname;
  await context.addCookies([
    { name: "access", value: "x", domain: host, path: "/", httpOnly: true },
  ]);
});

async function shot(page: Page, name: string): Promise<void> {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true });
}

/* ---------- 4. Calendar: the day is the day, in any time zone ---------- */

// What the clock says in each zone when the UTC date is already (or still) another month.
const CLOCK: Record<string, { now: string; today: string; month: string }> = {
  "America/Los_Angeles": {
    now: "2027-02-01T04:00:00Z",
    today: "2027-01-31",
    month: "January 2027",
  },
  "Asia/Kolkata": { now: "2027-01-31T20:30:00Z", today: "2027-02-01", month: "February 2027" },
};

const OFFSET: Record<string, number> = { "America/Los_Angeles": 480, "Asia/Kolkata": -330 };

test.describe("calendar day", () => {
  test.skip(!CLOCK[TZ], "run with TZ=America/Los_Angeles or TZ=Asia/Kolkata");
  test.use({ timezoneId: TZ });

  test("plain dates stay on their own day (no UTC shift)", () => {
    // Node names Asia/Kolkata "Asia/Calcutta", so the zone is checked by its offset.
    test.skip(
      new Date("2027-01-15T00:00:00Z").getTimezoneOffset() !== OFFSET[TZ],
      "start with TZ set",
    );
    const c = CLOCK[TZ];
    expect(todayLocal(new Date(c.now))).toBe(c.today);
    expect(todayIso()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(addDaysIso("2027-01-31", 1)).toBe("2027-02-01");
    expect(addDaysIso("2027-03-13", 1)).toBe("2027-03-14");
    expect(localDate("2030-05-01")).toBe("May 1, 2030");
    expect(localDate("1990-04-02")).toBe("Apr 2, 1990");
    expect(localDay("2027-03-08T06:30:00Z", "America/Boise")).toBe("2027-03-07");
    expect(localDay("2027-03-08T06:30:00Z", "Asia/Kolkata")).toBe("2027-03-08");
  });

  test("owner calendar opens on the month of the owner's own today and shows bookings on their days", async ({
    page,
  }) => {
    const c = CLOCK[TZ];
    await page.clock.setFixedTime(new Date(c.now));
    await mockApi(
      page,
      base({
        "GET /api/vehicles/owner_calendar/": ({ url }) => {
          const from = url.searchParams.get("start") ?? "";
          const to = url.searchParams.get("end") ?? "";
          const entry = {
            vehicle_id: 5,
            kind: "booking",
            booking_id: 12,
            block_id: null,
            start_date: "2027-01-31",
            end_date: "2027-02-01",
            status: "confirmed",
            renter_first_name: "Riley",
          };
          const hit = entry.start_date <= to && entry.end_date >= from;
          return {
            body: { cars: [{ id: 5, name: "1965 Ford Mustang" }], entries: hit ? [entry] : [] },
          };
        },
      }),
    );
    await page.goto("/dashboard/calendar");
    await expect(page.getByTestId("owner-calendar")).toBeVisible();
    // The month and the highlighted day are the owner's today, not the UTC date.
    await expect(page.getByLabel("Previous month").locator("xpath=../p")).toHaveText(c.month);
    await expect(page.locator(`[data-date="${c.today}"]`)).toHaveClass(/bg-muted/);
    // The booking sits on its own first day in this month's grid.
    const first = TZ === "Asia/Kolkata" ? "2027-02-01" : "2027-01-31";
    await expect(page.locator(`[data-date="${first}"] [data-kind="booking"]`)).toHaveCount(1);
  });
});

test("the note to the owner stays with its car", () => {
  const store: Record<string, string> = {};
  (globalThis as { window?: unknown }).window = {
    sessionStorage: {
      getItem: (k: string) => store[k] ?? null,
      setItem: (k: string, v: string) => void (store[k] = v),
      removeItem: (k: string) => void delete store[k],
    },
  };
  saveMessage(5, "Can I collect it early?");
  expect(savedMessage(5)).toBe("Can I collect it early?");
  expect(savedMessage(6)).toBe("");
  forgetMessage();
  expect(savedMessage(5)).toBe("");
});

/* ---------- 1. Owner payouts ---------- */

const PAY = (
  id: number,
  state: string,
  over: Record<string, unknown> = {},
): Record<string, unknown> => ({
  id,
  booking: 10 + id,
  vehicle_name: "1965 Ford Mustang",
  trip_start: "2027-03-08T17:00:00Z",
  trip_end: "2027-03-11T17:00:00Z",
  amount: "690.00",
  currency: "USD",
  status: "succeeded",
  refunded_amount: "0.00",
  created_at: "2027-02-20T10:00:00Z",
  payout: { state, amount: "540.00", text: "Upcoming", charged: "690.00" },
  ...over,
});
const ALL_PAYMENTS = [
  PAY(1, "upcoming"),
  PAY(2, "none", {
    status: "canceled",
    payout: {
      state: "none",
      amount: "0.00",
      text: "No payout. No charge: the card hold was released.",
      charged: "0.00",
    },
  }),
  PAY(3, "on_hold", {
    payout: {
      state: "on_hold",
      amount: "540.00",
      text: "On hold: Payment disputed",
      charged: "690.00",
    },
  }),
  PAY(4, "paid", { payout: { state: "paid", amount: "540.00", text: "Paid", charged: "690.00" } }),
];
const TOTALS = { upcoming: "540.00", on_hold: "540.00", paid: "540.00" };
const SETTINGS = {
  id: 1,
  organization: 1,
  onboarding_status: "ready",
  payouts_ready: true,
  stripe_account_id: "acct_x",
  stripe_payouts_enabled: true,
  stripe_details_submitted: true,
  stripe_charges_enabled: true,
  stripe_account_country: "US",
};
function payoutsTable(): Table {
  return base({
    "GET /api/org-payouts/": { body: { results: [SETTINGS] } },
    "GET /api/payments/": ({ url }) => {
      const want = url.searchParams.get("payout");
      const list = ALL_PAYMENTS.filter(
        (p) => !want || (p.payout as { state: string }).state === want,
      );
      return { body: { count: list.length, results: list, totals: TOTALS } };
    },
  });
}

test("payouts: totals, 'No payout', no charge for a released hold, filter by state", async ({
  page,
}) => {
  await mockApi(page, payoutsTable());
  await page.goto("/dashboard/payouts");
  const totals = page.getByTestId("payout-totals");
  await expect(totals).toContainText("Upcoming");
  await expect(totals).toContainText("On hold");
  await expect(totals).toContainText("Paid");
  await expect(page.getByTestId("total-upcoming")).toHaveText("$540");
  const rows = page.locator("[data-testid=payment-row]:visible, tbody tr:visible");
  await expect(rows).toHaveCount(4);
  // The released hold: no payout, and the charge is zero.
  const released = rows.nth(1);
  await expect(released.getByTestId("payout-cell")).toContainText("No payout");
  await expect(released.getByTestId("charged")).toHaveText("$0");
  await expect(rows.nth(0).getByTestId("payout-cell")).toContainText("$540");
  await expect(rows.nth(2).getByTestId("payout-cell")).toContainText("On hold: Payment disputed");
  await shot(page, "payouts-desktop");
  await page.getByLabel("Show").selectOption("on_hold");
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText("On hold");
  await page.getByLabel("Show").selectOption("none");
  await expect(rows).toHaveCount(1);
  await expect(page.getByTestId("payout-totals")).toBeVisible();
});

/* ---------- 2. Booking pages ---------- */

test("owner request: renter summary first, Accept and Decline each ask to confirm", async ({
  page,
}) => {
  const calls = await mockApi(
    page,
    base({
      "GET /api/bookings/12/": { body: BOOKING },
      "POST /api/bookings/12/accept/": { body: { ...BOOKING, status: "awaiting_payment" } },
      "POST /api/bookings/12/decline/": { body: { ...BOOKING, status: "declined" } },
    }),
  );
  await page.goto("/dashboard/bookings/12");
  const summary = page.getByTestId("renter-summary");
  await expect(summary).toContainText("Riley");
  await expect(summary).toContainText("3 completed trips");
  await expect(summary).toContainText("Rated 4.8 (2 reviews)");
  await expect(summary).toContainText("Driver's license approved");
  await expect(summary).toContainText("Member since 2025");
  // Deadline with its zone; progress says the owner's side.
  await expect(page.getByTestId("owner-request")).toContainText("Mar 1, 11:00 AM MST");
  await expect(page.getByTestId("trip-stage-now")).toContainText("Waiting for your answer");
  await shot(page, "owner-request");

  await page.getByRole("button", { name: "Accept" }).click();
  await expect(page.getByTestId("confirm-answer")).toContainText("60 minutes to pay");
  expect(calls.log.some((c) => c.key === "POST /api/bookings/12/accept/")).toBe(false);
  await page.getByRole("button", { name: "Go back" }).click();
  expect(calls.log.some((c) => c.key === "POST /api/bookings/12/accept/")).toBe(false);

  await page.getByRole("button", { name: "Decline", exact: true }).click();
  await expect(page.getByTestId("confirm-answer")).toContainText("hold on their card is released");
  await page.getByLabel("Note to the renter (optional)").fill("Not available then");
  expect(calls.log.some((c) => c.key === "POST /api/bookings/12/decline/")).toBe(false);
  await page.getByRole("button", { name: "Yes, decline" }).click();
  await expect
    .poll(() => calls.log.find((c) => c.key === "POST /api/bookings/12/decline/")?.body)
    .toContain("Not available then");
});

test("owner accept goes through only after the confirmation", async ({ page }) => {
  const calls = await mockApi(
    page,
    base({
      "GET /api/bookings/12/": { body: BOOKING },
      "POST /api/bookings/12/accept/": { body: { ...BOOKING, status: "awaiting_payment" } },
    }),
  );
  await page.goto("/dashboard/bookings/12");
  await page.getByRole("button", { name: "Accept" }).click();
  await page.getByRole("button", { name: "Yes, accept" }).click();
  await expect
    .poll(() => calls.log.some((c) => c.key === "POST /api/bookings/12/accept/"))
    .toBe(true);
});

test("renter waiting: 'Waiting for owner' and the deadline with its zone", async ({ page }) => {
  await mockApi(page, base({ "GET /api/bookings/12/": { body: asRenter() } }));
  await page.goto("/dashboard/bookings/12");
  await expect(page.getByTestId("trip-stage-now")).toContainText("Waiting for owner");
  await expect(page.getByTestId("next-step")).toContainText("Mar 1, 11:00 AM MST");
  await expect(page.getByText("You pay")).toBeVisible();
  await shot(page, "renter-waiting");
});

test("declined: the renter sees the reason, the released hold and a link to other free cars", async ({
  page,
}) => {
  const declined = asRenter({
    status: "declined",
    money_state: "ended",
    expires_text: "",
    outcome_text:
      "The owner did not approve this booking. Reason: Not available then. You were not charged: the hold on your card is released (your bank may take a few days to show it).",
  });
  await mockApi(page, base({ "GET /api/bookings/12/": { body: declined } }));
  await page.goto("/dashboard/bookings/12");
  const out = page.getByTestId("outcome");
  await expect(out).toContainText("Reason: Not available then");
  await expect(out).toContainText("hold on your card is released");
  await expect(page.getByTestId("other-cars")).toHaveAttribute(
    "href",
    "/vehicles?start_date=2027-03-08&end_date=2027-03-11",
  );
  await expect(page.getByText("You pay")).toHaveCount(0);
  await shot(page, "renter-declined");
});

test("ended bookings never show 'Renter pays' or 'Your payout' as due (owner)", async ({
  page,
}) => {
  const ended = {
    ...BOOKING,
    status: "cancelled",
    money_state: "ended",
    can_accept: false,
    cancelled_by: "renter",
    outcome_text: "This booking was canceled by the renter. No payout for this booking.",
  };
  await mockApi(page, base({ "GET /api/bookings/12/": { body: ended } }));
  await page.goto("/dashboard/bookings/12");
  await expect(page.getByTestId("outcome")).toContainText("No payout for this booking");
  await expect(page.getByText("Your payout")).toHaveCount(0);
  await expect(page.getByText("Renter pays")).toHaveCount(0);
  await expect(page.getByText(/Paid out 24 hours/)).toHaveCount(0);
});

test("booking cards show the outcome of an ended booking and the deadline of a waiting one", async ({
  page,
}) => {
  await mockApi(
    page,
    base({
      "GET /api/bookings/": {
        body: [
          { ...asRenter(), id: 1 },
          {
            ...asRenter(),
            id: 2,
            status: "declined",
            money_state: "ended",
            expires_text: "",
            outcome_text: "The owner did not approve this booking. You were not charged.",
          },
        ],
      },
    }),
  );
  await page.goto("/dashboard/renting");
  await expect(page.getByTestId("card-deadline")).toContainText("Mar 1, 11:00 AM MST");
  await page.getByRole("tab", { name: "Past" }).click();
  await expect(page.getByTestId("card-outcome")).toContainText("You were not charged");
});

/* ---------- 3. Messages ---------- */

test("a sent message appears at once, before the server answers", async ({ page }) => {
  const msgs = [
    {
      id: 1,
      body: "Can I collect it early?",
      created_at: "2027-02-20T10:00:00Z",
      is_mine: false,
      sender_name: "Riley",
    },
  ];
  await mockApi(
    page,
    base({
      "GET /api/conversations/7/": {
        body: {
          id: 7,
          booking: 12,
          sale_listing: null,
          subject: { type: "booking", id: 12, title: "1965 Ford Mustang" },
          other_party: { id: 2, first_name: "Riley" },
          unread_count: 0,
          last_message: "",
          last_message_at: null,
          blocked: false,
        },
      },
      "GET /api/conversations/7/messages/": { body: msgs },
      "POST /api/conversations/7/messages/": {
        body: {
          id: 2,
          body: "Yes, from 9",
          created_at: "2027-02-20T10:05:00Z",
          is_mine: true,
          sender_name: "Sam",
        },
      },
    }),
  );
  // The answer to Send comes slowly; the message must already be there.
  await page.route("**/api/conversations/7/messages/", async (route) => {
    if (route.request().method() === "POST") await new Promise((r) => setTimeout(r, 1500));
    await route.fallback();
  });
  await page.goto("/dashboard/messages/7");
  // The booking-request note is the first message of this booking's conversation.
  await expect(page.getByText("Can I collect it early?")).toBeVisible();
  await page.getByLabel("Message").fill("Yes, from 9");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText("Yes, from 9")).toBeVisible({ timeout: 700 });
  await expect(page.getByLabel("Message")).toHaveValue("");
  await shot(page, "messages");
});

/* ---------- 5. Sale offers ---------- */

const LISTING = {
  id: 5,
  title: "1979 Mercury Cougar XR-7",
  year: 1979,
  make: "Mercury",
  model: "Cougar",
  trim: "",
  era: "",
  description: "",
  mileage: 61000,
  distance_unit: "mi",
  transmission: "automatic",
  country: "US",
  state: "ID",
  city: "Boise",
  asking_price: "12000.00",
  currency: "USD",
  negotiable: true,
  vin_masked: "",
  title_status: "clean",
  condition_report: "",
  service_history: "",
  status: "under_offer",
  published_at: "2027-01-01T00:00:00Z",
  images: [],
  vin: "",
  publish_issues: [],
  open_offer_count: 0,
};
const OFFER = {
  id: 9,
  listing: 5,
  listing_title: "1979 Mercury Cougar XR-7",
  listing_status: "active",
  made_by: "buyer",
  parent: null,
  amount: "10500.00",
  currency: "USD",
  message: "",
  status: "pending",
  expires_at: "2027-03-01T00:00:00Z",
  created_at: "2027-02-20T10:00:00Z",
  viewer_party: "seller",
  can_respond: true,
  contacts: null,
  buyer_name: "Bo Buyer",
  asking_price: "12000.00",
  closed_reason: "",
};

test("seller: asking price beside the offer, Accept asks to confirm, Reopen asks for a reason", async ({
  page,
}) => {
  const calls = await mockApi(
    page,
    base({
      "GET /api/sale-listings/5/": { body: LISTING },
      "GET /api/sale-listings/5/offers/": { body: [OFFER] },
      "GET /api/sale-listings/5/documents/": { body: [] },
      "POST /api/offers/9/accept/": { body: { ...OFFER, status: "accepted" } },
      "POST /api/sale-listings/5/reopen/": { body: { ...LISTING, status: "active" } },
    }),
  );
  await page.goto("/dashboard/selling/5");
  await expect(page.getByTestId("asking-price")).toContainText("Asking price: $12,000");
  await page.getByRole("button", { name: "Accept" }).click();
  await expect(page.getByTestId("confirm-offer")).toContainText("$10,500");
  expect(calls.log.some((c) => c.key === "POST /api/offers/9/accept/")).toBe(false);
  await page.getByRole("button", { name: "Go back" }).click();
  expect(calls.log.some((c) => c.key === "POST /api/offers/9/accept/")).toBe(false);
  await page.getByRole("button", { name: "Accept" }).click();
  await page.getByRole("button", { name: "Yes, accept" }).click();
  await expect.poll(() => calls.log.some((c) => c.key === "POST /api/offers/9/accept/")).toBe(true);

  await page.getByRole("button", { name: "Deal fell through: reopen" }).click();
  const send = page.getByRole("button", { name: "Reopen the listing" });
  await expect(send).toBeDisabled();
  await page.getByLabel(/Why is the deal not going ahead/).fill("The buyer could not get a loan");
  await shot(page, "offers-reopen");
  await send.click();
  await expect
    .poll(() => calls.log.find((c) => c.key === "POST /api/sale-listings/5/reopen/")?.body)
    .toContain("The buyer could not get a loan");
});

const BUYER_TABLE = (): Table =>
  base({
    "GET /api/offers/": {
      body: {
        results: [
          {
            ...OFFER,
            viewer_party: "buyer",
            can_respond: false,
            status: "cancelled",
            closed_reason: "The buyer could not get a loan, so the sale is not going ahead.",
          },
        ],
      },
    },
    "GET /api/favorites/": { body: [] },
    "GET /api/saved-searches/": { body: [] },
  });

test("buyer sees the asking price and why the deal was closed", async ({ page }) => {
  await mockApi(page, BUYER_TABLE());
  await page.goto("/dashboard/buying");
  await expect(page.getByTestId("asking-price")).toContainText("$12,000");
  await expect(page.getByTestId("closed-reason")).toContainText("could not get a loan");
  await shot(page, "offers-buyer");
});

/* ---------- 6. Small fixes ---------- */

test("review form: no rating chosen, Post review stays off until one is", async ({ page }) => {
  await mockApi(
    page,
    base({
      "GET /api/bookings/12/": {
        body: asRenter({
          status: "completed",
          completed_at: "2027-03-12T10:00:00Z",
          money_state: "due",
          expires_text: "",
        }),
      },
      "GET /api/bookings/12/reviews/": { body: [] },
    }),
  );
  await page.goto("/dashboard/bookings/12");
  const stars = page.getByRole("button", { name: /^[1-5] stars?$/ });
  await expect(stars).toHaveCount(5);
  for (let i = 0; i < 5; i++) await expect(stars.nth(i)).toHaveAttribute("aria-pressed", "false");
  const post = page.getByRole("button", { name: "Post review" });
  await expect(post).toBeDisabled();
  await stars.nth(3).click();
  await expect(post).toBeEnabled();
});

test("log in: the button is directly under the fields, the links come after it", async ({
  page,
}) => {
  await mockApi(page, {});
  await page.goto("/login");
  const pw = page.getByLabel("Password", { exact: true });
  const button = page.getByRole("button", { name: "Log in", exact: true });
  await expect(button).toBeVisible();
  const p = (await pw.boundingBox())!;
  const b = (await button.boundingBox())!;
  const l = (await page.getByTestId("login-links").boundingBox())!;
  expect(b.y).toBeGreaterThanOrEqual(p.y + p.height);
  expect(b.y - (p.y + p.height)).toBeLessThan(160);
  expect(l.y).toBeGreaterThanOrEqual(b.y + b.height - 1);
});

test("a trip link with no session offers 'Resend my trip link'", async ({ page }) => {
  const calls = await mockApi(page, {
    "GET /api/guest/trip/": { status: 401, body: { detail: "no" } },
    "POST /api/guest/trip/lost/": { body: { detail: "ok" } },
  });
  await page.goto("/trip/oldtoken123");
  await expect(page.getByText(/not valid any more/)).toBeVisible();
  await page.getByLabel("Email").fill("guest@example.com");
  await page.getByRole("button", { name: "Resend my trip link" }).click();
  await expect(page.getByText(/we sent their links/)).toBeVisible();
  expect(calls.log.find((c) => c.key === "POST /api/guest/trip/lost/")?.body).toContain(
    "guest@example.com",
  );
});

/* ---------- 7. Admin follow-ups ---------- */

const LICENSE = {
  id: 1,
  hold_deadline: null,
  user_email: "riley@example.com",
  legal_name: "Riley Renter",
  license_number_masked: "****4821",
  issuing_country: "US",
  issuing_region: "ID",
  expiry_date: "2030-05-01",
  date_of_birth: "1990-04-02",
  has_front_image: true,
  warnings: [],
  status: "pending",
  rejection_reason: "",
  submission_count: 1,
  submitted_at: "2027-02-01T10:00:00Z",
  booking: {
    id: 12,
    status: "held",
    start_at: "2027-03-08T17:00:00Z",
    end_at: "2027-03-11T17:00:00Z",
    vehicle: "1965 Ford Mustang",
  },
};
function adminTable(over: Table = {}): Table {
  return {
    "GET /api/auth/me/": { body: { ...ADMIN, is_super_admin: true } },
    // The menu counts do not say who is a super admin any more: the signed-in user does.
    "GET /api/admin/counts/": {
      body: {
        approvals: 1,
        bookings: 0,
        claims: 0,
        reports: 0,
        people: 0,
        cars: 0,
        listings: 0,
        money: 0,
      },
    },
    "GET /api/licenses/": { body: { results: [LICENSE] } },
    ...over,
  };
}

test("approvals: the license shows its car, dates and a link to the booking; fields sit compactly", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  await mockApi(page, adminTable());
  // A tall document image, so the grid row beside it would have stretched.
  await page.route("**/api/licenses/1/document/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "image/svg+xml",
      headers: { "access-control-allow-origin": "*" },
      body: `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="1400"><rect width="400" height="1400" fill="#ddd"/></svg>`,
    }),
  );
  await page.goto("/admin/approvals");
  const article = page.getByRole("article");
  await expect(article).toContainText("Needed for");
  await expect(article).toContainText("1965 Ford Mustang, Mar 8, 2027 to Mar 11, 2027");
  await expect(article.getByRole("link", { name: "booking #12" })).toHaveAttribute(
    "href",
    /\/admin\/bookings\/12/,
  );
  // Fields stay close together: no row is much taller than its text.
  const fields = article.locator("dl > div");
  const n = await fields.count();
  expect(n).toBeGreaterThanOrEqual(6);
  let prev = (await fields.nth(0).boundingBox())!;
  for (let i = 1; i < n; i++) {
    const box = (await fields.nth(i).boundingBox())!;
    if (box.y > prev.y + 1)
      expect(box.y - (prev.y + prev.height), `gap before field ${i}`).toBeLessThan(40);
    prev = box;
  }
  await shot(page, "approvals-desktop");
});

test("admin menu follows me.is_super_admin", async ({ page }) => {
  await mockApi(page, adminTable());
  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
  const menu = page.locator('button[aria-controls="admin-menu"]');
  if (await menu.isVisible()) {
    await expect(async () => {
      if ((await menu.getAttribute("aria-expanded")) !== "true") await menu.click();
      await expect(menu).toHaveAttribute("aria-expanded", "true", { timeout: 1000 });
    }).toPass();
  }
  await expect(
    page.getByRole("link", { name: "Admin team" }).locator("visible=true").first(),
  ).toBeVisible();
});

test("admin bookings: search, dates and sort go to the server", async ({ page }) => {
  const urls: string[] = [];
  await mockApi(
    page,
    adminTable({
      "GET /api/bookings/": ({ url }) => {
        urls.push(url.search);
        return { body: [{ ...BOOKING, viewer_role: "admin" }] };
      },
      "GET /api/admin/suspended-trips/": { body: [] },
    }),
  );
  await page.goto("/admin/bookings");
  await expect(page.getByRole("table", { name: "Bookings" })).toContainText("Mustang");
  await page.getByRole("searchbox", { name: "Search", exact: true }).fill("Riley");
  await expect(page).toHaveURL(/q=Riley/);
  await page.getByLabel("Pickup from").fill("2027-03-01");
  await expect(page).toHaveURL(/from=2027-03-01/);
  await page.getByLabel("Pickup before").fill("2027-04-01");
  await expect(page).toHaveURL(/to=2027-04-01/);
  const sortBy = page.getByLabel("Sort by");
  if (await sortBy.isVisible()) await sortBy.selectOption("start_at");
  else await page.getByRole("button", { name: /^Pickup/ }).click();
  const lastQuery = (): Record<string, string> =>
    Object.fromEntries(new URLSearchParams(urls[urls.length - 1] ?? "").entries());
  await expect
    .poll(lastQuery)
    .toEqual({ scope: "all", q: "Riley", from: "2027-03-01", to: "2027-04-01", sort: "start_at" });
});

/* ---------- Resize from 300x500 to 1700x1000 ---------- */

const STEP_W = Number(process.env.S3_W ?? 100);
const STEP_H = Number(process.env.S3_H ?? 100);

async function fits(page: Page, what: string): Promise<void> {
  const problems = await page.evaluate(() => {
    const out: string[] = [];
    const iw = window.innerWidth;
    if (document.documentElement.scrollWidth > iw)
      out.push(`sideways scroll ${document.documentElement.scrollWidth}>${iw}`);
    const inScroller = (el: Element): boolean => {
      for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) {
        const o = getComputedStyle(e);
        if (/(auto|scroll)/.test(o.overflowX) && e.scrollWidth > e.clientWidth + 1) return true;
      }
      return false;
    };
    const sel =
      "main h1, main h2, main h3, main p, main dt, main dd, main a, main button, main label, main li, main th, main td";
    const leaves = Array.from(document.querySelectorAll<HTMLElement>(sel)).filter((el) => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return (
        r.width > 2 &&
        r.height > 2 &&
        s.visibility !== "hidden" &&
        s.display !== "none" &&
        !el.closest("[aria-hidden=true],[inert]")
      );
    });
    if (leaves.length < 4) out.push(`only ${leaves.length} elements found to check`);
    for (const el of leaves) {
      const r = el.getBoundingClientRect();
      if ((r.right > iw + 1 || r.left < -1) && !inScroller(el))
        out.push(`cut off: ${el.tagName} "${(el.textContent ?? "").trim().slice(0, 30)}"`);
    }
    // Text that overlaps other text: two innermost elements (not nested) whose boxes cross.
    const texts = leaves.filter(
      (el) =>
        !el.querySelector("p,dt,dd,a,button,li,label,h1,h2,h3,td,th") &&
        (el.textContent ?? "").trim(),
    );
    for (let i = 0; i < texts.length && out.length < 6; i++)
      for (let j = i + 1; j < texts.length; j++) {
        const a = texts[i].getBoundingClientRect();
        const b = texts[j].getBoundingClientRect();
        const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (w > 3 && h > 3 && !texts[i].contains(texts[j]) && !texts[j].contains(texts[i]))
          out.push(
            `overlap: "${(texts[i].textContent ?? "").trim().slice(0, 20)}" and "${(texts[j].textContent ?? "").trim().slice(0, 20)}"`,
          );
      }
    return out;
  });
  expect(problems, `${what}: ${problems.join("; ")}`).toEqual([]);
}

async function resize(page: Page, what: string): Promise<void> {
  const problems: string[] = [];
  let flip = false;
  for (let w = 300; w <= 1700; w += STEP_W) {
    const hs: number[] = [];
    for (let h = 500; h <= 1000; h += STEP_H) hs.push(h);
    if (flip) hs.reverse();
    flip = !flip;
    for (const h of hs) {
      await page.setViewportSize({ width: w, height: h });
      await page.waitForTimeout(60);
      try {
        await fits(page, what);
      } catch (e) {
        problems.push(`${w}x${h}: ${(e as Error).message.split("\n")[0]}`);
      }
    }
  }
  expect(problems, problems.slice(0, 12).join("\n")).toEqual([]);
}

test.describe("resize 300x500 to 1700x1000", () => {
  test.skip(({ viewport }) => (viewport?.width ?? 0) < 1000, "the window is resized in the test");
  test.setTimeout(240_000);

  test("payouts page", async ({ page }) => {
    await mockApi(page, payoutsTable());
    await page.goto("/dashboard/payouts");
    await expect(page.getByTestId("payout-totals")).toBeVisible();
    await resize(page, "payouts");
    await page.setViewportSize({ width: 360, height: 800 });
    await shot(page, "payouts-phone");
  });
  test("booking page, owner", async ({ page }) => {
    await mockApi(page, base({ "GET /api/bookings/12/": { body: BOOKING } }));
    await page.goto("/dashboard/bookings/12");
    await expect(page.getByTestId("renter-summary")).toBeVisible();
    await resize(page, "owner booking");
  });
  test("booking page, renter", async ({ page }) => {
    await mockApi(
      page,
      base({
        "GET /api/bookings/12/": {
          body: asRenter({
            status: "declined",
            money_state: "ended",
            outcome_text:
              "The owner did not approve this booking. Reason: Not available then. You were not charged: the hold on your card is released.",
          }),
        },
      }),
    );
    await page.goto("/dashboard/bookings/12");
    await expect(page.getByTestId("outcome")).toBeVisible();
    await resize(page, "renter booking");
  });
  test("offers page", async ({ page }) => {
    await mockApi(page, BUYER_TABLE());
    await page.goto("/dashboard/buying");
    await expect(page.getByTestId("closed-reason")).toBeVisible();
    await resize(page, "offers");
  });
  test("log in", async ({ page }) => {
    await mockApi(page, {});
    await page.goto("/login");
    await expect(page.getByRole("button", { name: "Log in", exact: true })).toBeVisible();
    await resize(page, "login");
  });
});
