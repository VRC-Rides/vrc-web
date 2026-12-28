"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { apiGet } from "@/lib/api";
import {
  apiParams,
  ERAS,
  FILTER_KEYS,
  RADIUS_CHOICES,
  filterLabel,
  hrefWith,
  hrefWithout,
  radiusIn,
  toKm,
  type Facets,
  type MakeCount,
  type RangeFacet,
  type Mode,
  type Params,
  type SearchSummary,
  type Unit,
} from "@/lib/search";
import { cn } from "@/lib/utils";

const SORTS: Record<Mode, [string, string][]> = {
  rent: [
    ["", "Newest"],
    ["price", "Price: low to high"],
    ["-price", "Price: high to low"],
    ["-year", "Year: newest first"],
    ["year", "Year: oldest first"],
  ],
  buy: [
    ["", "Newest"],
    ["price", "Price: low to high"],
    ["-price", "Price: high to low"],
    ["-year", "Year: newest first"],
    ["year", "Year: oldest first"],
  ],
};

/** A quick choice from the cars listed: its label, the filter it sets and how many cars it finds. */
type Quick = { label: string; set: Params; count: number };

const yearQuick = (f: RangeFacet[]): Quick[] =>
  f.map((x) => ({
    label: x.label,
    set: { year_min: String(x.year_min ?? ""), year_max: String(x.year_max ?? "") },
    count: x.count,
  }));

const priceQuick = (f: RangeFacet[]): Quick[] =>
  f.map((x) => ({
    label: x.label,
    set: { price_min: x.price_min ?? "", price_max: x.price_max ?? "" },
    count: x.count,
  }));

type FilterId = "make" | "year" | "price" | "transmission" | "era" | "more";

const BUTTONS: [FilterId, string][] = [
  ["make", "Make"],
  ["year", "Year"],
  ["price", "Price"],
  ["transmission", "Transmission"],
  ["era", "Era"],
  ["more", "More filters"],
];

/** URL keys each button owns. */
function keysOf(id: FilterId, mode: Mode): string[] {
  if (id === "more") return mode === "rent" ? ["radius_km", "drive_mode"] : ["radius_km"];
  return FILTER_KEYS[id];
}

/** The live number of cars for a set of filters, from the API (debounced). */
function useLiveCount(mode: Mode, draft: Params, enabled: boolean, initial: number): number | null {
  const [count, setCount] = useState<number | null>(initial);
  const key = JSON.stringify(draft);
  useEffect(() => {
    if (!enabled) return;
    setCount(null);
    const t = setTimeout(() => {
      const qs = hrefWith("", {}, { ...apiParams(draft), mode, sort: undefined });
      apiGet<SearchSummary>(`/api/search/${qs}`)
        .then((r) => setCount(r.data.total))
        .catch(() => setCount(initial));
    }, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- key is the draft
  }, [key, enabled, mode]);
  return count;
}

function Caret({ open }: { open: boolean }): JSX.Element {
  return (
    <svg
      viewBox="0 0 20 20"
      className={cn("h-[0.95em] w-[0.95em] transition-transform", open && "rotate-180")}
      fill="none"
      stroke="currentColor"
      aria-hidden
    >
      <path
        d="M5 7.5 10 12.5 15 7.5"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const pill =
  "inline-flex min-h-[2.6em] items-center gap-[0.45em] rounded-md border px-[0.9em] font-medium whitespace-nowrap transition-colors";
const pillOff = "border-border bg-white text-text hover:border-text/50";
const pillOn = "border-text bg-text text-white";

function Choice({
  checked,
  onSelect,
  children,
  name,
}: {
  checked: boolean;
  onSelect: () => void;
  children: ReactNode;
  name: string;
}): JSX.Element {
  return (
    <label className="hover:bg-muted flex cursor-pointer items-center justify-between gap-4 rounded-md px-[0.6em] py-[0.45em]">
      <span className="flex items-center gap-[0.6em]">
        <input
          type="radio"
          name={name}
          checked={checked}
          onChange={onSelect}
          className="h-4 w-4 accent-[hsl(var(--primary))]"
        />
        {children}
      </span>
    </label>
  );
}

function NumberBox({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}): JSX.Element {
  return (
    <label className="border-border focus-within:border-primary focus-within:ring-primary block min-w-0 flex-1 rounded-md border px-[0.7em] py-[0.3em] focus-within:ring-1">
      <span className="text-textMuted block text-sm">{label}</span>
      <input
        inputMode="numeric"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value.replace(/[^\d]/g, ""))}
        className="w-full bg-transparent outline-none"
      />
    </label>
  );
}

function QuickRow({
  items,
  draft,
  set,
}: {
  items: Quick[];
  draft: Params;
  set: (p: Params) => void;
}): JSX.Element | null {
  if (!items.length) return null;
  return (
    <div className="mt-[0.7em] flex flex-wrap gap-[0.4em]">
      {items.map(({ label, set: p, count }) => {
        const on = Object.entries(p).every(([k, v]) => (draft[k] ?? "") === (v ?? ""));
        return (
          <button
            key={label}
            type="button"
            onClick={() => set(p)}
            aria-pressed={on}
            className={cn(pill, "min-h-[2.3em] text-sm", on ? pillOn : pillOff)}
          >
            {label}
            <span className="tabular opacity-70">{count}</span>
          </button>
        );
      })}
    </div>
  );
}

/** The body of one filter (also used, stacked, in the phone sheet). */
function FilterBody({
  id,
  mode,
  draft,
  set,
  makes,
  facets,
  unit,
  hasPlace,
  inSheet = false,
}: {
  id: FilterId;
  mode: Mode;
  draft: Params;
  set: (p: Params) => void;
  makes: MakeCount[];
  facets?: Facets;
  unit: Unit;
  hasPlace: boolean;
  /** In the phone sheet the whole sheet scrolls, so the Make list shows in full. */
  inSheet?: boolean;
}): JSX.Element {
  switch (id) {
    case "make":
      return (
        <div className={inSheet ? undefined : "max-h-[min(20em,50svh)] overflow-y-auto"}>
          <Choice name="f-make" checked={!draft.make} onSelect={() => set({ make: "" })}>
            Any make
          </Choice>
          {makes.map((m) => (
            <Choice
              key={m.make}
              name="f-make"
              checked={draft.make?.toLowerCase() === m.make.toLowerCase()}
              onSelect={() => set({ make: m.make })}
            >
              {m.make} <span className="text-textMuted tabular text-sm">{m.count}</span>
            </Choice>
          ))}
        </div>
      );
    case "year":
      return (
        <>
          <div className="flex gap-[0.5em]">
            <NumberBox
              label="From"
              placeholder="1950"
              value={draft.year_min ?? ""}
              onChange={(v) => set({ year_min: v })}
            />
            <NumberBox
              label="To"
              placeholder="1999"
              value={draft.year_max ?? ""}
              onChange={(v) => set({ year_max: v })}
            />
          </div>
          <QuickRow items={yearQuick(facets?.year ?? [])} draft={draft} set={set} />
        </>
      );
    case "price":
      return (
        <>
          <p className="text-textMuted mb-[0.5em] text-sm">
            {mode === "rent" ? "Per day" : "Asking price"}
          </p>
          <div className="flex gap-[0.5em]">
            <NumberBox
              label="From"
              placeholder="No minimum"
              value={draft.price_min ?? ""}
              onChange={(v) => set({ price_min: v })}
            />
            <NumberBox
              label="To"
              placeholder="No maximum"
              value={draft.price_max ?? ""}
              onChange={(v) => set({ price_max: v })}
            />
          </div>
          <QuickRow items={priceQuick(facets?.price ?? [])} draft={draft} set={set} />
        </>
      );
    case "transmission":
      return (
        <>
          <Choice
            name="f-trans"
            checked={!draft.transmission}
            onSelect={() => set({ transmission: "" })}
          >
            Any
          </Choice>
          {(facets?.transmission ?? []).map((t) => (
            <Choice
              key={t.value}
              name="f-trans"
              checked={draft.transmission === t.value}
              onSelect={() => set({ transmission: t.value })}
            >
              {t.label} <span className="text-textMuted tabular text-sm">{t.count}</span>
            </Choice>
          ))}
        </>
      );
    case "era":
      return (
        <>
          <Choice name="f-era" checked={!draft.era} onSelect={() => set({ era: "" })}>
            Any era
          </Choice>
          {(facets?.era ?? ERAS).map((e) => (
            <Choice
              key={e.code}
              name="f-era"
              checked={draft.era === e.code}
              onSelect={() => set({ era: e.code })}
            >
              {e.label}
              <span className="text-textMuted text-sm">{e.years}</span>
              {typeof e.count === "number" ? (
                <span className="text-textMuted tabular text-sm">{e.count}</span>
              ) : null}
            </Choice>
          ))}
        </>
      );
    case "more":
      return (
        <div className="space-y-[1em]">
          <fieldset>
            <legend className="mb-[0.3em] font-semibold">Distance</legend>
            {hasPlace ? (
              RADIUS_CHOICES[unit].map((r) => (
                <Choice
                  key={r}
                  name="f-radius"
                  checked={radiusIn(unit, draft.radius_km) === r}
                  onSelect={() => set({ radius_km: String(toKm(r, unit)) })}
                >
                  Within {r} {unit}
                </Choice>
              ))
            ) : (
              <p className="text-textMuted text-sm">
                Choose a place in Where to search by distance.
              </p>
            )}
          </fieldset>
          {mode === "rent" ? (
            <fieldset>
              <legend className="mb-[0.3em] font-semibold">Who drives</legend>
              {[
                ["", "Either"],
                ["self_drive", "You drive"],
                ["chauffeur_only", "The owner drives"],
              ].map(([v, l]) => (
                <Choice
                  key={v}
                  name="f-drive"
                  checked={(draft.drive_mode ?? "") === v}
                  onSelect={() => set({ drive_mode: v })}
                >
                  {l}
                </Choice>
              ))}
            </fieldset>
          ) : null}
        </div>
      );
  }
}

function PanelFooter({
  count,
  onClear,
  onShow,
}: {
  count: number | null;
  onClear: () => void;
  onShow: () => void;
}): JSX.Element {
  return (
    <div className="border-border mt-[0.8em] flex items-center justify-between gap-3 border-t pt-[0.8em]">
      <button
        type="button"
        onClick={onClear}
        className="hover:bg-muted rounded-md px-[0.6em] py-[0.4em] font-semibold underline underline-offset-4"
      >
        Clear
      </button>
      <button
        type="button"
        onClick={onShow}
        disabled={count === 0}
        className="bg-primary hover:bg-primaryHover min-h-[2.6em] rounded-md px-[1.1em] font-semibold text-white disabled:opacity-50"
      >
        {count === null
          ? "Counting…"
          : count === 0
            ? "No cars match"
            : `Show ${count} ${count === 1 ? "car" : "cars"}`}
      </button>
    </div>
  );
}

/** A popover under its button, kept inside the window. */
function Popover({
  getAnchor,
  onClose,
  children,
  label,
}: {
  getAnchor: () => HTMLElement | null;
  onClose: () => void;
  children: ReactNode;
  label: string;
}): JSX.Element {
  const ref = useRef<HTMLDivElement>(null);
  // Opens to the right of its button, or leftwards when that would leave the window.
  const place = (node: HTMLDivElement | null): void => {
    ref.current = node;
    const a = getAnchor()?.getBoundingClientRect();
    if (node && a && a.left + node.offsetWidth > window.innerWidth - 16) {
      node.style.left = "auto";
      node.style.right = "0";
    }
  };
  useEffect(() => {
    const anchor = getAnchor();
    const onDown = (e: PointerEvent): void => {
      const t = e.target as Node;
      if (!ref.current?.contains(t) && !anchor?.contains(t)) onClose();
    };
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === "Escape") {
        onClose();
        anchor?.focus();
      }
    };
    document.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [getAnchor, onClose]);
  return (
    <div
      ref={place}
      role="dialog"
      aria-label={label}
      className="border-border absolute top-[calc(100%+0.4em)] left-0 z-40 w-[min(21em,calc(100vw-2*var(--gutter)))] rounded-md border bg-white p-[0.9em] shadow-lg"
    >
      {children}
    </div>
  );
}

/**
 * The filter row above the results: bordered buttons with arrows that open a small panel under
 * themselves, Instant book as an on/off switch, and Sort at the end. Active filters are filled in
 * and listed as removable tags. On a phone: Filters (count) and Sort, each a full-height sheet.
 */
export function FilterBar({
  mode,
  params,
  summary,
  base,
}: {
  mode: Mode;
  params: Params;
  summary: Pick<SearchSummary, "makes" | "unit" | "total" | "place" | "facets" | "make_label">;
  base: string;
}): JSX.Element {
  const router = useRouter();
  const unit: Unit = summary.unit ?? "mi";
  const hasPlace = !!(params.where || params.near);
  const currency = summary.place?.country === "CA" ? "CAD" : "USD";
  const [open, setOpen] = useState<FilterId | "sort" | null>(null);
  const [sheet, setSheet] = useState<"filters" | "sort" | null>(null);
  const [draft, setDraft] = useState<Params>(params);
  const anchors = useRef<Record<string, HTMLButtonElement | null>>({});
  const count = useLiveCount(
    mode,
    draft,
    open !== null && open !== "sort" ? true : sheet === "filters",
    summary.total,
  );

  useEffect(() => {
    if (!sheet) return;
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = prev;
    };
  }, [sheet]);

  const set = (p: Params): void => setDraft((d) => ({ ...d, ...p }));
  const go = (p: Params): void => {
    setOpen(null);
    setSheet(null);
    router.push(hrefWith(base, {}, p), { scroll: false });
  };
  const ids = BUTTONS.map(([id]) => id);
  const activeOf = (id: FilterId): string | null => {
    if (id === "more") {
      const parts = [
        filterLabel("radius", params, unit, currency),
        params.drive_mode
          ? params.drive_mode === "self_drive"
            ? "You drive"
            : "The owner drives"
          : null,
      ].filter(Boolean);
      return parts.length ? parts.join(", ") : null;
    }
    return filterLabel(id, params, unit, currency, summary.make_label);
  };
  const tagKeys: [string, string[]][] = [
    ...(["make", "year", "price", "transmission", "era", "instant_book", "radius"] as const)
      .filter((k) => filterLabel(k, params, unit, currency, summary.make_label))
      .map(
        (k) =>
          [filterLabel(k, params, unit, currency, summary.make_label)!, FILTER_KEYS[k]] as [
            string,
            string[],
          ],
      ),
    ...(params.drive_mode
      ? [
          [
            params.drive_mode === "self_drive" ? "You drive" : "The owner drives",
            ["drive_mode"],
          ] as [string, string[]],
        ]
      : []),
  ];
  const activeCount = tagKeys.length;
  // "Nearest" is offered once distances are known (a position or a typed place).
  const sorts: [string, string][] =
    mode === "rent" && (params.lat || params.from_near)
      ? [["nearest", "Nearest"], ...SORTS.rent]
      : SORTS[mode];
  const sortLabel = sorts.find(([v]) => v === (params.sort ?? ""))?.[1] ?? "Newest";

  const sortList = (
    <ul role="listbox" aria-label="Sort by">
      {sorts.map(([v, l]) => (
        <li key={v} role="option" aria-selected={(params.sort ?? "") === v}>
          <button
            type="button"
            onClick={() => go({ ...params, sort: v })}
            className={cn(
              "hover:bg-muted w-full rounded-md px-[0.6em] py-[0.5em] text-left",
              (params.sort ?? "") === v && "font-semibold",
            )}
          >
            {l}
          </button>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="space-y-[0.6em]">
      {/* Computer */}
      <div
        className="hidden flex-wrap items-center gap-[0.45em] min-[56rem]:flex"
        aria-label="Filters"
        role="group"
      >
        {ids.map((id) => {
          const label = BUTTONS.find(([b]) => b === id)![1];
          const value = activeOf(id);
          return (
            <div key={id} className="relative">
              <button
                ref={(el) => {
                  anchors.current[id] = el;
                }}
                type="button"
                aria-expanded={open === id}
                aria-haspopup="dialog"
                onClick={() => {
                  setDraft(params);
                  setOpen(open === id ? null : id);
                }}
                className={cn(pill, value ? pillOn : pillOff)}
              >
                {value && id !== "more" ? `${label}: ${value}` : label}
                <Caret open={open === id} />
              </button>
              {open === id ? (
                <Popover
                  getAnchor={() => anchors.current[id]}
                  onClose={() => setOpen(null)}
                  label={label}
                >
                  <FilterBody
                    id={id}
                    mode={mode}
                    draft={draft}
                    set={set}
                    makes={summary.makes}
                    facets={summary.facets}
                    unit={unit}
                    hasPlace={hasPlace}
                  />
                  <PanelFooter
                    count={count}
                    onClear={() => {
                      const cleared: Params = {};
                      for (const k of keysOf(id, mode)) cleared[k] = "";
                      set(cleared);
                    }}
                    onShow={() => go(draft)}
                  />
                </Popover>
              ) : null}
            </div>
          );
        })}
        {mode === "rent" ? (
          <button
            type="button"
            role="switch"
            aria-checked={!!params.instant_book}
            onClick={() => go({ ...params, instant_book: params.instant_book ? "" : "1" })}
            className={cn(pill, params.instant_book ? pillOn : pillOff)}
          >
            <span
              aria-hidden
              className={cn(
                "relative inline-block h-[1.1em] w-[2em] rounded-full transition-colors",
                params.instant_book ? "bg-white/40" : "bg-border",
              )}
            >
              <span
                className={cn(
                  "absolute top-[0.1em] h-[0.9em] w-[0.9em] rounded-full bg-white shadow transition-all",
                  params.instant_book ? "left-[1em]" : "left-[0.1em]",
                )}
              />
            </span>
            Instant book
          </button>
        ) : null}
        <div className="relative ml-auto">
          <button
            ref={(el) => {
              anchors.current.sort = el;
            }}
            type="button"
            aria-expanded={open === "sort"}
            aria-haspopup="listbox"
            onClick={() => setOpen(open === "sort" ? null : "sort")}
            className={cn(pill, pillOff)}
          >
            Sort: {sortLabel}
            <Caret open={open === "sort"} />
          </button>
          {open === "sort" ? (
            <Popover
              getAnchor={() => anchors.current.sort}
              onClose={() => setOpen(null)}
              label="Sort"
            >
              {sortList}
            </Popover>
          ) : null}
        </div>
      </div>

      {/* Phone */}
      <div className="flex gap-[0.5em] min-[56rem]:hidden">
        <button
          type="button"
          onClick={() => {
            setDraft(params);
            setSheet("filters");
          }}
          className={cn(pill, "flex-1 justify-center", activeCount ? pillOn : pillOff)}
        >
          Filters{activeCount ? ` (${activeCount})` : ""}
        </button>
        <button
          type="button"
          onClick={() => setSheet("sort")}
          className={cn(pill, pillOff, "flex-1 justify-center")}
        >
          Sort: {sortLabel}
        </button>
      </div>

      {activeCount ? (
        <ul className="flex flex-wrap items-center gap-[0.4em]" aria-label="Active filters">
          {tagKeys.map(([label, keys]) => (
            <li key={label}>
              <button
                type="button"
                onClick={() =>
                  go(Object.fromEntries(Object.entries(params).filter(([k]) => !keys.includes(k))))
                }
                className="bg-muted hover:bg-border inline-flex min-h-[2.2em] items-center gap-[0.45em] rounded-full px-[0.8em] text-sm font-medium"
                aria-label={`Remove ${label}`}
              >
                {label}
                <span aria-hidden className="text-base leading-none">
                  ×
                </span>
              </button>
            </li>
          ))}
          <li>
            <a
              href={hrefWithout(base, params, [
                "make",
                "year_min",
                "year_max",
                "price_min",
                "price_max",
                "transmission",
                "era",
                "instant_book",
                "radius_km",
                "drive_mode",
              ])}
              onClick={(e) => {
                e.preventDefault();
                go(
                  Object.fromEntries(
                    Object.entries(params).filter(
                      ([k]) =>
                        ![
                          "make",
                          "year_min",
                          "year_max",
                          "price_min",
                          "price_max",
                          "transmission",
                          "era",
                          "instant_book",
                          "radius_km",
                          "drive_mode",
                        ].includes(k),
                    ),
                  ),
                );
              }}
              className="ml-[0.3em] text-sm font-semibold underline underline-offset-4"
            >
              Clear all
            </a>
          </li>
        </ul>
      ) : null}

      {sheet ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={sheet === "filters" ? "Filters" : "Sort"}
          className="fixed inset-0 z-[60] flex flex-col bg-white"
        >
          <div className="border-border px-gutter flex items-center justify-between border-b py-[0.8em]">
            <p className="t-card">{sheet === "filters" ? "Filters" : "Sort"}</p>
            <button
              type="button"
              onClick={() => setSheet(null)}
              className="border-border min-h-10 rounded-md border px-[1em] font-semibold"
            >
              Close
            </button>
          </div>
          <div className="px-gutter min-h-0 flex-1 overflow-y-auto py-[0.8em]">
            {sheet === "sort" ? (
              sortList
            ) : (
              <div className="divide-border divide-y">
                {mode === "rent" ? (
                  <label className="flex items-center justify-between py-[0.9em] font-semibold">
                    Instant book
                    <input
                      type="checkbox"
                      role="switch"
                      checked={!!draft.instant_book}
                      onChange={(e) => set({ instant_book: e.target.checked ? "1" : "" })}
                      className="h-5 w-5 accent-[hsl(var(--primary))]"
                    />
                  </label>
                ) : null}
                {ids.map((id) => (
                  <section key={id} className="py-[0.9em]">
                    <h3 className="mb-[0.5em] font-semibold">
                      {id === "more" ? "Distance and more" : BUTTONS.find(([b]) => b === id)![1]}
                    </h3>
                    <FilterBody
                      id={id}
                      mode={mode}
                      draft={draft}
                      set={set}
                      makes={summary.makes}
                      facets={summary.facets}
                      unit={unit}
                      hasPlace={hasPlace}
                      inSheet
                    />
                  </section>
                ))}
              </div>
            )}
          </div>
          {sheet === "filters" ? (
            <div className="border-border px-gutter border-t pb-[max(0.8em,env(safe-area-inset-bottom))]">
              <PanelFooter
                count={count}
                onClear={() =>
                  setDraft(
                    Object.fromEntries(
                      Object.entries(draft).filter(
                        ([k]) =>
                          ![
                            "make",
                            "year_min",
                            "year_max",
                            "price_min",
                            "price_max",
                            "transmission",
                            "era",
                            "instant_book",
                            "radius_km",
                            "drive_mode",
                          ].includes(k),
                      ),
                    ),
                  )
                }
                onShow={() => go(draft)}
              />
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
