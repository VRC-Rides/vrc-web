"use client";

import { useEffect, useState } from "react";

import { Select, TextArea } from "@/components/common/Fields";
import { TimeSelect } from "@/components/features/TimePick";
import { Input } from "@/components/ui/Input";
import { DEFAULT_HOURS, hourSlots } from "@/lib/times";
import { cars, type Country, type OwnerVehicle } from "@/lib/vrc";

export type CarDraft = Partial<OwnerVehicle> & { capacity?: number };

export const EMPTY_CAR: CarDraft = {
  make: "",
  model: "",
  trim: "",
  description: "",
  country: "US",
  state: "",
  city: "",
  postal_code: "",
  address_line: "",
  pickup_instructions: "",
  registration_number: "",
  daily_rate: "",
  weekend_rate: "",
  min_days: 1,
  security_deposit: "0",
  cancellation_policy: "flexible",
  instant_book: false,
  drive_mode: "chauffeur_only",
  min_renter_age: 25,
};

type Regions = Record<Country, { code: string; name: string }[]>;

function useRegions(): Regions | null {
  const [regions, setRegions] = useState<Regions | null>(null);
  useEffect(() => {
    cars
      .regions()
      .then((r) => setRegions(r.data.regions))
      .catch(() => undefined);
  }, []);
  return regions;
}

interface SectionProps {
  car: CarDraft;
  set: (patch: CarDraft) => void;
}

export function CarBasics({ car, set }: SectionProps): JSX.Element {
  return (
    <div className="gap-fl-s grid grid-cols-[repeat(auto-fit,minmax(min(100%,calc(13*var(--u))),1fr))]">
      <Input
        label="Year"
        type="number"
        min={1885}
        max={new Date().getFullYear() + 1}
        value={car.year ?? ""}
        onChange={(e) => set({ year: e.target.value ? Number(e.target.value) : undefined })}
        required
      />
      <Input
        label="Make"
        placeholder="Chevrolet"
        value={car.make ?? ""}
        onChange={(e) => set({ make: e.target.value })}
        required
      />
      <Input
        label="Model"
        placeholder="Corvette"
        value={car.model ?? ""}
        onChange={(e) => set({ model: e.target.value })}
        required
      />
      <Input
        label="Trim (optional)"
        value={car.trim ?? ""}
        onChange={(e) => set({ trim: e.target.value })}
      />
      <Select
        label="Transmission"
        value={car.transmission ?? ""}
        onChange={(e) => set({ transmission: e.target.value })}
        required
      >
        <option value="" disabled>
          Choose
        </option>
        <option value="manual">Manual</option>
        <option value="automatic">Automatic</option>
        <option value="other">Other</option>
      </Select>
      <Select
        label="Fuel"
        value={car.fuel ?? ""}
        onChange={(e) => set({ fuel: e.target.value })}
        required
      >
        <option value="" disabled>
          Choose
        </option>
        <option value="gasoline">Gasoline</option>
        <option value="diesel">Diesel</option>
        <option value="electric">Electric</option>
        <option value="hybrid">Hybrid</option>
        <option value="other">Other</option>
      </Select>
      <Select
        label="Condition"
        value={car.condition ?? ""}
        onChange={(e) => set({ condition: e.target.value })}
        required
      >
        <option value="" disabled>
          Choose
        </option>
        <option value="concours">Concours</option>
        <option value="excellent">Excellent</option>
        <option value="good">Good</option>
        <option value="fair">Fair</option>
      </Select>
      <Input
        label="Seats"
        type="number"
        min={1}
        max={12}
        value={car.capacity ?? car.seats ?? ""}
        onChange={(e) => set({ capacity: e.target.value ? Number(e.target.value) : undefined })}
        required
      />
      <Input
        label={`Mileage (${car.country === "CA" ? "km" : "miles"}, optional)`}
        type="number"
        min={0}
        value={car.mileage ?? ""}
        onChange={(e) => set({ mileage: e.target.value ? Number(e.target.value) : null })}
      />
      <Input
        label="License plate / registration"
        value={car.registration_number ?? ""}
        onChange={(e) => set({ registration_number: e.target.value })}
        helperText="Private: never shown publicly."
        required
      />
      <div className="col-span-full">
        <TextArea
          label="Description"
          placeholder="History, restoration, what makes it special…"
          value={car.description ?? ""}
          onChange={(e) => set({ description: e.target.value })}
        />
      </div>
    </div>
  );
}

export function CarLocation({ car, set }: SectionProps): JSX.Element {
  const regions = useRegions();
  const country = (car.country ?? "US") as Country;
  return (
    <div className="gap-fl-s grid grid-cols-[repeat(auto-fit,minmax(min(100%,calc(13*var(--u))),1fr))]">
      <Select
        label="Country"
        value={country}
        onChange={(e) =>
          set({
            country: e.target.value as Country,
            state: "",
            distance_unit: e.target.value === "CA" ? "km" : "mi",
          })
        }
      >
        <option value="US">United States (USD)</option>
        <option value="CA">Canada (CAD)</option>
      </Select>
      <Select
        label={country === "CA" ? "Province / territory" : "State"}
        value={car.state ?? ""}
        onChange={(e) => set({ state: e.target.value })}
        required
      >
        <option value="">Choose…</option>
        {regions?.[country]?.map((r) => (
          <option key={r.code} value={r.code}>
            {r.name}
          </option>
        ))}
      </Select>
      <Input
        label="City"
        value={car.city ?? ""}
        onChange={(e) => set({ city: e.target.value })}
        required
      />
      <Input
        label={country === "CA" ? "Postal code" : "ZIP code"}
        placeholder={country === "CA" ? "M5V 2T6" : "83702"}
        value={car.postal_code ?? ""}
        onChange={(e) => set({ postal_code: e.target.value })}
        helperText="Private."
      />
      <Input
        label="Neighborhood (optional)"
        placeholder="Bay View"
        value={car.neighborhood ?? ""}
        onChange={(e) => set({ neighborhood: e.target.value })}
        helperText="Shown with the city, so renters know roughly where the car is."
      />
      <div className="col-span-full">
        <Input
          label="Pickup address"
          value={car.address_line ?? ""}
          onChange={(e) => set({ address_line: e.target.value })}
          helperText="Private: shared only with a confirmed renter."
        />
      </div>
      <div className="col-span-full">
        <TextArea
          label="Pickup instructions (optional)"
          value={car.pickup_instructions ?? ""}
          onChange={(e) => set({ pickup_instructions: e.target.value })}
        />
      </div>
      <div className="col-span-full space-y-2">
        <label className="flex items-start gap-2">
          <input
            type="checkbox"
            className="mt-1"
            checked={!!car.show_exact_address}
            onChange={(e) => set({ show_exact_address: e.target.checked })}
          />
          <span>Show the exact address (for a business location)</span>
        </label>
        <p className="text-textMuted" data-testid="exact-address-warning">
          Off is safer. When on, anyone can see this address and its map pin on the car&apos;s page,
          before any booking. Leave it off for a home address.
        </p>
      </div>
      <div className="col-span-full">
        <CarHours car={car} set={set} />
      </div>
    </div>
  );
}

/** When renters may pick up and return, and the gap kept free between two trips. */
export function CarHours({ car, set }: SectionProps): JSX.Element {
  const slots = hourSlots({ start: "05:00", end: "23:00" });
  return (
    <div className="gap-fl-s grid grid-cols-[repeat(auto-fit,minmax(min(100%,calc(11*var(--u))),1fr))]">
      <TimeSelect
        label="Pickup and return from"
        value={car.pickup_hours_start ?? car.pickup_hours?.start ?? DEFAULT_HOURS.start}
        options={slots}
        onChange={(t) => set({ pickup_hours_start: t })}
      />
      <TimeSelect
        label="Pickup and return until"
        value={car.pickup_hours_end ?? car.pickup_hours?.end ?? DEFAULT_HOURS.end}
        options={slots}
        onChange={(t) => set({ pickup_hours_end: t })}
      />
      <Input
        label="Hours kept free between trips"
        type="number"
        min={0}
        max={24}
        value={car.turnaround_hours ?? 2}
        onChange={(e) =>
          set({ turnaround_hours: Math.min(24, Math.max(0, Number(e.target.value) || 0)) })
        }
        helperText="Time for cleaning and checks. Nobody can book into this gap."
      />
    </div>
  );
}

export function CarPricing({ car, set }: SectionProps): JSX.Element {
  const currency = car.country === "CA" ? "CAD" : "USD";
  return (
    <div className="gap-fl-s grid grid-cols-[repeat(auto-fit,minmax(min(100%,calc(13*var(--u))),1fr))]">
      <Input
        label={`Daily rate (${currency})`}
        type="number"
        min={1}
        step="1"
        value={car.daily_rate ?? ""}
        onChange={(e) => set({ daily_rate: e.target.value })}
        required
      />
      <Input
        label={`Weekend daily rate (${currency}, optional)`}
        type="number"
        min={1}
        value={car.weekend_rate ?? ""}
        onChange={(e) => set({ weekend_rate: e.target.value || null })}
        helperText="Applies to Saturdays and Sundays."
      />
      <Input
        label="Minimum days"
        type="number"
        min={1}
        max={30}
        value={car.min_days ?? 1}
        onChange={(e) => set({ min_days: Number(e.target.value) })}
      />
      <Input
        label={`Security deposit hold (${currency})`}
        type="number"
        min={0}
        value={car.security_deposit ?? "0"}
        onChange={(e) => set({ security_deposit: e.target.value })}
        helperText="Held on the renter's card before pickup, released after a clean return."
      />
      <Select
        label="Cancellation policy"
        value={car.cancellation_policy}
        onChange={(e) =>
          set({ cancellation_policy: e.target.value as OwnerVehicle["cancellation_policy"] })
        }
      >
        <option value="flexible">Flexible (24h before pickup)</option>
        <option value="strict">Strict (7 days before pickup)</option>
      </Select>
      <Select
        label="How renters book"
        value={car.instant_book ? "instant" : "request"}
        onChange={(e) => set({ instant_book: e.target.value === "instant" })}
      >
        <option value="request">I approve each request (24h to answer)</option>
        <option value="instant">Instant book</option>
      </Select>
      <Select
        label="Who drives"
        value={car.drive_mode}
        onChange={(e) => set({ drive_mode: e.target.value as OwnerVehicle["drive_mode"] })}
      >
        <option value="chauffeur_only">I drive (with driver)</option>
        <option value="self_drive">The renter drives</option>
      </Select>
      {car.drive_mode === "self_drive" ? (
        <Input
          label="Minimum renter age"
          type="number"
          min={18}
          max={99}
          value={car.min_renter_age ?? 25}
          onChange={(e) => set({ min_renter_age: Number(e.target.value) })}
          helperText="Renters need an approved driver's license valid through the return date."
        />
      ) : null}
      <Input
        label={`Daily distance included (${car.country === "CA" ? "km" : "miles"}, optional)`}
        type="number"
        min={0}
        value={car.daily_distance_limit ?? ""}
        onChange={(e) =>
          set({ daily_distance_limit: e.target.value ? Number(e.target.value) : null })
        }
      />
      <p className="text-textMuted col-span-full text-sm">
        VRC Rides keeps a 15% commission from each rental; you receive the rest 24 hours after the
        trip.
      </p>
    </div>
  );
}

export function carPayload(car: CarDraft): CarDraft {
  const {
    area: _ar,
    public_address: _pa,
    distance_text: _dt,
    distance_km: _dk,
    pickup_hours: _ph,
    checklist: _c,
    is_listed: _l,
    images: _i,
    owner: _o,
    addons: _a,
    ...rest
  } = car as OwnerVehicle & CarDraft;
  void [_ar, _pa, _dt, _dk, _ph];
  void _c;
  void _l;
  void _i;
  void _o;
  void _a;
  return { ...rest, weekend_rate: rest.weekend_rate || null };
}
