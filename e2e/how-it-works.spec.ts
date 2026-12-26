import { expect, test } from "@playwright/test";

/**
 * The Sell and Rent out pages are short at the top: the header is low enough that all three
 * "how it works" steps (number, title and text) are whole on the first screen.
 */
const SIZES = [
  [1816, 940],
  [1536, 730],
  [1440, 780],
] as const;
const PAGES = [
  ["/sell-your-car", "How selling works"],
  ["/list-your-car", "How renting out works"],
] as const;

for (const [width, height] of SIZES) {
  for (const [path] of PAGES) {
    test(`${path}: all three steps are whole on the first screen at ${width}x${height}`, async ({
      page,
    }, info) => {
      test.skip(info.project.name !== "desktop", "computer sizes only");
      await page.setViewportSize({ width, height });
      await page.goto(path, { waitUntil: "networkidle" });
      const steps = page.locator(".steps > li");
      await expect(steps).toHaveCount(3);
      for (let i = 0; i < 3; i++) {
        const box = (await steps.nth(i).boundingBox())!;
        expect(box.y, `step ${i + 1} top`).toBeGreaterThanOrEqual(0);
        expect(box.y + box.height, `step ${i + 1} bottom (${height} high)`).toBeLessThanOrEqual(
          height + 0.5,
        );
      }
    });
  }
}
