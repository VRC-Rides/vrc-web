"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { BrandLockup } from "@/components/layout/Brand";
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
      className="bg-headerBg/95 text-headerFg border-headerFg/10 supports-[backdrop-filter]:bg-headerBg/90 @container sticky top-0 z-40 border-b backdrop-blur-md"
      role="banner"
    >
      <Container className="h-header flex items-center justify-between gap-6">
        <Link
          href={ROUTES.HOME}
          className="flex shrink-0 items-center"
          aria-label={`${APP_NAME} home`}
        >
          <BrandLockup />
        </Link>

        <nav className="hidden items-center gap-1 @min-[70rem]:flex" aria-label="Main">
          {MAIN_LINKS.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                "text-headerFg/80 hover:text-headerFg relative rounded-md px-3.5 py-2 text-base font-medium transition-colors",
                isActive(href) &&
                  "text-headerFg after:bg-primary after:absolute after:inset-x-3.5 after:-bottom-0.5 after:h-0.5 after:rounded-full",
              )}
            >
              {label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 @min-[70rem]:flex">
          {account ? (
            <>
              <Link
                href={account.href}
                className="text-headerFg/80 hover:text-headerFg rounded-md px-3 py-2 text-base font-medium"
              >
                {account.label}
              </Link>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="border-headerFg/25 hover:border-headerFg/60 rounded-md border px-4 py-2.5 text-base font-semibold"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link
                href={ROUTES.LOGIN}
                className="text-headerFg/80 hover:text-headerFg rounded-md px-3 py-2 text-base font-medium"
              >
                Log in
              </Link>
              <Link
                href={ROUTES.SIGNUP}
                className="bg-primary hover:bg-primaryHover rounded-md px-5 py-2.5 text-base font-semibold text-white"
              >
                Sign up
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          className="hover:bg-headerFg/10 -mr-2 flex h-11 w-11 items-center justify-center rounded-md @min-[70rem]:hidden"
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
          "bg-bg text-text border-text/10 absolute inset-x-0 top-full h-[calc(100dvh-var(--header-h))] overflow-y-auto border-t @min-[70rem]:hidden",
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
                "border-text/10 flex min-h-14 items-center border-b text-2xl font-semibold",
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
                  className="bg-primary rounded-md py-3 text-center font-semibold text-white"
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
                  className="bg-primary rounded-md py-3 text-center font-semibold text-white"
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
