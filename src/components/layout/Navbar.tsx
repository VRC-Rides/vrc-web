"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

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
 * and the account links. Below 68rem the links fold into a menu button, before they crowd.
 */
export function Navbar(): JSX.Element {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  const isActive = useCallback(
    (href: string) => pathname === href || pathname.startsWith(href + "/"),
    [pathname],
  );

  const handleLogout = useCallback(async () => {
    setMenuOpen(false);
    await logout();
    router.push(ROUTES.HOME);
  }, [logout, router]);

  const account = user
    ? {
        href: dashboardHrefForRole(user.role),
        label: user.role === "admin" ? "Admin" : "My garage",
      }
    : null;
  const close = (): void => setMenuOpen(false);
  // The badge hangs over the hero on the home page only; on every other page it fits in the bar.
  const hang = pathname === "/";

  return (
    <header
      className="h-header px-gutter text-text relative z-30 flex items-center bg-white"
      role="banner"
    >
      <Link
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

      <nav
        className={cn(
          hang ? "ml-[max(9rem,6.4rem+7.6vw)]" : "ml-[max(1.6rem,3vw)]",
          "hidden gap-[max(1.2rem,2.1vw)] font-medium whitespace-nowrap min-[68rem]:flex",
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

      <div className="ml-auto hidden items-center gap-[max(1rem,1.7vw)] font-medium whitespace-nowrap min-[68rem]:flex">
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

      <button
        type="button"
        onClick={() => setMenuOpen((o) => !o)}
        className="-mr-2 ml-auto flex h-11 w-11 items-center justify-center min-[68rem]:hidden"
        aria-expanded={menuOpen}
        aria-controls="mobile-nav"
        aria-label={menuOpen ? "Close menu" : "Open menu"}
      >
        <svg className="h-7 w-7" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
          {menuOpen ? (
            <path strokeWidth={1.8} d="M6 18L18 6M6 6l12 12" />
          ) : (
            <path strokeWidth={1.8} d="M3.5 6.5h17M3.5 12h17M3.5 17.5h17" />
          )}
        </svg>
      </button>

      <nav
        id="mobile-nav"
        className={cn(
          "px-gutter badge-clear absolute inset-x-0 top-full h-[calc(100dvh-var(--header-h))] overflow-y-auto bg-white pb-8 min-[68rem]:hidden",
          !menuOpen && "hidden",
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
