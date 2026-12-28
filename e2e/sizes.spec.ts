import { expect, test } from "@playwright/test";

/**
 * Text sizes come from the screen: each of body, small, name, h2 and h1 must grow at every
 * step of the window width, with no flat stretch held up by a minimum. The width is changed in
 * small steps from a small phone to a large monitor, not at chosen sizes.
 */
const TOKENS = ["--b", "--s", "--name", "--h2", "--h1"] as const;

test("body, small, name, h2 and h1 grow at every width", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "the window is resized here");
  await page.goto("/login");
  await page.getByTestId("wizard-content").waitFor();

  let previous: Record<string, number> | null = null;
  for (let width = 320; width <= 2560; width += 40) {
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
    if (previous)
      for (const t of TOKENS) expect(sizes[t], `${t} at ${width}`).toBeGreaterThan(previous[t]);
    previous = sizes;
    // Real text follows the body size.
    const body = await page
      .locator("body")
      .evaluate((b) => parseFloat(getComputedStyle(b).fontSize));
    expect(body).toBeCloseTo(sizes["--b"], 1);
  }
});

test("typing fields are never below 16px, so a phone browser does not zoom in", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "desktop", "the window is resized here");
  await page.goto("/login");
  await page.getByTestId("wizard-content").waitFor();
  for (let width = 320; width <= 900; width += 40) {
    await page.setViewportSize({ width, height: 800 });
    const size = await page
      .getByLabel("Email")
      .evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    expect(size, `at ${width}`).toBeGreaterThanOrEqual(16);
  }
});
