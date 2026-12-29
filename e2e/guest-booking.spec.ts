import { expect, test, type Page } from "@playwright/test";

import { zoneName } from "../src/lib/zones";
import { booking, checkoutInfo, mockApi, QUOTE } from "./mock-api";

/**
 * Guest booking, the card hold and the trip link, against a pretend API (no backend needed).
 * The same screens are checked against the real API in the journeys.
 */
test.beforeEach(({}, info) => {
  test.skip(info.project.name !== "desktop", "one size is enough for these");
});

/** Answers what is on screen (any step), then presses Continue, until the last button. */
async function walk(page: Page, last: string, steps: Record<string, () => Promise<void>> = {}) {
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
  };
  for (let i = 0; i < 12; i++) {
    await page.getByTestId("wizard-content").waitFor();
    await expect(page.locator("[data-part][data-on]").first()).toBeVisible();
    const id = (await page.getByTestId("checkout-form").getAttribute("data-step")) ?? "";
    await steps[id]?.();
    for (const [label, value] of Object.entries(text)) {
      const f = page.getByLabel(label, { exact: true });
      if ((await f.count()) && (await f.isVisible()) && (await f.isEnabled())) await f.fill(value);
    }
    const box = page.getByRole("checkbox");
    if ((await box.count()) && (await box.first().isVisible())) await box.first().check();
    const done = page.getByRole("button", { name: last, exact: true });
    if (await done.isVisible()) {
      await done.click();
      return;
    }
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await expect(page.getByTestId("checkout-form")).not.toHaveAttribute("data-step", id);
  }
  throw new Error("never reached " + last);
}

const CHECKOUT = "/checkout?vehicle=5&start_date=2026-03-08&end_date=2026-03-11";

test("time zones read as plain names, never an IANA name", () => {
  expect(zoneName("America/Boise")).toBe("Mountain time");
  expect(zoneName("America/Phoenix")).toBe("Mountain time");
  expect(zoneName("America/Los_Angeles")).toBe("Pacific time");
  expect(zoneName("America/Chicago")).toBe("Central time");
  expect(zoneName("America/New_York")).toBe("Eastern time");
  expect(zoneName("America/Toronto")).toBe("Eastern time");
  expect(zoneName("America/Halifax")).toBe("Atlantic time");
  expect(zoneName("America/St_Johns")).toBe("Newfoundland time");
  expect(zoneName("America/Anchorage")).toBe("Alaska time");
  expect(zoneName("Pacific/Honolulu")).toBe("Hawaii time");
  expect(zoneName("Mars/Olympus")).not.toContain("/");
});

test("logged out: car, dates and total with three choices, nothing lost on the way", async ({
  page,
}) => {
  await mockApi(page, { "GET /api/checkout/": { body: checkoutInfo() } });
  await page.goto(CHECKOUT);
  await expect(page.getByRole("heading", { name: "How do you want to continue?" })).toBeVisible();
  await expect(page.getByText("1965 Ford Mustang")).toBeVisible();
  await expect(page.getByTestId("checkout-when")).toContainText("10:00 AM, Mountain time");
  // The time zone is said once, at the end.
  const when = (await page.getByTestId("checkout-when").textContent()) ?? "";
  expect(when.split("Mountain time").length - 1, `zone said once in "${when}"`).toBe(1);
  expect(when).toMatch(/^Mar 8, 2026, 10:00 AM to Mar 11, 2026, 10:00 AM, Mountain time$/);
  await expect(page.getByTestId("checkout-total")).toContainText("$690");
  await expect(page.getByRole("button", { name: "Continue as guest" })).toBeVisible();
  const login = await page
    .getByRole("main")
    .getByRole("link", { name: "Log in" })
    .getAttribute("href");
  const signup = await page
    .getByRole("main")
    .getByRole("link", { name: "Sign up" })
    .getAttribute("href");
  for (const href of [login!, signup!]) {
    const next = new URL(href, "http://x").searchParams.get("next")!;
    expect(next).toContain("/checkout?vehicle=5&start_date=2026-03-08&end_date=2026-03-11");
  }
  expect(signup).toContain("mode=signup");
});

test("guest checkout asks only for what this booking needs", async ({ page }) => {
  await mockApi(page, {
    "GET /api/checkout/": {
      body: checkoutInfo({
        needs: { license: false, insurance: false, phone: true, name: true },
        vehicle: {
          id: 5,
          name: "Chauffeured Packard",
          image: null,
          city: "Boise",
          instant_book: false,
          drive_mode: "chauffeur_only",
          min_renter_age: 18,
        },
      }),
    },
  });
  await page.setViewportSize({ width: 1600, height: 1200 });
  await page.goto(`${CHECKOUT}&guest=1&step=details`);
  await expect(page.getByLabel("First name")).toBeVisible();
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(page.getByLabel("Mobile phone")).toBeVisible();
  await expect(page.getByLabel("Driver's license number")).toHaveCount(0);
  await expect(page.getByLabel("Insurer")).toHaveCount(0);
  await page.goto(`${CHECKOUT}&guest=1&step=message`);
  await expect(page.getByLabel("Message to the owner (optional)")).toBeVisible();
  await expect(page.getByRole("button", { name: "Continue to card" })).toBeDisabled(); // Terms first
  await page.getByRole("checkbox").check();
  await expect(page.getByRole("button", { name: "Continue to card" })).toBeEnabled();
});

test("self-drive with insurance needed shows the license and the insurance, plus sample documents on QA", async ({
  page,
}) => {
  const calls = await mockApi(page, {
    "GET /api/checkout/": {
      body: checkoutInfo({
        needs: { license: true, insurance: true, phone: true, name: true },
        qa_tools: true,
      }),
    },
    "POST /api/guest/bookings/": ({ body }) => ({
      status: 201,
      body: {
        booking: booking(),
        trip_token: "tok123",
        trip_link: "/trip/tok123",
        payment_window_minutes: 20,
        _seen: body?.includes("use_sample_documents") ?? false,
      },
    }),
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
  });
  await page.setViewportSize({ width: 1600, height: 1200 });
  await page.goto(`${CHECKOUT}&guest=1&step=details`);
  await walk(page, "Continue to card", {
    license: async () => {
      await expect(page.getByLabel("Driver's license number")).toBeVisible();
      await page.getByRole("button", { name: "Use sample documents" }).click();
      await expect(page.getByLabel("Driver's license number")).toBeDisabled();
    },
    insurance: async () => {
      await expect(page.getByLabel("Insurer")).toBeVisible();
    },
  });
  await expect(page).toHaveURL(/\/trip\/tok123$/);
  const post = calls.log.find((c) => c.key === "POST /api/guest/bookings/")!;
  expect(post.body).toContain("use_sample_documents");
  // The private link is on screen on QA, with the note; the token is in sessionStorage only.
  await expect(page.getByTestId("qa-trip-link")).toContainText("/trip/tok123");
  await expect(page.getByTestId("qa-trip-link")).toContainText(
    "Test site: emails go to the test mailbox. This is the private link the guest would get by email.",
  );
  expect(await page.evaluate(() => window.sessionStorage.getItem("vrc:trip-token"))).toBe("tok123");
  expect(await page.evaluate(() => window.localStorage.length)).toBe(0);
  // Every guest call carries the trip link.
  const trip = calls.log.find((c) => c.key === "GET /api/guest/trip/")!;
  expect(trip.headers.authorization).toBe("Trip tok123");
});

test("card step: the test box appears only in test mode, and a decline lets you try another card", async ({
  page,
}) => {
  let outcome = "";
  let status = "pending";
  let payments = 0;
  await mockApi(page, {
    "GET /api/guest/trip/": () => ({
      body: {
        booking: booking({
          status: status === "authorized" ? "held" : "awaiting_payment",
          awaiting: ["owner", "license"],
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
      body: booking({ status: "held", awaiting: ["owner", "license"] }),
    }),
  });
  await page.goto("/trip/tok123");
  const box = page.getByTestId("test-payment-box");
  await expect(box.getByRole("heading", { name: "Test payment, no real money" })).toBeVisible();
  await expect(page.getByTestId("hold-text")).toContainText("We hold $690.00 now");
  // Declined card: a plain message and a way to try another.
  await box.getByRole("button", { name: "Decline (test)" }).click();
  await expect(page.getByTestId("card-step").getByRole("alert")).toContainText(
    "Your card was declined, so nothing was charged.",
  );
  expect(outcome).toBe("decline");
  status = "pending";
  await page.getByRole("button", { name: "Try another card" }).click();
  await page.getByTestId("test-payment-box").getByRole("button", { name: "Pay (test)" }).click();
  expect(outcome).toBe("success");
  await expect(page.getByTestId("held-notice")).toContainText(
    "Card held. Waiting for: owner, license",
  );
  await expect(page.getByTestId("held-notice")).toContainText("only when the owner approves");
});

test("without test mode there is no test box (Stripe's own form is used)", async ({ page }) => {
  await page.route("https://js.stripe.com/**", (route) =>
    route.fulfill({
      contentType: "application/javascript",
      body: `window.Stripe=function(){return{elements:function(){return{create:function(){return{mount:function(t){t.innerHTML='<div data-testid="fake-card">card</div>'},unmount:function(){}}}}},confirmPayment:function(){return Promise.resolve({})}}}`,
    }),
  );
  await mockApi(page, {
    "GET /api/guest/trip/": {
      body: {
        booking: booking(),
        payment: null,
        license_status: null,
        insurance_status: null,
        conversation_id: null,
        can_cancel: true,
        can_add_password: false,
      },
    },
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
      body: {
        id: 31,
        status: "pending",
        provider_data: { client_secret: "cs_x", publishable_key: "pk_test_x" },
      },
    },
  });
  await page.goto("/trip/tok123");
  await expect(page.getByTestId("fake-card")).toBeVisible();
  await expect(page.getByTestId("test-payment-box")).toHaveCount(0);
  await expect(page.getByTestId("hold-text")).toBeVisible();
  await expect(page.getByRole("button", { name: "Pay now" })).toBeVisible();
});

test("trip page: keep trips and lost link handle every answer, and never mention an account", async ({
  page,
}) => {
  let proven = false;
  const keep = { status: "email_sent" };
  await mockApi(page, {
    "GET /api/guest/trip/": () => ({
      body: {
        booking: booking({ status: "confirmed" }),
        payment: null,
        license_status: "approved",
        insurance_status: null,
        conversation_id: null,
        can_cancel: true,
        can_add_password: true,
        link_proven: proven,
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
    "GET /api/bookings/12/checks/": { body: [] },
    "POST /api/guest/trip/keep/": () => ({ body: keep }),
    "POST /api/guest/trip/lost/": {
      body: { detail: "If that email has guest trips, we sent their links to it." },
    },
  });
  await page.goto("/trip/tok123");
  await expect(page.getByTestId("trip-when")).toContainText("10:00 AM, Mountain time");
  await expect(page.getByTestId("trip-when")).not.toContainText("America/");
  // Link not proven: a button that emails a link, no password field.
  await expect(page.getByTestId("keep-trips").getByLabel("Password")).toHaveCount(0);
  await page.getByRole("button", { name: "Email me a link to finish" }).click();
  await expect(page.getByText("We sent an email to finish.")).toBeVisible();
  // Proven link: a password field.
  proven = true;
  await page.reload();
  await page.getByTestId("keep-trips").getByLabel("Password").fill("a-long-password");
  await page.getByRole("button", { name: "Keep my trips" }).click();
  await expect(page.getByText("We sent an email to finish.")).toBeVisible();

  await page.goto("/trip");
  await page.getByLabel("Email").fill("someone@example.com");
  await page.getByRole("button", { name: "Resend my trip link" }).click();
  await expect(
    page.getByText("If that email has guest trips, we sent their links to it."),
  ).toBeVisible();
});

test("owner: a held booking waiting for the owner shows Accept and Decline with the deadline", async ({
  page,
}) => {
  const deadline = new Date(Date.now() + 20 * 3600_000).toISOString();
  const calls = await mockApi(page, {
    "GET /api/auth/me/": {
      body: {
        id: "1",
        email: "o@example.com",
        first_name: "Olive",
        last_name: "Owner",
        phone_number: "",
        role: "member",
        is_admin: false,
        is_owner: true,
        country: "US",
        organizations: [],
        email_verified: true,
      },
    },
    "GET /api/bookings/12/": {
      body: booking({
        viewer_role: "owner",
        status: "held",
        can_accept: true,
        awaiting: ["owner", "license"],
        expires_at: deadline,
      }),
    },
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
    "GET /api/vehicles/5/": { body: { id: 5, owner: { name: "Olive Owner" } } },
    "GET /api/conversations/": { body: [] },
    "POST /api/bookings/12/accept/": { body: booking({ status: "held" }) },
  });
  await page.context().addCookies([{ name: "access", value: "x", url: "http://localhost:3000" }]);
  await page.goto("/dashboard/bookings/12");
  await expect(page.getByRole("heading", { name: "New request" })).toBeVisible();
  await expect(page.getByText("Decide by")).toBeVisible();
  await expect(page.getByRole("button", { name: "Decline" })).toBeVisible();
  await page.getByRole("button", { name: "Accept" }).click();
  await expect
    .poll(() => calls.log.some((c) => c.key === "POST /api/bookings/12/accept/"))
    .toBe(true);
});

test("admin licenses: the card-held deadline shows and the API order is kept", async ({ page }) => {
  const lic = (id: number, name: string, deadline: string | null) => ({
    id,
    user_email: "x@example.com",
    legal_name: name,
    license_number_masked: "***1234",
    issuing_country: "US",
    issuing_region: "ID",
    expiry_date: "2030-01-01",
    date_of_birth: "1990-01-01",
    has_front_image: true,
    status: "pending",
    rejection_reason: "",
    submission_count: 1,
    hold_deadline: deadline,
  });
  await mockApi(page, {
    "GET /api/auth/me/": {
      body: {
        id: "9",
        email: "a@example.com",
        first_name: "Ann",
        last_name: "Admin",
        phone_number: "",
        role: "admin",
        is_admin: true,
        is_owner: false,
        country: "US",
        organizations: [],
        email_verified: true,
      },
    },
    "GET /api/licenses/": {
      body: [
        lic(2, "Held First", new Date(Date.now() + 3600_000).toISOString()),
        lic(1, "No Hold", null),
      ],
    },
    "GET /api/kyc/": { body: [] },
    "GET /api/policies/": { body: [] },
    "GET /api/booking-insurance/": { body: [] },
  });
  await page.context().addCookies([{ name: "access", value: "x", url: "http://localhost:3000" }]);
  await page.goto("/admin/approvals");
  await page.getByRole("tab", { name: "Licenses" }).click();
  await expect(page.getByTestId("hold-deadline")).toHaveCount(1);
  await expect(page.getByTestId("hold-deadline")).toContainText("Card held, decide by");
  const names = await page.locator("p.font-medium").allTextContents();
  expect(names[0]).toContain("Held First");
  expect(QUOTE.total).toBe("690.00");
});
