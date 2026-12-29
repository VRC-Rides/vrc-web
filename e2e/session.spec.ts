import http from "node:http";

import { expect, test, type BrowserContext, type Page } from "@playwright/test";

import { safeNextPath } from "../src/lib/safe-next";
import { cookiesFromSetCookie, createRenewer, mergeCookieHeader } from "../src/lib/session-renew";
import { mockApi, type Reply, type Table } from "./mock-api";

/**
 * Staying signed in. The access cookie lasts minutes, the refresh cookie a week: a signed-in
 * person must reach account pages, admin pages, file links and email links without the login form,
 * across several tabs, and a log out in one tab must clear the others.
 *
 * The plain-code checks always run. The browser checks need the web server to reach a pretend API
 * on the server side (the proxy renews there), so they run only when the web server was started
 * with NEXT_PUBLIC_API_BASE_URL pointing at E2E_SESSION_API (this spec starts that pretend API):
 *   NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:3049 npx next dev -p 3041
 *   E2E_SESSION_API=http://127.0.0.1:3049 E2E_WEB_URL=http://localhost:3041 \
 *     npx playwright test e2e/session.spec.ts --project=desktop
 */

test.describe("session: plain code", () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== "desktop", "plain code, one run"));

  test("only our own pages are accepted as the page to return to", () => {
    expect(safeNextPath("/dashboard")).toBe("/dashboard");
    expect(safeNextPath("/dashboard/bookings/7?tab=claim")).toBe("/dashboard/bookings/7?tab=claim");
    expect(safeNextPath("/admin/approvals?kind=licence#top")).toBe(
      "/admin/approvals?kind=licence#top",
    );
    for (const bad of [
      null,
      "",
      "dashboard",
      "//evil.example",
      "//evil.example/dashboard",
      "/\\evil.example",
      "\\\\evil.example",
      "/dash\\board",
      "https://evil.example",
      "http:/evil.example",
      "javascript:alert(1)",
      "/%2F%2Fevil.example",
      "/%5Cevil.example",
      "/\t/evil.example",
      "/\n/evil.example",
      "/login",
      "/login?next=/dashboard",
      "/%E0%A4%A", // broken encoding
      `/${"a".repeat(3000)}`,
    ]) {
      expect(safeNextPath(bad), String(bad)).toBeNull();
    }
  });

  test("tabs renewing at once share one call; busy is not remembered", async () => {
    let clock = 0;
    const answers: number[] = [];
    const sent: RequestInit[] = [];
    const renew = createRenewer({
      now: () => clock,
      fetch: async (_url, init) => {
        sent.push(init);
        await new Promise((r) => setTimeout(r, 20));
        const status = answers.shift() ?? 200;
        return new Response("{}", {
          status,
          headers: status === 200 ? [["set-cookie", "access=new; Path=/; Max-Age=300"]] : [],
        });
      },
    });
    const [a, b, c] = await Promise.all([
      renew("u", "tok1", "refresh=tok1"),
      renew("u", "tok1", "refresh=tok1"),
      renew("u", "tok1", "refresh=tok1"),
    ]);
    expect(sent).toHaveLength(1);
    expect(a).toEqual({ kind: "ok", setCookies: ["access=new; Path=/; Max-Age=300"] });
    expect(b).toBe(a);
    expect(c).toBe(a);
    expect((sent[0].headers as Record<string, string>).Cookie).toBe("refresh=tok1");

    // A few seconds later the same cookie asks again.
    clock += 6_000;
    await renew("u", "tok1", "refresh=tok1");
    expect(sent).toHaveLength(2);

    // Busy (rate limit, server down) is not shared: the next request tries again.
    answers.push(503);
    expect((await renew("u", "tok2", "refresh=tok2")).kind).toBe("busy");
    expect((await renew("u", "tok2", "refresh=tok2")).kind).toBe("ok");

    // Only 401/403 means the session is over.
    answers.push(401);
    expect((await renew("u", "tok3", "refresh=tok3")).kind).toBe("expired");
    answers.push(429);
    expect((await renew("u", "tok4", "refresh=tok4")).kind).toBe("busy");
  });

  test("renewed cookies replace the old ones for the page render", () => {
    const updates = cookiesFromSetCookie([
      "access=A2; Path=/; HttpOnly; Max-Age=300",
      "refresh=R2; Path=/; HttpOnly; Max-Age=604800",
      'old=""; expires=Thu, 01 Jan 1970 00:00:00 GMT; Max-Age=0; Path=/',
    ]);
    expect(updates.get("access")).toBe("A2");
    expect(updates.get("old")).toBe("");
    expect(mergeCookieHeader("refresh=R1; theme=dark; old=x", updates)).toBe(
      "theme=dark; access=A2; refresh=R2",
    );
  });
});

/* ------------------------------------------------------------------ */
/* Browser checks                                                      */
/* ------------------------------------------------------------------ */

const API = process.env.E2E_SESSION_API ?? "";
const USER = {
  id: "41",
  email: "member@example.test",
  first_name: "Sam",
  last_name: "Member",
  phone_number: "",
  role: "customer",
  is_admin: false,
  is_owner: false,
  email_verified: true,
};

/** The pretend API the web server talks to. Refresh cookies: valid-*, revoked-*, busy-*. */
const refreshCalls: string[] = [];
let server: http.Server | null = null;

function startApi(port: number): Promise<void> {
  server = http.createServer((req, res) => {
    const url = new URL(req.url ?? "/", "http://x");
    if (req.method === "POST" && url.pathname === "/api/auth/refresh/") {
      const token = /(?:^|;\s*)refresh=([^;]*)/.exec(req.headers.cookie ?? "")?.[1] ?? "";
      refreshCalls.push(token);
      setTimeout(() => {
        if (token.startsWith("valid-")) {
          const n = refreshCalls.length;
          res.writeHead(200, {
            "content-type": "application/json",
            "set-cookie": [
              `access=acc-${n}; Path=/; HttpOnly; Max-Age=300; SameSite=Lax`,
              // Like the real API: a new refresh token each time; the old one stays valid.
              `refresh=${token.split("~")[0]}~${n}; Path=/; HttpOnly; Max-Age=604800; SameSite=Lax`,
            ],
          });
          return res.end('{"ok":true}');
        }
        if (token.startsWith("busy-")) {
          res.writeHead(503, { "content-type": "application/json" });
          return res.end('{"detail":"busy"}');
        }
        const gone = "expires=Thu, 01 Jan 1970 00:00:00 GMT; Max-Age=0; Path=/; SameSite=Lax";
        res.writeHead(401, {
          "content-type": "application/json",
          "set-cookie": [`access=""; ${gone}`, `refresh=""; ${gone}`],
        });
        res.end('{"detail":"Invalid refresh token."}');
      }, 250);
      return;
    }
    res.writeHead(404, { "content-type": "application/json" });
    res.end('{"detail":"Not found."}');
  });
  return new Promise((resolve) => server!.listen(port, "127.0.0.1", resolve));
}

const calls = (token: string): number => refreshCalls.filter((t) => t.startsWith(token)).length;

async function setCookies(context: BrowserContext, cookies: Record<string, string>) {
  const base = new URL(test.info().project.use.baseURL ?? "http://localhost:3000");
  await context.addCookies(
    Object.entries(cookies).map(([name, value]) => ({
      name,
      value,
      domain: base.hostname,
      path: "/",
      httpOnly: true,
    })),
  );
}

/** The browser's own API calls (me, csrf, ...) answered like a signed-in person. */
function signedInTable(state: { out?: boolean } = {}): Table {
  return {
    "GET /api/auth/me/": () => (state.out ? { status: 401, body: {} } : { body: USER }),
    "POST /api/auth/refresh/": () => (state.out ? { status: 401, body: {} } : { body: {} }),
    "POST /api/auth/logout/": () => {
      state.out = true;
      return { body: { ok: true } };
    },
  };
}

const dashboardNav = (page: Page) => page.getByRole("navigation", { name: "Dashboard" });

test.describe("session: in the browser", () => {
  test.skip(({ isMobile }) => isMobile, "one size is enough");
  test.skip(!API, "needs E2E_SESSION_API (see the top of this file)");

  test.beforeAll(async () => {
    await startApi(Number(new URL(API).port));
  });
  test.afterAll(async () => {
    await new Promise((r) => server?.close(r));
  });

  test("access cookie ran out, refresh cookie valid: the email link opens, no login form", async ({
    page,
    context,
  }) => {
    await mockApi(page, signedInTable());
    await setCookies(context, { refresh: "valid-email" });
    await page.goto("/dashboard/bookings/5?from=email");
    await expect(dashboardNav(page)).toBeVisible();
    const url = new URL(page.url());
    expect(url.pathname + url.search).toBe("/dashboard/bookings/5?from=email");
    expect(calls("valid-email")).toBe(1);
    const access = (await context.cookies()).find((c) => c.name === "access");
    expect(access?.value).toMatch(/^acc-/);
  });

  test("admin page from an email opens too", async ({ page, context }) => {
    await mockApi(page, {
      ...signedInTable(),
      "GET /api/auth/me/": { body: { ...USER, role: "admin", is_admin: true } },
    });
    await setCookies(context, { refresh: "valid-admin" });
    await page.goto("/admin/approvals?kind=licence");
    await expect(dashboardNav(page)).toBeVisible();
    expect(new URL(page.url()).pathname).toBe("/admin/approvals");
    expect(new URL(page.url()).search).toBe("?kind=licence");
  });

  test("a private file link opens after the access cookie ran out", async ({ page, context }) => {
    await mockApi(page, {
      ...signedInTable(),
      "GET /api/licenses/3/document/front_image/": { body: { file: "shown" } },
    });
    await setCookies(context, { refresh: "valid-file" });
    await page.goto(
      `/dashboard/file?path=${encodeURIComponent("/api/licenses/3/document/front_image/")}`,
    );
    await expect(page).toHaveURL(`${API}/api/licenses/3/document/front_image/`);
    expect(calls("valid-file")).toBe(1);
    // Only API file paths: anything else goes to the dashboard.
    for (const bad of ["https://evil.example/x", "//evil.example/api/x", "/dashboard/settings"]) {
      await page.goto(`/dashboard/file?path=${encodeURIComponent(bad)}`);
      await expect(page).toHaveURL(/\/dashboard$/);
    }
  });

  test("no refresh cookie: login form, and the page asked for is kept", async ({ page }) => {
    await mockApi(page, {});
    await page.goto("/dashboard/bookings/9?tab=claim");
    await expect(page).toHaveURL(/\/login\?/);
    expect(new URL(page.url()).searchParams.get("next")).toBe("/dashboard/bookings/9?tab=claim");
  });

  test("revoked refresh cookie: login form once, cookies removed, no loop", async ({
    page,
    context,
  }) => {
    await mockApi(page, {});
    await setCookies(context, { refresh: "revoked-1" });
    const seen: string[] = [];
    // Full page loads only (the router also reports same-page history updates).
    page.on("request", (r) => {
      if (r.resourceType() === "document") seen.push(new URL(r.url()).pathname);
    });
    await page.goto("/dashboard/renting");
    await expect(page).toHaveURL(/\/login\?/);
    const url = new URL(page.url());
    expect(url.searchParams.get("next")).toBe("/dashboard/renting");
    expect(url.searchParams.get("reason")).toBe("expired");
    await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
    await page.waitForTimeout(1500);
    expect(page.url()).toBe(url.toString());
    expect(calls("revoked-1")).toBe(1);
    expect((await context.cookies()).find((c) => c.name === "refresh")).toBeUndefined();
    expect(seen).toEqual(["/dashboard/renting", "/login"]);
  });

  test("busy API: the page opens and the browser renews by itself", async ({ page, context }) => {
    await mockApi(page, signedInTable());
    await setCookies(context, { refresh: "busy-1" });
    await page.goto("/dashboard/settings");
    await expect(dashboardNav(page)).toBeVisible();
    expect(new URL(page.url()).pathname).toBe("/dashboard/settings");
  });

  test("signed in and opening /login: straight to the page asked for", async ({
    page,
    context,
  }) => {
    await mockApi(page, signedInTable());
    await setCookies(context, { access: "a", refresh: "valid-login" });
    await page.goto(`/login?next=${encodeURIComponent("/dashboard/renting?tab=past")}`);
    await expect(page).toHaveURL(/\/dashboard\/renting\?tab=past$/);
    await expect(dashboardNav(page)).toBeVisible();
  });

  test("signed in and a next that points elsewhere: own home page instead", async ({
    page,
    context,
  }) => {
    await mockApi(page, signedInTable());
    await setCookies(context, { access: "a", refresh: "valid-evil" });
    for (const bad of [
      "//evil.example/x",
      "/\\evil.example",
      "https://evil.example",
      "/%2F%2Fevil.example",
      "javascript:alert(1)",
    ]) {
      await page.goto(`/login?next=${encodeURIComponent(bad)}`);
      await expect(page, bad).toHaveURL(/^http:\/\/localhost:\d+\/dashboard$/);
    }
  });

  test("two tabs renewing at the same moment both stay signed in", async ({ context }) => {
    const [a, b] = [await context.newPage(), await context.newPage()];
    await mockApi(a, signedInTable());
    await mockApi(b, signedInTable());
    await setCookies(context, { refresh: "valid-tabs" });
    await Promise.all([a.goto("/dashboard/renting"), b.goto("/dashboard/messages")]);
    await expect(dashboardNav(a)).toBeVisible();
    await expect(dashboardNav(b)).toBeVisible();
    expect(new URL(a.url()).pathname).toBe("/dashboard/renting");
    expect(new URL(b.url()).pathname).toBe("/dashboard/messages");
    expect(calls("valid-tabs")).toBeGreaterThanOrEqual(1);

    // Later both tabs find the access cookie gone at once and renew from the browser.
    await context.clearCookies({ name: "access" });
    await Promise.all([a.reload(), b.reload()]);
    await expect(dashboardNav(a)).toBeVisible();
    await expect(dashboardNav(b)).toBeVisible();
    expect(a.url()).not.toContain("/login");
    expect(b.url()).not.toContain("/login");
  });

  test("log out in one tab: the other tab stops showing the account", async ({ context }) => {
    const state: { out?: boolean } = {};
    const [a, b] = [await context.newPage(), await context.newPage()];
    await mockApi(a, signedInTable(state));
    await mockApi(b, signedInTable(state));
    await setCookies(context, { access: "a", refresh: "valid-logout" });
    await a.goto("/dashboard");
    await b.goto("/dashboard/renting?tab=upcoming");
    await expect(dashboardNav(a)).toBeVisible();
    await expect(dashboardNav(b)).toBeVisible();

    await a.getByRole("button", { name: "Log out" }).first().click();
    await expect(b).toHaveURL(/\/login\?/);
    expect(new URL(b.url()).searchParams.get("next")).toBe("/dashboard/renting?tab=upcoming");
    await expect(dashboardNav(b)).toHaveCount(0);
    await expect(b.getByRole("heading", { name: "Welcome back" })).toBeVisible();
  });

  test("log in as someone else in one tab: the other tab drops the first person", async ({
    context,
  }) => {
    const who = { id: USER.id };
    const login = (): Reply => {
      who.id = "77";
      return { body: { ok: true, user: { ...USER, id: "77" } } };
    };
    const [a, b] = [await context.newPage(), await context.newPage()];
    // Tab A is a login page, signed out there, until it logs in as another person.
    await mockApi(a, {
      "GET /api/auth/me/": () =>
        who.id === "77" ? { body: { ...USER, id: "77" } } : { status: 401, body: {} },
      "POST /api/auth/login/": login,
    });
    await mockApi(b, { "GET /api/auth/me/": () => ({ body: { ...USER, id: who.id } }) });
    await setCookies(context, { access: "a", refresh: "valid-switch" });
    await b.goto("/dashboard/payouts");
    await expect(dashboardNav(b)).toBeVisible();

    const bPaths: string[] = [];
    b.on("framenavigated", (f) => {
      if (f === b.mainFrame()) bPaths.push(new URL(f.url()).pathname);
    });

    await a.goto("/login", { waitUntil: "networkidle" });
    await a.getByLabel("Email").fill("other@example.test");
    await a.getByLabel("Password").fill("not-a-real-password");
    await a.locator("form").getByRole("button", { name: "Log in" }).click();

    // Tab B leaves the first person's page and comes back as the new person.
    await expect.poll(() => bPaths.includes("/login")).toBe(true);
    await expect(b).toHaveURL(/\/dashboard\/payouts$/);
    await expect(dashboardNav(b)).toBeVisible();
  });
});
