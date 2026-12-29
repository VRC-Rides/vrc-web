"use client";

import { useSearchParams } from "next/navigation";
import { useEffect } from "react";

/**
 * An admin alert email links straight to its item (?booking=<id>). The item is marked and scrolled into view once
 * the list has loaded; the list itself stays complete.
 */
export function useLinkedBooking(loaded: unknown): number | null {
  const raw = useSearchParams().get("booking");
  const id = raw && /^\d+$/.test(raw) ? Number(raw) : null;
  useEffect(() => {
    if (id && loaded) document.getElementById(`booking-${id}`)?.scrollIntoView({ block: "center" });
  }, [id, loaded]);
  return id;
}

/** Marks the linked item: a clear outline in the site colour. */
export const linkedClass = (on: boolean): string =>
  on ? "outline outline-2 outline-offset-2 outline-primary" : "";
