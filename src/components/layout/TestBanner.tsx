import { IS_PRODUCTION } from "@/lib/env";

/** Shown on every page of staging and development builds; never on production. */
export function TestBanner(): JSX.Element | null {
  if (IS_PRODUCTION) return null;
  return (
    <div
      role="status"
      data-testid="test-banner"
      className="env-banner flex h-7 items-center justify-center bg-amber-300 px-3 text-center text-[13px] leading-none font-semibold text-black"
    >
      TEST environment, no real payments
    </div>
  );
}
