import Link from "next/link";

import { NearFilter } from "@/components/features/NearFilter";

const field =
  "border-border bg-surface w-full rounded-md border px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary/50";

type Params = Record<string, string | undefined>;

function F({ label, children }: { label: string; children: React.ReactNode }): JSX.Element {
  return (
    <label className="block space-y-1 text-sm">
      <span className="font-medium">{label}</span>
      {children}
    </label>
  );
}

/** Plain GET form: works without JavaScript and keeps filters in the URL. */
export function SearchFilters({
  mode,
  params,
}: {
  mode: "rent" | "buy";
  params: Params;
}): JSX.Element {
  const action = mode === "rent" ? "/vehicles" : "/buy";
  return (
    <form
      action={action}
      method="get"
      className="border-border bg-surface space-y-4 rounded-xl border p-4"
      aria-label="Filters"
    >
      <F label={mode === "rent" ? "City" : "Search"}>
        <input
          className={field}
          name={mode === "rent" ? "city" : "q"}
          defaultValue={params[mode === "rent" ? "city" : "q"]}
        />
      </F>
      {mode === "rent" ? (
        <NearFilter
          near={params.near}
          lat={params.lat}
          lng={params.lng}
          radius={params.radius_km}
        />
      ) : null}
      <F label="Country">
        <select className={field} name="country" defaultValue={params.country ?? ""}>
          <option value="">US &amp; Canada</option>
          <option value="US">United States</option>
          <option value="CA">Canada</option>
        </select>
      </F>
      <F label="State / province (code)">
        <input
          className={field}
          name="state"
          maxLength={2}
          placeholder="ID, ON…"
          defaultValue={params.state}
        />
      </F>
      {mode === "rent" ? (
        <div className="grid grid-cols-2 gap-2">
          <F label="Pickup">
            <input
              className={field}
              type="date"
              name="start_date"
              defaultValue={params.start_date}
            />
          </F>
          <F label="Return">
            <input className={field} type="date" name="end_date" defaultValue={params.end_date} />
          </F>
        </div>
      ) : null}
      <F label="Era">
        <select className={field} name="era" defaultValue={params.era ?? ""}>
          <option value="">Any</option>
          <option value="vintage">Vintage (before 1946)</option>
          <option value="classic">Classic (1946–1979)</option>
          <option value="retro">Retro (1980–2000)</option>
        </select>
      </F>
      <F label="Make">
        <input
          className={field}
          name="make"
          placeholder="Ford, Chevrolet…"
          defaultValue={params.make}
        />
      </F>
      <div className="grid grid-cols-2 gap-2">
        <F label="Year from">
          <input
            className={field}
            type="number"
            name="year_min"
            min={1885}
            defaultValue={params.year_min}
          />
        </F>
        <F label="Year to">
          <input
            className={field}
            type="number"
            name="year_max"
            min={1885}
            defaultValue={params.year_max}
          />
        </F>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <F label={mode === "rent" ? "Min / day" : "Min price"}>
          <input
            className={field}
            type="number"
            name="price_min"
            min={0}
            defaultValue={params.price_min}
          />
        </F>
        <F label={mode === "rent" ? "Max / day" : "Max price"}>
          <input
            className={field}
            type="number"
            name="price_max"
            min={0}
            defaultValue={params.price_max}
          />
        </F>
      </div>
      <F label="Transmission">
        <select className={field} name="transmission" defaultValue={params.transmission ?? ""}>
          <option value="">Any</option>
          <option value="manual">Manual</option>
          <option value="automatic">Automatic</option>
        </select>
      </F>
      {mode === "rent" ? (
        <>
          <F label="Driving">
            <select className={field} name="drive_mode" defaultValue={params.drive_mode ?? ""}>
              <option value="">Any</option>
              <option value="self_drive">Drive it yourself</option>
              <option value="chauffeur_only">With the owner as driver</option>
            </select>
          </F>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="instant_book"
              value="1"
              defaultChecked={params.instant_book === "1"}
            />
            Instant book only
          </label>
        </>
      ) : null}
      <F label="Sort">
        <select className={field} name="sort" defaultValue={params.sort ?? ""}>
          <option value="">Newest</option>
          <option value="price">Price: low to high</option>
          <option value="-price">Price: high to low</option>
          <option value="year">Year: oldest first</option>
          <option value="-year">Year: newest first</option>
        </select>
      </F>
      <div className="flex gap-2">
        <button
          type="submit"
          className="bg-primary flex-1 rounded-md px-4 py-2 text-sm font-medium text-white"
        >
          Apply
        </button>
        <Link href={action} className="border-border rounded-md border px-4 py-2 text-sm">
          Clear
        </Link>
      </div>
    </form>
  );
}
