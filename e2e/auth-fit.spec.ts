import { expect, test } from "@playwright/test";

import { mockApi } from "./mock-api";
import { expectOnePage, expectReachable, expectStepFits, sweep } from "./sweep";

/**
 * Sign-up and log in at every width and height from a small phone to a large monitor: the page does
 * not scroll sideways or up and down, the step's questions are whole and its button is on screen.
 * When the space is small, the form is split into more steps instead of shrinking or scrolling.
 */
test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "the window is resized in the test");
  await mockApi(page, {});
});

for (const [name, url, button] of [
  ["sign-up", "/login?mode=signup", "Create account"],
  ["log in", "/login", "Log in"],
] as const) {
  test(`${name}: every window size fits one screen, button always reachable`, async ({ page }) => {
    test.setTimeout(240_000);
    await page.goto(url, { waitUntil: "load" });
    await page.locator('[data-testid="wizard-content"]').waitFor();
    await sweep(page, async () => {
      await expectOnePage(page, name);
      await expectReachable(page, 'form[data-testid$="-form"] button[type="submit"]', "button");
      await expectStepFits(page, name);
    });
    void button;
  });
}

// Very large text (browser zoom or a large-text setting): the menu, the title and one question can be taller than
// the window. Then the step may scroll, but the button stays on screen and the question can still be reached.
for (const [name, url] of [
  ["log in", "/login"],
  ["sign-up", "/login?mode=signup"],
] as const) {
  test(`${name}: very large text keeps the button on screen and the question reachable`, async ({
    page,
  }) => {
    test.setTimeout(240_000);
    await page.goto(url, { waitUntil: "load" });
    await page.getByTestId("wizard-content").waitFor();
    await page.addStyleTag({ content: "html{font-size:200% !important}" });
    await sweep(
      page,
      async ({ width, height }) => {
        const what = `${name} ${width}x${height} large text`;
        const sideways = await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        );
        expect(sideways, `${what}: sideways scroll`).toBe(true);
        await expectReachable(page, 'form[data-testid$="-form"] button[type="submit"]', what);
        // The first question on the step can be scrolled into view without hiding the button.
        const field = page.locator("[data-part][data-on] input").first();
        await field.scrollIntoViewIfNeeded();
        await expect(field, `${what}: question out of reach`).toBeInViewport();
        await expectReachable(page, 'form[data-testid$="-form"] button[type="submit"]', what);
      },
      { widths: [320, 480, 768, 1280], heights: [480, 640, 900] },
    );
  });
}

test("sign-up in a small window goes through short steps and ends with Create account", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 420 });
  await page.goto("/login?mode=signup", { waitUntil: "load" });
  await expect(page.getByTestId("wizard-progress")).toContainText("Step 1 of");
  const answers: Record<string, string> = {
    "First name": "Sam",
    "Last name": "Guest",
    Email: "sam@example.com",
    Password: "longenough1",
  };
  const seen: string[] = [];
  for (let i = 0; i < 8; i++) {
    for (const [label, value] of Object.entries(answers)) {
      const field = page.getByLabel(label, { exact: true });
      if (await field.isVisible()) {
        await field.fill(value);
        seen.push(label);
      }
    }
    if (await page.getByRole("button", { name: "Create account" }).isVisible()) break;
    const before = await page.getByTestId("signup-form").getAttribute("data-step");
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByTestId("signup-form")).not.toHaveAttribute("data-step", before!);
  }
  expect(seen.length, "every question was shown on some step").toBe(4);
  await expect(page.getByRole("button", { name: "Create account" })).toBeVisible();
  await expect(page.getByRole("checkbox")).toBeVisible();
  // Back goes to the step before, with what was typed still there.
  await page.goBack();
  await expect(page.getByLabel("Password", { exact: true })).toHaveValue("longenough1");
});

test("sign-up on a large window is one step with every field and Terms", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/login?mode=signup", { waitUntil: "load" });
  await expect(page.getByTestId("wizard-progress")).toHaveCount(0);
  for (const l of ["First name", "Last name", "Email"])
    await expect(page.getByLabel(l)).toBeVisible();
  await expect(page.getByLabel("Password", { exact: true })).toBeVisible();
  await expect(page.getByRole("checkbox")).toBeVisible();
  await expect(page.getByRole("button", { name: "Create account" })).toBeVisible();
});

test("sign-up: the site footer is left out in a short window, so the form gets the room", async ({
  page,
}) => {
  const footer = page.getByRole("contentinfo");
  await page.setViewportSize({ width: 700, height: 320 });
  await page.goto("/login?mode=signup", { waitUntil: "load" });
  await page.locator('[data-testid="wizard-content"]').waitFor();
  await expect(footer).toBeHidden();
  await expectReachable(page, 'form[data-testid$="-form"] button[type="submit"]', "button");
  await page.setViewportSize({ width: 700, height: 800 });
  await expect(footer).toBeVisible();
});
