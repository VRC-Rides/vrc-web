"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import {
  ModeSwitch,
  StripField,
  stripButton,
  stripGrid,
  stripInput,
} from "@/components/features/SearchStrip";
import { DateRangePicker } from "@/components/ui/DateRangePicker";
import { cn } from "@/lib/utils";

/** The home search strip: Rent or Buy, where, dates (renting only), Search cars. */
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
      className={cn(
        "border-border px-gutter border-b pt-4 pb-[calc(1.4*var(--u))] min-[56rem]:py-0",
        stripGrid(mode),
        className,
      )}
    >
      <ModeSwitch mode={mode} onChange={setMode} />
      <StripField htmlFor="hero-where" label={mode === "rent" ? "Where" : "Make, model or place"}>
        <input
          id="hero-where"
          className={stripInput}
          placeholder={mode === "rent" ? "City, such as Austin or Toronto" : "Mustang, Toronto"}
          value={where}
          onChange={(e) => setWhere(e.target.value)}
          autoComplete="off"
        />
      </StripField>
      {mode === "rent" ? (
        <StripField>
          <DateRangePicker
            id="hero-dates"
            variant="split"
            fieldClassName="flex h-full min-w-0 items-center px-2 text-left outline-none"
            start={start}
            end={end}
            onChange={(s, e) => {
              setStart(s);
              setEnd(e);
            }}
            className="w-full"
          />
        </StripField>
      ) : null}
      <button type="submit" className={stripButton}>
        Search cars
      </button>
    </form>
  );
}
