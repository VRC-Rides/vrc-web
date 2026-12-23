import { expect, test } from "@playwright/test";

import { scrubBreadcrumb, scrubEvent } from "../src/lib/sentry-scrub";

// Pure unit test (no browser): what may leave the app in an error report.
test.skip(({ viewport }) => (viewport?.width ?? 0) < 800, "runs once");

test("error reports never carry licence, insurance or payment data", () => {
  const event = scrubEvent({
    message: "boom",
    request: {
      url: "https://app.example/booking/payment?bookingId=4&payment_intent_client_secret=pi_1_secret_abc",
      data: { card: "4242", licence_number: "D123" },
      cookies: { vrc_access: "jwt" },
      headers: { Authorization: "Bearer x", Cookie: "vrc_access=jwt" },
      query_string: "payment_intent_client_secret=pi_1_secret_abc",
    },
    user: { id: "u1", email: "renter@example.com", ip_address: "1.2.3.4" },
    extra: {
      bookingId: 4,
      licence_number: "D123",
      nested: { insurance_policy_number: "P-9", clientSecret: "pi_secret", ok: "fine" },
    },
    contexts: { payment: { card_last4: "4242" } },
    breadcrumbs: [
      {
        category: "fetch",
        data: { url: "/api/users/licence/?x=1", body: '{"licence_number":"D1"}' },
      },
    ],
  });
  const text = JSON.stringify(event);
  for (const secret of [
    "4242",
    "D123",
    "P-9",
    "pi_1_secret_abc",
    "pi_secret",
    "jwt",
    "Bearer",
    "renter@example.com",
    "1.2.3.4",
  ]) {
    expect(text).not.toContain(secret);
  }
  expect(event?.request?.url).toBe("https://app.example/booking/payment");
  expect(event?.user).toEqual({ id: "u1" });
  const extra = event?.extra as unknown as { bookingId: number; nested: { ok: string } };
  expect(extra.bookingId).toBe(4);
  expect(extra.nested.ok).toBe("fine");
});

test("breadcrumbs lose bodies and query strings", () => {
  const crumb = scrubBreadcrumb({
    category: "xhr",
    message: "POST https://api.example/api/payments/?booking=4",
    data: {
      url: "https://api.example/api/payments/?client_secret=pi_s",
      method: "POST",
      request_body: '{"card":1}',
    },
  });
  const text = JSON.stringify(crumb);
  expect(text).not.toContain("pi_s");
  expect(text).not.toContain("card");
  expect(crumb?.data?.url).toBe("https://api.example/api/payments/");
  expect(crumb?.data?.method).toBe("POST");
});
