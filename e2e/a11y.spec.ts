import { readFileSync } from "node:fs";

import { expect, test, type Page } from "@playwright/test";

// Everyone can use the public pages: WCAG 2.1 AA rules (axe), a visible keyboard focus on every
// control, 200% text without sideways scrolling, and no long animations when motion is reduced.
const axeSource = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const PAGES = [
  "/",
  "/vehicles",
  "/vehicles/2",
  "/buy",
  "/buy/1",
  "/sell-your-car",
  "/list-your-car",
  "/about",
  "/help",
  "/login",
  "/signup",
  "/forgot-password",
  "/contact",
  "/terms",
  "/privacy",
];

async function violations(page: Page): Promise<string[]> {
  await page.addScriptTag({ content: axeSource });
  return page.evaluate(async () => {
    // @ts-expect-error axe is added to the page above
    const res = await window.axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
    });
    return res.violations.map(
      (v: { id: string; nodes: { target: string[] }[] }) =>
        `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`,
    );
  });
}

test.describe("accessibility", () => {
  test.use({ reducedMotion: "reduce" });

  for (const path of PAGES) {
    test(`no WCAG AA problems on ${path}`, async ({ page }) => {
      await page.goto(path, { waitUntil: "networkidle" });
      expect(await violations(page)).toEqual([]);
      const long = await page.evaluate(
        () =>
          document.getAnimations().filter((a) => {
            const t = a.effect?.getTiming?.();
            return t && (Number(t.duration) > 200 || t.iterations === Infinity);
          }).length,
      );
      expect(long, "animations running with reduced motion").toBe(0);
    });
  }

  test("keyboard focus is visible on links, buttons and form fields", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "keyboard check on the computer layout");
    for (const path of ["/login", "/contact", "/vehicles"]) {
      await page.goto(path, { waitUntil: "networkidle" });
      const hidden: string[] = [];
      for (let i = 0; i < 20; i++) {
        await page.keyboard.press("Tab");
        const r = await page.evaluate(() => {
          const el = document.activeElement as HTMLElement | null;
          if (!el || el === document.body || el.tagName === "NEXTJS-PORTAL") return null; // dev overlay
          // The ring may be on the field itself or on the box around it (search fields).
          const shows = (node: Element) => {
            const s = getComputedStyle(node);
            return (
              (s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0) ||
              s.boxShadow !== "none"
            );
          };
          const ring = [el, el.parentElement, el.parentElement?.parentElement].some(
            (n) => n && shows(n),
          );
          return ring
            ? null
            : `${el.tagName} ${(el.getAttribute("name") || el.textContent || "").trim().slice(0, 20)}`;
        });
        if (r) hidden.push(r);
      }
      expect(hidden, path).toEqual([]);
    }
  });

  test("text at 200% (browser font size setting) never scrolls sideways", async ({
    page,
    browserName,
  }, info) => {
    test.skip(
      browserName !== "chromium" || info.project.name !== "desktop",
      "font size setting is a Chrome setting",
    );
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Page.enable");
    await cdp.send("Page.setFontSizes", { fontSizes: { standard: 32, fixed: 26 } });
    for (const width of [1440, 1024]) {
      await page.setViewportSize({ width, height: 900 });
      for (const path of PAGES) {
        await page.goto(path, { waitUntil: "networkidle" });
        const wide = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth + 1,
        );
        expect(wide, `${width} ${path}`).toBe(false);
      }
    }
  });
});
