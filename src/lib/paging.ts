/** Cars per page; the API's own page size. */
export const PAGE_SIZE = 24;
/** Most cars a shared link opens with already showing (the API's largest page is 100). */
export const SHOWN_MAX = 96;

/** How many cars a results page starts with: what the `shown` address part asks for, in pages of 24. */
export function startingCount(shown: string | undefined): number {
  const n = Math.floor(Number(shown));
  if (!Number.isFinite(n) || n <= PAGE_SIZE) return PAGE_SIZE;
  return Math.min(SHOWN_MAX, Math.ceil(n / PAGE_SIZE) * PAGE_SIZE);
}
