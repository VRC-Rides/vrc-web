import { expect, test } from "@playwright/test";

// Shared links show the car: a title, a short description and the car's first photo.
const meta = (name: string) => `meta[property="${name}"], meta[name="${name}"]`;

test.describe("link previews", () => {
  test("a rental car page previews with its name and first photo", async ({ page }) => {
    await page.goto("/vehicles/2");
    const title = await page.locator(meta("og:title")).getAttribute("content");
    expect(title).toMatch(/^Rent a \d{4} /);
    const image = await page.locator(meta("og:image")).first().getAttribute("content");
    expect(image).toMatch(/\/media\//);
    expect(await page.locator(meta("twitter:card")).getAttribute("content")).toBe(
      "summary_large_image",
    );
  });

  test("a sale listing page previews with its title and first photo", async ({ page }) => {
    await page.goto("/buy/1");
    expect(await page.locator(meta("og:title")).getAttribute("content")).toMatch(/for sale$/);
    expect(await page.locator(meta("og:image")).first().getAttribute("content")).toMatch(
      /\/media\//,
    );
  });

  test("the home page has a preview photo", async ({ page }) => {
    await page.goto("/");
    expect(await page.locator(meta("og:image")).first().getAttribute("content")).toBeTruthy();
  });

  test("an unknown car or listing shows the not-found page with a way back", async ({ page }) => {
    for (const path of ["/vehicles/999999", "/buy/999999"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { name: "We can't find that page" })).toBeVisible();
      await expect(page.getByRole("link", { name: "Search cars to rent" })).toBeVisible();
    }
  });

  // Car and listing pages stream behind a loading skeleton, so the status is already sent when the
  // page finds out the car is gone: search engines get the not-found page marked noindex instead.
  test("search engines are told not to index an unknown car or listing", async ({ request }) => {
    const bot = {
      "user-agent": "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
    };
    for (const path of ["/vehicles/999999", "/buy/999999"]) {
      const res = await request.get(path, { headers: bot });
      const html = await res.text();
      expect(html, path).toMatch(/<meta name="robots" content="[^"]*noindex/);
      expect(html, path).not.toMatch(/<title>(Rent a|[^<]*for sale)/);
    }
    // (Every page is noindex outside the live site, so a real car is only checked to load.)
    const real = await request.get("/vehicles/2", { headers: bot });
    expect(real.status()).toBe(200);
    expect(await real.text()).toMatch(/<title>Rent a \d{4} /);
  });
});
