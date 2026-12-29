import {
  expect,
  test,
  type APIRequestContext,
  type Locator,
  type Page,
  type PlaywrightWorkerArgs,
} from "@playwright/test";

import { PASSWORD, isoDay, open } from "./fixtures";

type PlaywrightLib = PlaywrightWorkerArgs["playwright"];

const SIZES = [
  { width: 1816, height: 940 },
  { width: 1536, height: 730 },
  { width: 1440, height: 780 },
  { width: 1024, height: 768 },
  { width: 390, height: 844 },
];
const PAGES = [
  { name: "car page", path: "/vehicles/2", field: "#book-dates-start" },
  { name: "home", path: "/", field: "#search-dates-start" },
];

async function gutterPx(page: Page): Promise<number> {
  return page.evaluate(() => {
    const probe = document.createElement("div");
    probe.style.cssText = "position:absolute;visibility:hidden;width:var(--gutter);height:0";
    document.body.appendChild(probe);
    const w = probe.getBoundingClientRect().width;
    probe.remove();
    return w;
  });
}

async function openCalendar(page: Page, path: string, field: string): Promise<Locator> {
  await open(page, path);
  const btn = page.locator(field).first();
  await btn.scrollIntoViewIfNeeded();
  await btn.click();
  const dialog = page.getByRole("dialog", { name: /pickup and return|dates/i });
  await expect(dialog).toBeVisible();
  // wait until it has been placed (hidden while measuring)
  await expect(dialog).toHaveCSS("visibility", "visible");
  return dialog;
}

async function expectInside(page: Page, dialog: Locator, isComputer: boolean): Promise<void> {
  const box = (await dialog.boundingBox())!;
  const vp = page.viewportSize()!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(vp.width + 0.5);
  expect(box.y + box.height).toBeLessThanOrEqual(vp.height + 0.5);
  if (isComputer) {
    const g = await gutterPx(page);
    expect(box.x).toBeGreaterThanOrEqual(g - 1);
    expect(box.x + box.width).toBeLessThanOrEqual(vp.width - g + 1);
  }
}

async function goToDay(page: Page, dialog: Locator, iso: string): Promise<Locator> {
  const day = dialog.locator(`[data-date="${iso}"]`);
  for (let i = 0; i < 14 && !(await day.isVisible()); i++) {
    const next = dialog.getByRole("button", { name: "Next month" });
    if (await next.isVisible()) await next.click();
    else await day.scrollIntoViewIfNeeded();
  }
  await expect(day).toBeVisible();
  return day;
}

for (const size of SIZES) {
  const computer = size.width >= 640;
  for (const p of PAGES) {
    test(`calendar stays inside the window: ${p.name} at ${size.width}x${size.height}`, async ({
      page,
    }, info) => {
      test.skip(
        info.project.name.endsWith("phone") && size.width !== 390,
        "phone project: 390 only",
      );
      await page.setViewportSize(size);
      const dialog = await openCalendar(page, p.path, p.field);
      await expectInside(page, dialog, computer);
    });

    test(`calendar never covers the menu, car name or price: ${p.name} at ${size.width}x${size.height}`, async ({
      page,
    }, info) => {
      test.skip(!computer, "phone uses a bottom sheet over a dimmed page");
      test.skip(info.project.name.endsWith("phone"), "computer sizes only");
      test.skip(p.name !== "car page", "the car page has the menu, name and price");
      await page.setViewportSize(size);
      await open(page, p.path);
      const btn = page.locator(p.field).first();
      await btn.scrollIntoViewIfNeeded();
      await btn.click();
      const dialog = page.getByRole("dialog");
      await expect(dialog).toHaveCSS("visibility", "visible");
      await expectInside(page, dialog, true);
      await page.waitForTimeout(150);
      const box = (await dialog.boundingBox())!;
      const vp = page.viewportSize()!;
      const covered: string[] = [];
      for (const [what, sel] of [
        ["menu", "header"],
        ["car name", "h1"],
        ["price", "#book .price"],
      ] as const) {
        const items = page.locator(sel);
        for (let i = 0; i < (await items.count()); i++) {
          const b = await items.nth(i).boundingBox();
          if (!b || b.y + b.height <= 0 || b.y >= vp.height) continue; // scrolled out of view
          const overlap =
            b.x < box.x + box.width &&
            b.x + b.width > box.x &&
            b.y < box.y + box.height &&
            b.y + b.height > box.y;
          if (overlap) covered.push(what);
        }
      }
      expect(covered, "covered by the calendar").toEqual([]);
    });
  }
}

test("pick pickup then return shows the day count and a band", async ({ page }, info) => {
  const phone = info.project.name.endsWith("phone");
  if (!phone) await page.setViewportSize({ width: 1536, height: 730 });
  const dialog = await openCalendar(page, "/", "#search-dates-start");
  const a = isoDay(30);
  const b = isoDay(33);
  await (await goToDay(page, dialog, a)).click();
  await expect(dialog.getByText("Now choose a return date")).toBeVisible();
  await (await goToDay(page, dialog, b)).click();
  await expect(dialog.getByText("3 days")).toBeVisible();
  await expect(dialog.locator('[data-state="range"]')).toHaveCount(2);
  await expect(dialog.locator(`[data-date="${a}"]`)).toHaveAttribute("aria-pressed", "true");
  await expect(dialog.locator(`[data-date="${b}"]`)).toHaveAttribute("aria-pressed", "true");
  await dialog.getByRole("button", { name: "Done" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.locator("#search-dates-start")).not.toContainText("Add date");
});

test("Return field chooses the end date and Escape closes", async ({ page }) => {
  await page.setViewportSize({ width: 1536, height: 730 });
  await open(page, "/");
  await page.locator("#search-dates-start").click();
  const dialog = page.getByRole("dialog");
  await (await goToDay(page, dialog, isoDay(10))).click();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await page.locator("#search-dates-end").click();
  await expect(dialog.getByText("Now choose a return date")).toBeVisible();
});

test("past days are disabled and not struck through", async ({ page }) => {
  await page.setViewportSize({ width: 1536, height: 730 });
  const dialog = await openCalendar(page, "/", "#search-dates-start");
  // The calendar counts days on the browser's own clock, not in UTC (in the evening UTC is already tomorrow).
  const localDay = (offset: number): Promise<string> =>
    page.evaluate((n) => {
      const d = new Date();
      d.setDate(d.getDate() + n);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    }, offset);
  const yesterday = await localDay(-1);
  const today = await localDay(0);
  // Yesterday is in view when today is not the first of the month.
  const past = dialog.locator(`[data-date="${yesterday}"]`);
  if (await past.count()) {
    await expect(past).toBeDisabled();
    await expect(past).toHaveCSS("text-decoration-line", "none");
  }
  await expect(dialog.locator('[data-state="past"]').first()).toBeDisabled();
  await expect(dialog.locator('[data-state="past"]').first()).toHaveCSS(
    "text-decoration-line",
    "none",
  );
  await expect(dialog.locator(`[data-date="${today}"]`)).toBeEnabled();
});

const API =
  process.env.E2E_API_URL ?? process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:8010";

/** An owner session through the API directly (the dev web origin may not be in the API's CORS list). */
async function ownerApi(playwright: PlaywrightLib): Promise<APIRequestContext> {
  const ctx = await playwright.request.newContext({ baseURL: API });
  const csrf = ((await (await ctx.get("/api/auth/csrf/")).json()) as { csrfToken: string })
    .csrfToken;
  const res = await ctx.post("/api/auth/login/", {
    data: { email: "owner@example.com", password: PASSWORD },
    headers: { "X-CSRFToken": csrf },
  });
  expect(res.ok()).toBeTruthy();
  return ctx;
}

test("a booked day shows the key and can't be picked", async ({ page, playwright }, info) => {
  test.skip(info.project.name.endsWith("phone"), "owner setup runs once, on the computer project");
  const from = isoDay(20);
  const to = isoDay(22);
  const owner = await ownerApi(playwright);
  const csrf = async (): Promise<Record<string, string>> => ({
    "X-CSRFToken": ((await (await owner.get("/api/auth/csrf/")).json()) as { csrfToken: string })
      .csrfToken,
  });
  const added = await owner.post("/api/vehicles/2/blocked_dates/", {
    data: { start_date: from, end_date: to, reason: "calendar test" },
    headers: await csrf(),
  });
  expect(added.ok()).toBeTruthy();
  const blockId = ((await added.json()) as { id: number }).id;

  try {
    await page.setViewportSize({ width: 1536, height: 730 });
    // The car page reads busy days on the server and caches them briefly: wait for the block.
    await expect
      .poll(async () => (await (await owner.get("/api/vehicles/2/calendar/")).json()).length)
      .toBeGreaterThan(0);
    const dialog = page.getByRole("dialog");
    // The page caches busy days for 30 seconds: reload until the new block shows.
    for (let i = 0; i < 12; i++) {
      // Wait until the page has finished streaming in, so the date field is in its place.
      await open(page, "/vehicles/2");
      await page.locator("#book-dates-start").click();
      const probe = await goToDay(page, dialog, from);
      if ((await probe.getAttribute("data-state")) === "booked") break;
      await page.waitForTimeout(3000);
    }
    await expect(dialog.getByText("Booked", { exact: true })).toBeVisible();
    const day = await goToDay(page, dialog, from);
    await expect(day).toBeDisabled();
    await expect(day).toHaveAttribute("data-state", "booked");
    await expect(day).toHaveAttribute("aria-label", /, booked$/);
    await expect(day).toHaveCSS("text-decoration-line", "none");
    // A return date past a booked day starts a new range instead.
    await (await goToDay(page, dialog, isoDay(17))).click();
    await (await goToDay(page, dialog, isoDay(25))).click();
    await expect(dialog.locator(`[data-date="${isoDay(25)}"]`)).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(dialog.locator(`[data-date="${isoDay(17)}"]`)).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  } finally {
    await owner.post(`/api/vehicles/2/blocked_dates/${blockId}/remove/`, { headers: await csrf() });
    await owner.dispose();
  }
});
