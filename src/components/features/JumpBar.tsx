"use client";

import { useEffect, useState } from "react";

import { buttonClass } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

/**
 * On phones and small tablets, a slim bar at the bottom of the screen while the booking or offer box is off screen: the price
 * and one button that jumps to the box. It is the last thing in the page content and sticks to the
 * bottom edge, so it stops above the footer and takes its own space instead of hiding content.
 */
export function JumpBar({
  targetId,
  price,
  note,
  label,
}: {
  targetId: string;
  price: string;
  note?: string;
  label: string;
}): JSX.Element {
  const [show, setShow] = useState(false);

  useEffect(() => {
    // Checked on every scroll and resize, finding the box each time: the car page can replace
    // the box element after it loads, and a watcher on the old one never saw it again. A box
    // just below the screen edge counts as in view, so the bar does not sit over the photos on
    // a laptop when the box is one short scroll away.
    let frame = 0;
    const check = (): void => {
      frame = 0;
      const box = document.getElementById(targetId);
      if (!box || !box.isConnected) return setShow(false);
      const r = box.getBoundingClientRect();
      setShow(r.bottom < 0 || r.top > window.innerHeight * 1.25);
    };
    const queue = (): void => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    check();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    // The box can appear after the page is already scrolled (slow load, or the browser restoring the
    // place on Back); nothing scrolls after that, so check again whenever the page's layout changes.
    const layout = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(queue);
    layout?.observe(document.body);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      layout?.disconnect();
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
    };
  }, [targetId]);

  function jump(): void {
    const box = document.getElementById(targetId);
    if (!box) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    box.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
    box
      .querySelector<HTMLElement>("button, a[href], input, select, textarea")
      ?.focus({ preventScroll: true });
  }

  return (
    <div
      data-testid="jump-bar"
      aria-hidden={!show}
      className={cn(
        "border-border sticky bottom-0 z-30 border-t bg-white min-[56rem]:hidden",
        show ? "" : "hidden",
      )}
    >
      <div className="px-gutter flex items-center justify-between gap-4 py-[max(0.55rem,0.7vw)]">
        <p className="min-w-0">
          <span className="font-serif text-[length:var(--step-2)] font-medium">{price}</span>
          {note ? <span className="text-textMuted"> {note}</span> : null}
        </p>
        <button
          type="button"
          onClick={jump}
          tabIndex={show ? 0 : -1}
          className={buttonClass("primary", "md", "shrink-0")}
        >
          {label}
        </button>
      </div>
    </div>
  );
}
