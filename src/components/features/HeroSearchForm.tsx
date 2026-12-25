"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { cn } from "@/lib/utils";

const label = "text-textMuted block text-[0.68rem] font-bold tracking-[0.18em] uppercase";
const control =
  "text-text placeholder:text-textMuted/70 mt-1 w-full bg-transparent text-[0.98rem] outline-none";

/** One box for where, plus dates for renting. Rent or buy. */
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
              mode === m ? "bg-surface text-text shadow-sm" : "text-white/85 hover:text-white",
            )}
          >
            {m === "rent" ? "Rent" : "Buy"}
          </button>
        ))}
      </div>
      <form
        onSubmit={onSubmit}
        className="bg-surface shadow-lift grid overflow-hidden rounded-2xl sm:grid-cols-[1.4fr_1fr_1fr_auto] sm:items-stretch"
        aria-label={mode === "rent" ? "Find a car to rent" : "Find a car to buy"}
      >
        <div
          className={cn("border-border px-5 py-3.5 sm:border-r", mode === "buy" && "sm:col-span-3")}
        >
          <label htmlFor="hero-where" className={label}>
            {mode === "rent" ? "Where" : "Make, model or place"}
          </label>
          <input
            id="hero-where"
            className={control}
            placeholder={mode === "rent" ? "City, e.g. Vancouver or Austin" : "Mustang, Toronto…"}
            value={where}
            onChange={(e) => setWhere(e.target.value)}
            autoComplete="off"
          />
        </div>
        {mode === "rent" ? (
          <>
            <div className="border-border grid grid-cols-2 border-t sm:contents">
              <div className="border-border border-r px-5 py-3.5">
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
              <div className="border-border px-5 py-3.5 sm:border-r">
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
            </div>
          </>
        ) : null}
        <div className="p-2.5">
          <button
            type="submit"
            className="bg-primary hover:bg-primaryHover h-full min-h-12 w-full rounded-xl px-7 text-[0.95rem] font-semibold text-white transition-colors"
          >
            Search
          </button>
        </div>
      </form>
    </div>
  );
}
