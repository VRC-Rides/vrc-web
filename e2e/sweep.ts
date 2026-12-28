import { expect, type Page } from "@playwright/test";

/**
 * Windows are changed gradually, in width and in height, from the smallest phone to a large monitor,
 * instead of testing a few chosen sizes. Steps are set by SWEEP_W / SWEEP_H (pixels).
 */
function range(from: number, to: number, step: number): number[] {
  const out: number[] = [];
  for (let v = from; v < to; v += step) out.push(v);
  out.push(to);
  return out;
}
export const WIDTHS = range(320, 2560, Number(process.env.SWEEP_W ?? 80));
export const HEIGHTS = range(480, 1440, Number(process.env.SWEEP_H ?? 80));

/** Waits until the layout stops changing (two equal readings in a row), at most about a second. */
export async function settle(page: Page): Promise<void> {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        const read = (): string => {
          const el = document.querySelector<HTMLElement>("[data-room]");
          return `${el?.dataset.room ?? ""}|${el?.dataset.step ?? ""}|${document.documentElement.scrollHeight}`;
        };
        let last = "";
        let same = 0;
        let n = 0;
        const tick = (): void => {
          const now = read();
          same = now === last ? same + 1 : 0;
          last = now;
          n += 1;
          if (same >= 3 || n > 40) resolve();
          else setTimeout(() => requestAnimationFrame(tick), 25);
        };
        requestAnimationFrame(tick);
      }),
  );
}

/** Walks the window through every width and height. `check` runs at each size. */
export async function sweep(
  page: Page,
  check: (size: { width: number; height: number }) => Promise<void>,
  opts: { widths?: number[]; heights?: number[] } = {},
): Promise<void> {
  const problems: string[] = [];
  let flip = false;
  for (const width of opts.widths ?? WIDTHS) {
    // Snake through the heights so the window shrinks and grows in both directions.
    const hs = [...(opts.heights ?? HEIGHTS)];
    if (flip) hs.reverse();
    flip = !flip;
    for (const height of hs) {
      await page.setViewportSize({ width, height });
      await settle(page);
      try {
        await check({ width, height });
      } catch (e) {
        problems.push(`${width}x${height}: ${(e as Error).message.split("\n")[0]}`);
      }
    }
  }
  expect(problems, problems.slice(0, 25).join("\n")).toEqual([]);
}

/** Nothing scrolls sideways, and the page itself does not scroll. */
export async function expectOnePage(page: Page, what: string): Promise<void> {
  const m = await page.evaluate(() => ({
    sw: document.documentElement.scrollWidth,
    iw: window.innerWidth,
    sh: Math.max(document.documentElement.scrollHeight, document.body.scrollHeight),
    ih: window.innerHeight,
  }));
  expect(m.sw, `${what}: sideways scroll`).toBeLessThanOrEqual(m.iw);
  expect(m.sh, `${what}: page scrolls`).toBeLessThanOrEqual(m.ih + 1);
}

/** A button is fully on screen and nothing is on top of it. */
export async function expectReachable(page: Page, selector: string, what: string): Promise<void> {
  const r = await page.evaluate((sel) => {
    const el = document.querySelector<HTMLElement>(sel);
    if (!el) return null;
    const b = el.getBoundingClientRect();
    // A disabled button ignores the pointer, so look through that to see what is really on top.
    const before = el.style.pointerEvents;
    el.style.pointerEvents = "auto";
    const top = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
    el.style.pointerEvents = before;
    return {
      x: b.x,
      y: b.y,
      right: b.right,
      bottom: b.bottom,
      free: !!top && (el === top || el.contains(top)),
      iw: window.innerWidth,
      ih: window.innerHeight,
    };
  }, selector);
  expect(r, `${what}: not found`).not.toBeNull();
  expect(r!.x, `${what}: left`).toBeGreaterThanOrEqual(-0.5);
  expect(r!.y, `${what}: top`).toBeGreaterThanOrEqual(-0.5);
  expect(r!.right, `${what}: right`).toBeLessThanOrEqual(r!.iw + 0.5);
  expect(r!.bottom, `${what}: bottom cut off`).toBeLessThanOrEqual(r!.ih + 0.5);
  expect(r!.free, `${what}: covered`).toBe(true);
}

/**
 * The questions of the current step are all whole on screen, or exactly one question is taller
 * than the space (then it may scroll).
 */
export async function expectStepFits(page: Page, what: string): Promise<void> {
  const r = await page.evaluate(() => {
    const content = document.querySelector<HTMLElement>('[data-testid="wizard-content"]');
    if (!content) return null;
    const on = Array.from(content.querySelectorAll<HTMLElement>("[data-part][data-on]"));
    const cs = getComputedStyle(content);
    const room = content.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    const cut = on.filter((p) => {
      const b = p.getBoundingClientRect();
      const c = content.getBoundingClientRect();
      return b.bottom > c.bottom + 1 || b.top < c.top - 1;
    });
    return {
      scrolls: content.scrollHeight > content.clientHeight + 1,
      parts: on.length,
      tallest: Math.max(0, ...on.map((p) => p.offsetHeight)),
      room,
      cut: cut.length,
    };
  });
  expect(r, `${what}: no wizard`).not.toBeNull();
  if (r!.scrolls || r!.cut) {
    // Allowed only when one question alone is too tall for the room.
    expect(
      r!.tallest,
      `${what}: scrolls though every question fits (${JSON.stringify(r)})`,
    ).toBeGreaterThan(r!.room - 1);
  }
}

/** Nothing scrolls sideways (long pages may scroll up and down). */
export async function expectNoSidewaysScroll(page: Page, what: string): Promise<void> {
  const m = await page.evaluate(() => ({
    sw: document.documentElement.scrollWidth,
    iw: window.innerWidth,
  }));
  expect(m.sw, `${what}: sideways scroll`).toBeLessThanOrEqual(m.iw);
}
