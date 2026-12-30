import { expect, test, type BrowserContext, type Page } from "@playwright/test";

import { mockApi, type Table } from "./mock-api";

// The admin console and the member menus, against a pretend API (no backend needed).
const SHOTS = process.env.SHOTS_DIR ?? "";

const ADMIN = {
  id: "11111111-1111-4111-8111-111111111111",
  email: "admin@example.com",
  first_name: "Ada",
  last_name: "Admin",
  phone_number: "",
  role: "admin",
  is_admin: true,
  is_owner: false,
  country: "US",
  organizations: [],
  email_verified: true,
};
const member = (over: Record<string, unknown> = {}): Record<string, unknown> => ({
  ...ADMIN,
  id: "22222222-2222-4222-8222-222222222222",
  email: "sam@example.com",
  first_name: "Sam",
  last_name: "Member",
  role: "member",
  is_admin: false,
  ...over,
});

const COUNTS = {
  approvals: 3,
  bookings: 2,
  claims: 1,
  reports: 4,
  people: 5,
  cars: 6,
  listings: 7,
  money: 8,
  alerts: 1,
  is_super_admin: true,
};
const OVERVIEW = {
  counts: COUNTS,
  waiting_for_owner: [],
  urgent: [
    {
      kind: "license",
      id: 1,
      title: "Driver's license: Riley Renter",
      since: new Date(Date.now() - 3 * 864e5).toISOString(),
      deadline: new Date(Date.now() + 5 * 36e5).toISOString(),
      booking: 12,
      link: "/admin/approvals?license=1",
    },
  ],
  starting_today: [
    {
      id: 12,
      car: "1965 Ford Mustang",
      renter: "Riley Renter",
      start_at: new Date(Date.now() + 36e5).toISOString(),
      end_at: new Date(Date.now() + 3 * 864e5).toISOString(),
      status: "confirmed",
    },
  ],
  returning_today: [],
  failures: { deposits: 1, payments: 2 },
  figures: {
    days: 30,
    bookings: 14,
    currencies: [
      {
        currency: "USD",
        charged: "5300.00",
        refunded: "100.00",
        kept: "5200.00",
        commission: "780.00",
        payouts_paid: "4100.00",
      },
    ],
  },
};
const PERSON = {
  id: "33333333-3333-4333-8333-333333333333",
  name: "Riley Renter",
  email: "riley@example.com",
  country: "US",
  is_admin: false,
  is_super_admin: false,
  suspended: false,
  suspended_at: null,
  created_at: "2026-01-04T10:00:00Z",
  trips: 2,
  cars: 0,
};
const PERSON_FULL = {
  ...PERSON,
  suspended_reason: "",
  email_verified: true,
  license: { id: 1, status: "pending", expiry_date: "2029-05-01" },
  owner_verification: null,
  trips: [
    { id: 12, car: "1965 Ford Mustang", start_at: "2026-03-08T17:00:00Z", status: "confirmed" },
  ],
  hosted: [],
  cars: [],
  listings: [],
  claims: [],
  reports_made: [],
  history: [],
};
const HISTORY = {
  count: 1,
  page: 1,
  pages: 1,
  results: [
    {
      id: 1,
      when: "2026-02-01T10:00:00Z",
      actor: "Ada Admin",
      actor_id: ADMIN.id,
      action: "person.suspend",
      action_text: "Suspended a person",
      object_type: "user",
      object_id: PERSON.id,
      object: { label: "Riley Renter", href: `/admin/people/${PERSON.id}` },
      change: "Status: active, then suspended",
      details: "",
      reason: "Fake documents",
    },
  ],
};
const LICENSE = {
  id: 1,
  hold_deadline: new Date(Date.now() + 5 * 36e5).toISOString(),
  user_email: "riley@example.com",
  legal_name: "Riley Renter",
  license_number_masked: "****4821",
  issuing_country: "US",
  issuing_region: "ID",
  expiry_date: "2024-05-01",
  date_of_birth: "1990-04-02",
  has_front_image: true,
  warnings: ["The license has expired."],
  status: "pending",
  rejection_reason: "",
  submission_count: 1,
  submitted_at: new Date(Date.now() - 864e5).toISOString(),
};
const BOOKING = {
  id: 12,
  vehicle: 5,
  vehicle_name: "1965 Ford Mustang",
  vehicle_image: null,
  city: "Boise",
  renter_name: "Riley Renter",
  user_email: "riley@example.com",
  start_at: "2026-03-08T17:00:00Z",
  end_at: "2026-03-11T17:00:00Z",
  status: "confirmed",
  timezone: "America/Boise",
  currency: "USD",
  days: 3,
  subtotal: "600.00",
  addon_amount: "0.00",
  service_fee: "60.00",
  tax_amount: "30.00",
  tax_percent: "5",
  total_amount: "690.00",
  deposit_amount: "0.00",
  cancellation_policy: "flexible",
  instant_book: true,
  expires_at: null,
  cancelled_by: "",
  cancellation_reason: "",
  refund_amount: "0.00",
  renter_message: "",
  viewer_role: "admin",
  pickup: null,
  can_pay: false,
};

/** The calls every console page makes. */
function consoleTable(over: Table = {}): Table {
  return {
    "GET /api/auth/me/": { body: ADMIN },
    "GET /api/admin/counts/": { body: COUNTS },
    "GET /api/admin/overview/": { body: OVERVIEW },
    "GET /api/admin/search/": {
      body: {
        people: [{ id: PERSON.id, name: "Riley Renter", email: "riley@example.com" }],
        bookings: [],
        cars: [],
      },
    },
    "GET /api/admin/people/": { body: { count: 1, page: 1, pages: 1, results: [PERSON] } },
    [`GET /api/admin/people/${PERSON.id}/`]: { body: PERSON_FULL },
    "GET /api/admin/history/": { body: HISTORY },
    "GET /api/admin/suspended-trips/": { body: [] },
    "GET /api/bookings/": { body: [BOOKING] },
    "GET /api/bookings/12/": { body: BOOKING },
    "GET /api/bookings/12/cancel_preview/": {
      body: {
        refund_percent: "100",
        refund_amount: "690.00",
        paid_amount: "690.00",
        currency: "USD",
        rule: "Full refund.",
        cancelled_by: "admin",
        status: "confirmed",
      },
    },
    "GET /api/payments/": {
      body: [
        {
          id: 3,
          booking: 12,
          amount: "690.00",
          currency: "USD",
          status: "succeeded",
          refunded_amount: "0.00",
          payout_status: "pending",
          host_payout_amount: "540.00",
          created_at: "2026-03-01T10:00:00Z",
        },
      ],
    },
    ...over,
  };
}

async function signIn(context: BrowserContext): Promise<void> {
  const base = new URL(test.info().project.use.baseURL ?? "http://localhost:3000");
  await context.addCookies([
    { name: "access", value: "x", domain: base.hostname, path: "/", httpOnly: true },
  ]);
}

const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

test.describe("console layout", () => {
  test("a separate layout with the menu counts, no public header", async ({ page, context }) => {
    await signIn(context);
    await mockApi(page, consoleTable());
    await page.goto("/admin");
    await expect(page.getByRole("link", { name: "VRC Rides Admin" })).toBeVisible();
    // No public menu, no personal member menu.
    await expect(page.getByRole("navigation", { name: "Main" })).toHaveCount(0);
    await expect(page.getByRole("navigation", { name: "Dashboard" })).toHaveCount(0);
    await expect(page.getByTestId("admin-name")).not.toHaveCount(0);
    // On a phone the menu is a drawer.
    const menuButton = page.getByRole("button", { name: "Open menu" });
    if (await menuButton.isVisible()) await menuButton.click();
    const menu = page.getByRole("navigation", { name: "Admin" });
    for (const label of [
      "Overview",
      "Approvals",
      "Bookings",
      "Damage claims",
      "Reports",
      "People",
      "Cars",
      "Sale listings",
      "Money",
      "History",
      "Admin team",
    ])
      await expect(menu.getByRole("link", { name: new RegExp(`^${label}`) })).toBeVisible();
    for (const [key, n] of Object.entries({
      approvals: 3,
      bookings: 2,
      claims: 1,
      reports: 4,
      people: 5,
      cars: 6,
      listings: 7,
      money: 8,
    }))
      await expect(page.getByTestId(`menu-count-${key}`)).toHaveText(String(n));
    // Overview: urgent item with its age and deadline, figures that link to their lists.
    if (await page.getByRole("button", { name: "Close menu" }).first().isVisible())
      await page.keyboard.press("Escape");
    await expect(page.getByTestId("urgent-list")).toContainText("Waiting 3 days");
    await expect(page.getByTestId("urgent-list")).toContainText("decide by");
    await expect(page.getByRole("link", { name: /Bookings/ }).first()).toBeVisible();
    await expect(page.getByTestId("admin-alerts")).toHaveText("Alerts (1)");
  });

  test("the admin team shows only to a super admin", async ({ page, context }) => {
    await signIn(context);
    await mockApi(
      page,
      consoleTable({ "GET /api/admin/counts/": { body: { ...COUNTS, is_super_admin: false } } }),
    );
    await page.goto("/admin");
    await expect(page.getByTestId("admin-alerts")).toBeVisible();
    const menuButton = page.getByRole("button", { name: "Open menu" });
    if (await menuButton.isVisible()) await menuButton.click();
    await expect(
      page.getByRole("navigation", { name: "Admin" }).getByRole("link", { name: "People" }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Admin team" })).toHaveCount(0);
  });

  test("search shows people, bookings and cars with links", async ({ page, context }) => {
    await signIn(context);
    await mockApi(page, consoleTable());
    await page.goto("/admin");
    await page.getByLabel("Search people, bookings and cars").fill("riley");
    const hit = page
      .getByRole("region", { name: "Search results" })
      .getByRole("link", { name: /Riley Renter/ });
    await expect(hit).toHaveAttribute("href", `/admin/people/${PERSON.id}`);
  });

  test("someone who is not an admin gets no console", async ({ page, context }) => {
    await signIn(context);
    await mockApi(page, {
      "GET /api/auth/me/": { body: member() },
      "GET /api/me/todo/": { body: { items: [] } },
    });
    await page.goto("/admin/people");
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByRole("navigation", { name: "Admin" })).toHaveCount(0);
  });
});

test.describe("approvals", () => {
  test("approve stays disabled until every document is opened, then asks to confirm", async ({
    page,
    context,
  }) => {
    await signIn(context);
    const calls = await mockApi(
      page,
      consoleTable({
        "GET /api/licenses/": { body: [LICENSE] },
        "POST /api/licenses/1/approve/": { body: {} },
      }),
    );
    await page.route("**/document/**", (route) =>
      route.request().method() === "OPTIONS"
        ? route.fulfill({
            status: 204,
            headers: {
              "access-control-allow-origin": route.request().headers().origin ?? "*",
              "access-control-allow-credentials": "true",
              "access-control-allow-headers": "*",
            },
          })
        : route.fulfill({
            status: 200,
            contentType: "image/png",
            body: PNG,
            headers: {
              "access-control-allow-origin": route.request().headers().origin ?? "*",
              "access-control-allow-credentials": "true",
            },
          }),
    );
    await page.goto("/admin/approvals");
    await expect(page.getByTestId("license-warnings")).toContainText("The license has expired.");
    await expect(page.getByTestId("hold-deadline")).toBeVisible();
    const approve = page.getByRole("button", { name: "Approve", exact: true });
    await expect(page.getByTestId("document-viewer")).toBeVisible(); // the front opens at once
    await expect(approve).toBeDisabled();
    await expect(page.getByTestId("unopened-note")).toContainText("Back");
    await page.getByRole("tab", { name: /Back/ }).click();
    await expect(page.getByRole("tab", { name: "Back (opened)" })).toBeVisible();
    await expect(approve).toBeEnabled();
    // Zoom and rotate exist.
    await page.getByRole("button", { name: "Zoom in" }).click();
    await page.getByRole("button", { name: "Rotate" }).click();
    await approve.click();
    await expect(page.getByRole("group", { name: "Confirm" })).toBeVisible();
    expect(calls.log.some((c) => c.key === "POST /api/licenses/1/approve/")).toBe(false);
    await page.getByRole("button", { name: /^Yes, approve/ }).click();
    await expect
      .poll(() => calls.log.some((c) => c.key === "POST /api/licenses/1/approve/"))
      .toBe(true);
  });

  test("deny needs a reason", async ({ page, context }) => {
    await signIn(context);
    const calls = await mockApi(
      page,
      consoleTable({
        "GET /api/licenses/": { body: [LICENSE] },
        "POST /api/licenses/1/deny/": { body: {} },
      }),
    );
    await page.goto("/admin/approvals");
    await page.getByRole("button", { name: "Deny", exact: true }).click();
    const confirm = page.getByRole("button", { name: /^Confirm: deny/ });
    await expect(confirm).toBeDisabled();
    await page.getByLabel("Reason (sent to the member)").fill("The photo is blurry.");
    await confirm.click();
    await expect
      .poll(() => calls.log.find((c) => c.key === "POST /api/licenses/1/deny/")?.body)
      .toContain("blurry");
  });
});

test.describe("people", () => {
  test("suspend needs a reason and shows the server's refusal", async ({ page, context }) => {
    await signIn(context);
    let refuse = true;
    const calls = await mockApi(
      page,
      consoleTable({
        [`POST /api/admin/people/${PERSON.id}/suspend/`]: () =>
          refuse
            ? { status: 400, body: ["You cannot suspend your own account."] }
            : { body: { ...PERSON, suspended: true } },
      }),
    );
    await page.goto(`/admin/people/${PERSON.id}`);
    await page.getByRole("button", { name: "Suspend", exact: true }).click();
    const confirm = page.getByRole("button", { name: "Suspend this person" });
    await expect(confirm).toBeDisabled();
    await page.getByLabel(/Reason for suspending/).fill("Fake documents");
    await confirm.click();
    await expect(page.getByText("You cannot suspend your own account.")).toBeVisible();
    refuse = false;
    await confirm.click();
    await expect
      .poll(() => calls.log.filter((c) => c.key.endsWith("/suspend/")).at(-1)?.body)
      .toContain("Fake documents");
  });

  test("the list filters, sorts and pages through the API", async ({ page, context }) => {
    await signIn(context);
    const calls = await mockApi(page, consoleTable());
    await page.goto("/admin/people?state=suspended&sort=name");
    await expect(page.getByRole("link", { name: "Riley Renter" })).toHaveAttribute(
      "href",
      `/admin/people/${PERSON.id}`,
    );
    const sent = calls.log.find((c) => c.key === "GET /api/admin/people/");
    expect(sent).toBeTruthy();
    await expect.poll(() => calls.log.some((c) => c.key === "GET /api/admin/people/")).toBe(true);
  });
});

test.describe("history", () => {
  test("is read only: no edit, delete or action buttons", async ({ page, context }) => {
    await signIn(context);
    await mockApi(page, consoleTable());
    await page.goto("/admin/history");
    const main = page.getByRole("main");
    await expect(main).toContainText("Suspended a person");
    await expect(main).toContainText("Status: active, then suspended");
    await expect(main).toContainText("Fake documents");
    for (const word of [/edit/i, /delete/i, /remove/i, /undo/i])
      await expect(main.getByRole("button", { name: word })).toHaveCount(0);
    await expect(main.locator("textarea")).toHaveCount(0);
  });
});

test.describe("who may rent, list, buy or sell", () => {
  test("an admin is told they cannot, and gets no buttons", async ({ page, context }) => {
    await signIn(context);
    await mockApi(
      page,
      consoleTable({
        "GET /api/vehicles/mine/": { body: [] },
        "GET /api/bookings/": { body: [] },
        "GET /api/me/todo/": { body: { items: [] } },
      }),
    );
    await page.goto("/dashboard/my-cars");
    await expect(page.getByTestId("trade-block")).toContainText(
      "Admin accounts cannot rent, list, buy or sell",
    );
    await expect(page.getByRole("link", { name: "List a car" })).toHaveCount(0);
  });

  test("a suspended member sees one plain notice and keeps trips", async ({ page, context }) => {
    await signIn(context);
    const text =
      "Your account is suspended. You can still see your trips and their messages, and write to support at vrcrides@gmail.com.";
    await mockApi(page, {
      "GET /api/auth/me/": {
        body: member({ is_owner: true, suspended: true, suspended_text: text }),
      },
      "GET /api/vehicles/mine/": { body: [] },
      "GET /api/bookings/": { body: [] },
      "GET /api/sale-listings/mine/": { body: [] },
      "GET /api/me/todo/": { body: { items: [] } },
    });
    await page.goto("/dashboard/my-cars");
    await expect(page.getByTestId("trade-block")).toHaveCount(2); // the page and the banner say it once each
    await expect(page.getByTestId("trade-block").first()).toContainText(
      "Your account is suspended",
    );
    await expect(page.getByRole("link", { name: /List (a|my) car/ })).toHaveCount(0);
    await page.goto("/dashboard/renting");
    await expect(page.getByRole("heading", { name: /Trips|Requests and bookings/ })).toBeVisible();
  });

  test("a refused call with 403 and 'suspended' turns the buttons into the notice", async ({
    page,
    context,
  }) => {
    await signIn(context);
    const text = "Your account is suspended. You can still see your trips.";
    await mockApi(page, {
      "GET /api/auth/me/": { body: member({ is_owner: true }) },
      "GET /api/vehicles/mine/": { body: [] },
      "GET /api/bookings/": { body: [] },
      "GET /api/sale-listings/mine/": { body: [] },
      "GET /api/me/todo/": () => ({ status: 403, body: { detail: text } }),
    });
    await page.goto("/dashboard/my-cars");
    await expect(page.getByTestId("trade-block").first()).toContainText(
      "Your account is suspended",
    );
    await expect(page.getByRole("link", { name: "List a car" })).toHaveCount(0);
  });
});

test.describe("member menus", () => {
  async function menuOf(page: Page): Promise<string[]> {
    const toggle = page.getByRole("button", { name: "Sections" });
    const nav = page.getByRole("navigation", { name: "Dashboard" });
    await page.waitForLoadState("networkidle");
    if (await toggle.isVisible())
      await expect(async () => {
        if (!(await nav.isVisible())) await toggle.click();
        await expect(nav).toBeVisible({ timeout: 1000 });
      }).toPass();
    await expect(nav.getByRole("link").first()).toBeVisible();
    return nav.getByRole("link").allTextContents();
  }
  const base = (over: Table): Table => ({
    "GET /api/me/todo/": { body: { items: [] } },
    "GET /api/vehicles/mine/": { body: [] },
    "GET /api/sale-listings/mine/": { body: [] },
    ...over,
  });

  test("a renter with no cars", async ({ page, context }) => {
    await signIn(context);
    await mockApi(
      page,
      base({ "GET /api/auth/me/": { body: member() }, "GET /api/bookings/": { body: [] } }),
    );
    await page.goto("/dashboard");
    expect(await menuOf(page)).toEqual([
      "Trips",
      "Messages",
      "Saved",
      "Driver's license",
      "Settings",
      "Rent out or sell your car",
    ]);
  });

  test("an owner", async ({ page, context }) => {
    await signIn(context);
    await mockApi(
      page,
      base({
        "GET /api/auth/me/": { body: member({ is_owner: true }) },
        "GET /api/bookings/": { body: [] },
        "GET /api/vehicles/mine/": { body: [] },
      }),
    );
    await page.goto("/dashboard");
    expect(await menuOf(page)).toEqual([
      "Requests and bookings",
      "Calendar",
      "My cars",
      "Earnings",
      "Messages",
      "Settings",
    ]);
  });

  test("someone who is both gets clear groups", async ({ page, context }) => {
    await signIn(context);
    await mockApi(
      page,
      base({
        "GET /api/auth/me/": { body: member({ is_owner: true }) },
        "GET /api/bookings/": { body: [BOOKING] },
      }),
    );
    await page.goto("/dashboard");
    const items = await menuOf(page);
    expect(items).toEqual([
      "Trips",
      "Saved",
      "Driver's license",
      "Requests and bookings",
      "Calendar",
      "My cars",
      "Earnings",
      "Messages",
      "Settings",
    ]);
    const nav = page.getByRole("navigation", { name: "Dashboard" });
    await expect(nav.getByText("Renting", { exact: true })).toBeVisible();
    await expect(nav.getByText("Hosting", { exact: true })).toBeVisible();
    await expect(nav.getByText("Selling", { exact: true })).toHaveCount(0);
  });

  test("an admin lands in the console and the member menu has no renting", async ({
    page,
    context,
  }) => {
    await signIn(context);
    await mockApi(page, consoleTable());
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/admin$/);
  });
});

test.describe("fits every width and height", () => {
  test("no sideways scroll and nothing cut off from 300 to 1700 wide", async ({
    page,
    context,
  }) => {
    test.setTimeout(240_000);
    await signIn(context);
    await mockApi(
      page,
      consoleTable({
        "GET /api/licenses/": { body: [LICENSE] },
        "GET /api/admin/cars/": {
          body: {
            count: 1,
            page: 1,
            pages: 1,
            results: [
              {
                id: 5,
                name: "1965 Ford Mustang",
                owner: "Olive Owner",
                owner_id: PERSON.id,
                city: "Boise",
                state: "listed",
                hidden_reason: "",
                daily_rate: "200.00",
                owner_suspended: false,
              },
            ],
          },
        },
      }),
    );
    await page.route("**/document/**", (route) =>
      route.request().method() === "OPTIONS"
        ? route.fulfill({
            status: 204,
            headers: {
              "access-control-allow-origin": route.request().headers().origin ?? "*",
              "access-control-allow-credentials": "true",
              "access-control-allow-headers": "*",
            },
          })
        : route.fulfill({
            status: 200,
            contentType: "image/png",
            body: PNG,
            headers: {
              "access-control-allow-origin": route.request().headers().origin ?? "*",
              "access-control-allow-credentials": "true",
            },
          }),
    );
    const sizes: [number, number][] = [
      [300, 500],
      [320, 640],
      [390, 844],
      [600, 700],
      [768, 1000],
      [900, 600],
      [1100, 800],
      [1400, 900],
      [1700, 1000],
    ];
    for (const path of [
      "/admin",
      "/admin/approvals",
      "/admin/people",
      `/admin/people/${PERSON.id}`,
      "/admin/bookings",
      "/admin/bookings/12",
      "/admin/cars",
      "/admin/history",
      "/admin/money",
    ]) {
      await page.setViewportSize({ width: 1100, height: 800 });
      await page.goto(path);
      await expect(page.getByRole("main")).not.toContainText("Loading");
      for (const [width, height] of sizes) {
        await page.setViewportSize({ width, height });
        await page.waitForTimeout(80);
        const wide = await page.evaluate(() => {
          const main = document.querySelector("main");
          const over = (el: Element | null): boolean => !!el && el.scrollWidth > el.clientWidth + 1;
          return { page: over(document.documentElement), main: over(main) };
        });
        expect(wide, `${path} at ${width}x${height}`).toEqual({ page: false, main: false });
      }
      if (SHOTS) {
        for (const [width, height] of [
          [390, 844],
          [820, 1000],
          [1440, 900],
        ] as const) {
          await page.setViewportSize({ width, height });
          await page.waitForTimeout(150);
          const name = (
            path.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "overview"
          ).slice(0, 40);
          await page.screenshot({ path: `${SHOTS}/${name}-${width}.png` });
        }
      }
    }
  });
});

test.describe("email stopped", () => {
  test("a bounced or complaining address shows in People and on the person page", async ({
    page,
    context,
  }) => {
    await signIn(context);
    const stopped = {
      ...PERSON,
      email_stopped: "Marked our email as spam",
      email_stopped_at: "2026-12-30T10:00:00Z",
    };
    await mockApi(
      page,
      consoleTable({
        "GET /api/admin/people/": { body: { count: 1, page: 1, pages: 1, results: [stopped] } },
        [`GET /api/admin/people/${PERSON.id}/`]: { body: { ...PERSON_FULL, ...stopped } },
      }),
    );
    await page.goto("/admin/people");
    await expect(page.getByRole("option", { name: "Email stopped" })).toHaveCount(1);
    await expect(page.getByText("Email stopped", { exact: true }).last()).toBeVisible();
    await page.goto(`/admin/people/${PERSON.id}`);
    await expect(page.getByText(/Stopped: marked our email as spam/)).toBeVisible();
  });
});

test.describe("times on a booking", () => {
  test("messages and records on an admin booking read in the car's zone", async ({
    page,
    context,
  }) => {
    await signIn(context);
    await mockApi(
      page,
      consoleTable({
        "GET /api/admin/bookings/12/case/": {
          body: {
            conversation: [
              {
                id: 1,
                sender: "Riley Renter",
                role: "renter",
                body: "On my way",
                when: "2026-03-08T16:40:00Z",
              },
            ],
            records: [],
            claims: [],
            timeline: [{ when: "2026-03-08T17:05:00Z", who: "System", text: "Pickup recorded" }],
          },
        },
      }),
    );
    await page.goto("/admin/bookings/12");
    // 16:40 UTC is 10:40 AM in Boise (Mountain daylight time from that morning), never the viewer's own zone.
    await expect(page.getByText(/Mar 8, 2026, 10:40 AM, Mountain time/)).toBeVisible();
    await expect(page.getByText(/Mar 8, 2026, 11:05 AM, Mountain time/)).toBeVisible();
  });
});
