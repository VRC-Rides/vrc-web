import { expect, test } from "@playwright/test";

import { createServerGet, visitorAddress } from "../src/lib/server-fetch";

/**
 * Pages the web server renders call the API for many visitors. These check the pieces that keep
 * one busy moment from showing "We couldn't load cars": the visitor's own address, one retry,
 * and recent results when the API is still busy. No browser needed.
 */
test.describe("server fetch", () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== "desktop", "plain code, one run"));

  test("the visitor address is the one the trusted proxy wrote", () => {
    expect(visitorAddress("198.51.100.7", 1)).toBe("198.51.100.7");
    // A visitor who types their own X-Forwarded-For only adds entries to the left.
    expect(visitorAddress("1.2.3.4, 198.51.100.7", 1)).toBe("198.51.100.7");
    expect(visitorAddress("1.2.3.4, 198.51.100.7, 10.0.0.2", 2)).toBe("198.51.100.7");
    expect(visitorAddress("2001:db8::1", 1)).toBe("2001:db8::1");
    expect(visitorAddress("198.51.100.7", 0)).toBeNull();
    expect(visitorAddress("not-an-address", 1)).toBeNull();
    expect(visitorAddress("", 1)).toBeNull();
    expect(visitorAddress(null, 1)).toBeNull();
  });

  function api(answers: (number | "down")[]) {
    const calls: RequestInit[] = [];
    let clock = 0;
    const get = createServerGet({
      now: () => clock,
      sleep: async (ms) => {
        clock += ms;
      },
      fetch: async (_url, init) => {
        calls.push(init);
        const next = answers.shift() ?? 200;
        if (next === "down") throw new Error("connection refused");
        return new Response(JSON.stringify({ n: calls.length }), {
          status: next,
          headers: next === 429 ? { "Retry-After": "1" } : {},
        });
      },
    });
    return { get, calls, tick: (ms: number) => (clock += ms) };
  }

  test("a busy answer is tried once more", async () => {
    const { get, calls } = api([429, 200]);
    expect(await get("/a", 30, {})).toEqual({ n: 2 });
    expect(calls).toHaveLength(2);
  });

  test("no connection is tried once more", async () => {
    const { get, calls } = api(["down", 200]);
    expect(await get("/a", 30, {})).toEqual({ n: 2 });
    expect(calls).toHaveLength(2);
  });

  test("still busy: the recent answer for the same page is shown", async () => {
    const { get, tick } = api([200, 429, 429]);
    expect(await get("/a", 30, {})).toEqual({ n: 1 });
    tick(60_000);
    expect(await get("/a", 30, {})).toEqual({ n: 1 });
  });

  test("still busy with nothing recent: null, so the page shows its message", async () => {
    const { get } = api([503, 503]);
    expect(await get("/a", 30, {})).toBeNull();
  });

  test("a page that does not exist is not retried and not replaced by an old answer", async () => {
    const { get, calls, tick } = api([200, 404]);
    await get("/a", 30, {});
    tick(60_000);
    expect(await get("/a", 30, {})).toBeNull();
    expect(calls).toHaveLength(2);
  });

  test("answers are reused while fresh, so one search is one API call", async () => {
    const { get, calls, tick } = api([200, 200]);
    await get("/a", 30, {});
    tick(10_000);
    await get("/a", 30, {});
    expect(calls).toHaveLength(1);
    tick(30_000);
    expect(await get("/a", 30, {})).toEqual({ n: 2 });
  });
});
