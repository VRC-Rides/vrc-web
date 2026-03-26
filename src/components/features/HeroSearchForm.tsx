"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { cityToSlug } from "@/lib/cities";

const VEHICLE_TYPES = ["Any", "Vintage", "Retro", "Classic"] as const;

export function HeroSearchForm(): JSX.Element {
  const router = useRouter();
  const [location, setLocation] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [vehicleType, setVehicleType] = useState<(typeof VEHICLE_TYPES)[number]>("Any");

  const normalizedLocation = location.trim();
  const canSubmit = normalizedLocation.length > 0;

  function onSubmit(event: React.FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (!canSubmit) {
      return;
    }

    const slug = cityToSlug(normalizedLocation);
    const params = new URLSearchParams();
    if (startDate) {
      params.set("from", startDate);
    }
    if (endDate) {
      params.set("to", endDate);
    }
    if (vehicleType && vehicleType !== "Any") {
      params.set("type", vehicleType.toLowerCase());
    }

    const query = params.toString();
    const href = `/cars-in/${encodeURIComponent(slug)}${query ? `?${query}` : ""}`;
    router.push(href);
  }

  return (
    <Card className="border-border/80 shadow-card max-w-4xl border bg-white/90 p-5 backdrop-blur-md lg:mx-0 lg:max-w-none xl:max-w-5xl dark:bg-[hsl(var(--surface)/0.92)]">
      <form onSubmit={onSubmit} className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Input
            required
            label="Location"
            placeholder="e.g. Austin, Hyderabad"
            value={location}
            onChange={(event) => setLocation(event.target.value)}
            className="sm:col-span-2 lg:col-span-2"
          />
          <Input
            label="Start date"
            type="date"
            value={startDate}
            onChange={(event) => setStartDate(event.target.value)}
          />
          <Input
            label="End date"
            type="date"
            value={endDate}
            onChange={(event) => setEndDate(event.target.value)}
            min={startDate || undefined}
          />
        </div>
        <div className="grid gap-4 lg:grid-cols-4 lg:items-end">
          <div className="w-full space-y-1.5 lg:col-span-1">
            <label htmlFor="hero-type" className="text-text text-sm font-medium">
              Type
            </label>
            <select
              id="hero-type"
              value={vehicleType}
              onChange={(event) =>
                setVehicleType(event.target.value as (typeof VEHICLE_TYPES)[number])
              }
              className="border-border bg-surface text-text focus-visible:ring-primary/50 h-11 w-full rounded-lg border px-3 text-sm transition outline-none focus-visible:ring-2"
            >
              {VEHICLE_TYPES.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
          <div className="flex lg:col-span-3 lg:justify-end">
            <Button
              type="submit"
              size="lg"
              disabled={!canSubmit}
              className="w-full min-w-[min(100%,14rem)] px-10 font-semibold lg:w-auto"
            >
              Search rides
            </Button>
          </div>
        </div>
      </form>
    </Card>
  );
}
