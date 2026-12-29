import { expect, type Page } from "@playwright/test";

export const PASSWORD = "Demo@1977";

/** Stand-in for https://js.stripe.com/v3: mounts a fake card field and "confirms" by redirecting. */
const FAKE_STRIPE_JS = `
window.Stripe = function () {
  return {
    elements: function () {
      return {
        create: function () {
          return {
            mount: function (target) {
              var el = typeof target === "string" ? document.querySelector(target) : target;
              el.innerHTML = '<div data-testid="fake-card">Test card 4242 4242 4242 4242 (fake Stripe)</div>';
            },
            unmount: function () {},
          };
        },
      };
    },
    confirmPayment: function (params) {
      var url = params.confirmParams.return_url;
      window.location.href = url + (url.indexOf("?") >= 0 ? "&" : "?") + "payment_intent=pi_fake";
      return new Promise(function () {});
    },
  };
};
`;

export async function mockStripe(page: Page): Promise<void> {
  await page.route("https://js.stripe.com/**", (route) =>
    route.fulfill({ status: 200, contentType: "application/javascript", body: FAKE_STRIPE_JS }),
  );
}

/** Sign in as a demo user. Sign-in is limited to 10 a minute, so this waits and tries again if refused. */
export async function login(page: Page, email: string): Promise<void> {
  await loginPatient(page, email);
}

export function isoDay(offsetDays: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

/** Navigate and wait until the client has hydrated (forms filled earlier are reset). */
export async function open(page: Page, path: string): Promise<void> {
  await page.goto(path, { waitUntil: "load" });
  await page.waitForLoadState("networkidle", { timeout: 10_000 }).catch(() => undefined);
}

export const FRESH_PASSWORD = "Fresh@2026pass";

/** A new throwaway account (never a demo user): returns its email after sign-up lands on the dashboard. */
export async function signupFresh(page: Page, tag = "user"): Promise<string> {
  const email = `e2e-${tag}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  await page.goto("/login?mode=signup", { waitUntil: "networkidle" });
  await page.getByLabel("First name").fill("Test");
  await page.getByLabel("Last name").fill("Person");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(FRESH_PASSWORD);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await page.waitForLoadState("networkidle");
  return email;
}

export async function loginWith(page: Page, email: string, password: string): Promise<void> {
  // Log in is limited to 10 a minute: when refused, wait for the minute to roll over and try again.
  for (let attempt = 0; attempt < 4; attempt++) {
    await page.goto("/login", { waitUntil: "networkidle" });
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(password);
    await page.locator("form").getByRole("button", { name: "Log in" }).click();
    const refused = page.getByText(/Too many log in attempts/);
    const moved = await Promise.race([
      refused.waitFor({ timeout: 6_000 }).then(() => false),
      page.waitForURL(/\/(dashboard|admin)|\/$/, { timeout: 6_000 }).then(() => true),
    ]).catch(() => true); // neither: a wrong password shows its own message
    if (moved) return;
    await page.waitForTimeout(15_000);
  }
}

/**
 * Pick a date range in the site's date range picker: open it from its button, page forward to
 * each month, click the start and end days, then Done.
 */
export async function pickDates(
  page: Page,
  trigger: string | RegExp,
  start: string,
  end: string,
): Promise<void> {
  await page.getByRole("button", { name: trigger }).first().click();
  const dialog = page.getByRole("dialog");
  // Wait until the calendar has finished opening: a day that is not visible yet is not "in another month".
  await expect(dialog.locator("[data-date]").first()).toBeVisible();
  for (const iso of [start, end]) {
    const day = dialog.locator(`[data-date="${iso}"]`);
    for (let i = 0; i < 24 && !(await day.isVisible()); i++) {
      await dialog.getByRole("button", { name: "Next month" }).click();
    }
    await day.click({ timeout: 8_000 });
  }
  await dialog.getByRole("button", { name: "Done" }).click();
}

/* ---------- Helpers for the full journeys (journeys-full.spec.ts) ---------- */

export const API_URL = process.env.E2E_API_URL ?? "http://localhost:8000";

type ApiRequest = import("@playwright/test").APIRequestContext;
type Browser = import("@playwright/test").Browser;

/** Sign in, waiting out the sign-in rate limit (10 a minute) instead of failing on it. */
export async function loginPatient(page: Page, email: string): Promise<void> {
  for (let attempt = 0; attempt < 4; attempt++) {
    await page.goto("/login", { waitUntil: "networkidle" });
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(PASSWORD);
    await page.locator("form").getByRole("button", { name: "Log in" }).click();
    try {
      await expect(page).toHaveURL(/\/(dashboard|admin)/, { timeout: 8_000 });
      await page.waitForLoadState("networkidle");
      return;
    } catch {
      await page.waitForTimeout(15_000); // rate limited: wait for the minute to roll over
    }
  }
  throw new Error(`could not sign in as ${email}`);
}

/** A second signed-in person in their own browser window, same screen size as the test. */
export async function personPage(browser: Browser, page: Page, email: string): Promise<Page> {
  const context = await browser.newContext({
    viewport: page.viewportSize() ?? undefined,
    isMobile: (page.viewportSize()?.width ?? 1280) < 800,
    hasTouch: (page.viewportSize()?.width ?? 1280) < 800,
  });
  const other = await context.newPage();
  await mockStripe(other);
  await loginPatient(other, email);
  return other;
}

/**
 * Dates for a test's own fresh car (so they never clash with another test), well inside the year an
 * owner's insurance policy covers: a booking past the policy cannot be paid.
 */
let slotCounter = 0;
export function freshDates(_page: Page, nights = 2): { start: string; end: string } {
  const offset = 30 + (slotCounter++ % 30) * 9;
  return { start: isoDay(offset), end: isoDay(offset + nights) };
}

export async function testHelper<T = Record<string, unknown>>(
  request: ApiRequest,
  name: string,
  body: Record<string, unknown> = {},
): Promise<T> {
  const res = await request.post(`${API_URL}/__e2e__/${name}/`, { data: body });
  expect(res.ok(), `${name}: ${await res.text()}`).toBeTruthy();
  return (await res.json()) as T;
}

export interface SentEmail {
  to: string[];
  subject: string;
  body: string;
}

/** Wait for an email to `to` whose subject contains `subject` (the e2e API keeps mail in memory). */
export async function emailFor(
  request: ApiRequest,
  to: string,
  subject: string | RegExp,
  opts: { has?: string } = {},
): Promise<SentEmail> {
  let found: SentEmail | undefined;
  await expect(async () => {
    const res = await request.get(`${API_URL}/__e2e__/outbox/`, { params: { to } });
    const all = ((await res.json()) as { messages: SentEmail[] }).messages;
    const hits = all
      .filter((m) =>
        typeof subject === "string" ? m.subject.includes(subject) : subject.test(m.subject),
      )
      .filter((m) => !opts.has || m.body.includes(opts.has));
    expect(hits.length).toBeGreaterThan(0);
    found = hits[hits.length - 1];
  }).toPass({ timeout: 15_000 });
  return found as SentEmail;
}

export async function emailCount(request: ApiRequest, to: string): Promise<number> {
  const res = await request.get(`${API_URL}/__e2e__/outbox/`, { params: { to } });
  return ((await res.json()) as { messages: SentEmail[] }).messages.length;
}

/** The first link in an email that points at this site, as a path. */
export function pathIn(email: SentEmail, contains: string): string {
  const match = email.body.match(new RegExp(`https?://[^\\s]*${contains}[^\\s]*`));
  expect(match, `no link with ${contains} in: ${email.body}`).toBeTruthy();
  const url = new URL((match as RegExpMatchArray)[0]);
  return url.pathname + url.search;
}

/** Run a JSON call from the signed-in page itself (cookies and CSRF as the site does it). */
export async function apiAs<T = unknown>(
  page: Page,
  method: string,
  path: string,
  body?: unknown,
): Promise<{ status: number; data: T }> {
  return page.evaluate(
    async ({ api, method, path, body }) => {
      const csrf = (
        (await (await fetch(`${api}/api/auth/csrf/`, { credentials: "include" })).json()) as {
          csrfToken: string;
        }
      ).csrfToken;
      const res = await fetch(`${api}${path}`, {
        method,
        credentials: "include",
        headers: { "Content-Type": "application/json", "X-CSRFToken": csrf },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const text = await res.text();
      return { status: res.status, data: text ? JSON.parse(text) : null };
    },
    { api: API_URL, method, path, body },
  );
}

const TINY_PNG =
  "iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAFElEQVR4nGOcJifHgA0wYRUdtBIAqewA4jCHGtIAAAAASUVORK5CYII=";

/** A small real picture to upload from a test. */
export function photoFile(name = "photo.png"): { name: string; mimeType: string; buffer: Buffer } {
  return { name, mimeType: "image/png", buffer: Buffer.from(TINY_PNG, "base64") };
}

export const noSideScroll = async (page: Page): Promise<boolean> =>
  page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

/** Book a car from its page with fresh dates: the car page is open and signed in. Returns the booking id. */
export async function bookFromCarPage(
  page: Page,
  carId: number,
  dates: { start: string; end: string },
  button: "Book this car" | "Request to book",
): Promise<void> {
  await open(page, `/vehicles/${carId}`);
  try {
    let attempts = 0;
    await expect(async () => {
      try {
        await pickDates(page, /Pickup date/, dates.start, dates.end);
        await expect(page.locator("#book").getByText(/Total/).first()).toBeVisible({
          timeout: 4_000,
        });
      } catch (err) {
        if (attempts++ === 0) {
          await page
            .screenshot({ path: `e2e-screens/first-try-${dates.start}.png` })
            .catch(() => undefined);
          console.log(`first try failed for ${dates.start}: ${String(err).slice(0, 400)}`);
        }
        throw err;
      }
    }).toPass({ timeout: 30_000 });
  } catch (err) {
    await page
      .screenshot({ path: `e2e-screens/stuck-dates-${dates.start}.png` })
      .catch(() => undefined);
    throw err;
  }
  await page.locator("#book").getByRole("button", { name: button }).click();
  // A signed-in renter whose details we already have sees only the message and "Continue to card".
  await continueToCard(page);
}

/**
 * On /checkout, signed in: checkout is a few short steps. On each one, answer what is asked (made-up
 * details, a tiny picture) and press Continue, until the last step, whose button says "Continue to card".
 * Stops there, before pressing it.
 */
export async function reachLastStep(page: Page): Promise<void> {
  await expect(page).toHaveURL(/\/checkout\?/);
  const form = page.getByTestId("checkout-form");
  await form.waitFor();
  for (let step = 0; step < 8; step++) {
    await expect(page.locator("[data-part][data-on]").first()).toBeVisible();
    const fields: Record<string, string> = {
      "Mobile phone": "2085550123",
      "Driver's license number": "E2E1234567",
      "Issuing state or province": "ID",
      "Expiry date": isoDay(900),
      "Date of birth": "1985-05-05",
    };
    for (const [label, value] of Object.entries(fields)) {
      const f = page.getByLabel(label, { exact: true });
      if ((await f.count()) && (await f.isVisible()) && !(await f.inputValue()))
        await f.fill(value);
    }
    for (const [label, file] of [
      ["Front of driver's license", "front.png"],
      ["Back of driver's license", "back.png"],
    ] as const) {
      const f = page.getByLabel(label);
      if ((await f.count()) && (await f.isVisible())) await f.setInputFiles(photoFile(file));
    }
    const last = page.getByRole("button", { name: "Continue to card" });
    if (await last.count()) break;
    const before = (await form.getAttribute("data-step")) ?? "";
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await expect(form).not.toHaveAttribute("data-step", before);
  }
  await expect(page.getByRole("button", { name: "Continue to card" })).toBeVisible();
}

/** Through the steps, then "Continue to card": the booking is made and the card step opens. */
export async function continueToCard(page: Page): Promise<void> {
  await reachLastStep(page);
  await page.getByRole("button", { name: "Continue to card" }).click();
  await expect(page).toHaveURL(/\/booking\/payment\?bookingId=\d+/, { timeout: 30_000 });
}

/** On the checkout page: the card step starts by itself; pay with the (simulated) test card. */
export async function payWithTestCard(page: Page): Promise<void> {
  await expect(page.getByTestId("fake-card")).toBeVisible();
  await page.getByRole("button", { name: "Pay now" }).click();
  await expect(page.getByText("Confirmed").first()).toBeVisible({ timeout: 30_000 });
}

/** Request-to-book car: the card step holds the card, and the booking waits for the owner. */
export async function holdWithTestCard(page: Page): Promise<void> {
  await expect(page.getByTestId("fake-card")).toBeVisible();
  await page.getByRole("button", { name: "Pay now" }).click();
  await expect(page.getByTestId("held-notice")).toBeVisible({ timeout: 30_000 });
}

export function bookingIdFrom(url: string): number {
  const m = url.match(/bookings\/(\d+)|bookingId=(\d+)/);
  return Number((m as RegExpMatchArray)[1] ?? (m as RegExpMatchArray)[2]);
}

/** Cars and listings a test made are switched off afterwards, so they never crowd the search lists other specs read. */
const madeCars: number[] = [];
const madeListings: number[] = [];
export async function makeCarFor(
  request: ApiRequest,
  over: Record<string, unknown> = {},
): Promise<{ id: number; name: string }> {
  const car = await testHelper<{ id: number; name: string }>(request, "make-car", over);
  madeCars.push(car.id);
  return car;
}
export async function makeListingFor(
  request: ApiRequest,
  over: Record<string, unknown> = {},
): Promise<{ id: number }> {
  const listing = await testHelper<{ id: number }>(request, "make-listing", over);
  madeListings.push(listing.id);
  return listing;
}
export async function retireMade(request: ApiRequest): Promise<void> {
  if (!madeCars.length && !madeListings.length) return;
  await testHelper(request, "retire", {
    cars: madeCars.splice(0),
    listings: madeListings.splice(0),
  });
}
