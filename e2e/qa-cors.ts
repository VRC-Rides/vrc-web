import type { Page } from "@playwright/test";

/**
 * Only when the page under test runs on this computer (E2E_WEB_URL on localhost) but talks to the QA
 * API: lets it read that API, which otherwise answers only the QA site's own address.
 */
export async function allowQaApi(page: Page): Promise<void> {
  if (!(process.env.E2E_WEB_URL ?? "").includes("localhost")) return;
  await page.route("https://api.qa.vrcrides.com/api/**", async (route) => {
    const headers = route.request().headers();
    const cors = {
      "access-control-allow-origin": headers.origin ?? "",
      "access-control-allow-credentials": "true",
      "access-control-allow-headers": headers["access-control-request-headers"] ?? "*",
      "access-control-allow-methods": "GET,POST,PATCH,DELETE,OPTIONS",
    };
    if (route.request().method() === "OPTIONS")
      return route.fulfill({ status: 204, headers: cors });
    try {
      const r = await route.fetch();
      return await route.fulfill({ response: r, headers: { ...r.headers(), ...cors } });
    } catch {
      return; // the test already ended
    }
  });
}
