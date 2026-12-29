import { expect, test, type Page } from "@playwright/test";

import { makeCarFor, retireMade } from "./fixtures";

test.afterEach(async ({ request }) => retireMade(request));

/**
 * How the site looks: one era definition, choices that come from the cars listed (with counts),
 * proper make names, photos that fill their frame, search fields of one height, the home header
 * centered between the menu and the search tabs, and the booked key only when days are booked.
 */
const API =
  process.env.E2E_API_URL ?? process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:8010";

interface Facets {
  era: { code: string; label: string; years: string; count: number }[];
  year: { label: string; count: number }[];
  price: { label: string; count: number }[];
  transmission: { label: string; count: number }[];
}

async function facets(mode: "rent" | "buy", qs = ""): Promise<Facets> {
  const r = await fetch(`${API}/api/search/?mode=${mode}${qs}`);
  return ((await r.json()) as { facets: Facets }).facets;
}

async function openFilter(page: Page, name: string): Promise<void> {
  await page.getByRole("group", { name: "Filters" }).getByRole("button", { name }).click();
}

test.describe("filters come from the cars listed", () => {
  test.beforeEach(async ({}, info) => {
    test.skip(info.project.name !== "desktop", "computer filters");
  });

  test("era: one definition with counts, only eras that have cars", async ({ page }) => {
    const f = await facets("rent");
    await page.goto("/vehicles", { waitUntil: "networkidle" });
    await openFilter(page, "Era");
    const dialog = page.getByRole("dialog", { name: "Era" });
    for (const e of f.era) {
      const row = dialog.locator("label", { hasText: e.label });
      await expect(row).toContainText(e.years);
      await expect(row).toContainText(String(e.count));
    }
    expect(await dialog.locator("label").count()).toBe(f.era.length + 1);
    await expect(dialog).not.toContainText("1960");
    await expect(dialog).not.toContainText("1999");
  });

  test("price and year choices are the listed ones, each with its count", async ({ page }) => {
    const f = await facets("rent");
    await page.goto("/vehicles", { waitUntil: "networkidle" });
    await openFilter(page, "Price");
    const price = page.getByRole("dialog", { name: "Price" });
    const buttons = price.getByRole("button", { pressed: false });
    await expect(price.getByRole("button", { name: /^(Under|\$)/ })).toHaveCount(f.price.length);
    for (const p of f.price) {
      await expect(
        price.getByRole("button", { name: new RegExp(`^${esc(p.label)}\\s*${p.count}$`) }),
      ).toBeVisible();
    }
    expect(await buttons.count()).toBeGreaterThan(0);
    await expect(price).not.toContainText("$20,000");
    await page.keyboard.press("Escape");
    await openFilter(page, "Year");
    const year = page.getByRole("dialog", { name: "Year" });
    for (const y of f.year) {
      await expect(
        year.getByRole("button", { name: new RegExp(`^${esc(y.label)}\\s*${y.count}$`) }),
      ).toBeVisible();
    }
    await expect(year).not.toContainText("Before 1960");
  });

  test("transmission choices show counts", async ({ page }) => {
    const f = await facets("rent");
    await page.goto("/vehicles", { waitUntil: "networkidle" });
    await openFilter(page, "Transmission");
    const dialog = page.getByRole("dialog", { name: "Transmission" });
    for (const t of f.transmission) {
      await expect(dialog.locator("label", { hasText: t.label })).toContainText(String(t.count));
    }
  });
});

function esc(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

test("the About page uses the same eras as the search", async ({ page }) => {
  const meta = (await (await fetch(`${API}/api/meta/regions/`)).json()) as {
    eras: { label: string; years: string }[];
  };
  await page.goto("/about", { waitUntil: "networkidle" });
  for (const e of meta.eras.filter((x) => x.label !== "Modern")) {
    const item = page.locator("dt", { hasText: e.label });
    await expect(item.locator("xpath=following-sibling::dd")).toHaveText(
      new RegExp(e.years.replace(/^Before/, "before"), "i"),
    );
  }
});

test("a make typed as a nickname is shown by its proper name", async ({ page }, info) => {
  await page.goto("/vehicles?make=chevy", { waitUntil: "networkidle" });
  if (!info.project.name.endsWith("phone")) {
    await expect(page.getByLabel("Make", { exact: true })).toHaveValue("Chevrolet");
    await expect(page.getByRole("button", { name: "Remove Chevrolet" })).toBeVisible();
    await expect(page.getByText("chevy", { exact: true })).toHaveCount(0);
  } else {
    await expect(page.getByRole("button", { name: /Rent/ }).first()).toContainText("Chevrolet");
    await expect(page.getByRole("button", { name: /Rent/ }).first()).not.toContainText("chevy");
  }
  await page.goto("/vehicles?make=ferrari", { waitUntil: "networkidle" });
  await expect(page.locator("main")).not.toContainText(/\bferrari\b/);
});

test("no middle dots between words", async ({ page }) => {
  for (const path of ["/", "/vehicles", "/buy"]) {
    await page.goto(path, { waitUntil: "networkidle" });
    const text = await page.locator("body").innerText();
    expect(text, path).not.toMatch(/[\u00b7\u2022\u2219]/);
  }
});

test.describe("photos fill their frame", () => {
  const rule = async (page: Page, frame: string): Promise<void> => {
    const frames = page.locator(frame);
    const n = Math.min(await frames.count(), 6);
    expect(n).toBeGreaterThan(0);
    for (let i = 0; i < n; i++) {
      const f = frames.nth(i);
      const img = f.locator("img").first();
      await expect(img).toBeVisible();
      // Scroll to it and wait for it to load (WebKit never settles decode() on an unloaded lazy image).
      await img.scrollIntoViewIfNeeded();
      await img.evaluate((el) => {
        const im = el as HTMLImageElement;
        return im.complete
          ? undefined
          : new Promise((r) => im.addEventListener("load", r, { once: true }));
      });
      const fb = (await f.boundingBox())!;
      const ib = (await img.boundingBox())!;
      expect(Math.abs(ib.width - fb.width), "photo as wide as its frame").toBeLessThan(1);
      expect(Math.abs(ib.height - fb.height), "photo as tall as its frame").toBeLessThan(1);
      expect(await img.evaluate((el) => getComputedStyle(el).objectFit)).toBe("cover");
      const ratio = fb.width / fb.height;
      expect(ratio, "a frame that suits 4:3 and 3:2 photos").toBeGreaterThan(1.3);
      expect(ratio).toBeLessThan(1.52);
    }
  };

  test("cards on the home page and the viewer shows the whole photo", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    await rule(
      page,
      '[data-testid="card-photos"]:visible' /* the home page shows only the whole cars that fit */,
    );
    await page.getByTestId("card-photos").first().locator("button").first().click();
    const viewer = page.getByTestId("photo-viewer");
    await expect(viewer).toBeVisible();
    expect(
      await viewer
        .locator("img[alt*='photo']")
        .first()
        .evaluate((el) => getComputedStyle(el).objectFit),
    ).toBe("contain");
  });

  test("the listing page", async ({ page }, info) => {
    await page.goto("/vehicles/2", { waitUntil: "networkidle" });
    await rule(
      page,
      !info.project.name.endsWith("phone") ? ".listing-stage" : '[data-testid="card-photos"]',
    );
  });

  test("the sell page photos follow the same rule", async ({ page }) => {
    await page.goto("/sell-your-car", { waitUntil: "networkidle" });
    const img = page.locator(".panel-photo img").first();
    expect(await img.evaluate((el) => getComputedStyle(el).objectFit)).toBe("cover");
    const f = (await page.locator(".panel-photo").boundingBox())!;
    const i = (await img.boundingBox())!;
    expect(Math.abs(i.width - f.width)).toBeLessThan(1);
    expect(Math.abs(i.height - f.height)).toBeLessThan(1);
  });
});

test.describe("search fields have one height", () => {
  async function heights(page: Page, scope: string): Promise<number[]> {
    return page.locator(scope).evaluate((root) => {
      const parts = Array.from(root.querySelectorAll<HTMLElement>(".search-field"));
      return parts
        .filter((el) => el.offsetParent !== null)
        .map((el) => Math.round(el.getBoundingClientRect().height * 10) / 10);
    });
  }

  for (const path of ["/", "/vehicles", "/buy"]) {
    test(`panel on ${path}`, async ({ page }, info) => {
      await page.goto(path, { waitUntil: "networkidle" });
      if (path !== "/" && info.project.name.endsWith("phone")) {
        await page
          .getByRole("button", { name: /^(Rent|Buy)/ })
          .first()
          .click();
        await page.getByRole("dialog", { name: "Search" }).waitFor();
        const h = await heights(page, "[role=dialog][aria-label=Search]");
        expect(h.length).toBeGreaterThan(3);
        expect(new Set(h).size, `heights ${h}`).toBe(1);
        return;
      }
      const h = await heights(page, "#search-panel");
      expect(h.length).toBeGreaterThan(3);
      if (!info.project.name.endsWith("phone")) expect(new Set(h).size, `heights ${h}`).toBe(1);
      else expect(Math.max(...h) - Math.min(...h), `heights ${h}`).toBeLessThan(0.6);
    });
  }

  test("the buy panel and the summary box on the results page", async ({ page }, info) => {
    await page.goto("/buy", { waitUntil: "networkidle" });
    if (!info.project.name.endsWith("phone")) {
      const h = await heights(page, "#search-panel");
      expect(new Set(h).size, `heights ${h}`).toBe(1);
    } else {
      const box = await page.getByRole("button", { name: /^Buy/ }).first().boundingBox();
      expect(box!.height).toBeGreaterThan(40);
    }
  });
});

test.describe("home header", () => {
  async function geometry(page: Page) {
    return page.evaluate(() => {
      const hero = document.querySelector<HTMLElement>(".home-hero")!.getBoundingClientRect();
      const h1 = document.querySelector<HTMLElement>(".home-hero h1")!;
      const p = h1.nextElementSibling as HTMLElement;
      const range = (el: HTMLElement): DOMRect => {
        const r = document.createRange();
        r.selectNodeContents(el);
        return r.getBoundingClientRect();
      };
      const a = range(h1);
      const b = range(p);
      const text = {
        top: h1.getBoundingClientRect().top,
        bottom: p.getBoundingClientRect().bottom,
        left: Math.min(a.left, b.left),
        right: Math.max(a.right, b.right),
      };
      const tabs = document
        .querySelector<HTMLElement>(".home-search [role=tablist]")!
        .getBoundingClientRect();
      const copy = document.querySelector<HTMLElement>(".home-hero-copy")!;
      const cs = getComputedStyle(copy);
      const cb = copy.getBoundingClientRect();
      const photo = document.querySelector<HTMLElement>(".home-hero-photo")!;
      const pb = photo.getBoundingClientRect();
      const panel = document.querySelector<HTMLElement>("#search-panel")!.getBoundingClientRect();
      const logo = document
        .querySelector<HTMLElement>("header img, header svg")!
        .getBoundingClientRect();
      return {
        heroTop: hero.top,
        heroH: hero.height,
        textTop: text.top,
        textBottom: text.bottom,
        textLeft: text.left,
        textRight: text.right,
        tabsTop: tabs.top,
        copyLeft: cb.left + parseFloat(cs.paddingLeft),
        copyRight: cb.right - parseFloat(cs.paddingRight),
        photoShown: getComputedStyle(photo).display !== "none",
        photoLeft: pb.left,
        panelLeft: panel.left,
        logoRight: logo.right,
        logoBottom: logo.bottom,
        h1Lines: Math.round(
          h1.getBoundingClientRect().height / parseFloat(getComputedStyle(h1).lineHeight),
        ),
        unit: parseFloat(getComputedStyle(document.documentElement).fontSize),
      };
    });
  }

  for (const [w, h] of [
    [1816, 940],
    [1536, 730],
    [1440, 780],
    [1280, 800],
    [1024, 768],
    [820, 1000],
    [390, 844],
  ] as const) {
    test(`centered between the menu and the search tabs at ${w}`, async ({ page }, info) => {
      test.skip(
        (w >= 1024 && info.project.name.endsWith("phone")) ||
          (w < 1024 && !info.project.name.endsWith("phone")),
        "one project per width",
      );
      await page.setViewportSize({ width: w, height: h });
      await page.goto("/", { waitUntil: "networkidle" });
      const g = await geometry(page);
      const above = g.textTop - g.heroTop;
      const below = g.tabsTop - g.textBottom;
      expect(Math.abs(above - below), `gap above ${above}, gap below ${below}`).toBeLessThan(5);
      expect(above, "text clear of the menu").toBeGreaterThan(4);
      if (g.photoShown) {
        const space = (g.copyLeft + Math.min(g.copyRight, g.photoLeft)) / 2;
        const mid = (g.textLeft + g.textRight) / 2;
        expect(Math.abs(mid - space), "text centered in the red space").toBeLessThan(8);
        expect(g.textLeft, "not against the logo").toBeGreaterThan(g.logoRight);
        // Not squeezed into a narrow column beside the logo (it wrapped to four lines at 1024).
        expect(g.h1Lines, "headline on one or two lines").toBeLessThanOrEqual(2);
        expect(g.textLeft - g.logoRight, "room between the logo and the text").toBeGreaterThan(
          2 * g.unit,
        );
      } else {
        expect(Math.abs(g.textLeft - g.panelLeft), "lined up with the search box").toBeLessThan(
          1.5,
        );
      }
    });
  }
});

test("the Booked key shows only when a shown day is booked", async ({ page, request }, info) => {
  test.skip(info.project.name !== "desktop", "computer calendar");
  // A car of its own: calendar.spec blocks days on the demo cars while this runs in parallel.
  const car = await makeCarFor(request, { instant: true });
  await page.setViewportSize({ width: 1536, height: 730 });
  const cal = (await (await fetch(`${API}/api/vehicles/${car.id}/calendar/`)).json()) as {
    start_date: string;
    end_date: string;
    kind: string;
  }[];
  // The page treats every calendar entry as taken, ends included, and only days from today on count.
  // "Today" on the browser's own clock, as the calendar counts it (in the evening UTC is already tomorrow).
  const today = await page.evaluate(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  });
  const isBooked = (iso: string) =>
    iso >= today && cal.some((c) => iso >= c.start_date && iso <= c.end_date);
  await page.goto(`/vehicles/${car.id}`, { waitUntil: "networkidle" });
  await page.locator("#book-dates-start").click();
  const dialog = page.getByRole("dialog", { name: /pickup and return|dates/i });
  await expect(dialog).toBeVisible();
  const key = dialog.getByText("Booked", { exact: true });
  const shown = async (): Promise<string[]> =>
    await dialog
      .locator("[data-date]")
      .evaluateAll((els) => els.map((e) => e.getAttribute("data-date")!));
  let sawKey = false;
  let sawNoKey = false;
  for (let i = 0; i < 8; i++) {
    const expected = (await shown()).some(isBooked);
    await expect(key).toHaveCount(expected ? 1 : 0);
    if (expected) sawKey = true;
    else sawNoKey = true;
    await dialog.getByRole("button", { name: "Next month" }).click();
  }
  expect(sawNoKey || sawKey).toBe(true);
  expect(sawNoKey, "a view with no booked days has no key").toBe(true);
});

test("the sell page header text is centered in its panel", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "computer layout");
  await page.setViewportSize({ width: 1536, height: 730 });
  await page.goto("/sell-your-car", { waitUntil: "networkidle" });
  const panel = (await page.locator(".panel-split").first().boundingBox())!;
  const h1 = (await page.locator(".panel-copy h1").boundingBox())!;
  const link = (await page.locator(".panel-copy a").first().boundingBox())!;
  const above = h1.y - panel.y;
  const below = panel.y + panel.height - (link.y + link.height);
  expect(Math.abs(above - below), `gap above ${above}, below ${below}`).toBeLessThan(5);
});
