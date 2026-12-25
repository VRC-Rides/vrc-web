"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { Container } from "@/components/ui/Container";
import { APP_NAME, ROUTES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/AuthProvider";

const MAIN_LINKS = [
  { href: ROUTES.VEHICLES, label: "Rent a classic" },
  { href: ROUTES.BUY, label: "Cars for sale" },
  { href: "/list-your-car", label: "List your car" },
  { href: ROUTES.HELP, label: "Help" },
] as const;

function dashboardHrefForRole(role: string | undefined): string {
  return role === "admin" ? ROUTES.ADMIN : ROUTES.DASHBOARD;
}

/** The badge is the wordmark: shown large enough to read "VRC Rides". */
export function BrandBadge({ className }: { className?: string }): JSX.Element {
  return (
    <Image
      src="/images/brand/badge.png"
      alt={`${APP_NAME}: Vintage, Retro, Classic`}
      width={363}
      height={320}
      priority
      className={cn("h-12 w-auto", className)}
    />
  );
}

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

  return (
    <header
      className="bg-headerBg/95 text-headerFg border-headerFg/10 supports-[backdrop-filter]:bg-headerBg/90 sticky top-0 z-40 border-b backdrop-blur-md"
      role="banner"
    >
      <Container className="flex h-16 items-center justify-between gap-6">
        <Link
          href={ROUTES.HOME}
          className="flex shrink-0 items-center"
          aria-label={`${APP_NAME} home`}
        >
          <BrandBadge />
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
          {MAIN_LINKS.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                "text-headerFg/80 hover:text-headerFg relative rounded-md px-3.5 py-2 text-[0.9375rem] font-medium transition-colors",
                isActive(href) &&
                  "text-headerFg after:bg-primary after:absolute after:inset-x-3.5 after:-bottom-0.5 after:h-0.5 after:rounded-full",
              )}
            >
              {label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          {account ? (
            <>
              <Link
                href={account.href}
                className="text-headerFg/80 hover:text-headerFg rounded-md px-3 py-2 text-[0.9375rem] font-medium"
              >
                {account.label}
              </Link>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="border-headerFg/25 hover:border-headerFg/60 rounded-lg border px-4 py-2 text-[0.9375rem] font-semibold"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link
                href={ROUTES.LOGIN}
                className="text-headerFg/80 hover:text-headerFg rounded-md px-3 py-2 text-[0.9375rem] font-medium"
              >
                Log in
              </Link>
              <Link
                href={ROUTES.SIGNUP}
                className="bg-primary hover:bg-primaryHover rounded-lg px-5 py-2 text-[0.9375rem] font-semibold text-white"
              >
                Sign up
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          className="hover:bg-headerFg/10 -mr-2 flex h-11 w-11 items-center justify-center rounded-lg lg:hidden"
          aria-expanded={menuOpen}
          aria-controls="mobile-nav"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
        >
          <svg
            className="h-6 w-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden
          >
            {menuOpen ? (
              <path strokeLinecap="round" strokeWidth={1.8} d="M6 18L18 6M6 6l12 12" />
            ) : (
              <path strokeLinecap="round" strokeWidth={1.8} d="M4 7h16M4 12h16M4 17h16" />
            )}
          </svg>
        </button>
      </Container>

      <nav
        id="mobile-nav"
        className={cn(
          "bg-bg text-text border-text/10 fixed inset-x-0 top-16 bottom-0 overflow-y-auto border-t lg:hidden",
          !menuOpen && "hidden",
        )}
        aria-label="Main menu"
      >
        <Container className="flex flex-col py-4">
          {MAIN_LINKS.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setMenuOpen(false)}
              className={cn(
                "font-display border-text/10 flex min-h-[3.5rem] items-center border-b text-2xl",
                isActive(href) && "text-primary",
              )}
            >
              {label}
            </Link>
          ))}
          <div className="mt-6 grid gap-3">
            {account ? (
              <>
                <Link
                  href={account.href}
                  onClick={() => setMenuOpen(false)}
                  className="bg-primary rounded-lg py-3 text-center font-semibold text-white"
                >
                  {account.label}
                </Link>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="border-text/25 rounded-lg border py-3 font-semibold"
                >
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link
                  href={ROUTES.SIGNUP}
                  onClick={() => setMenuOpen(false)}
                  className="bg-primary rounded-lg py-3 text-center font-semibold text-white"
                >
                  Sign up
                </Link>
                <Link
                  href={ROUTES.LOGIN}
                  onClick={() => setMenuOpen(false)}
                  className="border-text/25 rounded-lg border py-3 text-center font-semibold"
                >
                  Log in
                </Link>
              </>
            )}
          </div>
        </Container>
      </nav>
    </header>
  );
}
