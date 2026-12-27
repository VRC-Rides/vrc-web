"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

import { ROUTES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/AuthProvider";
import { useSaved } from "@/providers/SavedProvider";

function Heart({ filled }: { filled: boolean }): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="h-[1.25em] w-[1.25em]">
      <path
        d="M12 20.3s-7.6-4.6-9.3-9.4C1.6 7.6 3.7 4.4 7 4.4c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.3 0 5.4 3.2 4.3 6.5-1.7 4.8-9.3 9.4-9.3 9.4Z"
        fill={filled ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Save a car. `heart` sits on a card photo; `text` is the word "Save" on a listing page.
 * Signed out, it is a link to log in that comes back to the same page.
 */
export function FavoriteButton({
  vehicle,
  listing,
  variant = "text",
  name,
  className,
}: {
  vehicle?: number;
  listing?: number;
  variant?: "text" | "heart";
  /** The car's name, for the button's accessible label. */
  name?: string;
  className?: string;
}): JSX.Element {
  const { user } = useAuth();
  const { isSaved, toggle } = useSaved();
  const path = usePathname();
  const router = useRouter();
  const [error, setError] = useState("");
  const kind = vehicle ? "vehicle" : "listing";
  const id = (vehicle ?? listing)!;
  const on = !!user && isSaved(kind, id);
  const label = `${on ? "Saved" : "Save"}${name ? ` ${name}` : ""}`;
  const look =
    variant === "heart"
      ? cn(
          "flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-text shadow-sm transition-colors hover:text-primary",
          on && "text-primary",
        )
      : "inline-flex min-h-10 items-center gap-[0.4em] rounded-md border border-border px-[0.85em] font-medium hover:border-text";

  if (!user) {
    return (
      <Link
        href={`${ROUTES.LOGIN}?next=${encodeURIComponent(path)}`}
        onClick={(e) => {
          // Come back to the same page with its query (read on click, so static pages stay static).
          e.preventDefault();
          const back = `${window.location.pathname}${window.location.search}`;
          router.push(`${ROUTES.LOGIN}?next=${encodeURIComponent(back)}`);
        }}
        aria-label={variant === "heart" ? label : undefined}
        className={cn(look, className)}
      >
        <Heart filled={false} />
        {variant === "text" ? "Save" : null}
      </Link>
    );
  }

  async function onClick(): Promise<void> {
    setError("");
    try {
      await toggle(kind, id);
    } catch {
      setError("Couldn't save. Try again.");
    }
  }
  return (
    <span className={cn("relative inline-flex", className)}>
      <button
        type="button"
        onClick={onClick}
        aria-pressed={on}
        aria-label={variant === "heart" ? label : undefined}
        className={look}
      >
        <Heart filled={on} />
        {variant === "text" ? (on ? "Saved" : "Save") : null}
      </button>
      {error ? (
        <span
          role="status"
          className="bg-text absolute top-full right-0 mt-1 rounded-md px-2 py-1 text-sm whitespace-nowrap text-white"
        >
          {error}
        </span>
      ) : null}
    </span>
  );
}
