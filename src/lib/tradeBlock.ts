"use client";

import { useSyncExternalStore } from "react";

import { getSuspendedText, subscribeSuspended } from "@/lib/suspension";
import { useAuth } from "@/providers/AuthProvider";

/** What the API says to an admin who tries to rent, list, buy or sell. */
export const ADMIN_CANNOT_TRADE_TEXT =
  "Admin accounts cannot rent, list, buy or sell. Use a member account for that.";
const SUSPENDED_FALLBACK =
  "Your account is suspended. You can still see your trips and their messages, and write to support at vrcrides@gmail.com.";

/**
 * Why this person may not book, list, offer or sell: an admin (the API's own text) or a suspended
 * member (the reason text the API gave on refusal). Null when they may.
 */
export function useTradeBlock(): { kind: "admin" | "suspended"; text: string } | null {
  const { user } = useAuth();
  const text = useSyncExternalStore(subscribeSuspended, getSuspendedText, () => null);
  if (user?.is_admin) return { kind: "admin", text: ADMIN_CANNOT_TRADE_TEXT };
  const shown = text ?? (user?.suspended ? (user.suspended_text ?? SUSPENDED_FALLBACK) : null);
  return shown ? { kind: "suspended", text: shown } : null;
}
