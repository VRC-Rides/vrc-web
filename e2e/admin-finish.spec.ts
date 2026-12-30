import { expect, test, type BrowserContext } from "@playwright/test";

import { mockApi, type Table } from "./mock-api";

// The finished admin console against a pretend API: plain history, the alert list, the overview by
// currency, the bookings views, one scrollbar and no sideways scroll at any width.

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
const COUNTS = {
  approvals: 1,
  bookings: 3,
  claims: 0,
  reports: 0,
  people: 0,
  cars: 0,
  listings: 0,
  money: 0,
  alerts: 2,
  is_super_admin: false,
};
const OVERVIEW = {
  counts: COUNTS,
  urgent: [],
  waiting_for_owner: [],
  starting_today: [],
  returning_today: [],
  failures: { deposits: 0, payments: 0 },
  figures: {
    days: 30,
    bookings: 4,
    currencies: [
      {
        currency: "USD",
        charged: "3455.00",
        refunded: "0.00",
        kept: "3455.00",
        commission: "518.25",
        payouts_paid: "100.00",
      },
      {
        currency: "CAD",
        charged: "900.00",
        refunded: "100.00",
        kept: "800.00",
        commission: "120.00",
        payouts_paid: "0.00",
      },
    ],
  },
};
const row = (over: Record<string, unknown>): Record<string, unknown> => ({
  id: 1,
  when: "2026-02-01T10:00:00Z",
  actor: "Ada Admin",
  actor_id: ADMIN.id,
  action: "car.hide",
  action_text: "Hid a car",
  object_type: "vehicle",
  object_id: "7",
  object: { label: "1962 Ford Thunderbird", href: "/admin/cars?q=1962%20Ford%20Thunderbird" },
  change: "Status: listed, then hidden",
  details: "",
  reason: "Photos do not match",
  before: { value: "listed" },
  after: { value: "hidden" },
  ...over,
});
const ALERTS = [
  {
    id: 11,
    what: "Damage claim opened",
    body: "Claim 8 on booking 84.",
    when: "2026-02-01T10:00:00Z",
    link: { label: "Damage claim 8", href: "/admin/claims/8" },
    read: false,
    done: false,
  },
  {
    id: 12,
    what: "Dispute opened",
    body: "",
    when: "2026-02-02T10:00:00Z",
    link: null,
    read: true,
    done: false,
  },
];

function table(over: Table = {}): Table {
  return {
    "GET /api/auth/me/": { body: ADMIN },
    "GET /api/admin/counts/": { body: COUNTS },
    "GET /api/admin/overview/": { body: OVERVIEW },
    "GET /api/admin/history/": {
      body: {
        count: 2,
        page: 1,
        pages: 1,
        results: [
          row({}),
          row({
            id: 2,
            action: "person.suspend",
            action_text: "Suspended a person",
            object_type: "user",
            object: { label: "Casey Testrenter", href: "/admin/people/abc" },
            change: "Status: active, then suspended",
          }),
        ],
      },
    },
    "GET /api/admin/alerts/": {
      body: { count: 2, page: 1, pages: 1, open_count: 2, results: ALERTS },
    },
    "GET /api/admin/suspended-trips/": { body: [] },
    "GET /api/bookings/": { body: [] },
    ...over,
  };
}

async function signIn(context: BrowserContext): Promise<void> {
  const base = new URL(test.info().project.use.baseURL ?? "http://localhost:3000");
  await context.addCookies([
    { name: "access", value: "x", domain: base.hostname, path: "/", httpOnly: true },
  ]);
}

test("history reads in plain words with names, links and a time zone", async ({
  page,
  context,
}) => {
  await signIn(context);
  await mockApi(page, table());
  await page.goto("/admin/history");
  const main = page.getByRole("main");
  await expect(main).toContainText("Hid a car");
  await expect(main).toContainText("Status: listed, then hidden");
  await expect(main.getByRole("link", { name: "1962 Ford Thunderbird" })).toBeVisible();
  await expect(main.getByRole("link", { name: "Casey Testrenter" })).toHaveAttribute(
    "href",
    "/admin/people/abc",
  );
  await expect(main).not.toContainText("[object Object]");
  await expect(main).not.toContainText("car.hide");
  // A zone name such as PST or UTC follows the time.
  await expect(main).toContainText(/\d{1,2}:\d{2}\s?(AM|PM)\s[A-Z]{2,5}/);
});

test("the alert number equals the list, and done lowers both", async ({ page, context }) => {
  await signIn(context);
  let done = false;
  await mockApi(
    page,
    table({
      "GET /api/admin/counts/": () => ({ body: { ...COUNTS, alerts: done ? 1 : 2 } }),
      "GET /api/admin/alerts/": () => ({
        body: {
          count: done ? 1 : 2,
          page: 1,
          pages: 1,
          open_count: done ? 1 : 2,
          results: done ? ALERTS.slice(1) : ALERTS,
        },
      }),
      "POST /api/admin/alerts/11/done/": () => {
        done = true;
        return { body: { ...ALERTS[0], done: true, open_count: 1 } };
      },
    }),
  );
  await page.goto("/admin");
  await expect(page.getByTestId("admin-alerts")).toHaveText("Alerts (2)");
  await page.getByTestId("admin-alerts").click();
  await expect(page).toHaveURL(/\/admin\/alerts$/);
  await expect(page.getByTestId("alert-list").getByRole("listitem")).toHaveCount(2);
  await expect(page.getByRole("link", { name: "Damage claim 8" })).toHaveAttribute(
    "href",
    "/admin/claims/8",
  );
  await page.getByRole("button", { name: "Done" }).first().click();
  await expect(page.getByTestId("alert-list").getByRole("listitem")).toHaveCount(1);
  await expect(page.getByTestId("admin-alerts")).toHaveText("Alerts (1)");
});

test("the overview shows one row per currency and never adds them together", async ({
  page,
  context,
}) => {
  await signIn(context);
  await mockApi(page, table());
  await page.goto("/admin");
  const money = page.getByRole("table", { name: "Money by currency" });
  await expect(money).toContainText("$518.25");
  await expect(money).toContainText("$3,455");
  await expect(money).toContainText("CA$120");
  await expect(money.getByRole("row")).toHaveCount(3);
});

test("the Bookings number opens the list it counts", async ({ page, context }) => {
  await signIn(context);
  const asked: string[] = [];
  await mockApi(
    page,
    table({
      "GET /api/bookings/": ({ url }) => {
        asked.push(url.searchParams.get("view") ?? "");
        return { body: [] };
      },
    }),
  );
  await page.goto("/admin");
  await expect(page.getByTestId("admin-alerts")).toBeVisible();
  if (await page.getByRole("button", { name: "Open menu" }).isVisible())
    await page.getByRole("button", { name: "Open menu" }).click();
  await page.getByTestId("menu-count-bookings").click();
  await expect(page).toHaveURL(/view=attention/);
  await expect(page.getByTestId("bookings-view-note")).toContainText("beside Bookings");
  expect(asked).toContain("attention");
});

test("one scrollbar and no sideways scroll from a small phone to a large monitor", async ({
  page,
  context,
}) => {
  await signIn(context);
  await mockApi(page, table());
  for (const path of ["/admin", "/admin/history", "/admin/alerts", "/admin/bookings"]) {
    await page.goto(path);
    await expect(page.getByRole("main")).not.toContainText("Loading");
    for (const [w, h] of [
      [300, 560],
      [390, 700],
      [768, 500],
      [1100, 700],
      [1700, 900],
      [2560, 1300],
    ] as const) {
      await page.setViewportSize({ width: w, height: h });
      await page.waitForTimeout(60);
      const found = await page.evaluate(() => {
        const scrollers = Array.from(document.querySelectorAll("body *")).filter((el) => {
          const o = getComputedStyle(el).overflowY;
          return (
            (o === "auto" || o === "scroll") &&
            el.scrollHeight > el.clientHeight + 1 &&
            getComputedStyle(el).position !== "fixed" &&
            !el.closest("[role=region]")
          );
        });
        const de = document.documentElement;
        return {
          nested: scrollers.length,
          sideways: de.scrollWidth > de.clientWidth + 1,
        };
      });
      expect(found, `${path} at ${w}x${h}`).toEqual({ nested: 0, sideways: false });
    }
  }
});
