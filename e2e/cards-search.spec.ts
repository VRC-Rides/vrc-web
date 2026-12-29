import { expect, test, type Locator, type Page } from "@playwright/test";

import { makeCarFor, retireMade } from "./fixtures";

test.afterEach(async ({ request }) => retireMade(request));

/**
 * Car cards (photo arrows, swipe, the full-screen viewer and coming back to the same place) and
 * search (nicknames, no cars near a city, a car only for rent, miles and kilometers), against the
 * seeded demo catalogue.
 */

async function cardWithPhotos(page: Page): Promise<Locator> {
  const cards = page.getByTestId("car-card");
  const n = await cards.count();
  for (let i = 0; i < n; i++) {
    const card = cards.nth(i);
    if (await card.getByRole("button", { name: "Next photo" }).count()) return card;
  }
  throw new Error("no card with more than one photo");
}

async function swipe(el: Locator, dx: number): Promise<void> {
  await el.evaluate((node, distance) => {
    const r = node.getBoundingClientRect();
    const y = r.top + r.height / 2;
    const x0 = r.left + r.width * 0.7;
    const touch = (x: number) => new Touch({ identifier: 1, target: node, clientX: x, clientY: y });
    node.dispatchEvent(
      new TouchEvent("touchstart", {
        bubbles: true,
        touches: [touch(x0)],
        changedTouches: [touch(x0)],
      }),
    );
    node.dispatchEvent(
      new TouchEvent("touchend", {
        bubbles: true,
        touches: [],
        changedTouches: [touch(x0 + distance)],
      }),
    );
  }, dx);
}

test("card arrows show every photo with a count and never open the car", async ({ page }) => {
  await page.goto("/vehicles", { waitUntil: "networkidle" });
  const card = await cardWithPhotos(page);
  const photos = card.getByTestId("card-photos");
  const count = photos.getByText(/^1 \/ \d+$/);
  const total = Number((await count.textContent())!.split("/")[1]);
  await photos.hover();
  await card.getByRole("button", { name: "Next photo" }).click();
  await expect(photos.getByText(`2 / ${total}`)).toBeVisible();
  await card.getByRole("button", { name: "Previous photo" }).click();
  await expect(photos.getByText(`1 / ${total}`)).toBeVisible();
  await expect(page).toHaveURL(/\/vehicles$/);
  // Only the first photo is loaded until another is wanted.
  expect(await photos.locator("img").count()).toBe(1);
  // No button sits inside a link.
  expect(await page.locator("a button, a [role=button]").count()).toBe(0);
});

test("swipe on a touch screen moves to the next photo", async ({ page, browserName }, info) => {
  test.skip(!info.project.name.endsWith("phone"), "touch only");
  test.skip(
    browserName !== "chromium",
    "the swipe is faked with new Touch(), which WebKit refuses",
  );
  await page.goto("/vehicles", { waitUntil: "networkidle" });
  const card = await cardWithPhotos(page);
  const photos = card.getByTestId("card-photos");
  await expect(card.getByRole("button", { name: "Next photo" })).toBeVisible(); // always shown on touch
  const total = Number((await photos.getByText(/^1 \/ \d+$/).textContent())!.split("/")[1]);
  await swipe(photos.getByRole("button", { name: /Open the photos/ }), -120);
  await expect(photos.getByText(`2 / ${total}`)).toBeVisible();
  await expect(page.getByTestId("photo-viewer")).toHaveCount(0);
});

test("the photo opens a full-screen viewer; closing returns to the same place in the list", async ({
  page,
}) => {
  await page.goto("/vehicles", { waitUntil: "networkidle" });
  const cards = page.getByTestId("car-card");
  const card = cards.nth(Math.min(4, (await cards.count()) - 1));
  await card.scrollIntoViewIfNeeded();
  const before = await page.evaluate(() => window.scrollY);
  const name = (await card.locator("h3").textContent())!;
  await card.getByRole("button", { name: /Open the photos/ }).click();
  const viewer = page.getByTestId("photo-viewer");
  await expect(viewer).toBeVisible();
  await expect(viewer.getByText(name)).toBeVisible();
  await expect(viewer.getByRole("link", { name: "View car" })).toBeVisible();
  const thumbs = viewer.getByRole("button", { name: /^Photo \d+$/ });
  if ((await thumbs.count()) > 1) {
    await page.keyboard.press("ArrowRight");
    await expect(viewer.getByText(/^2 \/ \d+$/)).toBeVisible();
    await thumbs.first().click();
    await expect(viewer.getByText(/^1 \/ \d+$/)).toBeVisible();
  }
  await page.keyboard.press("Escape");
  await expect(viewer).toHaveCount(0);
  expect(Math.abs((await page.evaluate(() => window.scrollY)) - before)).toBeLessThan(2);
  await expect(page).toHaveURL(/\/vehicles$/);
});

test("the name opens the listing, with a link back to the same results", async ({ page }) => {
  await page.goto("/vehicles?where=Boise", { waitUntil: "networkidle" });
  await page.getByTestId("car-card").first().locator("h3").click();
  await expect(page).toHaveURL(/\/vehicles\/\d+\?from=/);
  await page.getByRole("link", { name: /Back to results/ }).click();
  await expect(page).toHaveURL(/\/vehicles\?where=Boise$/);
});

test('"chevy" finds Chevrolets, as a search and in the Make list', async ({ page }) => {
  await page.goto("/vehicles?q=chevy", { waitUntil: "networkidle" });
  const names = await page.getByTestId("car-card").locator("h3").allTextContents();
  expect(names.length).toBeGreaterThan(0);
  for (const n of names) expect(n).toContain("Chevrolet");

  await page.goto("/", { waitUntil: "networkidle" });
  await page.getByRole("combobox", { name: "Make" }).fill("chevy");
  await expect(page.getByRole("option", { name: /Chevrolet/ })).toBeVisible();
});

test("Where lists cities that have cars, with counts, narrowing as you type", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  const where = page.getByRole("combobox", { name: "Where" });
  await where.click();
  await expect(page.getByRole("option", { name: /Boise, ID\s+2 cars/ })).toBeVisible();
  await where.fill("tor");
  await expect(page.getByRole("option", { name: /Toronto, ON/ })).toBeVisible();
  await expect(page.getByRole("option", { name: /Boise/ })).toHaveCount(0);
});

test("Seattle has no cars, so the nearest are shown with distances in miles", async ({ page }) => {
  await page.goto("/vehicles?where=Seattle", { waitUntil: "networkidle" });
  await expect(page.getByText(/No cars to rent within 100 miles of Seattle/)).toBeVisible();
  const first = page.getByTestId("car-card").first();
  await expect(first).toContainText(/\d+ mi away/);
  await expect(first).toContainText("Vancouver");
});

test('"mustang" under Buy says there is one for rent and links to it', async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  await page.getByRole("tab", { name: "Buy" }).click();
  await page.getByRole("combobox", { name: "Make or model" }).fill("mustang");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page).toHaveURL(/\/buy\?q=mustang/);
  await expect(page.getByText(/No Mustang for sale, but 1 for rent/)).toBeVisible();
  await page.getByRole("link", { name: /See it for rent/ }).click();
  await expect(page).toHaveURL(/\/vehicles\?q=mustang/);
  await expect(page.getByTestId("car-card").first()).toContainText("Mustang");
});

test("a filter with no match names the filter and removes it", async ({ page }) => {
  await page.goto("/vehicles?where=Boise&transmission=manual", { waitUntil: "networkidle" });
  const remove = page.getByRole("link", { name: /Remove Manual, see 2 cars/ });
  await expect(remove).toBeVisible();
  await remove.click();
  await expect(page).toHaveURL(/where=Boise/);
  await expect(page).not.toHaveURL(/transmission/);
  await expect(page.getByTestId("car-card")).toHaveCount(2);
});

test("miles in Boise, kilometers in Toronto, and never 0 km away", async ({ page }) => {
  await page.goto("/vehicles?where=Boise", { waitUntil: "networkidle" });
  await expect(page.getByText("Within 100 miles of Boise")).toBeVisible();
  await expect(page.getByTestId("car-card").first()).toContainText("In Boise");
  await expect(page.getByText(/0 (km|mi) away/)).toHaveCount(0);

  await page.goto("/vehicles?where=Toronto", { waitUntil: "networkidle" });
  await expect(page.getByText("Within 160 km of Toronto")).toBeVisible();
  await expect(page.getByTestId("car-card").first()).toContainText("In Toronto");
});

test("Make is chosen in the search box, shows as a removable tag", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "desktop", "the phone uses one sheet, tested below");
  await page.setViewportSize({ width: 1536, height: 730 });
  await page.goto("/vehicles", { waitUntil: "networkidle" });
  // Make is chosen once, in the search box (not also as a filter button).
  await expect(page.getByRole("button", { name: "Make", exact: true })).toHaveCount(0);
  await page.locator("#search-make").fill("Chevrolet");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page).toHaveURL(/make=Chevrolet/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/\d+ cars? to rent/);
  await expect(page.getByTestId("car-card")).not.toHaveCount(17);
  const n = await page.getByTestId("car-card").count();
  await expect(page.getByTestId("car-card")).toHaveCount(n);
  await expect(page.getByRole("button", { name: "Remove Chevrolet" })).toBeVisible();
  await page.getByRole("button", { name: "Remove Chevrolet" }).click();
  await expect(page).not.toHaveURL(/make=/);
});

test("phone: Filters and Sort open full-height sheets", async ({ page }, info) => {
  test.skip(!info.project.name.endsWith("phone"), "phone only");
  await page.goto("/vehicles", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /^Filters/ }).click();
  const sheet = page.getByRole("dialog", { name: "Filters" });
  await expect(sheet).toBeVisible();
  const box = (await sheet.boundingBox())!;
  expect(box.height).toBeGreaterThanOrEqual(page.viewportSize()!.height - 1);
  await expect(sheet.getByRole("button", { name: /Show \d+ cars?/ })).toBeVisible();
  await sheet.getByRole("button", { name: "Close" }).click();
  await page.getByRole("button", { name: /^Sort/ }).click();
  await expect(page.getByRole("dialog", { name: "Sort" })).toBeVisible();
});

test("phone: with dates from the search, the price bar offers the total, not Choose dates", async ({
  page,
  request,
}, info) => {
  test.skip(!info.project.name.endsWith("phone"), "the price bar is phone only");
  // A car of its own: other specs block days on and change the demo cars while this runs.
  const car = await makeCarFor(request, { instant: true });
  const start = new Date(Date.now() + 40 * 864e5).toISOString().slice(0, 10);
  const end = new Date(Date.now() + 43 * 864e5).toISOString().slice(0, 10);
  // Scroll only once the page has loaded: 60% of a half-loaded page can land on the booking box.
  await page.goto(`/vehicles/${car.id}`, { waitUntil: "networkidle" });
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight * 0.6));
  await expect(page.getByTestId("jump-bar").getByRole("button")).toHaveText("Choose dates");
  await page.goto(`/vehicles/${car.id}?start_date=${start}&end_date=${end}`, {
    waitUntil: "networkidle",
  });
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight * 0.6));
  await expect(page.getByTestId("jump-bar").getByRole("button")).toHaveText("See the total");
});

test("Where suggests real towns as you type, not only cities with cars", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  await page.getByRole("combobox", { name: "Where" }).fill("Nam");
  await expect(page.getByRole("option", { name: /Nampa, ID/ })).toBeVisible();
});

test("Portland asks which one, and the buttons switch the search", async ({ page }) => {
  await page.goto("/vehicles?where=Portland", { waitUntil: "networkidle" });
  await expect(page.getByText("Did you mean")).toBeVisible();
  await page.getByRole("link", { name: "Portland, ME" }).click();
  await expect(page).toHaveURL(/where=Portland%2C\+ME/);
  await expect(page.getByText("Did you mean")).toHaveCount(0);
});

test("a state shows its cars, with an In Idaho heading", async ({ page }) => {
  await page.goto("/vehicles?where=Idaho", { waitUntil: "networkidle" });
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/in Idaho/);
  await expect(page.getByTestId("car-card").first()).toBeVisible();
});

test("typed searches show proper make and model names, and the field keeps what was typed", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "desktop", "computer search box");
  await page.setViewportSize({ width: 1536, height: 900 });
  await page.goto("/buy?q=chevy%20impala", { waitUntil: "networkidle" });
  await expect(page.getByText(/No Chevrolet Impala for sale/)).toBeVisible();
  await expect(page.getByText(/chevy impala/i).first()).toBeVisible(); // the field itself
  await expect(page.locator("main").getByText("No chevy impala")).toHaveCount(0);
  await expect(page.locator("#search-q")).toHaveValue("chevy impala");

  await page.goto("/vehicles?make=ferrari", { waitUntil: "networkidle" });
  await expect(page.getByText(/No Ferrari/).first()).toBeVisible();
  await expect(page.getByRole("link", { name: /Remove Ferrari/ })).toBeVisible();
});

test("car cards: the place is on one line, the transmission and seats or mileage on the next", async ({
  page,
}) => {
  await page.goto("/vehicles", { waitUntil: "networkidle" });
  const card = page.getByTestId("car-card").first();
  const where = card.getByTestId("card-where");
  const facts = card.getByTestId("card-facts");
  await expect(where).toHaveText(/^[A-Za-z .'-]+(, [A-Za-z .'-]+)?$/);
  await expect(facts).toHaveText(/^(Manual|Automatic)(, \d+ seats)?$/);
  const a = (await where.boundingBox())!;
  const b = (await facts.boundingBox())!;
  expect(b.y, "facts sit below the place").toBeGreaterThanOrEqual(a.y + a.height - 1);

  await page.goto("/buy", { waitUntil: "networkidle" });
  const sale = page.getByTestId("car-card").first();
  await expect(sale.getByTestId("card-where")).not.toContainText(/Manual|Automatic/);
  await expect(sale.getByTestId("card-facts")).toHaveText(
    /^(Manual|Automatic)(, [\d,]+ (mi|km))?$/,
  );
});

test("similar cars on a car page: the nearest first", async ({ page, request }) => {
  const API =
    process.env.E2E_API_URL ?? process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:8010";
  const res = await request.get(`${API}/api/vehicles/2/similar/`);
  expect(res.ok()).toBeTruthy();
  const similar = (await res.json()) as { id: number; distance_km?: number }[];
  expect(similar.length).toBeGreaterThan(0);
  const km = similar.map((c) => c.distance_km ?? Infinity);
  const near = km.filter((d) => d <= 160);
  expect(near, "cars within 160 km come first, nearest first").toEqual(
    [...near].sort((a, b) => a - b),
  );
  expect(km.slice(0, near.length)).toEqual(near);
  await page.goto("/vehicles/2", { waitUntil: "networkidle" });
  const titles = await page
    .getByRole("heading", { name: "More cars to drive" })
    .locator("xpath=..")
    .locator("h3")
    .allTextContents();
  expect(titles.length).toBeGreaterThan(0);
});

async function mockPlaces(page: Page, status: number, body: unknown): Promise<void> {
  await page.route("**/api/places/**", (route) =>
    route.fulfill({
      status,
      contentType: "application/json",
      headers: {
        "access-control-allow-origin": route.request().headers()["origin"] ?? "*",
        "access-control-allow-credentials": "true",
      },
      body: JSON.stringify(body),
    }),
  );
}

test("when the town lookup fails the box says so and the search still works", async ({ page }) => {
  await mockPlaces(page, 503, { detail: "down" });
  await page.goto("/", { waitUntil: "networkidle" });
  await page.getByRole("combobox", { name: "Where" }).fill("Merid");
  const list = page.getByRole("listbox", { name: "Where" });
  await expect(list).toContainText("Could not look up towns. You can still search.");
  await expect(list).not.toContainText("Nothing matches");
  await page.getByRole("button", { name: "Search" }).first().click();
  await expect(page).toHaveURL(/\/vehicles\?.*where=Merid/);
});

test("a real empty answer from the town lookup says nothing matches", async ({ page }) => {
  await mockPlaces(page, 200, []);
  await page.goto("/", { waitUntil: "networkidle" });
  await page.getByRole("combobox", { name: "Where" }).fill("Zzzzq");
  const list = page.getByRole("listbox", { name: "Where" });
  await expect(list).toContainText("Nothing matches");
  await expect(list).not.toContainText("Could not look up towns");
});
