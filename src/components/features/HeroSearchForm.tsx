"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Select } from "@/components/common/Fields";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { cn } from "@/lib/utils";

/** Rent / Buy switch with the search fields for each mode. */
export function HeroSearchForm(): JSX.Element {
  const router = useRouter();
  const [mode, setMode] = useState<"rent" | "buy">("rent");
  const [city, setCity] = useState("");
  const [era, setEra] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [make, setMake] = useState("");

  function onSubmit(e: FormEvent): void {
    e.preventDefault();
    const sp = new URLSearchParams();
    if (city.trim()) sp.set(mode === "rent" ? "city" : "q", city.trim());
    if (era) sp.set("era", era);
    if (mode === "rent" && start && end) {
      sp.set("start_date", start);
      sp.set("end_date", end);
    }
    if (mode === "buy" && make.trim()) sp.set("make", make.trim());
    router.push(`${mode === "rent" ? "/vehicles" : "/buy"}${sp.toString() ? `?${sp}` : ""}`);
  }

  return (
    <Card className="mx-auto max-w-3xl p-5 lg:mx-0">
      <div
        role="tablist"
        aria-label="Rent or buy"
        className="bg-muted mb-4 inline-flex rounded-lg p-1"
      >
        {(["rent", "buy"] as const).map((m) => (
          <button
            key={m}
            role="tab"
            type="button"
            aria-selected={mode === m}
            onClick={() => setMode(m)}
            className={cn(
              "rounded-md px-5 py-2 text-sm font-medium capitalize transition-colors",
              mode === m ? "bg-surface shadow-sm" : "text-textMuted",
            )}
          >
            {m}
          </button>
        ))}
      </div>
      <form onSubmit={onSubmit} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
        <Input
          label={mode === "rent" ? "City" : "Search"}
          placeholder={mode === "rent" ? "Boise, Toronto…" : "Mustang, Bel Air…"}
          value={city}
          onChange={(e) => setCity(e.target.value)}
        />
        <Select label="Era" value={era} onChange={(e) => setEra(e.target.value)}>
          <option value="">Any era</option>
          <option value="vintage">Vintage (before 1946)</option>
          <option value="classic">Classic (1946–1979)</option>
          <option value="retro">Retro (1980–2000)</option>
        </Select>
        {mode === "rent" ? (
          <>
            <Input
              label="Pickup"
              type="date"
              value={start}
              onChange={(e) => setStart(e.target.value)}
            />
            <Input
              label="Return"
              type="date"
              value={end}
              min={start}
              onChange={(e) => setEnd(e.target.value)}
            />
          </>
        ) : (
          <Input
            label="Make"
            placeholder="Ford, Chevrolet…"
            value={make}
            onChange={(e) => setMake(e.target.value)}
          />
        )}
        <Button type="submit" size="lg" className="sm:col-span-2 lg:col-span-4">
          {mode === "rent" ? "Find a car to rent" : "Browse cars for sale"}
        </Button>
      </form>
    </Card>
  );
}
