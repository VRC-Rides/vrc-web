import { expect, test } from "@playwright/test";

/**
 * VRC Rides does not provide insurance and never promises cover: an owner's or renter's policy
 * must be checked and may not cover rentals (2026-12-27).
 */
const PAGES = ["/help", "/terms", "/about", "/list-your-car"] as const;
const PROMISES = [/you(?:'|’|&apos;)re covered/i, /you are covered/i, /covered by it/i];

for (const path of PAGES) {
  test(`${path} says VRC Rides does not provide insurance and promises no cover`, async ({
    page,
  }) => {
    await page.goto(path);
    const text = (await page.locator("main").innerText()).replace(/\s+/g, " ");
    expect(text).toContain("VRC Rides does not provide insurance");
    expect(text).toMatch(/may not cover/i);
    for (const promise of PROMISES) expect(text).not.toMatch(promise);
  });
}
