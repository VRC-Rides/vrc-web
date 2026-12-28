import type { Page, Route } from "@playwright/test";

/**
 * A pretend API for tests that do not need the real backend: answers each API call from a table of
 * "METHOD /path" to a JSON body (or a function that gets the request and returns one). Anything not
 * in the table answers 404, so a test fails loudly if the page calls something it should not.
 */
export type Reply = { status?: number; body?: unknown };
export type Handler =
  | Reply
  | ((req: { url: URL; body: string | null; headers: Record<string, string> }) => Reply);
export type Table = Record<string, Handler>;

export interface Calls {
  log: { key: string; body: string | null; headers: Record<string, string> }[];
}

export async function mockApi(page: Page, table: Table): Promise<Calls> {
  const calls: Calls = { log: [] };
  const cors = (route: Route): Record<string, string> => {
    const h = route.request().headers();
    return {
      "access-control-allow-origin": h.origin ?? "http://localhost:3000",
      "access-control-allow-credentials": "true",
      "access-control-allow-headers": h["access-control-request-headers"] ?? "*",
      "access-control-allow-methods": "GET,POST,PATCH,DELETE,OPTIONS",
    };
  };
  await page.route("**/api/**", async (route) => {
    const req = route.request();
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors(route) });
    const url = new URL(req.url());
    const key = `${req.method()} ${url.pathname}`;
    calls.log.push({ key, body: req.postData(), headers: req.headers() });
    const defaults: Table = {
      "GET /api/auth/csrf/": { body: { csrfToken: "t" } },
      "GET /api/auth/me/": { status: 401, body: {} },
      "POST /api/auth/refresh/": { status: 401, body: {} },
    };
    const handler = table[key] ?? defaults[key];
    if (!handler)
      return route.fulfill({ status: 404, headers: cors(route), json: { detail: "no mock" } });
    const reply =
      typeof handler === "function"
        ? handler({ url, body: req.postData(), headers: req.headers() })
        : handler;
    return route.fulfill({
      status: reply.status ?? 200,
      headers: cors(route),
      contentType: "application/json",
      body: JSON.stringify(reply.body ?? {}),
    });
  });
  return calls;
}

export const QUOTE = {
  currency: "USD",
  days: 3,
  daily_rate: "200.00",
  weekend_rate: null,
  weekday_days: 3,
  weekend_days: 0,
  subtotal: "600.00",
  addon_amount: "0.00",
  service_fee: "60.00",
  service_fee_percent: "10",
  tax: "30.00",
  tax_percent: "5",
  total: "690.00",
  deposit: "0.00",
  cancellation_policy: "flexible",
  instant_book: true,
  min_days: 1,
  timezone: "America/Boise",
  start_at: "2026-03-08T17:00:00Z",
  end_at: "2026-03-11T17:00:00Z",
};

export function checkoutInfo(over: Record<string, unknown> = {}): unknown {
  return {
    vehicle: {
      id: 5,
      name: "1965 Ford Mustang",
      image: null,
      city: "Boise",
      instant_book: true,
      drive_mode: "self_drive",
      min_renter_age: 25,
    },
    start_at: "2026-03-08T17:00:00Z",
    end_at: "2026-03-11T17:00:00Z",
    pickup_text: "Mar 8, 2026, 10:00 AM, Mountain time",
    return_text: "Mar 11, 2026, 10:00 AM, Mountain time",
    timezone_label: "Mountain time",
    quote: QUOTE,
    available: true,
    problems: [],
    needs: { license: true, insurance: false, phone: true, name: true },
    have: { license_status: null, phone: false, name: false },
    hold_text: "We hold $690.00 now. You are charged only when your booking is approved.",
    approval_text: "Instant booking: the owner has approved this car in advance.",
    qa_tools: false,
    ...over,
  };
}

export function booking(over: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: 12,
    vehicle: 5,
    vehicle_name: "1965 Ford Mustang",
    vehicle_image: null,
    city: "Boise",
    renter_name: "Sam Guest",
    start_at: "2026-03-08T17:00:00Z",
    end_at: "2026-03-11T17:00:00Z",
    status: "awaiting_payment",
    timezone: "America/Boise",
    currency: "USD",
    days: 3,
    subtotal: "600.00",
    addon_amount: "0.00",
    service_fee: "60.00",
    tax_amount: "30.00",
    tax_percent: "5",
    total_amount: "690.00",
    deposit_amount: "0.00",
    cancellation_policy: "flexible",
    instant_book: true,
    expires_at: new Date(Date.now() + 20 * 60_000).toISOString(),
    cancelled_by: "",
    cancellation_reason: "",
    refund_amount: "0.00",
    renter_message: "",
    viewer_role: "renter",
    pickup: null,
    can_pay: true,
    awaiting: [],
    can_accept: false,
    hold_text: "We hold $690.00 now. You are charged only when your booking is approved.",
    pickup_text: "Mar 8, 2026, 10:00 AM, Mountain time",
    return_text: "Mar 11, 2026, 10:00 AM, Mountain time",
    timezone_label: "Mountain time",
    is_guest: true,
    ...over,
  };
}
