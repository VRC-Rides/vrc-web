"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { DateRangePicker } from "@/components/ui/DateRangePicker";
import { cn } from "@/lib/utils";

/**
 * The home search: Rent or Buy, where, dates, Search, in one wide row. It wraps into a neat
 * stack when the row has no room (the form is its own container, so it adapts to its space,
 * not to the window).
 */
export function HeroSearchForm({ className }: { className?: string }): JSX.Element {
  const router = useRouter();
  const [mode, setMode] = useState<"rent" | "buy">("rent");
  const [where, setWhere] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");

  function onSubmit(e: FormEvent): void {
    e.preventDefault();
    const sp = new URLSearchParams();
    if (where.trim()) sp.set(mode === "rent" ? "where" : "q", where.trim());
    if (mode === "rent" && start && end) {
      sp.set("start_date", start);
      sp.set("end_date", end);
    }
    const qs = sp.toString();
    router.push(`${mode === "rent" ? "/vehicles" : "/buy"}${qs ? `?${qs}` : ""}`);
  }

  return (
    <form
      onSubmit={onSubmit}
      aria-label={mode === "rent" ? "Find a car to rent" : "Find a car to buy"}
      className={cn("@container w-full", className)}
    >
      <div
        className={`bg-surface border-border shadow-panel grid gap-2 rounded-2xl border p-2 @3xl:items-stretch @3xl:gap-0 ${mode === "rent" ? "@3xl:grid-cols-[auto_minmax(0,1.3fr)_minmax(0,1fr)_auto]" : "@3xl:grid-cols-[auto_minmax(0,1fr)_auto]"}`}
      >
        {/* Rent / Buy */}
        <div
          role="radiogroup"
          aria-label="Rent or buy"
          className="bg-muted grid grid-cols-2 gap-1 rounded-xl p-1 @3xl:mr-2 @3xl:self-center"
        >
          {(["rent", "buy"] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={mode === m}
              onClick={() => setMode(m)}
              className={cn(
                "min-h-11 rounded-lg px-4 text-base font-semibold transition-colors",
                mode === m ? "bg-surface text-text shadow-card" : "text-textMuted hover:text-text",
              )}
            >
              {m === "rent" ? "Rent" : "Buy"}
            </button>
          ))}
        </div>

        {/* Where */}
        <div className="hover:bg-muted/70 focus-within:bg-muted/70 focus-within:ring-primary @3xl:border-border flex min-h-14 items-center gap-3 rounded-xl px-3.5 py-2 focus-within:ring-2 focus-within:ring-inset @3xl:rounded-none @3xl:border-l">
          <PinIcon className="text-textMuted h-5 w-5 shrink-0" />
          <div className="min-w-0 flex-1">
            <label htmlFor="hero-where" className="text-textMuted block text-sm font-semibold">
              {mode === "rent" ? "Where" : "Make, model or place"}
            </label>
            <input
              id="hero-where"
              className="text-text placeholder:text-textMuted w-full bg-transparent text-base outline-none"
              placeholder={mode === "rent" ? "City, e.g. Austin or Toronto" : "Mustang, Toronto…"}
              value={where}
              onChange={(e) => setWhere(e.target.value)}
              autoComplete="off"
            />
          </div>
        </div>

        {/* Dates (renting only; buying has no dates) */}
        {mode === "rent" ? (
          <div className="hover:bg-muted/70 focus-within:bg-muted/70 focus-within:ring-primary @3xl:border-border flex min-h-14 items-center rounded-xl px-3.5 py-2 focus-within:ring-2 focus-within:ring-inset @3xl:rounded-none @3xl:border-l">
            <DateRangePicker
              id="hero-dates"
              variant="bare"
              label="Dates"
              start={start}
              end={end}
              onChange={(s, e) => {
                setStart(s);
                setEnd(e);
              }}
              className="w-full"
            />
          </div>
        ) : (
          <div className="@3xl:border-border hidden @3xl:block @3xl:border-l" aria-hidden />
        )}

        <button
          type="submit"
          className="bg-primary hover:bg-primaryHover focus-visible:ring-primary/30 inline-flex min-h-14 items-center justify-center gap-2 rounded-xl px-7 text-base font-semibold text-white transition-colors outline-none focus-visible:ring-4 @3xl:ml-2"
        >
          <SearchIcon className="h-5 w-5" />
          Search
        </button>
      </div>
    </form>
  );
}

function PinIcon({ className }: { className?: string }): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className={className} aria-hidden>
      <path
        d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z"
        strokeWidth={1.7}
        strokeLinejoin="round"
      />
      <circle cx="12" cy="10" r="2.4" strokeWidth={1.7} />
    </svg>
  );
}

function SearchIcon({ className }: { className?: string }): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className={className} aria-hidden>
      <circle cx="11" cy="11" r="6.5" strokeWidth={2} />
      <path d="m16 16 4.5 4.5" strokeWidth={2} strokeLinecap="round" />
    </svg>
  );
}
