"use client";

import { Select, TextArea } from "@/components/common/Fields";
import { Input } from "@/components/ui/Input";
import type { OwnerSaleListing } from "@/lib/vrc";

export type ListingDraft = Partial<OwnerSaleListing>;

/** "14900.00" shows as 14900; a real cents amount stays as it is. */
function plainAmount(v: string | number | null | undefined): string | number {
  if (v === null || v === undefined) return "";
  return typeof v === "string" ? v.replace(/^(\d+)\.0+$/, "$1") : v;
}

export function ListingForm({
  draft,
  set,
}: {
  draft: ListingDraft;
  set: (p: ListingDraft) => void;
}): JSX.Element {
  const currency = draft.country === "CA" ? "CA$" : "US$";
  // Older listings hold "Automatic" with a capital; the choices are lower case.
  const transmission = (draft.transmission ?? "").trim().toLowerCase();
  const knownTransmission = ["", "manual", "automatic"].includes(transmission);
  return (
    <div className="gap-fl-s grid grid-cols-[repeat(auto-fit,minmax(min(100%,calc(13*var(--u))),1fr))]">
      <Input
        label="Year"
        type="number"
        value={draft.year ?? ""}
        onChange={(e) => set({ year: Number(e.target.value) })}
        required
      />
      <Input
        label="Make"
        value={draft.make ?? ""}
        onChange={(e) => set({ make: e.target.value })}
        required
      />
      <Input
        label="Model"
        value={draft.model ?? ""}
        onChange={(e) => set({ model: e.target.value })}
        required
      />
      <Input
        label={`Asking price (${currency})`}
        type="number"
        min={1}
        value={plainAmount(draft.asking_price)}
        onChange={(e) => set({ asking_price: e.target.value })}
        required
      />
      <Select
        label="Price type"
        value={draft.negotiable === undefined ? "" : draft.negotiable ? "neg" : "fixed"}
        onChange={(e) => set({ negotiable: e.target.value === "neg" })}
        required
      >
        <option value="" disabled>
          Choose
        </option>
        <option value="neg">Open to offers</option>
        <option value="fixed">Fixed price</option>
      </Select>
      <Select
        label="Title status"
        value={draft.title_status ?? ""}
        onChange={(e) => set({ title_status: e.target.value })}
        required
      >
        <option value="" disabled>
          Choose
        </option>
        <option value="clean">Clean</option>
        <option value="rebuilt">Rebuilt / restored</option>
        <option value="salvage">Salvage</option>
        <option value="bonded">Bonded</option>
        <option value="none">No title (bill of sale)</option>
        <option value="other">Other</option>
      </Select>
      <Select
        label="Country"
        value={draft.country ?? "US"}
        onChange={(e) => set({ country: e.target.value as "US" | "CA" })}
      >
        <option value="US">United States</option>
        <option value="CA">Canada</option>
      </Select>
      <Input
        label="State / province"
        placeholder="ID, ON…"
        value={draft.state ?? ""}
        onChange={(e) => set({ state: e.target.value })}
      />
      <Input
        label="City"
        value={draft.city ?? ""}
        onChange={(e) => set({ city: e.target.value })}
      />
      <Input
        label={`Mileage (${draft.country === "CA" ? "km" : "miles"})`}
        type="number"
        min={0}
        value={draft.mileage ?? ""}
        onChange={(e) => set({ mileage: e.target.value ? Number(e.target.value) : null })}
      />
      <Select
        label="Transmission"
        value={transmission}
        onChange={(e) => set({ transmission: e.target.value })}
      >
        <option value="">Choose</option>
        {knownTransmission ? null : <option value={transmission}>{draft.transmission}</option>}
        <option value="manual">Manual</option>
        <option value="automatic">Automatic</option>
      </Select>
      <Input
        label="VIN"
        value={draft.vin ?? ""}
        onChange={(e) => set({ vin: e.target.value })}
        helperText="Only the last 4 characters are shown publicly."
      />
      <div className="sm:col-span-3">
        <TextArea
          label="Description"
          value={draft.description ?? ""}
          onChange={(e) => set({ description: e.target.value })}
        />
      </div>
      <div className="sm:col-span-3">
        <TextArea
          label="Condition report"
          placeholder="Body, paint, interior, engine, known issues…"
          value={draft.condition_report ?? ""}
          onChange={(e) => set({ condition_report: e.target.value })}
        />
      </div>
      <div className="sm:col-span-3">
        <TextArea
          label="Service history"
          value={draft.service_history ?? ""}
          onChange={(e) => set({ service_history: e.target.value })}
        />
      </div>
    </div>
  );
}

export function listingPayload(d: ListingDraft): ListingDraft {
  const keys = [
    "vehicle",
    "year",
    "make",
    "model",
    "trim",
    "asking_price",
    "negotiable",
    "title_status",
    "country",
    "state",
    "city",
    "mileage",
    "transmission",
    "vin",
    "description",
    "condition_report",
    "service_history",
  ] as const;
  const out: Record<string, unknown> = {};
  keys.forEach((k) => {
    if (d[k] !== undefined) out[k] = d[k];
  });
  return out as ListingDraft;
}
