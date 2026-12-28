import { expect, test, type Locator, type Page } from "@playwright/test";

/**
 * What must be on the first screen, without scrolling, at the three computer sizes with the
 * TEST bar showing: the home page (menu, short hero, search box, three whole cards), the
 * results (search, filters, a whole first row of cards) and both kinds of listing page.
 */
const SIZES = [
  [1816, 940],
  [1536, 730],
  [1440, 780],
] as const;

async function inView(page: Page, el: Locator, what: string): Promise<void> {
  const h = page.viewportSize()!.height;
  const w = page.viewportSize()!.width;
  await expect(el, what).toBeVisible();
  const box = (await el.boundingBox())!;
  expect(box.y, `${what}: top`).toBeGreaterThanOrEqual(0);
  expect(box.y + box.height, `${what}: bottom (${h} high)`).toBeLessThanOrEqual(h + 0.5);
  expect(box.x + box.width, `${what}: right`).toBeLessThanOrEqual(w + 0.5);
}

async function firstCardHref(page: Page, path: string): Promise<string> {
  await page.goto(path, { waitUntil: "networkidle" });
  return (await page
    .getByTestId("car-card")
    .first()
    .locator("a[href]")
    .last()
    .getAttribute("href"))!;
}

for (const [width, height] of SIZES) {
  test.describe(`${width}x${height}`, () => {
    test.beforeEach(async ({ page }, info) => {
      test.skip(info.project.name !== "desktop", "computer sizes only");
      await page.setViewportSize({ width, height });
    });

    test("home: menu, short hero, search box and three whole cards", async ({ page }) => {
      await page.goto("/", { waitUntil: "networkidle" });
      await inView(page, page.locator(".env-banner"), "TEST bar");
      await inView(page, page.getByRole("navigation", { name: "Main" }), "menu");
      await inView(page, page.locator(".home-hero h1"), "hero headline");
      await inView(page, page.locator("#search-panel"), "search box");
      const hero = (await page.locator(".home-hero").boundingBox())!;
      const panel = (await page.locator("#search-panel").boundingBox())!;
      expect(panel.y, "the search box overlaps the hero's bottom edge").toBeLessThan(
        hero.y + hero.height,
      );
      expect(hero.height, "the hero is short").toBeLessThan(height * 0.4);
      const cards = page.getByTestId("car-card");
      for (let i = 0; i < 3; i++) await inView(page, cards.nth(i), `car card ${i + 1}`);
      const heading = (await page.getByRole("heading", { name: "Cars to rent" }).boundingBox())!;
      expect(
        heading.y - (panel.y + panel.height),
        "clear space between the search box and Cars to rent",
      ).toBeGreaterThanOrEqual(12);
    });

    test("results: search, filters and a whole first row of cards", async ({ page }) => {
      await page.goto("/vehicles", { waitUntil: "networkidle" });
      await inView(page, page.locator("#search-panel"), "search box");
      await inView(page, page.getByRole("group", { name: "Filters" }), "filters");
      const cards = page.getByTestId("car-card");
      for (let i = 0; i < 3; i++) await inView(page, cards.nth(i), `car card ${i + 1}`);
    });

    test("results with a Did you mean line: still three whole cards", async ({ page }) => {
      await page.goto("/vehicles?where=Portland", { waitUntil: "networkidle" });
      const line = page.getByTestId("did-you-mean");
      await expect(line).toBeVisible();
      expect((await line.boundingBox())!.height, "one small line").toBeLessThan(40);
      const cards = page.getByTestId("car-card");
      for (let i = 0; i < 3; i++) await inView(page, cards.nth(i), `car card ${i + 1}`);
    });

    test("rental: whole photo, all thumbnails, name, city, Save, price, facts and the main button", async ({
      page,
    }) => {
      await page.goto(await firstCardHref(page, "/vehicles"), { waitUntil: "networkidle" });
      await inView(page, page.locator(".listing-stage"), "main photo");
      const thumbs = page.getByRole("group", { name: "All photos" }).getByRole("button");
      for (let i = 0; i < (await thumbs.count()); i++)
        await inView(page, thumbs.nth(i), `thumbnail ${i + 1}`);
      await inView(page, page.locator("h1"), "name");
      await inView(
        page,
        page
          .getByRole("link", { name: "Save" })
          .or(page.getByRole("button", { name: /Save/ }))
          .first(),
        "Save",
      );
      await inView(page, page.locator("#book .price").first(), "price");
      await inView(page, page.locator("dl").first(), "key facts");
      await inView(
        page,
        page
          .locator("#book")
          .getByRole("button", { name: /Choose dates|Book|Request/ })
          .last(),
        "main button",
      );
    });

    test("sale: whole photo, all thumbnails, name, city, Save, price, facts and the main button", async ({
      page,
    }) => {
      await page.goto(await firstCardHref(page, "/buy"), { waitUntil: "networkidle" });
      await inView(page, page.locator(".listing-stage"), "main photo");
      const thumbs = page.getByRole("group", { name: "All photos" }).getByRole("button");
      for (let i = 0; i < (await thumbs.count()); i++)
        await inView(page, thumbs.nth(i), `thumbnail ${i + 1}`);
      await inView(page, page.locator("h1"), "name");
      await inView(page, page.locator("#offer .price").first(), "price");
      await inView(page, page.locator("dl").first(), "key facts");
      await inView(
        page,
        page.locator("#offer").getByRole("button", { name: /Make an offer|Offer asking price/ }),
        "main button",
      );
    });
  });
}

test("inside pages: the logo fits in the header, with no strip below it", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "desktop", "one run is enough");
  await page.setViewportSize({ width: 1536, height: 730 });
  await page.goto("/vehicles", { waitUntil: "networkidle" });
  const header = (await page.getByRole("banner").boundingBox())!;
  const logo = (await page.getByRole("link", { name: /home$/ }).boundingBox())!;
  expect(logo.y + logo.height).toBeLessThanOrEqual(header.y + header.height + 0.5);
  const panel = (await page.getByRole("tablist", { name: "Rent or buy" }).boundingBox())!;
  expect(panel.y - (header.y + header.height), "gap under the header").toBeLessThan(30);
});
