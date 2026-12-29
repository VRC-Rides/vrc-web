import { expect, test, type Page, type Route } from "@playwright/test";

import { login, open, photoFile } from "./fixtures";

// Pickup, return and damage claims: what the screens do with the answers of the booking API. The
// sign-in is real; the booking and claim answers are made up so each case is exact.
test.skip(({ viewport }) => (viewport?.width ?? 0) < 800, "these run on desktop only");

const cors = (route: Route): Record<string, string> => ({
  "access-control-allow-origin": route.request().headers()["origin"] ?? "http://localhost:3000",
  "access-control-allow-credentials": "true",
  "access-control-allow-headers": "*",
  "access-control-allow-methods": "GET,POST,PATCH,OPTIONS",
});

interface Sent {
  method: string;
  path: string;
  body: string;
}

/** Answers every call matching `match` from `answer`, and keeps what was sent. */
async function mock(
  page: Page,
  match: RegExp,
  answer: (req: Sent) => { status?: number; body: unknown },
): Promise<Sent[]> {
  const sent: Sent[] = [];
  await page.route(match, async (route) => {
    const req = route.request();
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors(route) });
    const call = {
      method: req.method(),
      path: new URL(req.url()).pathname + new URL(req.url()).search,
      body: req.postData() ?? "",
    };
    sent.push(call);
    const reply = answer(call);
    return route.fulfill({
      status: reply.status ?? 200,
      headers: cors(route),
      contentType: "application/json",
      body: JSON.stringify(reply.body),
    });
  });
  return sent;
}

const NONE = { renter: null, owner: null, differ: false };
const record = (n: number, over: Record<string, unknown> = {}): Record<string, unknown> => ({
  id: n,
  odometer: 41000,
  fuel_level: 50,
  confirms_other: false,
  original_odometer: null,
  correction_note: "",
  difference_accepted: false,
  created_at: new Date().toISOString(),
  photos: [
    { id: n * 10 + 1, kind: "car" },
    { id: n * 10 + 2, kind: "car" },
    { id: n * 10 + 3, kind: "odometer" },
  ],
  ...over,
});

function booking(over: Record<string, unknown>): Record<string, unknown> {
  const start = new Date(Date.now() + 2 * 3600_000).toISOString();
  const end = new Date(Date.now() + 3 * 864e5).toISOString();
  return {
    id: 777,
    vehicle: 2,
    vehicle_name: "1977 Cadillac DeVille",
    vehicle_image: null,
    city: "Boise",
    renter_name: "Riley D",
    start_at: start,
    end_at: end,
    status: "confirmed",
    timezone: "America/Boise",
    currency: "USD",
    days: 3,
    subtotal: "420.00",
    addon_amount: "0.00",
    service_fee: "30.00",
    tax_amount: "0.00",
    tax_percent: "0",
    total_amount: "450.00",
    deposit_amount: "0.00",
    cancellation_policy: "flexible",
    instant_book: true,
    expires_at: null,
    cancelled_by: "",
    cancellation_reason: "",
    refund_amount: "0",
    renter_message: "",
    viewer_role: "renter",
    pickup: null,
    can_pay: false,
    deposit_state: "none",
    deposit_text: "No deposit is held for this car.",
    claim: null,
    can_open_claim: false,
    deposit_missing_at_pickup: false,
    trip_steps: {
      pickup: {
        ...NONE,
        missing: ["renter", "owner"],
        open: true,
        opens_at: start,
        opens_text: "Mar 8, 8:00 AM, Mountain time",
      },
      return: { ...NONE, missing: ["renter", "owner"], open: false, early: false },
      photos_needed: { car: 2, odometer: 1 },
    },
    ...over,
  };
}

async function openTrip(page: Page, who: string, b: Record<string, unknown>): Promise<Sent[]> {
  await login(page, who);
  await mock(page, /\/api\/conversations\/$/, () => ({ body: { results: [] } }));
  await mock(page, /\/api\/bookings\/777\/requirements\/$/, () => ({
    body: { blockers: [], insurance_required: false, insurance_ok: true, licence_required: false },
  }));
  const sent = await mock(page, /\/api\/bookings\/777\/(checks\/)?$/, (req) =>
    req.method === "GET" ? { body: b } : { status: 201, body: {} },
  );
  await open(page, "/dashboard/bookings/777");
  return sent;
}

test("the record form asks for mileage, a fuel choice and a photo of each kind before it sends", async ({
  page,
}) => {
  const sent = await openTrip(page, "renter@example.com", booking({}));
  await expect(page.getByTestId("step-pickup")).toContainText("Not recorded yet");
  const form = page.getByRole("form", { name: "Record the pickup" });
  const send = form.getByRole("button", { name: "Record the pickup" });
  await expect(form.getByLabel("Fuel level")).toHaveValue("");

  await send.click();
  await expect(form.getByRole("alert")).toHaveText("Enter the mileage.");
  await form.getByLabel("Mileage", { exact: true }).fill("41000");
  await send.click();
  await expect(form.getByRole("alert")).toHaveText("Choose the fuel level.");
  await form.getByLabel("Fuel level").selectOption({ label: "1/2 (50%)" });
  await form.getByLabel("Photos of the car").setInputFiles([photoFile("a.png")]);
  await send.click();
  await expect(form.getByRole("alert")).toHaveText("Add at least 2 photos of the car.");
  await form
    .getByLabel("Photos of the car")
    .setInputFiles([photoFile("a.png"), photoFile("b.png")]);
  await send.click();
  await expect(form.getByRole("alert")).toHaveText("Add at least 1 photo of the mileage reading.");
  expect(sent.filter((s) => s.method === "POST")).toHaveLength(0);

  await form.getByLabel("Photo of the mileage reading").setInputFiles([photoFile("c.png")]);
  await send.click();
  await expect.poll(() => sent.filter((s) => s.method === "POST").length).toBe(1);
  const body = sent.find((s) => s.method === "POST")?.body ?? "";
  expect(body.match(/name="photo_kinds"\r\n\r\ncar/g)).toHaveLength(2);
  expect(body.match(/name="photo_kinds"\r\n\r\nodometer/g)).toHaveLength(1);
  expect(body.match(/name="photos"/g)).toHaveLength(3);
  expect(body).toContain('name="kind"\r\n\r\ncheck_in');
  expect(body).toContain('name="fuel_level"\r\n\r\n50');
});

test("before the pickup check opens, the page says when", async ({ page }) => {
  const b = booking({});
  (b.trip_steps as { pickup: Record<string, unknown> }).pickup.open = false;
  await openTrip(page, "renter@example.com", b);
  await expect(page.getByTestId("step-pickup")).toContainText(
    "Pickup check opens at Mar 8, 8:00 AM, Mountain time.",
  );
  await expect(page.getByRole("form", { name: "Record the pickup" })).toHaveCount(0);
});

test("when the owner has recorded, the renter can confirm those readings with one tap", async ({
  page,
}) => {
  const b = booking({});
  Object.assign((b.trip_steps as { pickup: Record<string, unknown> }).pickup, {
    owner: record(5),
    missing: ["renter"],
  });
  const sent = await openTrip(page, "renter@example.com", b);
  await expect(page.getByTestId("side-owner")).toContainText("41,000");
  await expect(page.getByTestId("missing-pickup")).toContainText(
    "Waiting for you to record the pickup.",
  );
  await page.getByRole("button", { name: "Confirm these readings" }).click();
  await expect.poll(() => sent.filter((s) => s.method === "POST").length).toBe(1);
  const body = sent.find((s) => s.method === "POST")?.body ?? "";
  expect(body).toContain('name="confirm"\r\n\r\ntrue');
  expect(body).toContain('name="kind"\r\n\r\ncheck_in');
  expect(body).not.toContain('name="photos"');
});

test("an early return asks first, and sends again with the answer", async ({ page }) => {
  const b = booking({ status: "in_progress" });
  const steps = b.trip_steps as {
    pickup: Record<string, unknown>;
    return: Record<string, unknown>;
  };
  Object.assign(steps.pickup, { renter: record(1), owner: record(2), missing: [], open: false });
  Object.assign(steps.return, { open: true, early: true });
  await login(page, "renter@example.com");
  await mock(page, /\/api\/conversations\/$/, () => ({ body: { results: [] } }));
  await mock(page, /\/api\/bookings\/777\/requirements\/$/, () => ({
    body: { blockers: [], insurance_required: false, insurance_ok: true },
  }));
  let posts = 0;
  const sent = await mock(page, /\/api\/bookings\/777\/(checks\/)?$/, (req) => {
    if (req.method === "GET") return { body: b };
    posts += 1;
    return req.body.includes("early_return_ok")
      ? { status: 201, body: {} }
      : {
          status: 400,
          body: ["early_return: The car is being returned before the planned return time."],
        };
  });
  await open(page, "/dashboard/bookings/777");
  const form = page.getByRole("form", { name: "Record the return" });
  await form.getByLabel("Mileage", { exact: true }).fill("41300");
  await form.getByLabel("Fuel level").selectOption({ label: "1/4 (25%)" });
  await form
    .getByLabel("Photos of the car")
    .setInputFiles([photoFile("a.png"), photoFile("b.png")]);
  await form.getByLabel("Photo of the mileage reading").setInputFiles([photoFile("c.png")]);
  await form.getByRole("button", { name: "Record the return" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByTestId("early-message")).toHaveText(
    "The car is being returned before the planned return time.",
  );
  expect(posts).toBe(1);
  await dialog.getByRole("button", { name: "Confirm early return" }).click();
  await expect.poll(() => posts).toBe(2);
  const second = sent.filter((s) => s.method === "POST")[1];
  expect(second.body).toContain('name="early_return_ok"\r\n\r\ntrue');
  expect(second.body).toContain('name="odometer"\r\n\r\n41300');
  await expect(dialog).toHaveCount(0);
});

const CASE = {
  booking: {
    id: 777,
    status: "completed",
    start_text: "Mar 8, 10:00 AM",
    end_text: "Mar 11, 10:00 AM",
  },
  car: { id: 2, name: "1977 Cadillac DeVille" },
  renter: { id: 3, name: "Riley D", email: "renter@example.com" },
  owner: { id: 4, name: "Olive O", email: "owner@example.com" },
  deposit: {
    amount: "300.00",
    status: "authorized",
    status_text: "Held",
    captured_amount: "0.00",
    released: false,
    release_after: null,
    last_error: "",
  },
  checks: {
    pickup: { renter: record(1), owner: record(2) },
    return: { renter: record(3, { odometer: 41300 }) },
  },
  messages: [],
};

function claim(over: Record<string, unknown>): Record<string, unknown> {
  return {
    id: 9,
    booking: 777,
    description: "Scratch on the left door.",
    amount_requested: "150.00",
    currency: "USD",
    status: "open",
    status_text: "Open",
    capture_amount: null,
    decision_note: "",
    decided_at: null,
    created_at: new Date().toISOString(),
    photo_ids: [1],
    photos: [{ id: 1, by: "owner" }],
    answer_due_at: null,
    answer_due_text: "Mar 13, 10:00 AM, Mountain time",
    renter_answer: "It was there before.",
    renter_answered_at: new Date().toISOString(),
    deposit_takeable: "150.00",
    can_decide: true,
    case: CASE,
    ...over,
  };
}

test("admin: preview first, then the reason is required, then the decision is sent", async ({
  page,
}) => {
  await login(page, "admin@example.com");
  let decided: Record<string, unknown> | null = null;
  await mock(page, /\/api\/damage-claims\/9\/(preview\/.*)?$/, (req) => {
    if (req.path.includes("/preview/")) {
      return {
        body: {
          status: "partly_approved",
          renter_pays: "90.00",
          owner_receives: "90.00",
          deposit_released: "60.00",
          deposit_held: "150.00",
          amount_requested: "150.00",
        },
      };
    }
    return {
      body: claim(
        decided
          ? {
              status: "partly_approved",
              capture_amount: "90.00",
              decision_note: "Part of it was new.",
              decided_at: new Date().toISOString(),
            }
          : {},
      ),
    };
  });
  const posts = await mock(page, /\/api\/damage-claims\/9\/decide\/$/, (req) => {
    decided = JSON.parse(req.body) as Record<string, unknown>;
    return { body: claim({}) };
  });
  await open(page, "/admin/claims/9");
  await expect(page.getByTestId("claim-answer")).toContainText("It was there before.");
  await expect(page.getByTestId("case-pickup")).toContainText("41,000");
  const panel = page.getByTestId("decision-panel");
  await panel.getByLabel("Approve in part").check();
  await panel.getByLabel(/Amount to take/).fill("90");
  await panel.getByRole("button", { name: "See what this means" }).click();
  const preview = page.getByTestId("decision-preview");
  await expect(preview).toContainText("$90");
  await expect(preview).toContainText("$60");
  await panel.getByRole("button", { name: "Confirm the decision" }).click();
  await expect(panel.getByRole("alert")).toHaveText("Give the reason for the decision.");
  expect(posts).toHaveLength(0);
  await panel.getByLabel(/Reason/).fill("Part of it was new.");
  await panel.getByRole("button", { name: "Confirm the decision" }).click();
  await expect.poll(() => posts.length).toBe(1);
  expect(JSON.parse(posts[0].body)).toEqual({
    outcome: "part",
    amount: "90",
    reason: "Part of it was new.",
  });
  await expect(page.getByTestId("claim-decision")).toContainText("Approved in part. $90");
});

test("admin: a decided claim no longer says how much can be taken", async ({ page }) => {
  // Live QA, Dec 2026: a part-approved claim said "Up to $0 can be taken for this claim".
  await login(page, "admin@example.com");
  await mock(page, /\/api\/damage-claims\/9\/$/, () => ({
    body: claim({
      status: "partly_approved",
      status_text: "Approved in part",
      capture_amount: "90.00",
      decision_note: "Part of it was new.",
      decided_at: new Date().toISOString(),
      deposit_takeable: "0.00",
    }),
  }));
  await open(page, "/admin/claims/9");
  await expect(page.getByTestId("claim-decision")).toContainText("Approved in part. $90");
  await expect(page.getByText(/can be taken for this claim/)).toHaveCount(0);
});

test("owner: after a decided claim the page no longer asks for a report or calls the deposit uncharged", async ({
  page,
}) => {
  // Live QA, Dec 2026: "Report damage within 48 hours" stayed on, and "Deposit, held not charged $400"
  // sat right above "$300 of the $400 deposit was charged".
  await openTrip(
    page,
    "owner@example.com",
    booking({
      status: "completed",
      viewer_role: "owner",
      deposit_amount: "400.00",
      deposit_state: "captured",
      deposit_text:
        "$300 of the $400 deposit was charged after a damage claim. The rest was released.",
      money_state: "due",
      owner_payout_amount: "306.00",
      commission_amount: "54.00",
      can_open_claim: false,
      claim: claim({
        status: "approved",
        status_text: "Approved",
        capture_amount: "300.00",
        case: null,
      }),
    }),
  );
  await expect(page.getByText("of the $400 deposit was charged")).toBeVisible();
  await expect(page.getByText("Deposit, held not charged")).toHaveCount(0);
  await expect(page.getByText(/Report damage within 48 hours/)).toHaveCount(0);
});

test("owner: right after the return the page still says how long damage can be reported", async ({
  page,
}) => {
  await openTrip(
    page,
    "owner@example.com",
    booking({
      status: "completed",
      viewer_role: "owner",
      deposit_amount: "400.00",
      deposit_state: "held",
      can_open_claim: true,
    }),
  );
  await expect(page.getByText(/Report damage within 48 hours/).first()).toBeVisible();
  await expect(page.getByText("Deposit, held not charged")).toBeVisible();
});

test("a claim on a trip with no deposit says nothing can be taken, not up to $0", async ({
  page,
}) => {
  // Live QA app walk, Dec 2026.
  await openTrip(
    page,
    "renter@example.com",
    booking({ status: "completed", claim: claim({ status: "open", deposit_takeable: "0" }) }),
  );
  await expect(page.getByTestId("claim-takeable")).toHaveText(
    "No deposit is held for this trip, so nothing can be taken through VRC Rides.",
  );
});

test("admin: no decision before the renter answers or the time passes", async ({ page }) => {
  await login(page, "admin@example.com");
  await mock(page, /\/api\/damage-claims\/9\/$/, () => ({
    body: claim({ can_decide: false, renter_answer: "", renter_answered_at: null }),
  }));
  await open(page, "/admin/claims/9");
  await expect(page.getByTestId("decision-locked")).toContainText(
    "Waiting for the renter's answer until Mar 13, 10:00 AM, Mountain time",
  );
  await expect(page.getByRole("button", { name: "See what this means" })).toBeDisabled();
  await expect(page.getByLabel("Reject")).toBeDisabled();
});

test("a decision that takes nothing is never called approved", async ({ page }) => {
  await login(page, "renter@example.com");
  await mock(page, /\/api\/conversations\/$/, () => ({ body: { results: [] } }));
  await mock(page, /\/api\/bookings\/777\/requirements\/$/, () => ({
    body: { blockers: [], insurance_required: false, insurance_ok: true },
  }));
  await mock(page, /\/api\/bookings\/777\/$/, () => ({
    body: booking({
      status: "completed",
      claim: claim({
        status: "approved",
        status_text: "Approved",
        capture_amount: "0.00",
        decision_note: "Nothing could be taken.",
        case: null,
      }),
    }),
  }));
  await open(page, "/dashboard/bookings/777");
  await expect(page.getByTestId("claim-decision")).toContainText("Rejected. Nothing is taken");
  await expect(page.getByTestId("claim-decision")).not.toContainText("Approved");
});
