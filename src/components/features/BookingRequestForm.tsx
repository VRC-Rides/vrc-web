"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { ROUTES } from "@/lib/constants";
import type { Package } from "@/types/package";

interface BookingRequestFormProps {
  vehicleId: string;
  initialFrom: string;
  initialTo: string;
  initialType: string;
  initialPackageId: string;
  packages: Package[];
}

const RIDE_TYPES = ["any", "vintage", "retro", "classic"] as const;

export function BookingRequestForm({
  vehicleId,
  initialFrom,
  initialTo,
  initialType,
  initialPackageId,
  packages,
}: BookingRequestFormProps): JSX.Element {
  const router = useRouter();
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);
  const [packageId, setPackageId] = useState(initialPackageId);
  const [type, setType] = useState(
    RIDE_TYPES.includes(initialType as (typeof RIDE_TYPES)[number]) ? initialType : "any",
  );
  const [error, setError] = useState("");

  const hasPackages = packages.length > 0;
  const isDateInvalid = useMemo(() => Boolean(from && to && from > to), [from, to]);
  // No bookings in the past; return can't precede pickup.
  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);

  function onSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    setError("");
    if (!hasPackages) {
      setError("No active package is available right now.");
      return;
    }
    if (!from || !to) {
      setError("Please choose both pickup and return dates.");
      return;
    }
    if (from > to) {
      setError("Return date must be on or after pickup date.");
      return;
    }

    const params = new URLSearchParams({
      vehicleId,
      packageId,
      from,
      to,
      type,
    });
    router.push(`${ROUTES.BOOKING_CONFIRM}?${params.toString()}`);
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <Input
        name="from"
        type="date"
        label="Pickup date"
        required
        min={today}
        value={from}
        onChange={(event) => {
          const next = event.target.value;
          setFrom(next);
          // Keep return on/after pickup.
          if (to && next && to < next) {
            setTo(next);
          }
        }}
      />
      <Input
        name="to"
        type="date"
        label="Return date"
        required
        min={from || today}
        value={to}
        onChange={(event) => setTo(event.target.value)}
      />
      <div className="w-full space-y-1.5">
        <label htmlFor="request-package" className="text-text text-sm font-medium">
          Package
        </label>
        <select
          id="request-package"
          name="packageId"
          required
          value={packageId}
          onChange={(event) => setPackageId(event.target.value)}
          className="border-border bg-surface text-text focus-visible:ring-primary/50 h-10 w-full rounded-md border px-3 text-sm transition outline-none focus-visible:ring-2"
        >
          {packages.length === 0 ? <option value="">No package available</option> : null}
          {packages.map((pkg) => (
            <option key={pkg.id} value={pkg.id}>
              {pkg.name} - {pkg.base_price}
            </option>
          ))}
        </select>
      </div>
      <div className="w-full space-y-1.5">
        <label htmlFor="request-type" className="text-text text-sm font-medium">
          Ride type
        </label>
        <select
          id="request-type"
          name="type"
          value={type}
          onChange={(event) => setType(event.target.value)}
          className="border-border bg-surface text-text focus-visible:ring-primary/50 h-10 w-full rounded-md border px-3 text-sm transition outline-none focus-visible:ring-2"
        >
          <option value="any">Any</option>
          <option value="vintage">Vintage</option>
          <option value="retro">Retro</option>
          <option value="classic">Classic</option>
        </select>
      </div>
      {isDateInvalid ? (
        <p className="text-danger text-xs">Return date must be on or after pickup date.</p>
      ) : null}
      {error ? <p className="text-danger text-xs">{error}</p> : null}
      <Button type="submit" className="w-full sm:w-auto" disabled={isDateInvalid || !hasPackages}>
        Continue to summary
      </Button>
    </form>
  );
}
