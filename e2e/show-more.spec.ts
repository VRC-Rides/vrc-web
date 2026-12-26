import { expect, test } from "@playwright/test";

/**
 * Search results come 24 at a time with "Show more". Needs more than 24 cars, so run it with
 * EXTRA_CARS=40 EXTRA_SALES=30 (run-docker.sh adds made-up cars to the e2e database);
 * it is skipped on the normal demo catalogue.
 */

async function ids(page: import("@playwright/test").Page): Promise<string[]> {
  const hrefs = await page
    .getByTestId("car-card")
    .locator("a[href*='/vehicles/'], a[href*='/buy/']")
    .evaluateAll((els) => els.map((e) => (e as HTMLAnchorElement).getAttribute("href") ?? ""));
  return hrefs.map((h) => h.split("?")[0]);
}

for (const [name, path] of [
  ["rent", "/vehicles"],
  ["buy", "/buy"],
] as const) {
  test(`${name} results: 24 first, Show more adds the next page, no repeats, count unchanged`, async ({
    page,
  }) => {
    await page.goto(path);
    const heading = page.getByRole("heading", { level: 1 });
    const headingText = await heading.innerText();
    const total = Number(headingText.match(/^(\d+)/)?.[1]);
    test.skip(!(total > 24), "needs more than 24 cars; run with EXTRA_CARS");
    await expect(page.getByTestId("car-card")).toHaveCount(24);
    await expect(page.getByText(`Showing 24 of ${total}`)).toBeVisible();

    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "Show more" }).click();
    const expected = Math.min(total, 48);
    await expect(page.getByTestId("car-card")).toHaveCount(expected);
    const list = await ids(page);
    expect(new Set(list).size).toBe(list.length);
    await expect(heading).toHaveText(headingText);
    // The address remembers how many are showing, so a shared link or Back comes back to them.
    await expect(page).toHaveURL(new RegExp(`shown=${expected}`));
    await page.reload();
    await expect(page.getByTestId("car-card")).toHaveCount(expected);
    expect(await ids(page)).toEqual(list);
  });
}

test("Back from a car returns to the same list", async ({ page }) => {
  await page.goto("/vehicles");
  const total = Number(
    (await page.getByRole("heading", { level: 1 }).innerText()).match(/^(\d+)/)?.[1],
  );
  test.skip(!(total > 24), "needs more than 24 cars; run with EXTRA_CARS");
  await page.waitForLoadState("networkidle");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Show more" }).click();
  await expect(page.getByTestId("car-card")).toHaveCount(Math.min(total, 48));
  await page.getByTestId("car-card").nth(30).locator("a[href*='/vehicles/']").first().click();
  await expect(page).toHaveURL(/\/vehicles\/\d+/);
  await page.goBack();
  await expect(page.getByTestId("car-card")).toHaveCount(Math.min(total, 48));
});

test("a filter keeps its count and pages", async ({ page }) => {
  await page.goto("/vehicles?transmission=manual");
  const total = Number(
    (await page.getByRole("heading", { level: 1 }).innerText()).match(/^(\d+)/)?.[1],
  );
  test.skip(!(total > 24), "needs more than 24 manual cars; run with EXTRA_CARS");
  await page.waitForLoadState("networkidle");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Show more" }).click();
  await expect(page.getByTestId("car-card")).toHaveCount(Math.min(total, 48));
});
