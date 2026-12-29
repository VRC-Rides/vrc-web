import { expect, test, type Page } from "@playwright/test";

import { API_URL } from "./fixtures";
import { expectNoSidewaysScroll, settle, sweep } from "./sweep";

/**
 * On every page with cars, the first car follows its section heading with normal spacing, at every
 * window size. A blank area between "Cars to rent" and the first car (pushed down to keep it off the
 * first screen) is a failure; if a row of cars cannot fit, it simply continues below the window.
 */
test.beforeEach(({}, info) => {
  test.skip(info.project.name !== "desktop", "the window is resized in the tests");
});

const WIDTHS = [320, 390, 560, 760, 900, 1024, 1280, 1440, 1920];
const HEIGHTS = [480, 600, 700, 800, 1000];

/** For each grid of cards: the space (in the page's base text size) between the heading above it and its first card. */
async function gaps(page: Page): Promise<{ where: string; em: number }[]> {
  return page.evaluate(() => {
    const em = parseFloat(getComputedStyle(document.body).fontSize) || 16;
    const out: { where: string; em: number }[] = [];
    for (const grid of Array.from(document.querySelectorAll<HTMLElement>(".grid-cards"))) {
      const card = Array.from(grid.querySelectorAll<HTMLElement>('[data-testid="car-card"]')).find(
        (c) => getComputedStyle(c).display !== "none",
      );
      if (!card) continue;
      let heading: Element | null = null;
      for (const h of Array.from(document.querySelectorAll("h1, h2"))) {
        if (h.compareDocumentPosition(grid) & Node.DOCUMENT_POSITION_FOLLOWING) heading = h;
      }
      if (!heading) continue;
      const gap = card.getBoundingClientRect().top - heading.getBoundingClientRect().bottom;
      out.push({ where: heading.textContent?.trim().slice(0, 30) ?? "?", em: gap / em });
    }
    return out;
  });
}

async function carId(): Promise<number> {
  const r = await fetch(`${API_URL}/api/vehicles/?limit=1`);
  return ((await r.json()) as { results: { id: number }[] }).results[0].id;
}

const PAGES: [string, () => Promise<string>][] = [
  ["home", async () => "/"],
  ["vehicles", async () => "/vehicles"],
  ["buy", async () => "/buy"],
  ["cars-in", async () => "/cars-in/boise"],
  ["car page", async () => `/vehicles/${await carId()}`],
];

for (const [name, path] of PAGES) {
  test(`${name}: first car follows its heading with normal spacing`, async ({ page }) => {
    test.setTimeout(180_000);
    await page.goto(await path(), { waitUntil: "networkidle" });
    await sweep(
      page,
      async () => {
        await settle(page);
        await expectNoSidewaysScroll(page, name);
        const g = await gaps(page);
        for (const x of g)
          expect(x.em, `${x.where}: ${x.em.toFixed(1)} em of blank`).toBeLessThan(5);
      },
      { widths: WIDTHS, heights: HEIGHTS },
    );
  });
}
