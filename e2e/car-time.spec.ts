import { expect, test } from "@playwright/test";

import { mockApi } from "./mock-api";
import { deadlineText, localDate } from "../src/lib/format";
import { zoneName } from "../src/lib/zones";

/** Every time on a trip, claim, offer, booking or approval reads in the car's own zone, named. */
test.beforeEach(({}, info) => {
  test.skip(info.project.name !== "desktop", "one size is enough; layout is swept elsewhere");
});

// 17:13 UTC on a winter day and the same moment in summer, for each place the car can be.
const PLACES: [string, string, string][] = [
  ["America/Los_Angeles", "Pacific time", "9:13 AM"],
  ["America/Boise", "Mountain time", "10:13 AM"],
  ["America/Denver", "Mountain time", "10:13 AM"],
  ["America/Phoenix", "Mountain time", "10:13 AM"],
  ["America/Chicago", "Central time", "11:13 AM"],
  ["America/Indiana/Knox", "Central time", "11:13 AM"],
  ["America/Indiana/Indianapolis", "Eastern time", "12:13 PM"],
  ["America/Kentucky/Louisville", "Eastern time", "12:13 PM"],
  ["America/New_York", "Eastern time", "12:13 PM"],
  ["America/Anchorage", "Alaska time", "8:13 AM"],
  ["America/Juneau", "Alaska time", "8:13 AM"],
  ["America/Adak", "Hawaii-Aleutian time", "7:13 AM"],
  ["Pacific/Honolulu", "Hawaii time", "7:13 AM"],
  ["America/Vancouver", "Pacific time", "9:13 AM"],
  ["America/Edmonton", "Mountain time", "10:13 AM"],
  ["America/Whitehorse", "Mountain time", "10:13 AM"],
  ["America/Regina", "Central time", "11:13 AM"],
  ["America/Winnipeg", "Central time", "11:13 AM"],
  ["America/Toronto", "Eastern time", "12:13 PM"],
  ["America/Halifax", "Atlantic time", "1:13 PM"],
  ["America/Moncton", "Atlantic time", "1:13 PM"],
  ["America/St_Johns", "Newfoundland time", "1:43 PM"],
];

test("the car's zone reads right in every US and Canadian place", () => {
  for (const [zone, name, clock] of PLACES) {
    expect(deadlineText("2026-12-30T17:13:00Z", zone), zone).toBe(
      `Dec 30, 2026, ${clock}, ${name}`,
    );
    expect(zoneName(zone), zone).toBe(name);
  }
  // Summer: Arizona and Saskatchewan do not change their clocks.
  expect(deadlineText("2026-07-01T17:13:00Z", "America/Phoenix")).toBe(
    "Jul 1, 2026, 10:13 AM, Mountain time",
  );
  expect(deadlineText("2026-07-01T17:13:00Z", "America/Regina")).toBe(
    "Jul 1, 2026, 11:13 AM, Central time",
  );
  expect(deadlineText("2026-07-01T17:13:00Z", "America/Boise")).toBe(
    "Jul 1, 2026, 11:13 AM, Mountain time",
  );
});

test("a car in Boise never reads Eastern or UTC", () => {
  const text = localDate("2026-12-31T11:31:00Z", "America/Boise", true);
  expect(text).toBe("Dec 31, 2026, 4:31 AM, Mountain time");
  expect(text).not.toMatch(/UTC|Eastern/);
});

const ADMIN = {
  id: "11111111-1111-4111-8111-111111111111",
  email: "admin@example.com",
  first_name: "Ada",
  last_name: "Admin",
  phone_number: "",
  role: "admin",
  is_admin: true,
  is_owner: false,
  country: "US",
  organizations: [],
  email_verified: true,
};

test("admin approvals: Decide by and Pickup use the car's zone, not the admin's", async ({
  page,
  context,
}) => {
  await context.addCookies([
    { name: "access", value: "x", domain: "localhost", path: "/", httpOnly: true },
  ]);
  await mockApi(page, {
    "GET /api/auth/me/": { body: ADMIN },
    "GET /api/admin/counts/": {
      body: {
        approvals: 1,
        bookings: 0,
        claims: 0,
        reports: 0,
        people: 0,
        cars: 0,
        listings: 0,
        money: 0,
        alerts: 0,
      },
    },
    "GET /api/licenses/": {
      body: [
        {
          id: 1,
          hold_deadline: "2026-12-30T17:13:00Z",
          hold_timezone: "America/Boise",
          user_email: "riley@example.com",
          legal_name: "Riley Renter",
          license_number_masked: "****4821",
          issuing_country: "US",
          issuing_region: "ID",
          expiry_date: "2030-05-01",
          date_of_birth: "1990-04-02",
          has_front_image: false,
          booking: {
            id: 90,
            status: "held",
            start_at: "2026-12-31T16:00:00Z",
            end_at: "2027-01-01T16:00:00Z",
            vehicle: "1967 Shelby GT500",
            timezone: "America/Boise",
          },
          warnings: [],
          status: "pending",
          rejection_reason: "",
          submission_count: 1,
          submitted_at: "2026-12-29T10:00:00Z",
        },
      ],
    },
  });
  await page.goto("/admin/approvals");
  await expect(page.getByTestId("hold-deadline")).toContainText("10:13 AM, Mountain time");
  await expect(page.getByTestId("hold-deadline")).not.toContainText("your time");
  await expect(page.getByTestId("pickup-date")).toContainText("9:00 AM, Mountain time");
});
