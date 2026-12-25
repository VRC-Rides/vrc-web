"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import type { KeyboardEvent } from "react";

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
  /** "bare" sits inside a larger search bar; "field" looks like the site's other inputs. */
  variant?: "bare" | "field";
  className?: string;
  id?: string;
  /** Days that can't be picked, e.g. when the car is already booked. */
  isUnavailable?: (iso: string) => boolean;
}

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
}: DateRangePickerProps): JSX.Element {
  const autoId = useId();
  const baseId = id ?? `drp-${autoId}`;
  const [open, setOpen] = useState(false);
  const [alignEnd, setAlignEnd] = useState(false); // open leftwards when there's no room on the right
  const minDate = useMemo(() => fromISO(min) ?? fromISO(toISO(new Date()))!, [min]);
  const startDate = fromISO(start);
  const endDate = fromISO(end);
  const [view, setView] = useState<Date>(() => startDate ?? minDate); // first month shown
  const [focus, setFocus] = useState<Date>(() => startDate ?? minDate);
  const [hover, setHover] = useState<Date | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const moveFocus = useRef(false); // move keyboard focus to the focused day on next render

  const close = useCallback((returnFocus = true) => {
    setOpen(false);
    setHover(null);
    if (returnFocus) triggerRef.current?.focus();
  }, []);

  const openPicker = (): void => {
    const f = startDate ?? minDate;
    setFocus(f);
    setView(new Date(f.getFullYear(), f.getMonth(), 1));
    moveFocus.current = true;
    const rect = triggerRef.current?.getBoundingClientRect();
    const panelWidth = Math.min(44 * 16, window.innerWidth - 32);
    setAlignEnd(!!rect && rect.left + panelWidth > window.innerWidth - 16);
    setOpen(true);
  };

  // Bring the whole calendar into view when it opens below the fold.
  useEffect(() => {
    if (open) panelRef.current?.scrollIntoView({ block: "nearest" });
  }, [open]);

  // Close on an outside click.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent): void => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) close(false);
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
    panelRef.current?.querySelector<HTMLButtonElement>(`[data-date="${toISO(focus)}"]`)?.focus();
  }, [focus, open, view]);

  function showMonth(offset: number): void {
    const next = new Date(view.getFullYear(), view.getMonth() + offset, 1);
    setView(next);
    setFocus(next < minDate ? minDate : next);
  }

  function pick(d: Date): void {
    if (d < minDate || isUnavailable?.(toISO(d))) return;
    if (!startDate || endDate || d < startDate) {
      onChange(toISO(d), "");
      return;
    }
    onChange(start, toISO(d));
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
      if (startDate && !endDate) setHover(next);
    } else if (e.key === "Escape") {
      e.preventDefault();
      close();
    }
  }

  const rangeEnd = endDate ?? (startDate && hover && hover >= startDate ? hover : null);
  const inRange = (d: Date): boolean => !!startDate && !!rangeEnd && d > startDate && d < rangeEnd;

  const months = [view, new Date(view.getFullYear(), view.getMonth() + 1, 1)];
  const canGoBack =
    new Date(view.getFullYear(), view.getMonth(), 1) >
    new Date(minDate.getFullYear(), minDate.getMonth(), 1);

  const hasValue = !!startDate;
  const valueText = hasValue ? formatRange(start, end) : placeholder;
  const status = !startDate
    ? "Choose a start date"
    : !endDate
      ? "Now choose an end date"
      : `${longFmt.format(startDate)} to ${longFmt.format(endDate)}`;

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <button
        ref={triggerRef}
        id={baseId}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={`${baseId}-panel`}
        onClick={() => (open ? close() : openPicker())}
        className={cn(
          "group w-full text-left",
          variant === "field"
            ? "border-border bg-surface hover:border-text/40 focus-visible:border-primary focus-visible:ring-primary/25 flex min-h-12 items-center gap-3 rounded-md border px-3.5 py-2 outline-none focus-visible:ring-4"
            : "flex h-full items-center gap-3 outline-none",
        )}
      >
        <CalendarIcon className="text-textMuted h-5 w-5 shrink-0" />
        <span className="min-w-0 flex-1">
          {variant === "bare" ? (
            <span className="text-textMuted block text-sm font-semibold">{label}</span>
          ) : (
            <span className="sr-only">{label}: </span>
          )}
          <span
            className={cn(
              "block truncate text-base",
              hasValue ? "text-text font-medium" : "text-textMuted",
            )}
          >
            {valueText}
          </span>
        </span>
      </button>

      {open ? (
        <>
          {/* Dim the page behind the bottom sheet on small screens. */}
          <div className="bg-ink/40 fixed inset-0 z-40 sm:hidden" aria-hidden />
          <div
            ref={panelRef}
            id={`${baseId}-panel`}
            role="dialog"
            aria-label={`Choose ${label.toLowerCase()}`}
            className={cn(
              "bg-surface border-border shadow-lift z-50 border",
              "p-fl-m fixed inset-x-0 bottom-0 max-h-[88svh] overflow-y-auto rounded-t-2xl",
              alignEnd ? "sm:right-0 sm:left-auto" : "sm:right-auto sm:left-0",
              "sm:absolute sm:top-[calc(100%+0.5rem)] sm:bottom-auto sm:max-h-none sm:w-[min(44rem,calc(100vw-2*var(--gutter)))] sm:rounded-2xl",
            )}
          >
            <div className="bg-surface sticky -top-[var(--space-m)] z-10 -mx-1 mb-3 flex items-center justify-between gap-3 px-1 py-1 sm:static">
              <p aria-live="polite" className="text-text text-base font-semibold">
                {status}
              </p>
              <div className="flex gap-1">
                <NavButton
                  label="Previous month"
                  disabled={!canGoBack}
                  onClick={() => showMonth(-1)}
                  dir="prev"
                />
                <NavButton label="Next month" onClick={() => showMonth(1)} dir="next" />
              </div>
            </div>

            <div
              className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,17.5rem),1fr))] gap-x-8 gap-y-6"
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
                  inRange={inRange}
                  onPick={pick}
                  onHover={(d) => startDate && !endDate && setHover(d)}
                  onFocusDay={setFocus}
                  isUnavailable={isUnavailable}
                />
              ))}
            </div>

            <div className="border-border bg-surface sticky -bottom-[var(--space-m)] mt-4 -mb-[var(--space-m)] flex items-center justify-between gap-3 border-t pt-4 pb-[var(--space-m)] sm:static sm:mb-0 sm:pb-0">
              <button
                type="button"
                className="text-text hover:bg-muted rounded-md px-3 py-2 text-base font-semibold underline underline-offset-4 disabled:opacity-40"
                disabled={!hasValue}
                onClick={() => {
                  onChange("", "");
                  setHover(null);
                }}
              >
                Clear dates
              </button>
              <button
                type="button"
                className="bg-primary hover:bg-primaryHover min-h-11 rounded-md px-6 text-base font-semibold text-white"
                onClick={() => close()}
              >
                Done
              </button>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}

function Month({
  month,
  minDate,
  focus,
  start,
  end,
  inRange,
  onPick,
  onHover,
  onFocusDay,
  isUnavailable,
}: {
  isUnavailable?: (iso: string) => boolean;
  month: Date;
  minDate: Date;
  focus: Date;
  start: Date | null;
  end: Date | null;
  inRange: (d: Date) => boolean;
  onPick: (d: Date) => void;
  onHover: (d: Date) => void;
  onFocusDay: (d: Date) => void;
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
      <p className="mb-2 text-center text-base font-semibold">{title}</p>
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
                const unavailable = !!isUnavailable?.(toISO(d));
                const disabled = d < minDate || unavailable;
                const isStart = sameDay(d, start);
                const isEnd = sameDay(d, end);
                const mid = inRange(d);
                const selected = isStart || isEnd;
                return (
                  <td
                    key={di}
                    className={cn(
                      "p-0",
                      mid && "bg-muted",
                      isStart &&
                        end &&
                        !sameDay(start, end) &&
                        "to-muted bg-gradient-to-r from-transparent from-50% to-50%",
                      isEnd &&
                        start &&
                        !sameDay(start, end) &&
                        "from-muted bg-gradient-to-r from-50% to-transparent to-50%",
                    )}
                  >
                    <button
                      type="button"
                      data-date={toISO(d)}
                      tabIndex={sameDay(d, focus) ? 0 : -1}
                      disabled={disabled}
                      aria-label={`${longFmt.format(d)}${unavailable ? ", not available" : ""}`}
                      aria-pressed={selected}
                      onClick={() => onPick(d)}
                      onMouseEnter={() => onHover(d)}
                      onFocus={() => onFocusDay(d)}
                      className={cn(
                        "tabular mx-auto flex aspect-square w-full max-w-12 min-w-11 items-center justify-center rounded-full text-base outline-none",
                        "focus-visible:ring-primary focus-visible:ring-2 focus-visible:ring-offset-1",
                        disabled && "text-textMuted/50 cursor-not-allowed line-through",
                        !disabled && !selected && "hover:border-text border border-transparent",
                        selected && "bg-text font-semibold text-white",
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
      className="hover:bg-muted border-border flex h-11 w-11 items-center justify-center rounded-full border disabled:opacity-30"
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
