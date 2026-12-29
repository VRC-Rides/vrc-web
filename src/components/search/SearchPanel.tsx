"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";

import { Combo, fieldBox, fieldInput, fieldLabel } from "@/components/search/Combo";
import { DateRangePicker, formatRange } from "@/components/ui/DateRangePicker";
import { DEFAULT_HOURS, hourSlots, isTime, notPast, nowIn, timeLabel } from "@/lib/times";
import { apiGet } from "@/lib/api";
import { locate, savePlace } from "@/lib/place";
import {
  cityLabel,
  hrefWith,
  type CityCount,
  type MakeCount,
  type Mode,
  type Params,
} from "@/lib/search";
import { cn } from "@/lib/utils";

interface PlaceSuggestion {
  label: string;
  near: string;
  count: number;
}

export type ModeOptions = Record<Mode, { cities: CityCount[]; makes: MakeCount[] }>;

/** Filters that live under the results, kept when the search box is used again in the same mode. */
const KEPT = [
  "year_min",
  "year_max",
  "price_min",
  "transmission",
  "era",
  "instant_book",
  "sort",
  "radius_km",
  "lat",
  "lng",
  "from_near",
];

const tabClass =
  "relative -mb-px rounded-t-md border border-b-0 px-[1.3em] py-[0.5em] font-semibold transition-colors";

function Tabs({ mode, onChange }: { mode: Mode; onChange: (m: Mode) => void }): JSX.Element {
  return (
    <div role="tablist" aria-label="Rent or buy" className="flex gap-[0.3em]">
      {(["rent", "buy"] as const).map((m) => (
        <button
          key={m}
          type="button"
          role="tab"
          id={`search-tab-${m}`}
          aria-selected={mode === m}
          aria-controls="search-panel"
          onClick={() => onChange(m)}
          className={cn(
            tabClass,
            mode === m
              ? "border-border text-text z-10 bg-white"
              : "bg-muted text-textMuted hover:text-text border-transparent",
          )}
        >
          {m === "rent" ? "Rent" : "Buy"}
        </button>
      ))}
    </div>
  );
}

/**
 * The search box on the home page and above the results: a white panel with Rent and Buy tabs
 * attached, and bordered fields of equal height. Rent: Where, Pickup date, Return date, Make.
 * Buy: Make or model, Where, Maximum price. On a phone the fields stack, dates side by side.
 */
export function SearchPanel({
  initialMode,
  options,
  params = {},
  makeLabel,
  className,
  onDone,
}: {
  initialMode: Mode;
  options: ModeOptions;
  params?: Params;
  /** The proper name of the make in the URL ("Chevrolet" for "chevy"). */
  makeLabel?: string | null;
  className?: string;
  /** Called after searching (closes the phone sheet). */
  onDone?: () => void;
}): JSX.Element {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(initialMode);
  const [where, setWhere] = useState(params.where ?? params.from_near ?? "");
  // "Use my location" is one choice inside the Where field: the field then says so, and the results get distances.
  const [here, setHere] = useState(Boolean(params.lat && params.lng && !params.where));
  const [locating, setLocating] = useState(false);
  const [locateNote, setLocateNote] = useState<string | null>(null);
  const [start, setStart] = useState(params.start_date ?? "");
  const [end, setEnd] = useState(params.end_date ?? "");
  const slots = hourSlots(DEFAULT_HOURS);
  const [startTime, setStartTime] = useState(
    isTime(params.start_time) ? params.start_time : "10:00",
  );
  const [endTime, setEndTime] = useState(isTime(params.end_time) ? params.end_time : "10:00");
  // Today's list drops the times that have passed. Read in the browser only, so the page and its server copy agree.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const pickupSlots = mounted ? notPast(slots, start, nowIn()) : slots;
  useEffect(() => {
    if (mounted && start && pickupSlots.length && !pickupSlots.includes(startTime)) {
      setStartTime(pickupSlots[0]);
    }
  }, [mounted, start, startTime, pickupSlots]);
  const [make, setMake] = useState(makeLabel || params.make || "");
  const [q, setQ] = useState(params.q ?? "");
  const [maxPrice, setMaxPrice] = useState(params.price_max ?? "");
  const { cities, makes } = options[mode];

  const suggestPlaces = useCallback(
    async (typed: string) => {
      const { data } = await apiGet<PlaceSuggestion[]>(
        `/api/places/?q=${encodeURIComponent(typed)}&mode=${mode}`,
      );
      return data.map((s) => ({ value: s.near, label: s.label, count: s.count }));
    },
    [mode],
  );
  const cityOptions = cities.map((c) => ({ value: c.city, label: cityLabel(c), count: c.count }));
  const makeOptions = makes.map((m) => ({ value: m.make, label: m.make, count: m.count }));

  function onSubmit(e: FormEvent): void {
    e.preventDefault();
    go();
  }

  /** Search with what is in the box. `at` is a position just found for "Use my location". */
  function go(at?: { lat: number; lng: number }): void {
    const kept: Params = {};
    if (mode === initialMode) for (const k of KEPT) kept[k] = params[k];
    // One place only: a typed place replaces a position, and a position replaces a typed place.
    // A ZIP or postal code is not a town the search knows: it gives distances and the nearest first.
    const typed = where.trim();
    const zip = /^(\d{5}(-\d{4})?|[A-Za-z]\d[A-Za-z] ?\d[A-Za-z]\d)$/.test(typed);
    const useHere = Boolean(at) || (here && !typed);
    const place: Params = at
      ? { lat: at.lat.toFixed(2), lng: at.lng.toFixed(2), from_near: "", sort: "nearest" }
      : useHere
        ? { lat: kept.lat, lng: kept.lng, from_near: "" }
        : zip
          ? { lat: "", lng: "", from_near: typed, sort: "nearest" }
          : { lat: "", lng: "", from_near: "" };
    if (zip && !useHere) savePlace({ near: typed });
    const whereValue = useHere || zip ? "" : typed;
    const next: Params =
      mode === "rent"
        ? {
            ...kept,
            ...place,
            where: whereValue,
            start_date: start && end ? start : "",
            end_date: start && end ? end : "",
            start_time: start && end ? startTime : "",
            end_time: start && end ? endTime : "",
            make: make.trim(),
          }
        : {
            ...kept,
            ...place,
            q: q.trim(),
            where: whereValue,
            price_max: maxPrice.replace(/[^\d]/g, ""),
          };
    router.push(hrefWith(mode === "rent" ? "/vehicles" : "/buy", {}, next));
    onDone?.();
  }

  async function findMe(): Promise<void> {
    setLocating(true);
    setLocateNote(null);
    try {
      const p = await locate();
      savePlace(p);
      setHere(true);
      setWhere("");
      go({ lat: p.lat as number, lng: p.lng as number });
    } catch (err) {
      setLocateNote(
        (err as Error).message === "denied"
          ? "Your location is blocked in this browser. Type a city or ZIP code instead."
          : "We could not find your location. Type a city or ZIP code instead.",
      );
    } finally {
      setLocating(false);
    }
  }
  const whereBox = {
    value: here && !where ? "My location" : where,
    onChange: (v: string) => {
      setHere(false);
      setWhere(here && v.startsWith("My location") ? v.slice(11) : v);
    },
    leading: { label: "Use my location", busy: locating, onSelect: () => void findMe() },
  };
  return (
    <div className={className}>
      <Tabs mode={mode} onChange={setMode} />
      <form
        id="search-panel"
        role="tabpanel"
        aria-labelledby={`search-tab-${mode}`}
        onSubmit={onSubmit}
        className={cn(
          "border-border grid gap-[0.5em] rounded-tr-lg rounded-b-lg border bg-white p-[0.55em] shadow-[0_0.6em_1.6em_-0.8em_rgb(0_0_0/0.35)]",
          mode === "rent"
            ? "flex flex-wrap"
            : "min-[56rem]:grid-cols-[minmax(0,1.3fr)_minmax(0,1.2fr)_minmax(0,0.9fr)_auto]",
        )}
      >
        {mode === "rent" ? (
          <>
            <div className={rentCell(9)}>
              <Combo
                id="search-where"
                label="Where"
                {...whereBox}
                options={cityOptions}
                suggest={suggestPlaces}
                placeholder="City or ZIP code"
              />
            </div>
            <div className={rentCell(15)}>
              <DateRangePicker
                id="search-dates"
                variant="split"
                labels={{ start: "Pickup date", end: "Return date" }}
                placeholder="Add date"
                start={start}
                end={end}
                onChange={(s, e2) => {
                  setStart(s);
                  setEnd(e2);
                }}
                className="gap-[0.5em]"
                fieldClassName={cn(
                  fieldBox,
                  "w-full focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary outline-none",
                )}
              />
            </div>
            {/* Never narrower than two whole times ("10:00 AM"); otherwise it wraps to its own row. */}
            <div
              className={cn("grid grid-cols-2 gap-[0.5em]", rentCell(13), "min-w-[min(100%,17em)]")}
            >
              {(
                [
                  ["search-start-time", "Pickup time", startTime, setStartTime, pickupSlots],
                  ["search-end-time", "Return time", endTime, setEndTime, slots],
                ] as const
              ).map(([tid, tlabel, value, setValue, list]) => (
                <label key={tid} htmlFor={tid} className={fieldBox}>
                  <span className={fieldLabel}>{tlabel}</span>
                  <select
                    id={tid}
                    className={fieldInput}
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                  >
                    {(list.includes(value) ? list : [value, ...list]).map((t) => (
                      <option key={t} value={t}>
                        {timeLabel(t)}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
            <div className={rentCell(7)}>
              <Combo
                id="search-make"
                label="Make"
                value={make}
                onChange={setMake}
                options={makeOptions}
                placeholder="Any make"
              />
            </div>
          </>
        ) : (
          <>
            <Combo
              id="search-q"
              label="Make or model"
              value={q}
              onChange={setQ}
              options={makeOptions}
              placeholder="Mustang, Cadillac"
            />
            <Combo
              id="search-where"
              label="Where"
              {...whereBox}
              options={cityOptions}
              suggest={suggestPlaces}
              placeholder="Anywhere"
            />
            <label htmlFor="search-price" className={fieldBox}>
              <span className={fieldLabel}>Maximum price</span>
              <input
                id="search-price"
                inputMode="numeric"
                className={fieldInput}
                placeholder="Any price"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
              />
            </label>
          </>
        )}
        {locateNote ? (
          <p role="status" className="text-danger basis-full text-sm">
            {locateNote}
          </p>
        ) : null}
        <button
          type="submit"
          className={cn(
            mode === "rent" && rentCell(5),
            "bg-primary hover:bg-primaryHover focus-visible:ring-primary search-field flex items-center justify-center rounded-md px-[2em] text-center font-semibold text-white transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none",
          )}
        >
          Search
        </button>
      </form>
    </div>
  );
}

/** A search field that takes its share of the row and wraps to the next row when the width is short. */
function rentCell(units: 5 | 7 | 9 | 13 | 15): string {
  const basis = {
    5: "basis-[calc(var(--u)*5)]",
    7: "basis-[calc(var(--u)*7)]",
    9: "basis-[calc(var(--u)*9)]",
    13: "basis-[calc(var(--u)*13)]",
    15: "basis-[calc(var(--u)*15)]",
  }[units];
  return `min-w-0 grow ${basis}`;
}

/** Phone results: one bordered box saying what is searched; it opens the full search in a sheet. */
export function SearchSummaryBox({
  mode,
  options,
  params,
  makeLabel,
  qLabel,
}: {
  mode: Mode;
  options: ModeOptions;
  params: Params;
  makeLabel?: string | null;
  qLabel?: string | null;
}): JSX.Element {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      html.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const parts =
    mode === "rent"
      ? [
          params.where || "Anywhere",
          params.start_date && params.end_date
            ? formatRange(params.start_date, params.end_date)
            : "Any dates",
          makeLabel || params.make || "Any make",
        ]
      : [
          qLabel || params.q || "Any car",
          params.where || "Anywhere",
          params.price_max
            ? `Up to $${Number(params.price_max).toLocaleString("en-US")}`
            : "Any price",
        ];

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(fieldBox, "w-full")}
        aria-haspopup="dialog"
      >
        <span className={fieldLabel}>{mode === "rent" ? "Rent" : "Buy"}</span>
        <span className="block truncate">{parts.join(", ")}</span>
      </button>
      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Search"
          className="fixed inset-0 z-[60] overflow-y-auto bg-white"
        >
          <div className="px-gutter flex items-center justify-between py-[0.8em]">
            <p className="t-card">Search</p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="border-border min-h-10 rounded-md border px-[1em] font-semibold"
            >
              Close
            </button>
          </div>
          <SearchPanel
            initialMode={mode}
            options={options}
            params={params}
            makeLabel={makeLabel}
            className="px-gutter pb-[2em]"
            onDone={() => setOpen(false)}
          />
        </div>
      ) : null}
    </>
  );
}
