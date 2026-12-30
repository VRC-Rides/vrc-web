"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

import { BrandBadge } from "@/components/layout/Brand";
import { buttonClass } from "@/components/ui/Button";
import { APP_NAME, MAIN_LINKS, ROUTES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/AuthProvider";

function dashboardHrefForRole(role: string | undefined): string {
  return role === "admin" ? ROUTES.ADMIN : ROUTES.DASHBOARD;
}

/**
 * The site header: a white bar with the badge hanging over its bottom edge, the main links,
 * and the account links. The links fold into a menu button only when they no longer fit: the header measures the space
 * the links really need (a hidden copy) against the space it has, so there is no fixed width.
 */
export function Navbar(): JSX.Element {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  // null until measured (the first paint shows neither menu, so nothing jumps).
  const [full, setFull] = useState<boolean | null>(null);
  const headerRef = useRef<HTMLElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const logoRef = useRef<HTMLAnchorElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const header = headerRef.current;
    const probe = measureRef.current;
    if (!header || !probe) return;
    const decide = (): void => {
      const style = getComputedStyle(header);
      const room =
        header.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      // The badge is part of the row unless it hangs over the hero (then the links' margin holds its place).
      const logo = logoRef.current;
      const logoWidth =
        logo && getComputedStyle(logo).position !== "absolute" ? logo.offsetWidth : 0;
      setFull(logoWidth + probe.offsetWidth <= room);
    };
    decide();
    const ro = new ResizeObserver(decide);
    ro.observe(header);
    ro.observe(probe);
    return () => ro.disconnect();
  }, []);

  // Wide enough for the full menu: nothing to keep open.
  const open = menuOpen && full === false;

  useEffect(() => {
    if (!open) return;
    // On a phone the open menu is a full sheet, so the page behind it does not scroll.
    const sheet = window.matchMedia("(max-width: 39.99rem)").matches;
    if (sheet) document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent): void => {
      if (e.key !== "Escape") return;
      setMenuOpen(false);
      buttonRef.current?.focus();
    };
    const onDown = (e: PointerEvent): void => {
      const t = e.target as Node;
      if (panelRef.current?.contains(t) || buttonRef.current?.contains(t)) return;
      setMenuOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  const isActive = useCallback(
    (href: string) => pathname === href || pathname.startsWith(href + "/"),
    [pathname],
  );

  const handleLogout = useCallback(async () => {
    setMenuOpen(false);
    await logout(ROUTES.HOME);
  }, [logout]);

  const account = user
    ? {
        href: dashboardHrefForRole(user.role),
        label: user.role === "admin" ? "Admin" : "My account",
      }
    : null;
  const close = (): void => setMenuOpen(false);
  // The badge hangs over the hero on the home page only; on every other page it fits in the bar.
  const hang = pathname === "/";

  const bar = (probe: boolean): JSX.Element => (
    <>
      <nav
        {...(probe ? { "aria-hidden": true, inert: true } : {})}
        className={cn(
          hang ? "ml-[max(9rem,6.4rem+7.6vw)]" : "ml-[max(1.6rem,3vw)]",
          "flex gap-[max(1.2rem,2.1vw)] font-medium whitespace-nowrap",
        )}
        aria-label="Main"
      >
        {MAIN_LINKS.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            aria-current={isActive(href) ? "page" : undefined}
            className="decoration-primary underline-offset-[0.45em] hover:underline aria-[current=page]:underline aria-[current=page]:decoration-[0.13em]"
          >
            {label}
          </Link>
        ))}
      </nav>

      <div
        {...(probe ? { "aria-hidden": true, inert: true } : {})}
        className="ml-auto flex items-center gap-[max(1rem,1.7vw)] font-medium whitespace-nowrap"
      >
        {account ? (
          <>
            <Link href={account.href} className="hover:underline">
              {account.label}
            </Link>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className={buttonClass("secondary", "md")}
            >
              Log out
            </button>
          </>
        ) : (
          <>
            <Link href={ROUTES.LOGIN} className="hover:underline">
              Log in
            </Link>
            <Link href={ROUTES.SIGNUP} className={buttonClass("primary", "md")}>
              Sign up
            </Link>
          </>
        )}
      </div>
    </>
  );

  return (
    <header
      ref={headerRef}
      className="h-header px-gutter text-text relative z-30 flex items-center bg-white"
      role="banner"
    >
      <Link
        ref={logoRef}
        href={ROUTES.HOME}
        aria-label={`${APP_NAME} home`}
        className={cn(
          "z-10 block",
          hang
            ? "left-gutter absolute top-2 [filter:drop-shadow(0_calc(0.35*var(--u))_calc(0.5*var(--u))_#0005)]"
            : "relative shrink-0",
        )}
      >
        <BrandBadge
          priority
          className={hang ? undefined : "h-[calc(var(--header-h)-0.5rem)] w-auto"}
        />
      </Link>

      {full ? bar(false) : null}
      <div className="pointer-events-none invisible absolute inset-x-0 top-0 h-0 overflow-hidden">
        <div ref={measureRef} aria-hidden className="flex w-max items-center gap-6">
          {bar(true)}
        </div>
      </div>

      <button
        type="button"
        ref={buttonRef}
        onClick={() => setMenuOpen((o) => !o)}
        className={cn(
          "-mr-2 ml-auto h-11 w-11 items-center justify-center",
          full === false ? "flex" : "hidden",
        )}
        aria-expanded={open}
        aria-controls="mobile-nav"
        aria-label={open ? "Close menu" : "Open menu"}
      >
        <svg className="h-7 w-7" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
          {open ? (
            <path strokeWidth={1.8} d="M6 18L18 6M6 6l12 12" />
          ) : (
            <path strokeWidth={1.8} d="M3.5 6.5h17M3.5 12h17M3.5 17.5h17" />
          )}
        </svg>
      </button>

      <nav
        id="mobile-nav"
        ref={panelRef}
        className={cn(
          // A phone gets a full sheet; anything wider gets a compact panel under the button.
          "px-gutter badge-clear absolute inset-x-0 top-full h-[calc(100dvh-var(--header-h))] overflow-y-auto bg-white pb-8",
          "min-[40rem]:border-border min-[40rem]:right-[var(--gutter)] min-[40rem]:left-auto min-[40rem]:h-auto min-[40rem]:max-h-[calc(100dvh-var(--header-h)-1rem)] min-[40rem]:w-[min(22rem,calc(100%-2*var(--gutter)))] min-[40rem]:rounded-md min-[40rem]:border min-[40rem]:px-5 min-[40rem]:!pt-1 min-[40rem]:pb-5 min-[40rem]:shadow-lg",
          !open && "hidden",
        )}
        aria-label="Main menu"
      >
        <ul className="border-border border-t">
          {MAIN_LINKS.map(({ href, label }) => (
            <li key={href}>
              <Link
                href={href}
                onClick={close}
                aria-current={isActive(href) ? "page" : undefined}
                className="border-border aria-[current=page]:text-primary flex min-h-14 items-center border-b text-lg font-medium"
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-6 grid gap-3">
          {account ? (
            <>
              <Link href={account.href} onClick={close} className={buttonClass("primary", "lg")}>
                {account.label}
              </Link>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className={buttonClass("secondary", "lg")}
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link href={ROUTES.SIGNUP} onClick={close} className={buttonClass("primary", "lg")}>
                Sign up
              </Link>
              <Link href={ROUTES.LOGIN} onClick={close} className={buttonClass("secondary", "lg")}>
                Log in
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
