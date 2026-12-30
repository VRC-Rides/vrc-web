"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from "react";

import { FormError, TextArea } from "@/components/common/Fields";
import { Button } from "@/components/ui/Button";
import { useAction } from "@/hooks/useLoad";
import { cn } from "@/lib/utils";

/** The list's filters, sort and page live in the address, so a link or a refresh keeps them. */
export function useListParams(defaults: Record<string, string>): {
  params: Record<string, string>;
  set: (patch: Record<string, string | number>) => void;
} {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const params: Record<string, string> = { ...defaults };
  for (const key of Object.keys(defaults)) {
    const v = search.get(key);
    if (v !== null) params[key] = v;
  }
  const set = useCallback(
    (patch: Record<string, string | number>) => {
      const next = new URLSearchParams(search.toString());
      for (const [k, v] of Object.entries(patch)) {
        if (String(v) === "" || String(v) === defaults[k]) next.delete(k);
        else next.set(k, String(v));
        // Any change except the page itself starts again at page 1.
        if (k !== "page") next.delete("page");
      }
      const text = next.toString();
      router.replace(text ? `${pathname}?${text}` : pathname);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [search, pathname, router],
  );
  return { params, set };
}

export interface Column<T> {
  key: string;
  label: string;
  /** The API's sort name; makes the heading a sort button. */
  sort?: string;
  render: (row: T) => ReactNode;
}

/**
 * A table that turns into one compact card per row only when its columns no longer fit the space
 * it has (measured, not a fixed width). The first column opens the row.
 */
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  rowHref,
  sort,
  onSort,
  label,
}: {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string | number;
  rowHref?: (row: T) => string;
  /** Current sort, "-name" for descending. */
  sort?: string;
  onSort?: (sort: string) => void;
  label: string;
}): JSX.Element {
  const sortable = onSort ? columns.filter((c) => c.sort) : [];
  const host = useRef<HTMLDivElement>(null);
  const table = useRef<HTMLTableElement>(null);
  const [cards, setCards] = useState(false);
  // How wide the table needs to be; learned in table mode, kept while it shows as cards.
  const needed = useRef(0);
  useLayoutEffect(() => {
    const box = host.current;
    if (!box) return;
    const decide = (): void => {
      const room = box.clientWidth;
      const t = table.current;
      if (t && !cards) {
        needed.current = t.scrollWidth;
        setCards(t.scrollWidth > room + 1);
      } else {
        setCards(needed.current > room + 1);
      }
    };
    decide();
    const ro = new ResizeObserver(decide);
    ro.observe(box);
    return () => ro.disconnect();
  }, [rows, columns.length, cards]);
  return (
    <div ref={host} className="rtable-box">
      {cards && sortable.length ? (
        // On a phone the headings are hidden, so the sort is a plain choice above the cards.
        <label className="mb-3 block text-sm">
          <span className="text-textMuted mb-1 block">Sort by</span>
          <select
            className="border-border bg-surface w-full rounded border px-3 py-2"
            value={sort ?? ""}
            onChange={(e) => onSort?.(e.target.value)}
          >
            {!sort ? <option value="">Default</option> : null}
            {sortable.flatMap((c) => [
              <option key={c.sort} value={c.sort}>
                {c.label}, earliest or lowest first
              </option>,
              <option key={`-${c.sort}`} value={`-${c.sort}`}>
                {c.label}, latest or highest first
              </option>,
            ])}
          </select>
        </label>
      ) : null}
      <table ref={table} className={cn("rtable", cards && "rtable-cards")} aria-label={label}>
        <thead>
          <tr>
            {columns.map((c) => {
              const active = c.sort && sort?.replace(/^-/, "") === c.sort;
              const desc = sort?.startsWith("-");
              return (
                <th
                  key={c.key}
                  scope="col"
                  aria-sort={active ? (desc ? "descending" : "ascending") : undefined}
                >
                  {c.sort && onSort ? (
                    <button
                      type="button"
                      className="hover:text-text font-semibold"
                      onClick={() => onSort(active && !desc ? `-${c.sort}` : (c.sort as string))}
                    >
                      {c.label}
                      {active ? (desc ? " (down)" : " (up)") : ""}
                    </button>
                  ) : (
                    c.label
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={rowKey(row)}>
              {columns.map((c, i) => (
                <td key={c.key} data-label={c.label}>
                  {i === 0 && rowHref ? (
                    <Link className="link font-medium" href={rowHref(row)}>
                      {c.render(row)}
                    </Link>
                  ) : (
                    c.render(row)
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Pager({
  page,
  pages,
  count,
  onPage,
}: {
  page: number;
  pages: number;
  count: number;
  onPage: (p: number) => void;
}): JSX.Element {
  return (
    <nav
      aria-label="Pages"
      className="mt-fl-s flex flex-wrap items-center justify-between gap-3 text-sm"
    >
      <span className="text-textMuted">
        {count} {count === 1 ? "result" : "results"}, page {page} of {pages}
      </span>
      <span className="flex gap-2">
        <Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          Previous
        </Button>
        <Button
          size="sm"
          variant="secondary"
          disabled={page >= pages}
          onClick={() => onPage(page + 1)}
        >
          Next
        </Button>
      </span>
    </nav>
  );
}

/** A row of filters; each child is one field. Wraps on any width. */
export function FilterBar({ children }: { children: ReactNode }): JSX.Element {
  return (
    <div className="mb-fl-s grid grid-cols-[repeat(auto-fit,minmax(min(100%,12rem),1fr))] items-end gap-3">
      {children}
    </div>
  );
}

/**
 * One action that needs a reason: a button that opens a short form, then a confirm button.
 * The reason is required and goes to the history.
 */
export function ReasonAction({
  label,
  confirmLabel,
  variant = "secondary",
  triggerVariant,
  prompt = "Reason (kept in the history)",
  onSubmit,
  disabled,
  size = "sm",
}: {
  label: string;
  confirmLabel?: string;
  variant?: "primary" | "secondary" | "danger" | "ghost";
  /** How the button that opens the form looks; the confirm button keeps `variant`. */
  triggerVariant?: "primary" | "secondary" | "danger" | "ghost";
  prompt?: string;
  onSubmit: (reason: string) => Promise<unknown>;
  disabled?: boolean;
  size?: "sm" | "md";
}): JSX.Element {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const { busy, error, run, setError } = useAction();
  if (!open)
    return (
      <Button
        size={size}
        variant={triggerVariant ?? variant}
        disabled={disabled}
        onClick={() => setOpen(true)}
      >
        {label}
      </Button>
    );
  return (
    <div className="border-border bg-surface w-full max-w-xl space-y-2 border p-3">
      <TextArea
        label={prompt}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        className="min-h-16"
      />
      <FormError message={error} />
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant={variant === "secondary" ? "primary" : variant}
          loading={busy}
          disabled={!reason.trim()}
          onClick={async () => {
            if (await run(() => onSubmit(reason.trim()))) {
              setOpen(false);
              setReason("");
            }
          }}
        >
          {confirmLabel ?? label}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            setOpen(false);
            setError(null);
          }}
        >
          Cancel
        </Button>
      </div>
    </div>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }): JSX.Element {
  return (
    <div className="min-w-0">
      <dt className="text-textMuted text-sm">{label}</dt>
      <dd className="break-words">{children}</dd>
    </div>
  );
}

/** Plain facts in a grid that wraps to the width it has. */
export function Facts({ children }: { children: ReactNode }): JSX.Element {
  return (
    <dl
      className={cn(
        "grid grid-cols-[repeat(auto-fit,minmax(min(100%,13rem),1fr))] content-start gap-x-6 gap-y-3",
      )}
    >
      {children}
    </dl>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }): JSX.Element {
  return (
    <section className="space-y-fl-s">
      <h2 className="t-h3">{title}</h2>
      {children}
    </section>
  );
}
