import { IS_PRODUCTION } from "@/lib/env";

/** Shown on every page of staging and development builds; never on production. */
export function TestBanner(): JSX.Element | null {
  if (IS_PRODUCTION) return null;
  return (
    <div
      role="status"
      data-testid="test-banner"
      className="bg-amber-300 px-3 py-1.5 text-center text-xs font-semibold text-black"
    >
      TEST environment, no real payments
    </div>
  );
}
