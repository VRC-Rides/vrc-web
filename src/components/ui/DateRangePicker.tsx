"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent } from "react";
import { createPortal } from "react-dom";

import { cn } from "@/lib/utils";

/*
 * A date range picker: one button that says "Add dates" (or the chosen dates), opening two
 * months side by side when there is room, stacked in a bottom sheet on phones.
 * Keyboard: arrows move a day/week, Page Up/Down a month, Home/End the week, Enter or Space
 * picks, Escape closes. Day cells are at least 44px for touch. Values are ISO dates
 * (yyyy-mm-dd) in local time, so it drops into any form that used <input type="date">.
 */

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const WEEKDAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

function toISO(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

function fromISO(s: string | undefined | null): Date | null {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function addDays(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

function addMonths(d: Date, n: number): Date {
  const target = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  return new Date(target.getFullYear(), target.getMonth(), Math.min(d.getDate(), last));
}

function sameDay(a: Date | null, b: Date | null): boolean {
  return !!a && !!b && toISO(a) === toISO(b);
}

const monthFmt = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" });
const shortFmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
const longFmt = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  month: "long",
  day: "numeric",
  year: "numeric",
});

function nightsBetween(a: Date, b: Date): number {
  return Math.round(
    (Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) -
      Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) /
      86400000,
  );
}

// A popover beside the field when the window has room for two months; a full-screen sheet otherwise (rem, so larger text asks for more room).
const DESKTOP_QUERY = "(min-width: 40rem) and (min-height: 32rem)";
const PHONE_MONTHS = 12;

export function formatRange(start: string, end: string): string {
  const s = fromISO(start);
  const e = fromISO(end);
  if (!s) return "";
  if (!e) return `${shortFmt.format(s)} – end date?`;
  return `${shortFmt.format(s)} – ${shortFmt.format(e)}`;
}

interface DateRangePickerProps {
  start: string;
  end: string;
  onChange: (start: string, end: string) => void;
  /** Earliest pickable date (ISO). Defaults to today. */
  min?: string;
  label?: string;
  placeholder?: string;
  /**
   * "bare" sits inside a larger search bar; "field" looks like the site's other inputs;
   * "split" is two field buttons, Pickup and Return, side by side.
   */
  variant?: "bare" | "field" | "split";
  className?: string;
  id?: string;
  /** Days that can't be picked, e.g. when the car is already booked. */
  isUnavailable?: (iso: string) => boolean;
  /** Days already booked: can't be picked, drawn differently from past days, with a key. */
  booked?: (iso: string) => boolean;
  /** Field labels for variant "split". */
  labels?: { start: string; end: string };
  /** Classes for each of the two field buttons in variant "split". */
  fieldClassName?: string;
}

type Phase = "start" | "end";
type Pos = { left: number; top: number; width: number; maxHeight?: number };

export function DateRangePicker({
  start,
  end,
  onChange,
  min,
  label = "Dates",
  placeholder = "Add dates",
  variant = "field",
  className,
  id,
  isUnavailable,
  booked,
  labels = { start: "Pickup date", end: "Return date" },
  fieldClassName,
}: DateRangePickerProps): JSX.Element {
  const autoId = useId();
  const baseId = id ?? `drp-${autoId}`;
  const [open, setOpen] = useState(false);
  const [desktop, setDesktop] = useState(true);
  const [phase, setPhase] = useState<Phase>("start");
  const [pos, setPos] = useState<Pos | null>(null);
  const minDate = useMemo(() => fromISO(min) ?? fromISO(toISO(new Date()))!, [min]);
  const startDate = fromISO(start);
  const endDate = fromISO(end);
  const [view, setView] = useState<Date>(() => startDate ?? minDate); // first month shown
  const [focus, setFocus] = useState<Date>(() => startDate ?? minDate);
  const [hover, setHover] = useState<Date | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const anchorRef = useRef<HTMLElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const moveFocus = useRef(false); // move keyboard focus to the focused day on next render
  const split = variant === "split";

  const blocked = useCallback(
    (iso: string): boolean => !!isUnavailable?.(iso) || !!booked?.(iso),
    [isUnavailable, booked],
  );

  const close = useCallback((returnFocus = true) => {
    setOpen(false);
    setHover(null);
    if (returnFocus) anchorRef.current?.focus();
  }, []);

  const openPicker = (anchor: HTMLElement, wanted: Phase): void => {
    anchorRef.current = anchor;
    const isDesktop = window.matchMedia(DESKTOP_QUERY).matches;
    setDesktop(isDesktop);
    const next: Phase = wanted === "end" && startDate ? "end" : "start";
    const f = next === "end" && startDate ? startDate : (startDate ?? minDate);
    setPhase(next);
    setFocus(f);
    setView(new Date(f.getFullYear(), f.getMonth(), 1));
    moveFocus.current = true;
    setPos(null);
    setOpen(true);
  };

  // Follow the screen size while open.
  useEffect(() => {
    if (!open) return;
    const mq = window.matchMedia(DESKTOP_QUERY);
    const on = (): void => setDesktop(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [open]);

  // Place the popover beside its field, fully inside the window and the page margins.
  const adjusted = useRef(false);
  const place = useCallback((): void => {
    const panel = panelRef.current;
    const anchor = anchorRef.current;
    if (!panel || !anchor || !desktop) return;
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    const edge = cssLengthToPx("", 16);
    const gap = 6;
    const r = anchor.getBoundingClientRect();
    const width = Math.min(
      34 * parseFloat(getComputedStyle(document.documentElement).fontSize),
      vw - 2 * edge,
    );
    const left = Math.max(edge, Math.min(r.left, vw - edge - width));
    const natural = panel.scrollHeight;
    // Never cover the header, the page heading or anything marked data-keep-clear (the price)
    // that sits above the field in the same columns as the popup.
    let floor = 8;
    for (const el of document.querySelectorAll("header, h1, [data-keep-clear]")) {
      const k = el.getBoundingClientRect();
      if (k.bottom > 0 && k.bottom <= r.top + 1 && k.right > left && k.left < left + width) {
        floor = Math.max(floor, k.bottom + gap);
      }
    }
    const below = vh - r.bottom - gap - 8;
    const above = r.top - gap - floor;
    if (natural > below && natural > above && !adjusted.current) {
      // Not enough room either way: bring the field to the top of the window and open below it.
      adjusted.current = true;
      const dy = r.top - 16;
      if (dy > 0 && window.scrollY + window.innerHeight < document.documentElement.scrollHeight) {
        window.scrollBy(0, dy);
        return;
      }
    }
    let top: number;
    let maxHeight: number | undefined;
    if (natural <= below) top = r.bottom + gap;
    else if (natural <= above) top = r.top - gap - natural;
    else if (below >= above) {
      top = r.bottom + gap;
      maxHeight = Math.max(120, below);
    } else {
      maxHeight = Math.max(120, above);
      top = r.top - gap - maxHeight;
    }
    top = Math.max(floor, Math.min(top, vh - 8 - Math.min(natural, maxHeight ?? natural)));
    setPos((p) =>
      p && p.left === left && p.top === top && p.width === width && p.maxHeight === maxHeight
        ? p
        : { left, top, width, maxHeight },
    );
  }, [desktop]);

  useLayoutEffect(() => {
    if (!open) adjusted.current = false;
    if (open) place();
  }, [open, place, view, phase, start, end]);

  useEffect(() => {
    if (!open || !desktop) return;
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, desktop, place]);

  // Lock page scroll behind the phone sheet.
  useEffect(() => {
    if (!open || desktop) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open, desktop]);

  // Close on an outside click.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent): void => {
      const t = e.target as Node;
      if (rootRef.current?.contains(t) || panelRef.current?.contains(t)) return;
      close(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open, close]);

  // Move the focused day, bringing its month into view.
  function moveTo(d: Date): void {
    const next = d < minDate ? minDate : d;
    const firstShown = new Date(view.getFullYear(), view.getMonth(), 1);
    const afterShown = new Date(view.getFullYear(), view.getMonth() + 2, 1);
    if (next < firstShown) setView(new Date(next.getFullYear(), next.getMonth(), 1));
    else if (next >= afterShown) setView(new Date(next.getFullYear(), next.getMonth() - 1, 1));
    moveFocus.current = true;
    setFocus(next);
  }

  // Move keyboard focus to the focused day after opening or an arrow key, not on a mouse
  // click of the month buttons.
  useEffect(() => {
    if (!open || !moveFocus.current) return;
    moveFocus.current = false;
    panelRef.current
      ?.querySelector<HTMLButtonElement>(`[data-date="${toISO(focus)}"]`)
      ?.focus({ preventScroll: true });
  }, [focus, open, view, pos]);

  function showMonth(offset: number): void {
    const next = new Date(view.getFullYear(), view.getMonth() + offset, 1);
    setView(next);
    setFocus(next < minDate ? minDate : next);
  }

  function bookedBetween(a: Date, b: Date): boolean {
    for (let d = a; d < b; d = addDays(d, 1)) if (blocked(toISO(d))) return true;
    return false;
  }

  function pick(d: Date): void {
    if (d < minDate || blocked(toISO(d))) return;
    if (phase === "start" || !startDate || d < startDate || bookedBetween(startDate, d)) {
      onChange(toISO(d), "");
      setPhase("end");
      return;
    }
    onChange(start, toISO(d));
    setPhase("start");
    setHover(null);
  }

  function onGridKey(e: KeyboardEvent<HTMLDivElement>): void {
    const moves: Record<string, () => Date> = {
      ArrowLeft: () => addDays(focus, -1),
      ArrowRight: () => addDays(focus, 1),
      ArrowUp: () => addDays(focus, -7),
      ArrowDown: () => addDays(focus, 7),
      PageUp: () => addMonths(focus, -1),
      PageDown: () => addMonths(focus, 1),
      Home: () => addDays(focus, -focus.getDay()),
      End: () => addDays(focus, 6 - focus.getDay()),
    };
    if (moves[e.key]) {
      e.preventDefault();
      const next = moves[e.key]();
      moveTo(next);
      if (startDate && phase === "end") setHover(next);
    }
  }

  const choosingEnd = phase === "end" && !!startDate;
  const rangeEnd = endDate ?? (choosingEnd && hover && hover >= startDate! ? hover : null);
  const inRange = (d: Date): boolean => !!startDate && !!rangeEnd && d > startDate && d < rangeEnd;

  const months = desktop
    ? [view, new Date(view.getFullYear(), view.getMonth() + 1, 1)]
    : Array.from(
        { length: PHONE_MONTHS },
        (_, i) => new Date(minDate.getFullYear(), minDate.getMonth() + i, 1),
      );
  // The key only appears when a shown day is booked.
  const anyBooked =
    !!booked &&
    months.some((m) => {
      const n = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
      for (let i = 1; i <= n; i++) {
        const d = new Date(m.getFullYear(), m.getMonth(), i);
        if (d >= minDate && booked(toISO(d))) return true;
      }
      return false;
    });
  const canGoBack =
    new Date(view.getFullYear(), view.getMonth(), 1) >
    new Date(minDate.getFullYear(), minDate.getMonth(), 1);

  const hasValue = !!startDate;
  const valueText = hasValue ? formatRange(start, end) : placeholder;
  const status = !startDate
    ? "Choose a pickup date"
    : !endDate || choosingEnd
      ? "Now choose a return date"
      : "Dates chosen";
  const nights = startDate && endDate ? nightsBetween(startDate, endDate) : 0;
  const summary = startDate
    ? endDate
      ? `${shortFmt.format(startDate)} – ${shortFmt.format(endDate)}`
      : `${shortFmt.format(startDate)} – ?`
    : "No dates yet";
  const dayCount =
    startDate && endDate
      ? nights === 0
        ? "Same day"
        : `${nights} ${nights === 1 ? "day" : "days"}`
      : "";

  const panelStyle: CSSProperties | undefined = desktop
    ? pos
      ? { left: pos.left, top: pos.top, width: pos.width, maxHeight: pos.maxHeight }
      : { left: 0, top: 0, visibility: "hidden", width: "34rem" }
    : undefined;

  const dialogLabel = split ? "Choose pickup and return dates" : `Choose ${label.toLowerCase()}`;

  const panel = open ? (
    <>
      {/* Dim the page behind the bottom sheet on small screens. */}
      {!desktop ? <div className="bg-ink/40 fixed inset-0 z-40" aria-hidden /> : null}
      <div
        ref={panelRef}
        id={`${baseId}-panel`}
        role="dialog"
        aria-label={dialogLabel}
        data-calendar-panel
        style={panelStyle}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            close();
          }
        }}
        className={cn(
          "bg-surface border-border z-50 flex flex-col border",
          desktop
            ? "fixed overflow-y-auto rounded-md p-3"
            : "fixed inset-x-0 bottom-0 h-[92svh] rounded-t-2xl",
        )}
      >
        <div
          className={cn(
            "bg-surface z-10 flex items-center justify-between gap-3",
            desktop ? "mb-2" : "border-border border-b px-4 py-3",
          )}
        >
          <p aria-live="polite" className="text-text text-base font-semibold">
            {status}
          </p>
          {desktop ? (
            <div className="flex gap-1">
              <NavButton
                label="Previous month"
                disabled={!canGoBack}
                onClick={() => showMonth(-1)}
                dir="prev"
              />
              <NavButton label="Next month" onClick={() => showMonth(1)} dir="next" />
            </div>
          ) : null}
        </div>

        <div
          className={cn(
            desktop
              ? "grid grid-cols-2 gap-x-6"
              : "min-h-0 flex-1 space-y-6 overflow-y-auto px-4 py-3",
          )}
          onKeyDown={onGridKey}
        >
          {months.map((m) => (
            <Month
              key={toISO(m)}
              month={m}
              minDate={minDate}
              focus={focus}
              start={startDate}
              end={rangeEnd}
              solidEnd={endDate}
              inRange={inRange}
              onPick={pick}
              onHover={(d) => choosingEnd && setHover(d)}
              onFocusDay={setFocus}
              isUnavailable={isUnavailable}
              booked={booked}
              compact={desktop}
            />
          ))}
        </div>

        {anyBooked ? (
          <p
            className={cn(
              "text-textMuted flex items-center gap-2 text-sm",
              desktop ? "mt-2" : "border-border border-t px-4 py-2",
            )}
          >
            <span
              className={cn("border-border inline-block h-4 w-4 rounded-sm border", HATCH)}
              aria-hidden
            />
            Booked
          </p>
        ) : null}

        <div
          className={cn(
            "border-border bg-surface flex items-center justify-between gap-3 border-t",
            desktop ? "mt-2 pt-2" : "px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]",
          )}
        >
          <p className="text-text min-w-0 text-sm">
            <span className="font-semibold">{summary}</span>
            {dayCount ? <span className="text-textMuted">, {dayCount}</span> : null}
          </p>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              className="text-text hover:bg-muted min-h-11 rounded-md px-3 text-base font-semibold underline underline-offset-4 disabled:opacity-40 sm:min-h-9"
              disabled={!hasValue}
              onClick={() => {
                onChange("", "");
                setPhase("start");
                setHover(null);
              }}
            >
              Clear
            </button>
            <button
              type="button"
              className="bg-primary hover:bg-primaryHover min-h-11 rounded-md px-6 text-base font-semibold text-white sm:min-h-9"
              onClick={() => close()}
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </>
  ) : null;

  const fieldBase =
    "border-border bg-surface hover:border-text/40 focus-visible:border-text flex min-h-12 items-center gap-3 rounded-md border px-3.5 py-2";

  return (
    <div ref={rootRef} className={cn(split ? "grid grid-cols-2 gap-2" : "relative", className)}>
      {split ? (
        (["start", "end"] as const).map((which) => {
          const value = which === "start" ? start : end;
          const date = fromISO(value);
          const active = open && phase === which;
          return (
            <button
              key={which}
              id={`${baseId}-${which}`}
              type="button"
              aria-haspopup="dialog"
              aria-expanded={open}
              aria-controls={`${baseId}-panel`}
              onClick={(e) =>
                open && phase === which ? close() : openPicker(e.currentTarget, which)
              }
              className={cn(
                "min-w-0 text-left",
                fieldClassName ?? fieldBase,
                active && "border-text",
              )}
            >
              <span className="block min-w-0">
                <span className="text-text block text-sm font-semibold">{labels[which]}</span>
                <span
                  className={cn(
                    "block truncate",
                    date ? "text-text font-medium" : "text-textMuted",
                  )}
                >
                  {date ? shortFmt.format(date) : "Add date"}
                </span>
              </span>
            </button>
          );
        })
      ) : (
        <button
          ref={triggerRef}
          id={baseId}
          type="button"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={`${baseId}-panel`}
          onClick={(e) =>
            open ? close() : openPicker(e.currentTarget, startDate && !endDate ? "end" : "start")
          }
          className={cn(
            "group w-full text-left",
            variant === "field"
              ? fieldBase
              : "flex h-full items-center gap-3 outline-hidden focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[hsl(var(--accent))] focus-visible:outline-solid",
          )}
        >
          {variant === "field" ? (
            <CalendarIcon className="text-textMuted h-5 w-5 shrink-0" />
          ) : null}
          <span className="min-w-0 flex-1">
            {variant === "bare" ? (
              <span className="text-text block text-sm font-semibold">{label}</span>
            ) : (
              <span className="sr-only">{label}: </span>
            )}
            <span
              className={cn(
                "block truncate",
                variant === "bare" ? "text-[length:calc(var(--step-0)*1.06)]" : "text-base",
                hasValue ? "text-text font-medium" : "text-textMuted",
              )}
            >
              {valueText}
            </span>
          </span>
        </button>
      )}
      {panel ? createPortal(panel, document.body) : null}
    </div>
  );
}

const HATCH = "bg-[repeating-linear-gradient(135deg,transparent_0_3px,hsl(var(--border))_3px_4px)]";

function cssLengthToPx(_value: string, fallback: number): number {
  // --gutter is a max()/calc() expression: measure it on a probe element.
  const probe = document.createElement("div");
  probe.style.cssText = "position:absolute;visibility:hidden;width:var(--gutter);height:0";
  document.body.appendChild(probe);
  const px = probe.getBoundingClientRect().width;
  probe.remove();
  return px || fallback;
}

function Month({
  month,
  minDate,
  focus,
  start,
  end,
  solidEnd,
  inRange,
  onPick,
  onHover,
  onFocusDay,
  isUnavailable,
  booked,
  compact,
}: {
  isUnavailable?: (iso: string) => boolean;
  booked?: (iso: string) => boolean;
  month: Date;
  minDate: Date;
  focus: Date;
  start: Date | null;
  end: Date | null;
  solidEnd: Date | null;
  inRange: (d: Date) => boolean;
  onPick: (d: Date) => void;
  onHover: (d: Date) => void;
  onFocusDay: (d: Date) => void;
  compact: boolean;
}): JSX.Element {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells: (Date | null)[] = [
    ...Array.from({ length: first.getDay() }, () => null),
    ...Array.from(
      { length: daysInMonth },
      (_, i) => new Date(first.getFullYear(), first.getMonth(), i + 1),
    ),
  ];
  while (cells.length % 7) cells.push(null);
  const weeks = Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
  const title = monthFmt.format(first);

  return (
    <div>
      <p className="mb-1 text-center text-base font-semibold">{title}</p>
      <table role="grid" aria-label={title} className="w-full table-fixed border-collapse">
        <thead>
          <tr>
            {WEEKDAYS.map((w, i) => (
              <th key={w} scope="col" className="text-textMuted pb-1 text-sm font-medium">
                <abbr title={WEEKDAY_NAMES[i]} className="no-underline">
                  {w}
                </abbr>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week, wi) => (
            <tr key={wi}>
              {week.map((d, di) => {
                if (!d) return <td key={di} />;
                const iso = toISO(d);
                const isBooked = !!booked?.(iso);
                const unavailable = !!isUnavailable?.(iso);
                const past = d < minDate;
                const disabled = past || unavailable || isBooked;
                const isStart = sameDay(d, start);
                const isEnd = sameDay(d, solidEnd);
                const mid = inRange(d);
                const selected = isStart || isEnd;
                const hasSpan = !!start && !!end && end > start;
                return (
                  <td
                    key={di}
                    className={cn(
                      "relative p-0",
                      mid && "bg-primary/10",
                      isStart &&
                        hasSpan &&
                        "after:bg-primary/10 after:absolute after:inset-y-0 after:right-0 after:w-1/2",
                      isEnd &&
                        hasSpan &&
                        "after:bg-primary/10 after:absolute after:inset-y-0 after:left-0 after:w-1/2",
                    )}
                  >
                    <button
                      type="button"
                      data-date={iso}
                      data-state={
                        selected
                          ? "selected"
                          : mid
                            ? "range"
                            : isBooked
                              ? "booked"
                              : past
                                ? "past"
                                : "free"
                      }
                      tabIndex={sameDay(d, focus) ? 0 : -1}
                      disabled={disabled}
                      aria-label={`${longFmt.format(d)}${isBooked ? ", booked" : unavailable ? ", not available" : ""}`}
                      aria-pressed={selected}
                      onClick={() => onPick(d)}
                      onMouseEnter={() => onHover(d)}
                      onFocus={() => onFocusDay(d)}
                      className={cn(
                        "tabular relative z-10 mx-auto flex aspect-square w-full items-center justify-center rounded-md text-base outline-hidden",
                        compact ? "max-h-10 min-h-9 max-w-10" : "min-h-11 max-w-12 min-w-11",
                        "focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-[hsl(var(--accent))] focus-visible:outline-solid",
                        past && "text-textMuted/40 cursor-default",
                        isBooked && cn("text-textMuted cursor-not-allowed", HATCH),
                        unavailable && !isBooked && !past && "text-textMuted/50 cursor-not-allowed",
                        !disabled && !selected && "hover:border-text border border-transparent",
                        selected && "bg-primary font-semibold text-white",
                      )}
                    >
                      {d.getDate()}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function NavButton({
  label,
  onClick,
  disabled,
  dir,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  dir: "prev" | "next";
}): JSX.Element {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="hover:bg-muted border-border flex h-11 w-11 items-center justify-center rounded-md border disabled:opacity-30"
    >
      <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" aria-hidden>
        <path
          d={dir === "prev" ? "M12.5 4.5 7 10l5.5 5.5" : "M7.5 4.5 13 10l-5.5 5.5"}
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}

export function CalendarIcon({ className }: { className?: string }): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className={className} aria-hidden>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" strokeWidth={1.7} />
      <path d="M3.5 10h17M8 3v4M16 3v4" strokeWidth={1.7} strokeLinecap="round" />
    </svg>
  );
}
