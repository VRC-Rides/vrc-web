import { expect, test } from "@playwright/test";

/**
 * Text sizes come from the screen: each of body, small, name, h2 and h1 must grow at every
 * step from a small phone to a large monitor, with no flat stretch held up by a minimum.
 */
const WIDTHS = [360, 390, 768, 1024, 1440, 2560];
const TOKENS = ["--b", "--s", "--name", "--h2", "--h1"] as const;

test("body, small, name, h2 and h1 grow at every width", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "one run is enough; the viewport is set per width");
  await page.goto("/login");

  const seen: Record<string, number[]> = Object.fromEntries(TOKENS.map((t) => [t, []]));
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    const sizes = await page.evaluate(
      (tokens) => {
        const probe = document.createElement("span");
        document.body.appendChild(probe);
        const out: Record<string, number> = {};
        for (const t of tokens) {
          probe.style.fontSize = `var(${t})`;
          out[t] = parseFloat(getComputedStyle(probe).fontSize);
        }
        probe.remove();
        return out;
      },
      [...TOKENS],
    );
    for (const t of TOKENS) seen[t].push(sizes[t]);
  }

  for (const t of TOKENS) {
    const values = seen[t];
    for (let i = 1; i < values.length; i++) {
      expect(values[i], `${t} at ${WIDTHS[i]} (${values.join(", ")})`).toBeGreaterThan(
        values[i - 1],
      );
    }
  }

  // Body text drives the page as a whole; real text on the page must follow it.
  await page.setViewportSize({ width: 360, height: 800 });
  const small = await page
    .locator("body")
    .evaluate((b) => parseFloat(getComputedStyle(b).fontSize));
  await page.setViewportSize({ width: 390, height: 800 });
  const larger = await page
    .locator("body")
    .evaluate((b) => parseFloat(getComputedStyle(b).fontSize));
  expect(larger).toBeGreaterThan(small);
});

test("typing fields stay at least 16px on phones so the browser does not zoom", async ({
  page,
}, info) => {
  test.skip(!info.project.name.endsWith("phone"), "phone only");
  await page.goto("/login");
  for (const width of [360, 390]) {
    await page.setViewportSize({ width, height: 800 });
    const size = await page
      .getByLabel("Email")
      .evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    expect(size).toBeGreaterThanOrEqual(16);
  }
});
