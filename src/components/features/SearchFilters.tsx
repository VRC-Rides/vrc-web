"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { buttonClass } from "@/components/ui/Button";
import { controlClass } from "@/components/ui/control";
import { DateRangePicker } from "@/components/ui/DateRangePicker";
import { cn } from "@/lib/utils";

type Params = Record<string, string | undefined>;

const field = controlClass;
const barLabel = "text-textMuted block text-sm font-semibold";
const barControl = "w-full bg-transparent text-base outline-none placeholder:text-textMuted";

/** Every filter that lives in the drawer (used for the "Filters (n)" count and the chips). */
const DRAWER_KEYS: Record<string, string> = {
  country: "Country",
  era: "Era",
  make: "Make",
  year_min: "From year",
  year_max: "To year",
  price_min: "Min price",
  price_max: "Max price",
  transmission: "Transmission",
  drive_mode: "Driving",
  instant_book: "Instant book",
  radius_km: "Distance",
};

const VALUE_LABEL: Record<string, string> = {
  US: "United States",
  CA: "Canada",
  vintage: "Vintage",
  classic: "Classic",
  retro: "Retro",
  manual: "Manual",
  automatic: "Automatic",
  self_drive: "Drive yourself",
  chauffeur_only: "With driver",
  "1": "Yes",
};

function F({ label, children }: { label: string; children: React.ReactNode }): JSX.Element {
  return (
    <label className="block space-y-1.5">
      <span className="text-text text-sm font-semibold">{label}</span>
      {children}
    </label>
  );
}

/**
 * Search bar (where + dates) with the rest of the filters in a drawer. A plain GET form:
 * filters live in the URL and the page works without JavaScript (the drawer then shows inline).
 */
export function SearchFilters({
  mode,
  params,
}: {
  mode: "rent" | "buy";
  params: Params;
}): JSX.Element {
  const action = mode === "rent" ? "/vehicles" : "/buy";
  const whereKey = mode === "rent" ? "where" : "q";
  const [open, setOpen] = useState(false);
  const [start, setStart] = useState(params.start_date ?? "");
  const [end, setEnd] = useState(params.end_date ?? "");
  const panel = useRef<HTMLDivElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const whereInput = useRef<HTMLInputElement>(null);
  // "Use my location": search around the visitor's position instead of a typed place.
  const [coords, setCoords] = useState<{ lat: string; lng: string } | null>(
    params.lat && params.lng ? { lat: params.lat, lng: params.lng } : null,
  );
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState("");

  function useMyLocation(): void {
    setLocError("");
    if (!("geolocation" in navigator)) {
      setLocError("Your browser can't share its location. Type a city instead.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        if (whereInput.current) whereInput.current.value = "";
        setCoords({ lat: pos.coords.latitude.toFixed(4), lng: pos.coords.longitude.toFixed(4) });
        setTimeout(() => form.current?.requestSubmit(), 0);
      },
      () => {
        setLocating(false);
        setLocError("We couldn't get your location. Type a city instead.");
      },
      { timeout: 10000 },
    );
  }
  const active = Object.keys(DRAWER_KEYS).filter((k) => params[k]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.current?.focus();
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function without(key: string): string {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v && k !== key) sp.set(k, v);
    const qs = sp.toString();
    return qs ? `${action}?${qs}` : action;
  }

  return (
    <form ref={form} action={action} method="get" aria-label="Search and filters">
      {params.sort ? <input type="hidden" name="sort" value={params.sort} /> : null}
      {mode === "rent" && coords ? (
        <>
          <input type="hidden" name="lat" value={coords.lat} />
          <input type="hidden" name="lng" value={coords.lng} />
        </>
      ) : null}
      <div className="cq">
        <div
          className={cn(
            "bg-surface border-border shadow-card grid gap-1 rounded-2xl border p-1.5 @3xl:items-stretch @3xl:gap-0",
            // Buying has no dates column, so the search field takes the whole row.
            mode === "rent"
              ? "@3xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto]"
              : "@3xl:grid-cols-[minmax(0,1fr)_auto]",
          )}
        >
          <div className="hover:bg-muted/70 focus-within:bg-muted/70 min-w-0 rounded-xl px-3.5 py-2">
            <label htmlFor="search-where" className={barLabel}>
              {mode === "rent" ? "Where" : "Search"}
            </label>
            <input
              id="search-where"
              ref={whereInput}
              name={whereKey}
              onInput={() => setCoords(null)}
              defaultValue={params[whereKey]}
              placeholder={mode === "rent" ? "City or town" : "Make, model or city"}
              className={barControl}
              autoComplete="off"
            />
          </div>
          {mode === "rent" ? (
            <div className="hover:bg-muted/70 focus-within:bg-muted/70 @3xl:border-border flex min-w-0 items-center rounded-xl px-3.5 py-2 @3xl:rounded-none @3xl:border-l">
              <DateRangePicker
                id="search-dates"
                variant="bare"
                label="Dates"
                start={start}
                end={end}
                onChange={(s2, e2) => {
                  setStart(s2);
                  setEnd(e2);
                }}
                className="w-full"
              />
              <input type="hidden" name="start_date" value={start} disabled={!start} />
              <input type="hidden" name="end_date" value={end} disabled={!end} />
            </div>
          ) : null}
          <div className="@3xl:border-border flex items-center gap-2 p-1 @3xl:border-l @3xl:pl-3">
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={open}
              aria-label={active.length ? `Filters (${active.length} on)` : "Filters"}
              className={buttonClass("secondary", "md", "flex-1 @3xl:flex-none")}
            >
              <svg
                viewBox="0 0 20 20"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                aria-hidden
              >
                <path strokeWidth="1.7" strokeLinecap="round" d="M3 6h14M6 10h8M8.5 14h3" />
              </svg>
              Filters
              {active.length ? (
                <span className="bg-primary flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-sm text-white">
                  {active.length}
                </span>
              ) : null}
            </button>
            <button type="submit" className={buttonClass("primary", "md", "flex-1 @3xl:flex-none")}>
              Search
            </button>
          </div>
        </div>
      </div>

      {active.length ? (
        <ul className="mt-3 flex flex-wrap gap-2" aria-label="Active filters">
          {active.map((k) => (
            <li key={k}>
              <Link
                href={without(k)}
                className="border-border bg-surface hover:border-text/40 inline-flex min-h-8 items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-medium"
                aria-label={`Remove filter ${DRAWER_KEYS[k]}`}
              >
                {DRAWER_KEYS[k]}:{" "}
                {k === "radius_km" ? `${params[k]} km` : (VALUE_LABEL[params[k]!] ?? params[k])}
                <span aria-hidden className="text-textMuted">
                  ×
                </span>
              </Link>
            </li>
          ))}
          <li>
            <Link href={action} className="link px-2 py-1 text-sm underline">
              Clear all
            </Link>
          </li>
        </ul>
      ) : null}

      {/* Drawer: a sheet from the bottom on phones, a panel from the right on larger screens. */}
      <div
        className={cn(
          "fixed inset-0 z-50 overflow-hidden transition-[visibility] duration-300",
          open ? "visible" : "pointer-events-none invisible",
        )}
        aria-hidden={!open}
      >
        <div
          className={cn(
            "bg-ink/50 absolute inset-0 transition-opacity duration-200",
            open ? "opacity-100" : "opacity-0",
          )}
          onClick={() => setOpen(false)}
        />
        <div
          ref={panel}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-label="Filters"
          className={cn(
            "bg-bg absolute flex flex-col shadow-2xl transition-transform duration-300 ease-out outline-none",
            "inset-x-0 bottom-0 max-h-[88dvh] rounded-t-2xl sm:inset-y-0 sm:right-0 sm:left-auto sm:max-h-none sm:w-[min(100%,28rem)] sm:rounded-none",
            open
              ? "translate-y-0 sm:translate-x-0"
              : "translate-y-full sm:translate-x-full sm:translate-y-0",
          )}
        >
          <div className="border-border px-fl-m py-fl-s flex items-center justify-between border-b">
            <p className="t-h3">Filters</p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className={buttonClass("ghost", "sm")}
            >
              Close
            </button>
          </div>
          <div className="space-y-fl-m px-fl-m py-fl-m flex-1 overflow-y-auto">
            {mode === "rent" ? (
              <div>
                <F label="Distance">
                  <select className={field} name="radius_km" defaultValue={params.radius_km ?? ""}>
                    <option value="">Within 160 km (100 mi)</option>
                    {[25, 50, 100, 250, 500].map((r) => (
                      <option key={r} value={r}>
                        Within {r} km
                      </option>
                    ))}
                  </select>
                </F>
                <button
                  type="button"
                  onClick={useMyLocation}
                  disabled={locating}
                  className="link mt-2 inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold disabled:opacity-60"
                >
                  {locating
                    ? "Finding you…"
                    : coords
                      ? "Searching near you · update"
                      : "Use my location"}
                </button>
                {locError ? (
                  <span role="alert" className="text-danger mt-1 block text-sm">
                    {locError}
                  </span>
                ) : null}
              </div>
            ) : null}
            <F label="Country">
              <select className={field} name="country" defaultValue={params.country ?? ""}>
                <option value="">United States &amp; Canada</option>
                <option value="US">United States</option>
                <option value="CA">Canada</option>
              </select>
            </F>
            <F label="Era">
              <select className={field} name="era" defaultValue={params.era ?? ""}>
                <option value="">Any era</option>
                <option value="vintage">Vintage (before 1946)</option>
                <option value="classic">Classic (1946–1979)</option>
                <option value="retro">Retro (1980–2000)</option>
              </select>
            </F>
            <F label="Make">
              <input
                className={field}
                name="make"
                placeholder="Ford, Porsche…"
                defaultValue={params.make}
              />
            </F>
            <div className="grid grid-cols-2 gap-3">
              <F label="From year">
                <input
                  className={field}
                  type="number"
                  name="year_min"
                  min={1885}
                  placeholder="1950"
                  defaultValue={params.year_min}
                />
              </F>
              <F label="To year">
                <input
                  className={field}
                  type="number"
                  name="year_max"
                  min={1885}
                  placeholder="1989"
                  defaultValue={params.year_max}
                />
              </F>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <F label={mode === "rent" ? "Min per day" : "Min price"}>
                <input
                  className={field}
                  type="number"
                  name="price_min"
                  min={0}
                  defaultValue={params.price_min}
                />
              </F>
              <F label={mode === "rent" ? "Max per day" : "Max price"}>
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
              <select
                className={field}
                name="transmission"
                defaultValue={params.transmission ?? ""}
              >
                <option value="">Any</option>
                <option value="manual">Manual</option>
                <option value="automatic">Automatic</option>
              </select>
            </F>
            {mode === "rent" ? (
              <>
                <F label="Who drives">
                  <select
                    className={field}
                    name="drive_mode"
                    defaultValue={params.drive_mode ?? ""}
                  >
                    <option value="">Either</option>
                    <option value="self_drive">I drive</option>
                    <option value="chauffeur_only">The owner drives</option>
                  </select>
                </F>
                <label className="border-border bg-surface flex min-h-12 items-center justify-between gap-3 rounded-md border px-3.5 py-3 text-base">
                  <span>
                    <span className="block font-semibold">Instant book only</span>
                    <span className="text-textMuted text-sm">
                      Book without waiting for the owner
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    name="instant_book"
                    value="1"
                    defaultChecked={params.instant_book === "1"}
                    className="accent-primary h-5 w-5"
                  />
                </label>
              </>
            ) : null}
          </div>
          <div className="border-border px-fl-m py-fl-s flex gap-3 border-t">
            <Link href={action} className={buttonClass("secondary", "md", "flex-1")}>
              Clear all
            </Link>
            <button type="submit" className={buttonClass("primary", "md", "flex-[2]")}>
              Show cars
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
