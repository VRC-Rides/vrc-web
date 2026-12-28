"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";

/**
 * The cars on the first screen of the home page: as many whole cars as fit between the top of the list
 * and the bottom of the window, always in whole rows, never a car cut off by the bottom edge. A window
 * too short for even one row still shows one whole row, starting fully below the fold. The rest of the cars are on the
 * results page. Measured again whenever the window or the text size changes.
 */
export function FitCards({ children }: { children: ReactNode }): JSX.Element {
  const grid = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = grid.current;
    if (!el) return;
    const fit = (): void => {
      const cards = Array.from(el.children) as HTMLElement[];
      for (const c of cards) c.style.display = "";
      el.style.paddingTop = "";
      const room = window.visualViewport?.height ?? window.innerHeight;
      const fits = cards.filter((c) => c.getBoundingClientRect().bottom <= room + 0.5).length;
      const top = cards[0]?.getBoundingClientRect().top;
      const cols = cards.filter((c) => c.getBoundingClientRect().top === top).length || 1;
      const rowsOnly = fits >= cols ? Math.floor(fits / cols) * cols : cols;
      cards.forEach((c, i) => {
        if (i >= rowsOnly) c.style.display = "none";
      });
      // Not even one row fits: the first row starts fully below the fold, never peeking in.
      if (fits < cols && top !== undefined && top < room)
        el.style.paddingTop = `${Math.ceil(room - top)}px`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(document.documentElement);
    window.addEventListener("resize", fit);
    document.fonts?.ready.then(fit).catch(() => undefined);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, []);

  return (
    <div ref={grid} className="grid-cards" data-testid="home-cars">
      {children}
    </div>
  );
}
