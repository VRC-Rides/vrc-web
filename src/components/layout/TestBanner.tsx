import { IS_PRODUCTION, TEST_BANNER_TEXT } from "@/lib/env";

/** Shown on every page of QA (staging) and development builds; never on production. */
export function TestBanner(): JSX.Element | null {
  if (IS_PRODUCTION) return null;
  return (
    <div
      role="status"
      data-testid="test-banner"
      className="env-banner bg-text flex min-h-7 items-center justify-center px-3 py-1 text-center text-xs font-semibold text-white"
    >
      {TEST_BANNER_TEXT}
    </div>
  );
}
