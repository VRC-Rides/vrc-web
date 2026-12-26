import Link from "next/link";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * The flat search strip from the design: Rent or Buy, where, dates, Search cars, in one row
 * with thin dividers on a computer, and stacked fields on a phone. Shared by the home page
 * (which searches with JavaScript) and the search pages (a plain GET form).
 */
export function stripGrid(mode: "rent" | "buy"): string {
  return cn(
    "grid items-stretch min-[56rem]:border-0",
    mode === "rent"
      ? "min-[56rem]:grid-cols-[auto_minmax(0,1.5fr)_minmax(0,1fr)_auto]"
      : "min-[56rem]:grid-cols-[auto_minmax(0,1fr)_auto]",
  );
}

/** One labelled field: a divider on its left on a computer, a line under it on a phone. */
export function StripField({
  htmlFor,
  label,
  children,
}: {
  htmlFor?: string;
  label?: string;
  children: ReactNode;
}): JSX.Element {
  return (
    <div className="border-border focus-within:bg-muted/60 min-w-0 border-b py-[calc(0.85*var(--u))] min-[56rem]:border-b-0 min-[56rem]:border-l min-[56rem]:px-[max(1.1rem,1.7vw)] min-[56rem]:py-[max(1rem,1.35vw)]">
      {label ? (
        <label htmlFor={htmlFor} className="block text-sm font-semibold">
          {label}
        </label>
      ) : null}
      {children}
    </div>
  );
}

export const stripInput =
  "w-full bg-transparent text-[length:calc(var(--step-0)*1.06)] outline-none placeholder:text-textMuted";

export const stripButton =
  "bg-primary hover:bg-primaryHover mt-[calc(1.1*var(--u))] min-h-12 rounded-md px-[2.4em] py-[1.15em] font-semibold leading-none text-white transition-colors min-[56rem]:mt-0 min-[56rem]:self-center";

const modeItem = "border-b-[3px] py-[0.35em] transition-colors";
const modeOn = "border-primary font-bold text-text";
const modeOff = "border-transparent font-medium text-textMuted hover:text-text";

/** Rent or Buy. As links on the search pages, as a toggle on the home page. */
export function ModeSwitch({
  mode,
  onChange,
}: {
  mode: "rent" | "buy";
  onChange?: (mode: "rent" | "buy") => void;
}): JSX.Element {
  const items = [
    { value: "rent", label: "Rent", href: "/vehicles" },
    { value: "buy", label: "Buy", href: "/buy" },
  ] as const;
  return (
    <div
      role={onChange ? "radiogroup" : undefined}
      aria-label="Rent or buy"
      className="flex items-center gap-[1.6em] pb-[calc(0.4*var(--u))] min-[56rem]:pr-[2.4em] min-[56rem]:pb-0"
    >
      {items.map((it) =>
        onChange ? (
          <button
            key={it.value}
            type="button"
            role="radio"
            aria-checked={mode === it.value}
            onClick={() => onChange(it.value)}
            className={cn(modeItem, mode === it.value ? modeOn : modeOff)}
          >
            {it.label}
          </button>
        ) : (
          <Link
            key={it.value}
            href={it.href}
            aria-current={mode === it.value ? "page" : undefined}
            className={cn(modeItem, mode === it.value ? modeOn : modeOff)}
          >
            {it.label}
          </Link>
        ),
      )}
    </div>
  );
}
