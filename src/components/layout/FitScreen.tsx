"use client";

import Link from "next/link";
import { useLayoutEffect, useState, type ReactNode } from "react";

import { Navbar } from "@/components/layout/Navbar";
import { ROUTES } from "@/lib/constants";

/** Height of what is really visible: shrinks when a phone keyboard opens. Falls back to the window. */
function visibleHeight(): number {
  return Math.round(window.visualViewport?.height ?? window.innerHeight);
}

/**
 * A page that is exactly one screen tall: the menu bar, the content (which takes whatever is left) and
 * a one-line footer (left out when the window is short, so the form gets the room). Used for sign-up, log in and checkout, where each step must fit without scrolling.
 * It follows the visible height, so a phone keyboard shrinks it and the button stays above the keyboard.
 */
export function FitScreen({ children }: { children: ReactNode }): JSX.Element {
  const [box, setBox] = useState<{ height: number; top: number } | null>(null);

  useLayoutEffect(() => {
    const banner = (): number =>
      document.querySelector<HTMLElement>(".env-banner")?.offsetHeight ?? 0;
    const update = (): void => {
      setBox({ height: visibleHeight() - banner(), top: window.visualViewport?.offsetTop ?? 0 });
      // A phone that scrolled the page to show a field: the screen is one page, put it back.
      if (window.scrollY && !document.activeElement?.matches("input,textarea,select"))
        window.scrollTo(0, 0);
    };
    update();
    const vv = window.visualViewport;
    window.addEventListener("resize", update);
    vv?.addEventListener("resize", update);
    vv?.addEventListener("scroll", update);
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      window.removeEventListener("resize", update);
      vv?.removeEventListener("resize", update);
      vv?.removeEventListener("scroll", update);
      html.style.overflow = before;
    };
  }, []);

  return (
    <div
      className="bg-bg text-text flex flex-col overflow-hidden"
      style={{ height: box ? `${box.height}px` : "calc(100dvh - var(--banner-h))" }}
      data-testid="fit-screen"
    >
      <Navbar />
      <main id="main-content" tabIndex={-1} className="flex min-h-0 flex-1 flex-col outline-none">
        {children}
      </main>
      <footer
        role="contentinfo"
        className="border-border text-textMuted px-gutter flex shrink-0 flex-wrap items-center justify-between gap-x-4 border-t py-1.5 [@media(max-height:30rem)]:hidden"
      >
        <span>VRC Rides</span>
        <nav aria-label="Legal" className="flex gap-4">
          <Link href={ROUTES.TERMS} className="hover:underline">
            Terms
          </Link>
          <Link href={ROUTES.PRIVACY} className="hover:underline">
            Privacy
          </Link>
          <Link href={ROUTES.CONTACT} className="hover:underline">
            Contact
          </Link>
        </nav>
      </footer>
    </div>
  );
}
