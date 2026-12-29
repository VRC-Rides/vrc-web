import { expect, test } from "@playwright/test";

import { settle, sweep } from "./sweep";

/** One place control and one Make on the results page; the search box reads whole and its button is centred. */
test.beforeEach(({}, info) => {
  test.skip(info.project.name !== "desktop", "the window is resized in the tests");
});

test("results: one place control, one Make", async ({ page }) => {
  await page.goto("/vehicles", { waitUntil: "networkidle" });
  await expect(page.getByText("Near you")).toHaveCount(0);
  await expect(page.getByLabel("Where")).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Show distances" })).toHaveCount(0);
  // "Make" is the search field only, not also a filter button.
  await expect(page.getByLabel("Make", { exact: true })).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Make", exact: true })).toHaveCount(0);
  await page.getByLabel("Where").click();
  await expect(page.getByTestId("combo-leading")).toHaveText("Use my location");
});

test("search box: the Where hint and the Search label are whole and centred at every size", async ({
  page,
}) => {
  test.setTimeout(180_000);
  await page.goto("/vehicles", { waitUntil: "networkidle" });
  await sweep(
    page,
    async () => {
      await settle(page);
      const r = await page.evaluate(() => {
        const input = document.querySelector<HTMLInputElement>("#search-where");
        const btn = document.querySelector<HTMLElement>('#search-panel button[type="submit"]');
        if (!input || !btn) return null;
        const cs = getComputedStyle(input);
        const ctx = document.createElement("canvas").getContext("2d")!;
        ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        const need = ctx.measureText(input.placeholder).width;
        const room = input.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
        const range = document.createRange();
        range.selectNodeContents(btn);
        const t = range.getBoundingClientRect();
        const b = btn.getBoundingClientRect();
        return {
          cut: Math.ceil(need) - Math.floor(room),
          off: Math.abs(t.left + t.width / 2 - (b.left + b.width / 2)),
          offY: Math.abs(t.top + t.height / 2 - (b.top + b.height / 2)),
        };
      });
      expect(r, "search box").not.toBeNull();
      expect(r!.cut, `Where hint cut by ${r!.cut}px`).toBeLessThanOrEqual(0);
      expect(r!.off, "Search label off-centre").toBeLessThan(1.5);
      expect(r!.offY, "Search label off-centre").toBeLessThan(1.5);
    },
    { widths: [900, 960, 1024, 1100, 1180, 1280, 1440, 1600, 1920], heights: [800] },
  );
});

test("sign up: the button lines up with the fields", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/login?mode=signup", { waitUntil: "networkidle" });
  await sweep(
    page,
    async () => {
      await settle(page);
      const r = await page.evaluate(() => {
        const inputs = Array.from(
          document.querySelectorAll<HTMLElement>("[data-testid='wizard-content'] input"),
        ).filter((i) => i.offsetParent !== null && (i as HTMLInputElement).type !== "checkbox");
        const btn = document.querySelector<HTMLElement>("form button[type='submit']");
        if (!inputs.length || !btn) return null;
        const left = Math.min(...inputs.map((i) => i.getBoundingClientRect().left));
        const right = Math.max(...inputs.map((i) => i.getBoundingClientRect().right));
        const b = btn.getBoundingClientRect();
        return { left: Math.abs(left - b.left), right: Math.abs(right - b.right) };
      });
      expect(r, "form").not.toBeNull();
      expect(r!.left, "button left edge").toBeLessThan(2);
      expect(r!.right, "button right edge").toBeLessThan(2);
    },
    { widths: [360, 480, 768, 1024, 1440], heights: [700, 900] },
  );
});
