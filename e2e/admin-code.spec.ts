import { expect, test } from "@playwright/test";

import { mockApi } from "./mock-api";

/** An admin log in asks for the 6-digit code from an authenticator app as one more step. */
test("log in asks for the code when the API says mfa_required, then posts it", async ({ page }) => {
  test.skip(test.info().project.name !== "desktop");
  let loggedIn = false;
  const calls = await mockApi(page, {
    "POST /api/auth/login/": ({ body }) => {
      const sent = JSON.parse(body ?? "{}") as { otp?: string };
      if (!sent.otp) return { status: 401, body: { mfa_required: true } };
      if (sent.otp !== "123456") return { status: 401, body: { detail: "Invalid code." } };
      loggedIn = true;
      return { body: { ok: true, user: { id: 1, email: "admin@example.com", role: "admin" } } };
    },
    "GET /api/auth/me/": () =>
      loggedIn
        ? { body: { id: 1, email: "admin@example.com", role: "admin" } }
        : { status: 401, body: {} },
  });
  await page.setViewportSize({ width: 900, height: 700 });
  await page.goto("/login", { waitUntil: "load" });
  await page.getByLabel("Email").fill("admin@example.com");
  await page.getByLabel("Password").fill("not-a-real-password");
  await page.getByRole("button", { name: "Log in" }).click();

  const code = page.getByLabel("Enter the 6-digit code from your authenticator app");
  await expect(code).toBeVisible();
  await expect(code).toHaveAttribute("inputmode", "numeric");
  await expect(code).toHaveAttribute("autocomplete", "one-time-code");

  // Back goes to the password step, with the email and password still filled in.
  await page.goBack();
  await expect(page.getByLabel("Password")).toHaveValue("not-a-real-password");
  await page.goForward();
  await expect(code).toBeVisible();

  await code.fill("000000");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByText("That code did not work. Try the next one.")).toBeVisible();

  await code.fill("123456");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect
    .poll(() => calls.log.filter((c) => c.key === "POST /api/auth/login/").length)
    .toBe(3);
  const last = calls.log.filter((c) => c.key === "POST /api/auth/login/").pop();
  expect(JSON.parse(last?.body ?? "{}")).toMatchObject({
    email: "admin@example.com",
    otp: "123456",
  });
});
