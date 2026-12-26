"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import {
  ModeSwitch,
  StripField,
  stripButton,
  stripGrid,
  stripInput,
} from "@/components/features/SearchStrip";
import { buttonClass } from "@/components/ui/Button";
import { controlClass } from "@/components/ui/control";
import { DateRangePicker } from "@/components/ui/DateRangePicker";
import { cn } from "@/lib/utils";

type Params = Record<string, string | undefined>;

const field = controlClass;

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
  heading,
  sort,
}: {
  mode: "rent" | "buy";
  params: Params;
  /** The results heading, shown at the left of the filter row. */
  heading: React.ReactNode;
  /** The sort control, shown at the end of the filter row. */
  sort?: React.ReactNode;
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

  function withParam(key: string, value: string): string {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) sp.set(k, v);
    sp.set(key, value);
    return `${action}?${sp.toString()}`;
  }

  function without(key: string): string {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v && k !== key) sp.set(k, v);
    const qs = sp.toString();
    return qs ? `${action}?${qs}` : action;
  }

  const [focusId, setFocusId] = useState<string | null>(null);
  function openAt(id: string | null): void {
    setFocusId(id);
    setOpen(true);
  }
  useEffect(() => {
    if (open && focusId) document.getElementById(focusId)?.focus();
  }, [open, focusId]);

  const valueOf = (k: string): string | null =>
    params[k] ? (VALUE_LABEL[params[k]!] ?? params[k]!) : null;
  const price =
    params.price_min || params.price_max
      ? [params.price_min, params.price_max].map((v) => v || "any").join(" to ")
      : null;
  const quick: { key: string; label: string; value: string | null; focus: string }[] = [
    { key: "era", label: "Era", value: valueOf("era"), focus: "filter-era" },
    { key: "make", label: "Make", value: valueOf("make"), focus: "filter-make" },
    { key: "price", label: "Price", value: price, focus: "filter-price-min" },
  ];
  const others = active.filter(
    (k) => !["era", "make", "price_min", "price_max", "instant_book"].includes(k),
  );
  const filterLink = "border-b-[1.5px] py-[0.3em] font-medium transition-colors hover:border-text";

  return (
    <form ref={form} action={action} method="get" aria-label="Search and filters">
      {params.sort ? <input type="hidden" name="sort" value={params.sort} /> : null}
      {mode === "rent" && coords ? (
        <>
          <input type="hidden" name="lat" value={coords.lat} />
          <input type="hidden" name="lng" value={coords.lng} />
        </>
      ) : null}

      <div
        className={cn(
          "border-border px-gutter border-b pt-[calc(3.4*var(--u))] pb-[calc(1.4*var(--u))] min-[56rem]:py-0 min-[56rem]:pl-[var(--badge-side)]",
          stripGrid(mode),
        )}
      >
        <ModeSwitch mode={mode} />
        <StripField htmlFor="search-where" label={mode === "rent" ? "Where" : "Search"}>
          <input
            id="search-where"
            ref={whereInput}
            name={whereKey}
            onInput={() => setCoords(null)}
            defaultValue={params[whereKey]}
            placeholder={
              mode === "rent" ? "City, such as Austin or Toronto" : "Make, model or city"
            }
            className={stripInput}
            autoComplete="off"
          />
        </StripField>
        {mode === "rent" ? (
          <StripField>
            <DateRangePicker
              id="search-dates"
              variant="split"
              fieldClassName="flex h-full min-w-0 items-center px-2 text-left outline-none"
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
          </StripField>
        ) : null}
        <button type="submit" className={stripButton}>
          Search cars
        </button>
      </div>

      <div className="px-gutter pt-[max(2.2rem,3.1vw)]">
        <div className="mb-[max(1.1rem,1.6vw)] flex flex-wrap items-end justify-between gap-4">
          <div>{heading}</div>
          <div className="flex flex-wrap items-center gap-x-[1.6em] gap-y-3">
            {quick.map((q) => (
              <button
                key={q.key}
                type="button"
                onClick={() => openAt(q.focus)}
                aria-haspopup="dialog"
                className={cn(filterLink, q.value ? "border-primary" : "border-border")}
              >
                {q.value ? `${q.label}: ${q.value}` : q.label}
              </button>
            ))}
            {mode === "rent" ? (
              <Link
                href={
                  params.instant_book ? without("instant_book") : withParam("instant_book", "1")
                }
                aria-pressed={Boolean(params.instant_book)}
                className={cn(filterLink, params.instant_book ? "border-primary" : "border-border")}
              >
                Instant book
              </Link>
            ) : null}
            <button
              type="button"
              onClick={() => openAt(null)}
              aria-haspopup="dialog"
              aria-expanded={open}
              className={cn(filterLink, others.length ? "border-primary" : "border-border")}
            >
              {others.length ? `More filters (${others.length})` : "More filters"}
            </button>
            {sort}
            {active.length ? (
              <Link href={action} className="link">
                Clear all
              </Link>
            ) : null}
          </div>
        </div>
      </div>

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
            "bg-bg absolute flex flex-col transition-transform duration-300 ease-out outline-none",
            "inset-x-0 bottom-0 max-h-[88dvh] sm:inset-y-0 sm:right-0 sm:left-auto sm:max-h-none sm:w-[min(100%,calc(28*var(--u)))]",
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
                      ? "Searching near you. Update"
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
              <select id="filter-era" className={field} name="era" defaultValue={params.era ?? ""}>
                <option value="">Any era</option>
                <option value="vintage">Vintage (before 1946)</option>
                <option value="classic">Classic (1946–1979)</option>
                <option value="retro">Retro (1980–2000)</option>
              </select>
            </F>
            <F label="Make">
              <input
                id="filter-make"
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
                  id="filter-price-min"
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
                <label className="border-border bg-surface flex min-h-12 items-center justify-between gap-3 border px-3.5 py-3 text-base">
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
