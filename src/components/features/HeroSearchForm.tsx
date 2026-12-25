"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { cn } from "@/lib/utils";

const label = "text-textMuted block text-[0.8125rem] font-semibold";
const control =
  "text-text placeholder:text-textMuted/80 mt-0.5 w-full bg-transparent text-base outline-none";

/**
 * One box for where, plus dates for renting, Rent or Buy. Sized for the hero's text column.
 * On phones only the place box and Search show; dates are picked on the results page.
 */
export function HeroSearchForm({ className }: { className?: string }): JSX.Element {
  const router = useRouter();
  const [mode, setMode] = useState<"rent" | "buy">("rent");
  const [where, setWhere] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const today = new Date().toISOString().slice(0, 10);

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
    <div className={cn("w-full", className)}>
      <div role="tablist" aria-label="Rent or buy" className="mb-3 flex gap-1">
        {(["rent", "buy"] as const).map((m) => (
          <button
            key={m}
            role="tab"
            type="button"
            aria-selected={mode === m}
            onClick={() => setMode(m)}
            className={cn(
              "rounded-full px-4 py-1.5 text-sm font-semibold transition-colors",
              mode === m
                ? "bg-heroFg text-heroBg"
                : "text-heroFg/75 hover:text-heroFg hover:bg-heroFg/10",
            )}
          >
            {m === "rent" ? "Rent a car" : "Buy a car"}
          </button>
        ))}
      </div>
      <form
        onSubmit={onSubmit}
        className="bg-surface border-border shadow-card overflow-hidden rounded-xl border"
        aria-label={mode === "rent" ? "Find a car to rent" : "Find a car to buy"}
      >
        <div className="flex items-stretch">
          <div className="min-w-0 flex-1 px-4 py-2.5 sm:px-5 sm:py-3">
            <label htmlFor="hero-where" className={label}>
              {mode === "rent" ? "Where" : "Make, model or place"}
            </label>
            <input
              id="hero-where"
              className={control}
              placeholder={mode === "rent" ? "City, e.g. Austin or Toronto" : "Mustang, Toronto…"}
              value={where}
              onChange={(e) => setWhere(e.target.value)}
              autoComplete="off"
            />
          </div>
          <div className={cn("p-2", mode === "rent" && "sm:hidden")}>
            <button
              type="submit"
              className="bg-primary hover:bg-primaryHover h-full min-h-12 rounded-lg px-5 text-base font-semibold text-white transition-colors sm:px-7"
            >
              Search
            </button>
          </div>
        </div>
        {mode === "rent" ? (
          <div className="border-border hidden grid-cols-[1fr_1fr_auto] border-t sm:grid">
            <div className="border-border border-r px-5 py-3">
              <label htmlFor="hero-from" className={label}>
                From
              </label>
              <input
                id="hero-from"
                type="date"
                min={today}
                className={control}
                value={start}
                onChange={(e) => setStart(e.target.value)}
              />
            </div>
            <div className="px-5 py-3">
              <label htmlFor="hero-until" className={label}>
                Until
              </label>
              <input
                id="hero-until"
                type="date"
                min={start || today}
                className={control}
                value={end}
                onChange={(e) => setEnd(e.target.value)}
              />
            </div>
            <div className="p-2">
              <button
                type="submit"
                className="bg-primary hover:bg-primaryHover h-full min-h-12 rounded-lg px-7 text-base font-semibold text-white transition-colors"
              >
                Search
              </button>
            </div>
          </div>
        ) : null}
      </form>
    </div>
  );
}
