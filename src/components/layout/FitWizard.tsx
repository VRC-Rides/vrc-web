"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";

import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export interface WizardPart {
  key: string;
  node: ReactNode;
  /** A short field that may sit beside another one when the width allows (two across at most). */
  cell?: boolean;
  /** A note that belongs to what follows: never left alone at the bottom of a page. */
  glue?: boolean;
}
export interface WizardSection {
  id: string;
  title: string;
  /** Questions in order. When they do not all fit the space, they are shared over more pages. */
  parts: WizardPart[];
}
interface Page {
  id: string;
  section: number;
  /** 1-based position inside the section, and how many pages the section needs now. */
  nth: number;
  of: number;
  keys: string[];
}

/**
 * One page per section until measured; then a section that does not fit is shared over more pages.
 * Cells sit `cols` across, so a row is as tall as its tallest cell and a page break never splits a row.
 */
export function planPages(
  sections: WizardSection[],
  heights: Record<string, number>,
  avail: number,
  gap: number,
  cols: number,
): Page[] {
  const pages: Page[] = [];
  sections.forEach((s, si) => {
    const rows: { keys: string[]; h: number; cells: boolean; glue: boolean }[] = [];
    for (const p of s.parts) {
      const ph = heights[p.key] ?? 0;
      const row = rows[rows.length - 1];
      if (p.cell && row?.cells && row.keys.length < cols) {
        row.keys.push(p.key);
        row.h = Math.max(row.h, ph);
      } else rows.push({ keys: [p.key], h: ph, cells: !!p.cell, glue: !!p.glue });
    }
    const groups: string[][] = [];
    let cur: typeof rows = [];
    let h = 0;
    for (const r of rows) {
      const add = (cur.length ? gap : 0) + r.h;
      if (cur.length && avail > 0 && h + add > avail) {
        // A note stays with what it introduces.
        const keep: typeof rows = [];
        while (cur.length > 1 && cur[cur.length - 1].glue) keep.unshift(cur.pop()!);
        groups.push(cur.flatMap((x) => x.keys));
        cur = keep;
        h = cur.reduce((a, x, i) => a + (i ? gap : 0) + x.h, 0);
      }
      h += (cur.length ? gap : 0) + r.h;
      cur.push(r);
    }
    const curKeys = cur.flatMap((x) => x.keys);
    if (curKeys.length || !groups.length) groups.push(curKeys);
    groups.forEach((keys, gi) =>
      pages.push({
        id: gi === 0 ? s.id : `${s.id}-${gi + 1}`,
        section: si,
        nth: gi + 1,
        of: groups.length,
        keys,
      }),
    );
  });
  return pages;
}

/** First field of the page that does not pass the browser's own checks (required, type, pattern). */
function firstInvalid(root: ParentNode): HTMLInputElement | null {
  for (const el of Array.from(root.querySelectorAll<HTMLInputElement>("input,select,textarea")))
    if (!el.checkValidity()) return el;
  return null;
}

/**
 * Questions as short steps. Every step fits the space the person really has (no fixed sizes): the
 * questions of a section are measured, and when they do not fit together they are shared over more
 * pages. Each question stays mounted (hidden when not on the page), so nothing typed or chosen is lost
 * going back and forward. The step is in the address (?step=), so the browser's Back and a refresh
 * keep it. The button bar never scrolls away. Only one question too tall for the space scrolls.
 */
export function FitWizard({
  sections,
  chrome,
  finishLabel,
  nextLabel = "Continue",
  onFinish,
  busy = false,
  error,
  finishDisabled = false,
  backLabel = "Back",
  backOnFirst = true,
  stepParam = "step",
  showProgress = true,
  title,
  extraSteps = [],
  sectionHeading = true,
  skipChecks = false,
  testId = "wizard",
  footer,
  snug = false,
}: {
  sections: WizardSection[];
  /** Pinned above the questions on every step (e.g. the car, dates and total). */
  chrome?: ReactNode;
  finishLabel: string;
  nextLabel?: string;
  onFinish: (form: HTMLFormElement) => void | Promise<void>;
  busy?: boolean;
  error?: string | null;
  finishDisabled?: boolean;
  backLabel?: string;
  /** Show Back on the very first page too (it leaves the form). Off for log in and sign up. */
  backOnFirst?: boolean;
  stepParam?: string;
  showProgress?: boolean;
  /** Heading of the page, above the progress line. */
  title?: ReactNode;
  /** Steps that come after these on other pages (e.g. "Card"), counted in "Step 2 of 5". */
  extraSteps?: string[];
  /** Do not check the questions (they were already answered and sent). */
  skipChecks?: boolean;
  /** Show the section's title as the heading under the progress line. */
  sectionHeading?: boolean;
  testId?: string;
  /** Under the button (for example the links to sign up or reset a password). */
  footer?: ReactNode;
  /** The button follows the last question instead of sitting at the bottom of the space. */
  snug?: boolean;
}): JSX.Element {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const contentRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const pushed = useRef(0);
  const [measure, setMeasure] = useState<{
    heights: Record<string, number>;
    avail: number;
    gap: number;
    cols: number;
    /** The least height that shows the tallest question whole, with the top and the button bar. */
    floor: number;
  }>({ heights: {}, avail: 0, gap: 0, cols: 1, floor: 0 });
  const [typing, setTyping] = useState(false);
  const typingRef = useRef(false);
  const readRef = useRef<() => void>(() => undefined);

  const pages = useMemo(
    () => planPages(sections, measure.heights, measure.avail, measure.gap, measure.cols),
    [sections, measure],
  );

  const stepId = search.get(stepParam) ?? "";
  const index = useMemo(() => {
    const exact = pages.findIndex((p) => p.id === stepId);
    if (exact >= 0) return exact;
    const base = stepId.replace(/-\d+$/, "");
    const inSection = pages.findIndex((p) => p.id === base);
    return inSection >= 0 ? inSection : 0;
  }, [pages, stepId]);
  const page = pages[index];
  const last = index === pages.length - 1;
  const section = sections[page?.section ?? 0];
  const sectionCount = sections.length + extraSteps.length;

  const goTo = useCallback(
    (id: string, how: "push" | "replace") => {
      const params = new URLSearchParams(search.toString());
      params.set(stepParam, id);
      const url = `${pathname}?${params.toString()}`;
      if (how === "push") {
        pushed.current += 1;
        router.push(url, { scroll: false });
      } else router.replace(url, { scroll: false });
    },
    [pathname, router, search, stepParam],
  );

  // Measure every question, and the room there is, whenever either changes.
  useLayoutEffect(() => {
    const content = contentRef.current;
    const inner = innerRef.current;
    if (!content || !inner) return;
    const read = (): void => {
      if (typingRef.current) return; // never rearrange the page under a finger or a keyboard
      const heights: Record<string, number> = {};
      inner.querySelectorAll<HTMLElement>("[data-part]").forEach((el) => {
        heights[el.dataset.part!] = Math.ceil(el.offsetHeight);
      });
      const cs = getComputedStyle(content);
      const avail = Math.floor(
        content.clientHeight -
          parseFloat(cs.paddingTop) -
          parseFloat(cs.paddingBottom) -
          (snug && barRef.current
            ? barRef.current.offsetHeight + parseFloat(getComputedStyle(barRef.current).marginTop)
            : 0),
      );
      const ics = getComputedStyle(inner);
      const gap = parseFloat(ics.rowGap) || 0;
      // Two fields across when each gets at least 13 units of width (the unit grows with the text).
      const unit = (parseFloat(ics.fontSize) || 16) / 0.92;
      const cols = inner.clientWidth >= 2 * 13 * unit + gap ? 2 : 1;
      // Even with very large text in a very short window, the tallest question stays whole: the form
      // keeps at least this height, and the page scrolls instead (the button bar stays on screen).
      const tallest = Math.max(0, ...Object.values(heights));
      const pad = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
      const floor = Math.ceil(
        (headRef.current?.offsetHeight ?? 0) + tallest + pad + (barRef.current?.offsetHeight ?? 0),
      );
      setMeasure((m) => {
        const same =
          m.floor === floor &&
          m.avail === avail &&
          m.gap === gap &&
          m.cols === cols &&
          Object.keys(heights).length === Object.keys(m.heights).length &&
          Object.entries(heights).every(([k, v]) => m.heights[k] === v);
        return same ? m : { heights, avail, gap, cols, floor };
      });
    };
    readRef.current = read;
    read();
    const ro = new ResizeObserver(read);
    ro.observe(content);
    if (barRef.current) ro.observe(barRef.current);
    inner.querySelectorAll("[data-part]").forEach((el) => ro.observe(el));
    const mo = new MutationObserver(() => {
      ro.disconnect();
      ro.observe(content);
      if (barRef.current) ro.observe(barRef.current);
      inner.querySelectorAll("[data-part]").forEach((el) => ro.observe(el));
      read();
    });
    mo.observe(inner, { childList: true, subtree: true });
    document.fonts?.ready.then(read).catch(() => undefined);
    return () => {
      ro.disconnect();
      mo.disconnect();
    };
    // `snug` is fixed for the life of the form.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // While a field has the keyboard, the page keeps its shape (the questions may scroll instead).
  useEffect(() => {
    const form = formRef.current;
    if (!form) return;
    const settle = (): void => {
      window.setTimeout(() => {
        const active = document.activeElement;
        const inside = !!active && form.contains(active) && active.matches("input,textarea,select");
        typingRef.current = inside;
        setTyping(inside);
      }, 120);
    };
    const onIn = (): void => {
      typingRef.current = true;
      setTyping(true);
    };
    form.addEventListener("focusin", onIn);
    form.addEventListener("focusout", settle);
    return () => {
      form.removeEventListener("focusin", onIn);
      form.removeEventListener("focusout", settle);
    };
  }, []);
  // Keyboard closed: measure again at once.
  useEffect(() => {
    if (!typing) readRef.current();
  }, [typing]);

  // Keep the questions of other pages out of reach: hidden, and not tabbable.
  const visible = new Set(page?.keys ?? []);

  function validateHere(): boolean {
    const root = innerRef.current;
    if (!root) return true;
    for (const key of page?.keys ?? []) {
      const el = root.querySelector(`[data-part="${key}"]`);
      const bad = el ? firstInvalid(el) : null;
      if (bad) {
        bad.reportValidity();
        return false;
      }
    }
    return true;
  }

  function jumpToInvalid(): boolean {
    const root = innerRef.current;
    const bad = root ? firstInvalid(root) : null;
    if (!bad) return false;
    const key = bad.closest<HTMLElement>("[data-part]")?.dataset.part;
    const target = pages.find((p) => key && p.keys.includes(key));
    if (target && target.id !== page?.id) {
      goTo(target.id, "replace");
      window.setTimeout(() => bad.reportValidity(), 60);
    } else bad.reportValidity();
    return true;
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    if (busy) return;
    if (!skipChecks && !validateHere()) return;
    if (!last) {
      goTo(pages[index + 1].id, "push");
      return;
    }
    if (!skipChecks && jumpToInvalid()) return;
    await onFinish(formRef.current!);
  }

  function back(): void {
    if (index === 0 || pushed.current === 0) {
      if (index > 0) goTo(pages[index - 1].id, "replace");
      else router.back();
      return;
    }
    pushed.current -= 1;
    router.back();
  }

  const progress =
    sectionCount > 1
      ? `Step ${(page?.section ?? 0) + 1} of ${sectionCount}: ${section?.title ?? ""}${
          page && page.of > 1 ? ` (${page.nth} of ${page.of})` : ""
        }`
      : pages.length > 1
        ? `Step ${index + 1} of ${pages.length}`
        : null;
  const segments = sectionCount > 1 ? sectionCount : pages.length;
  const segment = sectionCount > 1 ? (page?.section ?? 0) : index;

  const bar = (
    <div
      ref={barRef}
      className={cn(
        "bg-bg sticky bottom-0 z-10 shrink-0 py-[var(--space-xs)]",
        snug ? "" : "border-border px-gutter border-t",
      )}
    >
      {error ? (
        <p
          role="alert"
          className="text-danger border-border bg-bg px-gutter absolute inset-x-0 bottom-full border-t py-1 font-medium"
        >
          {error}
        </p>
      ) : null}
      <div className="flex items-center gap-3">
        {backOnFirst || index > 0 ? (
          <Button type="button" variant="secondary" onClick={back}>
            {backLabel}
          </Button>
        ) : null}
        <Button
          type="submit"
          className={cn(
            "min-w-0 flex-1 leading-tight whitespace-normal",
            // Alone, the button lines up with the fields above it; beside Back it keeps to the right.
            backOnFirst || index > 0 ? "ml-auto max-w-[calc(24*var(--u))]" : "w-full",
          )}
          loading={busy}
          disabled={last && finishDisabled}
        >
          {last ? finishLabel : nextLabel}
        </Button>
      </div>
      {footer ? <div className="mt-1">{footer}</div> : null}
    </div>
  );

  return (
    <form
      ref={formRef}
      onSubmit={(e) => void onSubmit(e)}
      noValidate
      className="flex max-h-[calc(64*var(--u))] min-h-0 flex-1 flex-col"
      style={{ minHeight: measure.floor || undefined }}
      data-testid={testId}
      data-step={page?.id}
      data-room={`${measure.avail}/${measure.gap}/${measure.cols}`}
    >
      <div ref={headRef} className="px-gutter shrink-0 pt-[var(--space-xs)]">
        {chrome}
        {title}
        {showProgress && progress ? (
          <div className="mt-[var(--space-xs)]" data-testid="wizard-progress">
            <p className="text-textMuted" aria-live="polite">
              {progress}
            </p>
            <div className="mt-1 flex gap-1" aria-hidden>
              {Array.from({ length: segments }, (_, i) => (
                <span
                  key={i}
                  className={cn("h-[3px] flex-1", i <= segment ? "bg-primary" : "bg-text/10")}
                />
              ))}
            </div>
          </div>
        ) : null}
        {sectionHeading && section ? (
          <h1 className="t-card mt-[var(--space-xs)]">{section.title}</h1>
        ) : null}
      </div>
      <div
        ref={contentRef}
        className="px-gutter min-h-0 flex-1 overflow-y-auto py-[var(--space-xs)]"
        data-testid="wizard-content"
      >
        <div
          ref={innerRef}
          className="gap-fl-s relative grid overflow-clip [overflow-clip-margin:8px]"
          style={{ gridTemplateColumns: `repeat(${measure.cols}, minmax(0, 1fr))` }}
        >
          {sections.flatMap((s) =>
            s.parts.map((p) => {
              const on = visible.has(p.key);
              return (
                <div
                  key={p.key}
                  data-part={p.key}
                  data-on={on || undefined}
                  inert={!on}
                  aria-hidden={!on}
                  className={
                    on
                      ? p.cell
                        ? ""
                        : "col-span-full"
                      : "pointer-events-none invisible absolute top-0 left-0"
                  }
                  // A question waiting on another page is measured at the width it will have.
                  style={
                    on
                      ? undefined
                      : {
                          width: p.cell
                            ? `calc((100% - ${measure.cols - 1} * ${measure.gap}px) / ${measure.cols})`
                            : "100%",
                        }
                  }
                >
                  {p.node}
                </div>
              );
            }),
          )}
        </div>
        {snug ? bar : null}
      </div>
      {snug ? null : bar}
    </form>
  );
}
