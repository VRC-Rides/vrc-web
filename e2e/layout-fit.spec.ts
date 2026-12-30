import { expect, test, type BrowserContext, type Page } from "@playwright/test";

import { mockApi, type Table } from "./mock-api";

// The header menu and the admin tables follow the space they really have: no fixed breakpoint.
// The window is resized gradually and each page is judged by what it shows.

const WIDTHS = [320, 360, 390, 430, 600, 768, 900, 1024, 1180, 1280, 1440, 1920, 2560];
const HEIGHTS = [480, 700, 900, 1440];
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
const COUNTS = {
  approvals: 0,
  bookings: 0,
  claims: 0,
  reports: 0,
  people: 0,
  cars: 0,
  listings: 0,
  money: 0,
  alerts: 2,
  is_super_admin: true,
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

function adminTable(over: Table = {}): Table {
  return {
    "GET /api/auth/me/": { body: ADMIN },
    "GET /api/admin/counts/": { body: COUNTS },
    "GET /api/admin/people/": { body: { count: 1, page: 1, pages: 1, results: [PERSON] } },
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

/** What the header shows right now, read from the page. */
async function header(page: Page): Promise<{
  full: boolean;
  burger: boolean;
  need: number;
  room: number;
  overlap: boolean;
  sideways: boolean;
}> {
  return page.evaluate(() => {
    const h = document.querySelector("header[role=banner]") as HTMLElement;
    const nav = h.querySelector("nav[aria-label=Main]:not([aria-hidden])");
    const burger = h.querySelector("button[aria-controls=mobile-nav]") as HTMLElement;
    const probe = h.querySelector("div[aria-hidden]") as HTMLElement;
    const logo = h.querySelector("a[aria-label$=' home']") as HTMLElement;
    const style = getComputedStyle(h);
    const room = h.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    const links = nav ? [...nav.querySelectorAll("a")].map((a) => a.getBoundingClientRect()) : [];
    let overlap = false;
    for (let i = 1; i < links.length; i++) if (links[i].left < links[i - 1].right) overlap = true;
    const logoW = getComputedStyle(logo).position === "absolute" ? 0 : logo.offsetWidth;
    return {
      full: Boolean(nav),
      burger: getComputedStyle(burger).display !== "none",
      need: logoW + probe.offsetWidth,
      room,
      overlap,
      sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    };
  });
}

test.describe("site header", () => {
  test.skip(({ isMobile }) => isMobile, "resizes the window itself");

  test("full menu whenever its items fit, short menu only when they do not", async ({ page }) => {
    await mockApi(page, {});
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/help");
    await expect(page.getByRole("navigation", { name: "Main", exact: true })).toBeVisible();
    let seenFull = false;
    let lastNeed = 0;
    for (const w of WIDTHS) {
      for (const h of [HEIGHTS[0], HEIGHTS[3]]) {
        await page.setViewportSize({ width: w, height: h });
        await expect
          .poll(async () => {
            const s = await header(page);
            return s.full !== s.burger && s.full === s.need <= s.room + 1;
          })
          .toBe(true);
        const s = await header(page);
        lastNeed = s.need;
        if (s.full) {
          seenFull = true;
          expect(s.overlap, `links overlap at ${w}`).toBe(false);
          expect(s.need, `full menu at ${w} must fit`).toBeLessThanOrEqual(s.room + 1);
        } else {
          // The short menu only when the items really do not fit.
          expect(s.need, `short menu at ${w} though the items fit`).toBeGreaterThan(s.room);
          expect(seenFull, `full menu came back narrower at ${w}`).toBe(false);
        }
        expect(s.sideways, `sideways scroll at ${w}`).toBe(false);
      }
    }
    expect(seenFull).toBe(true);
    expect(lastNeed).toBeGreaterThan(300);
    await page.setViewportSize({ width: 320, height: 700 });
    await expect(page.getByRole("button", { name: "Open menu" })).toBeVisible();
    await page.setViewportSize({ width: 2560, height: 900 });
    await expect(page.getByRole("button", { name: "Open menu" })).toBeHidden();
  });

  test("on a wider window the short menu opens a compact panel, not the whole page", async ({
    page,
  }) => {
    await mockApi(page, {});
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/help");
    // Find a width where the short menu is still needed on a window wider than a phone.
    let width = 0;
    for (const w of [1024, 900, 768, 600]) {
      await page.setViewportSize({ width: w, height: 800 });
      await page.waitForTimeout(100);
      if ((await header(page)).burger) {
        width = w;
        break;
      }
    }
    test.skip(width === 0, "the full menu fits at every width of 600 and up");
    await page.getByRole("button", { name: "Open menu" }).click();
    const panel = page.locator("#mobile-nav");
    await expect(panel).toBeVisible();
    const box = (await panel.boundingBox())!;
    expect(box.width).toBeLessThan(width * 0.6);
    expect(box.height).toBeLessThan(600);
    expect(box.x + box.width).toBeLessThanOrEqual(width);
    // The page behind stays visible and can scroll.
    expect(await page.evaluate(() => document.body.style.overflow)).toBe("");
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/menu-${width}.png` });
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
    await page.getByRole("button", { name: "Open menu" }).click();
    await expect(panel).toBeVisible();
    await page.mouse.click(20, 700);
    await expect(panel).toBeHidden();
  });

  test("on a phone the open menu is a full sheet and the page does not scroll behind it", async ({
    page,
  }) => {
    await mockApi(page, {});
    await page.setViewportSize({ width: 360, height: 700 });
    await page.goto("/help");
    await page.getByRole("button", { name: "Open menu" }).click();
    const box = (await page.locator("#mobile-nav").boundingBox())!;
    expect(box.width).toBeGreaterThanOrEqual(359);
    expect(await page.evaluate(() => document.body.style.overflow)).toBe("hidden");
    await page.keyboard.press("Escape");
    await expect(page.locator("#mobile-nav")).toBeHidden();
    expect(await page.evaluate(() => document.body.style.overflow)).toBe("");
  });
});

test.describe("admin tables", () => {
  test.skip(({ isMobile }) => isMobile, "resizes the window itself");

  test("compact rows while the columns fit, compact cards on a phone, never sideways", async ({
    page,
    context,
  }) => {
    await signIn(context);
    await mockApi(page, adminTable());
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/admin/people");
    await expect(page.getByRole("table", { name: /people/i })).toBeVisible();
    let cardsSeen = false;
    for (const w of WIDTHS) {
      await page.setViewportSize({ width: w, height: 800 });
      await page.waitForTimeout(150);
      const s = await page.evaluate(() => {
        const t = document.querySelector("table.rtable") as HTMLElement;
        const tr = t.querySelector("tbody tr") as HTMLElement;
        const host = t.parentElement as HTMLElement;
        return {
          cards: t.classList.contains("rtable-cards"),
          tableOverflow: t.scrollWidth > host.clientWidth + 1,
          rowHeight: tr.getBoundingClientRect().height,
          sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth,
          hostWidth: host.clientWidth,
          rem: parseFloat(getComputedStyle(document.documentElement).fontSize),
        };
      });
      expect(s.sideways, `sideways scroll at ${w}`).toBe(false);
      if (!s.cards) {
        expect(s.tableOverflow, `table cut off at ${w}`).toBe(false);
        expect(s.rowHeight / s.rem, `row too tall at ${w}`).toBeLessThan(8);
      } else {
        cardsSeen = true;
        // A card is as tall as its lines need, no big empty middle.
        expect(s.rowHeight / s.rem, `card too tall at ${w}`).toBeLessThan(14);
        expect(cardsSeen && w >= 1280, "cards on a wide window").toBe(false);
      }
      if (SHOTS && [360, 820, 1024, 1440].includes(w)) {
        await page.screenshot({ path: `${SHOTS}/people-${w}.png` });
      }
    }
    expect(cardsSeen).toBe(true);
    // Back to wide: rows return.
    await page.setViewportSize({ width: 1440, height: 800 });
    await expect(page.locator("table.rtable.rtable-cards")).toHaveCount(0);
  });
});

test.describe("admin alerts and history", () => {
  test("an alert about an item that is gone has no link and says so", async ({ page, context }) => {
    await signIn(context);
    await mockApi(
      page,
      adminTable({
        "GET /api/admin/alerts/": {
          body: {
            count: 2,
            page: 1,
            pages: 1,
            open_count: 2,
            results: [
              {
                id: 1,
                what: "A claim needs a decision",
                body: "",
                when: "2026-02-01T10:00:00Z",
                link: null,
                gone: true,
                read: false,
                done: false,
              },
              {
                id: 2,
                what: "A report is open",
                body: "",
                when: "2026-02-01T10:00:00Z",
                link: { label: "Report 4", href: "/admin/reports?report=4" },
                read: false,
                done: false,
              },
            ],
          },
        },
      }),
    );
    await page.goto("/admin/alerts");
    const rows = page.getByTestId("alert-list").getByRole("listitem");
    await expect(rows).toHaveCount(2);
    await expect(rows.nth(0)).toContainText("This item no longer exists");
    await expect(rows.nth(0).getByRole("link")).toHaveCount(0);
    await expect(rows.nth(1).getByRole("link", { name: "Report 4" })).toBeVisible();
  });

  for (const [path, mock] of [
    ["/admin/bookings/999", "GET /api/bookings/999/"],
    ["/admin/claims/999", "GET /api/admin/claims/999/"],
    [`/admin/people/${PERSON.id}`, `GET /api/admin/people/${PERSON.id}/`],
  ]) {
    test(`${path} says the item is gone instead of "Something went wrong"`, async ({
      page,
      context,
    }) => {
      await signIn(context);
      await mockApi(page, adminTable({ [mock]: { status: 404, body: { detail: "Not found." } } }));
      await page.goto(path);
      const main = page.getByRole("main");
      await expect(main).toContainText("This item no longer exists.");
      await expect(main).not.toContainText("Something went wrong");
      await expect(main.getByRole("link", { name: "Back to the list" })).toBeVisible();
    });
  }

  test("technical details sit behind a toggle, closed at first", async ({ page, context }) => {
    await signIn(context);
    const base = {
      actor: "Ada Admin",
      actor_id: null,
      action: "person.suspend",
      action_text: "Suspended a person",
      object_type: "user",
      object_id: "x",
      object: { label: "Riley Renter", href: null },
      change: "Status: active, then suspended",
      details: "",
      reason: "Test",
      when: "2026-02-01T10:00:00Z",
    };
    await mockApi(
      page,
      adminTable({
        "GET /api/admin/history/": {
          body: {
            count: 2,
            page: 1,
            pages: 1,
            results: [
              { ...base, id: 1, technical: "pi_3Abc123 / ch_9" },
              { ...base, id: 2, technical: "" },
            ],
          },
        },
      }),
    );
    await page.goto("/admin/history");
    const main = page.getByRole("main");
    await expect(main.getByText("Technical details")).toHaveCount(1);
    await expect(main.getByText("pi_3Abc123 / ch_9")).toBeHidden();
    await main.getByText("Technical details").click();
    await expect(main.getByText("pi_3Abc123 / ch_9")).toBeVisible();
  });
});
