"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { buttonClass } from "@/components/ui/Button";
import { SHOWN_MAX } from "@/lib/paging";
import { cn } from "@/lib/utils";

/**
 * Cars shown so far, and how to add the next page. The address keeps `shown=48` so a shared link or
 * the Back button comes back to the same number of cars; nothing is fetched twice and a car never
 * appears twice.
 */
export function useMoreRows<T extends { id: number }>(
  first: T[],
  total: number,
  load: (offset: number) => Promise<T[]>,
): { rows: T[]; hasMore: boolean; loading: boolean; failed: boolean; more: () => void } {
  const [rows, setRows] = useState(first);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const busy = useRef(false);

  // Coming back (Back button, a shared link) the address says how many were showing, but the page
  // that was kept may hold only the first 24: fetch the rest so the list is as it was.
  useEffect(() => {
    const want = Math.min(
      Number(new URL(window.location.href).searchParams.get("shown")) || 0,
      total,
    );
    if (want <= first.length || busy.current) return;
    busy.current = true;
    setLoading(true);
    (async () => {
      let have = [...first];
      while (have.length < want) {
        const next = await load(have.length);
        if (!next.length) break;
        const seen = new Set(have.map((r) => r.id));
        have = [...have, ...next.filter((r) => !seen.has(r.id))];
      }
      setRows(have);
    })()
      .catch(() => setFailed(true))
      .finally(() => {
        busy.current = false;
        setLoading(false);
      });
    // Only on arrival: later pages come from the button.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const more = useCallback(() => {
    if (busy.current) return;
    busy.current = true;
    setLoading(true);
    setFailed(false);
    load(rows.length)
      .then((next) => {
        const seen = new Set(rows.map((r) => r.id));
        const merged = [...rows, ...next.filter((r) => !seen.has(r.id))];
        setRows(merged);
        const url = new URL(window.location.href);
        if (merged.length <= SHOWN_MAX) url.searchParams.set("shown", String(merged.length));
        window.history.replaceState(null, "", url);
      })
      .catch(() => setFailed(true))
      .finally(() => {
        busy.current = false;
        setLoading(false);
      });
  }, [rows, load]);

  return { rows, hasMore: rows.length < total, loading, failed, more };
}

/** "Showing 24 of 480" and the button that adds the next 24. */
export function ShowMoreBar({
  shown,
  total,
  loading,
  failed,
  onMore,
  className,
}: {
  shown: number;
  total: number;
  loading: boolean;
  failed: boolean;
  onMore: () => void;
  className?: string;
}): JSX.Element | null {
  if (shown >= total) return null;
  return (
    <div className={cn("flex flex-col items-center gap-[0.6em] text-center", className)}>
      <p className="text-textMuted" aria-live="polite">
        Showing {shown} of {total}
      </p>
      {failed ? <p role="alert">We couldn&apos;t load more cars. Try again.</p> : null}
      <button
        type="button"
        onClick={onMore}
        disabled={loading}
        className={buttonClass("secondary", "md")}
      >
        {loading ? "Loading" : "Show more"}
      </button>
    </div>
  );
}
