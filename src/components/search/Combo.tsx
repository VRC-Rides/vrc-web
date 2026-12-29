"use client";

import { useEffect, useId, useRef, useState } from "react";

import { matches } from "@/lib/search";
import { cn } from "@/lib/utils";

export interface ComboOption {
  value: string;
  label: string;
  count?: number;
}

/** The bordered field every search box uses: label on top, value below, clear hover and focus. */
export const fieldBox =
  "search-field group/field relative flex min-w-0 flex-col justify-center rounded-md border border-border bg-white px-[0.85em] py-[0.35em] text-left transition-colors hover:border-text/45 focus-within:border-primary focus-within:ring-1 focus-within:ring-primary";
export const fieldLabel = "block text-sm leading-tight font-semibold text-text";
export const fieldInput =
  "w-full min-w-0 bg-transparent leading-snug outline-none placeholder:text-textMuted";

/**
 * A text field with a list under it (cities with counts, makes with counts) that narrows as you
 * type. Free text is allowed: the search understands nicknames and small typos.
 */
export function Combo({
  id,
  label,
  value,
  onChange,
  options,
  placeholder,
  name,
  emptyText = "Nothing matches. Search anyway and we'll look for it.",
  className,
  suggest,
  leading,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: ComboOption[];
  placeholder?: string;
  name?: string;
  emptyText?: string;
  className?: string;
  /** Asked (after a short pause) for more choices as you type; its answer replaces the list. */
  suggest?: (typed: string) => Promise<ComboOption[]>;
  /** A first choice in the list that does something instead of filling the field, such as "Use my location". */
  leading?: { label: string; busy?: boolean; onSelect: () => void };
}): JSX.Element {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [typed, setTyped] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const [remote, setRemote] = useState<ComboOption[] | null>(null);
  // The lookup request itself failed. That is not the same as "nothing matches".
  const [failed, setFailed] = useState(false);
  const asking = Boolean(suggest) && typed && value.trim().length >= 2;
  const shown = (
    (asking ? remote : null) ?? options.filter((o) => !typed || matches(o.label, value))
  ).slice(0, 12);

  useEffect(() => {
    const text = value.trim();
    if (!suggest || !typed || text.length < 2) return;
    let current = true;
    const timer = setTimeout(() => {
      suggest(text)
        .then((found) => {
          if (!current) return;
          setFailed(false);
          setRemote(found.length ? found : null);
        })
        .catch(() => {
          if (!current) return;
          setFailed(true);
          setRemote(null);
        });
    }, 200);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [value, typed, suggest]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent): void => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  function choose(o: ComboOption): void {
    onChange(o.value);
    setTyped(false);
    setOpen(false);
    setActive(-1);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>): void {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((a) => Math.min(shown.length - 1, a + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === "Enter" && open && active >= 0 && shown[active]) {
      e.preventDefault();
      choose(shown[active]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div ref={root} className={cn("relative min-w-0", className)}>
      <label htmlFor={id} className={fieldBox}>
        <span className={fieldLabel}>{label}</span>
        <input
          id={id}
          name={name}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
          autoComplete="off"
          className={fieldInput}
          placeholder={placeholder}
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            setTyped(true);
            setOpen(true);
            setActive(-1);
          }}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onKeyDown={onKeyDown}
        />
      </label>
      {open ? (
        <ul
          id={listId}
          role="listbox"
          aria-label={label}
          className="border-border absolute top-[calc(100%+0.35em)] left-0 z-40 max-h-[min(22em,55svh)] w-full min-w-[15em] overflow-y-auto rounded-md border bg-white py-[0.3em] shadow-lg"
        >
          {leading ? (
            <li
              role="option"
              aria-selected={false}
              data-testid="combo-leading"
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => {
                setOpen(false);
                leading.onSelect();
              }}
              className="border-border text-primary hover:bg-muted cursor-pointer border-b px-[0.85em] py-[0.45em] font-semibold"
            >
              {leading.busy ? "Finding your location\u2026" : leading.label}
            </li>
          ) : null}
          {failed && asking ? (
            <li className="text-textMuted px-[0.85em] py-[0.45em] text-sm">
              Could not look up towns. You can still search.
            </li>
          ) : null}
          {shown.length ? (
            shown.map((o, i) => (
              <li
                key={o.value + o.label}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                onPointerDown={(e) => e.preventDefault()}
                onClick={() => choose(o)}
                onMouseEnter={() => setActive(i)}
                className={cn(
                  "flex cursor-pointer items-baseline justify-between gap-4 px-[0.85em] py-[0.45em]",
                  i === active && "bg-muted",
                )}
              >
                <span>{o.label}</span>
                {typeof o.count === "number" && o.count > 0 ? (
                  <span className="text-textMuted tabular text-sm">
                    {o.count} {o.count === 1 ? "car" : "cars"}
                  </span>
                ) : null}
              </li>
            ))
          ) : failed && asking ? null : (
            <li className="text-textMuted px-[0.85em] py-[0.45em] text-sm">{emptyText}</li>
          )}
        </ul>
      ) : null}
    </div>
  );
}
