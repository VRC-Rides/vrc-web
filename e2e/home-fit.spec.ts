import { expect, test } from "@playwright/test";

import { expectNoSidewaysScroll, HEIGHTS, settle, sweep } from "./sweep";

/**
 * The home page and the pages that list cars, at every window size: nothing scrolls sideways, and the
 * first screen of the home page shows whole cars only, as many as fit, never one cut off at the bottom.
 * When not even one row fits, one row still follows the heading and continues below the window.
 */
test.beforeEach(({}, info) => {
  test.skip(info.project.name !== "desktop", "the window is resized in the tests");
});

const WIDTHS = [
  320, 400, 480, 560, 640, 720, 800, 900, 1024, 1180, 1300, 1440, 1600, 1800, 2000, 2300, 2560,
];

test("home: only whole cars on the first screen, as many as fit", async ({ page }) => {
  test.setTimeout(300_000);
  await page.goto("/", { waitUntil: "networkidle" });
  await expect(page.getByTestId("home-cars")).toBeVisible();
  await sweep(
    page,
    async () => {
      await settle(page);
      const r = await page.evaluate(() => {
        const vh = window.innerHeight;
        const cards = Array.from(
          document.querySelectorAll<HTMLElement>(
            '[data-testid="home-cars"] [data-testid="car-card"]',
          ),
        ).filter((c) => getComputedStyle(c).display !== "none");
        const boxes = cards.map((c) => c.getBoundingClientRect());
        const top = boxes[0]?.top ?? 0;
        const cols = boxes.filter((b) => b.top === top).length || 1;
        return {
          vh,
          shown: boxes.length,
          cols,
          cut: boxes.filter((b) => b.top < vh && b.bottom > vh + 1).length,
          firstTop: boxes[0]?.top ?? 0,
          sw: document.documentElement.scrollWidth,
          iw: window.innerWidth,
        };
      });
      expect(r.shown, "some cars are shown").toBeGreaterThan(0);
      expect(r.sw, "sideways scroll").toBeLessThanOrEqual(r.iw);
      expect(r.shown % r.cols === 0 || r.shown < r.cols, "whole rows").toBe(true);
      // Never a car cut by the bottom edge, except the single first row when not even one row fits.
      if (r.shown > r.cols) expect(r.cut, `cut car (${JSON.stringify(r)})`).toBe(0);
      else
        expect(r.cut === 0 || r.firstTop < r.vh, `cars hidden below (${JSON.stringify(r)})`).toBe(
          true,
        );
    },
    { widths: WIDTHS, heights: HEIGHTS.filter((_, i) => i % 2 === 0) },
  );
});

test("home: search fields show their whole value at every width (no '10:00 A')", async ({
  page,
}) => {
  test.setTimeout(300_000);
  await page.goto("/", { waitUntil: "networkidle" });
  await sweep(
    page,
    async () => {
      await settle(page);
      const cut = await page.evaluate(() => {
        const ctx = document.createElement("canvas").getContext("2d")!;
        return Array.from(document.querySelectorAll<HTMLSelectElement>("#search-panel select"))
          .map((el) => {
            const cs = getComputedStyle(el);
            ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
            const text = el.selectedOptions[0]?.text ?? "";
            const room =
              el.clientWidth -
              parseFloat(cs.paddingLeft) -
              parseFloat(cs.paddingRight) -
              parseFloat(cs.fontSize) * 1.1; // the arrow
            return { id: el.id, text, need: Math.ceil(ctx.measureText(text).width), room };
          })
          .filter((f) => f.need > f.room);
      });
      expect(cut, `cut text ${JSON.stringify(cut)}`).toEqual([]);
    },
    { widths: WIDTHS, heights: [700] },
  );
});

for (const path of ["/vehicles", "/buy"]) {
  test(`${path}: no sideways scroll at any width`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto(path, { waitUntil: "networkidle" });
    await sweep(
      page,
      async () => {
        await expectNoSidewaysScroll(page, path);
      },
      { widths: WIDTHS, heights: [600, 900] },
    );
  });
}

/**
 * The banner text keeps even, comfortable space around it at every window size: clear of the menu above
 * the headline and of the Rent / Buy tabs below the line under it, and nothing overlaps. The minimum is
 * set in the page's own text size (rem), not in pixels.
 */
test("home: banner text keeps its space from the menu and the Rent / Buy tabs", async ({
  page,
}) => {
  test.setTimeout(300_000);
  await page.goto("/", { waitUntil: "networkidle" });
  await sweep(
    page,
    async () => {
      await settle(page);
      const r = await page.evaluate(() => {
        const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
        const box = (s: string): DOMRect | null =>
          document.querySelector(s)?.getBoundingClientRect() ?? null;
        const header = box('header[role="banner"]');
        const h1 = box(".home-hero h1");
        const line = box(".home-hero-copy p");
        const tab = box(
          '#search-panel [role="tab"], [role="tablist"][aria-label="Rent or buy"] [role="tab"]',
        );
        if (!header || !h1 || !line || !tab) return { missing: true as const };
        return {
          missing: false as const,
          rem,
          aboveHeadline: (h1.top - header.bottom) / rem,
          belowLine: (tab.top - line.bottom) / rem,
          between: (line.top - h1.bottom) / rem,
          sw: document.documentElement.scrollWidth,
          iw: window.innerWidth,
        };
      });
      expect(r.missing, "banner parts found").toBe(false);
      if (r.missing) return;
      const MIN = 0.5; // rem
      expect(
        r.aboveHeadline,
        `headline too close to the menu (${JSON.stringify(r)})`,
      ).toBeGreaterThanOrEqual(MIN);
      expect(
        r.belowLine,
        `line too close to the tabs (${JSON.stringify(r)})`,
      ).toBeGreaterThanOrEqual(MIN);
      expect(r.between, `headline and line overlap (${JSON.stringify(r)})`).toBeGreaterThanOrEqual(
        0,
      );
      expect(r.sw, "sideways scroll").toBeLessThanOrEqual(r.iw);
    },
    {
      widths: [360, 480, 640, 800, 900, 1024, 1180, 1280, 1366, 1440, 1600, 1920, 2560],
      heights: [560, 600, 650, 700, 720, 800, 900, 1080, 1440],
    },
  );
});
