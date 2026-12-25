"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

type Params = Record<string, string | undefined>;

const field =
  "border-border bg-surface text-text w-full rounded-lg border px-3 py-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary/40";
const barLabel = "text-textMuted block text-[0.66rem] font-bold tracking-[0.18em] uppercase";
const barControl = "mt-0.5 w-full bg-transparent text-[0.95rem] outline-none";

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
    <label className="block space-y-1.5 text-sm">
      <span className="font-semibold">{label}</span>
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
  // Dates sit in the bar on wider screens and in the drawer on phones; only the visible pair submits.
  const [small, setSmall] = useState(false);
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
    const mq = window.matchMedia("(max-width: 767px)");
    const sync = (): void => setSmall(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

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
      <div className="bg-surface border-border shadow-card flex items-stretch overflow-hidden rounded-2xl border">
        <div className="min-w-0 flex-1 px-4 py-2.5 sm:px-5">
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
          <>
            <div className="border-border hidden border-l px-5 py-2.5 md:block">
              <label htmlFor="search-from" className={barLabel}>
                From
              </label>
              <input
                id="search-from"
                type="date"
                name="start_date"
                defaultValue={params.start_date}
                disabled={small}
                className={barControl}
              />
            </div>
            <div className="border-border hidden border-l px-5 py-2.5 md:block">
              <label htmlFor="search-until" className={barLabel}>
                Until
              </label>
              <input
                id="search-until"
                type="date"
                name="end_date"
                defaultValue={params.end_date}
                disabled={small}
                className={barControl}
              />
            </div>
          </>
        ) : null}
        <div className="border-border flex items-center gap-2 border-l p-2">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={open}
            aria-label={active.length ? `Filters (${active.length} on)` : "Filters"}
            className="hover:bg-muted flex h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold sm:px-4"
          >
            <svg
              viewBox="0 0 20 20"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              aria-hidden
            >
              <path strokeWidth="1.7" strokeLinecap="round" d="M3 6h14M6 10h8M8.5 14h3" />
            </svg>
            <span className="hidden sm:inline">Filters</span>
            {active.length ? (
              <span className="bg-primary flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[0.7rem] text-white">
                {active.length}
              </span>
            ) : null}
          </button>
          <button
            type="submit"
            className="bg-primary hover:bg-primaryHover h-11 rounded-xl px-4 text-sm font-semibold text-white sm:px-6"
          >
            Search
          </button>
        </div>
      </div>

      {active.length ? (
        <ul className="mt-3 flex flex-wrap gap-2" aria-label="Active filters">
          {active.map((k) => (
            <li key={k}>
              <Link
                href={without(k)}
                className="border-border bg-surface hover:border-text/40 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium"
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
            <Link href={action} className="text-textMuted px-2 py-1 text-xs underline">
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
            "inset-x-0 bottom-0 max-h-[88vh] rounded-t-3xl sm:inset-y-0 sm:right-0 sm:left-auto sm:max-h-none sm:w-[420px] sm:rounded-none",
            open
              ? "translate-y-0 sm:translate-x-0"
              : "translate-y-full sm:translate-x-full sm:translate-y-0",
          )}
        >
          <div className="border-border flex items-center justify-between border-b px-6 py-4">
            <p className="font-display text-2xl">Filters</p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="hover:bg-muted rounded-lg px-3 py-2 text-sm font-semibold"
            >
              Close
            </button>
          </div>
          <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
            {mode === "rent" ? (
              <div className="grid grid-cols-2 gap-3 md:hidden">
                <F label="From">
                  <input
                    className={field}
                    type="date"
                    name="start_date"
                    defaultValue={params.start_date}
                    disabled={!small}
                  />
                </F>
                <F label="Until">
                  <input
                    className={field}
                    type="date"
                    name="end_date"
                    defaultValue={params.end_date}
                    disabled={!small}
                  />
                </F>
              </div>
            ) : null}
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
                  className="text-primary mt-2 inline-flex items-center gap-1.5 text-sm font-semibold underline-offset-4 hover:underline disabled:opacity-60"
                >
                  {locating
                    ? "Finding you…"
                    : coords
                      ? "Searching near you · update"
                      : "Use my location"}
                </button>
                {locError ? (
                  <span role="alert" className="text-danger mt-1 block text-xs">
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
                <label className="border-border bg-surface flex items-center justify-between gap-3 rounded-lg border px-3 py-3 text-sm">
                  <span>
                    <span className="block font-semibold">Instant book only</span>
                    <span className="text-textMuted">Book without waiting for the owner</span>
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
          <div className="border-border flex gap-3 border-t px-6 py-4">
            <Link
              href={action}
              className="border-text/25 flex-1 rounded-lg border py-3 text-center text-sm font-semibold"
            >
              Clear all
            </Link>
            <button
              type="submit"
              className="bg-primary hover:bg-primaryHover flex-[2] rounded-lg py-3 text-sm font-semibold text-white"
            >
              Show cars
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
