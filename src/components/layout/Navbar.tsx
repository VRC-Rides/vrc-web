"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useState } from "react";

import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { Container } from "@/components/ui/Container";
import { APP_NAME, ROUTES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/AuthProvider";

const PUBLIC_LINKS = [
  { href: ROUTES.VEHICLES, label: "Rent" },
  { href: ROUTES.BUY, label: "Buy" },
  { href: ROUTES.HELP, label: "Help" },
] as const;

const ANON_LINKS = [
  { href: ROUTES.LOGIN, label: "Log in" },
  { href: ROUTES.SIGNUP, label: "Sign up" },
] as const;

function dashboardHrefForRole(role: string | undefined): string {
  return role === "admin" ? ROUTES.ADMIN : ROUTES.DASHBOARD;
}

function NavLink({
  href,
  label,
  isActive,
  className,
}: {
  href: string;
  label: string;
  isActive: boolean;
  className?: string;
}): JSX.Element {
  return (
    <Link
      href={href}
      className={cn(
        "flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md px-3 py-2 text-sm font-medium text-white/90 transition-colors hover:bg-white/10 hover:text-white",
        isActive && "text-accent font-semibold",
        className,
      )}
    >
      {label}
    </Link>
  );
}

export function Navbar(): JSX.Element {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const isActive = useCallback(
    (href: string) => {
      if (href === ROUTES.HOME) return pathname === "/";
      return pathname === href || pathname.startsWith(href + "/");
    },
    [pathname],
  );

  const handleLogout = useCallback(async () => {
    setMenuOpen(false);
    await logout();
    router.push(ROUTES.HOME);
  }, [logout, router]);

  const authedLinks = user
    ? [
        ...PUBLIC_LINKS,
        { href: ROUTES.MY_CARS_NEW, label: "List my car" },
        {
          href: dashboardHrefForRole(user.role),
          label: user.role === "admin" ? "Admin" : "Dashboard",
        },
      ]
    : [...PUBLIC_LINKS, ...ANON_LINKS];

  return (
    <header
      className="header-bg sticky top-0 z-40 border-b border-white/10 shadow-md shadow-black/10 backdrop-blur-sm"
      role="banner"
    >
      <Container className="flex h-[4.25rem] items-center justify-between">
        <Link
          href={ROUTES.HOME}
          className="hover:text-accent flex min-h-[44px] items-center gap-2.5 text-lg font-semibold tracking-tight text-white transition-colors"
        >
          <Image
            src="/images/brand/logo.png"
            alt={`${APP_NAME} logo`}
            width={36}
            height={36}
            className="h-9 w-9"
            priority
          />
          <span className="hidden sm:inline">{APP_NAME}</span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {authedLinks.map(({ href, label }) => (
            <NavLink key={href} href={href} label={label} isActive={isActive(href)} />
          ))}
          {user ? (
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md px-3 py-2 text-sm font-medium text-white/90 transition-colors hover:bg-white/10 hover:text-white"
            >
              Log out
            </button>
          ) : null}
          <div className="flex min-h-[44px] min-w-[44px] items-center">
            <ThemeToggle variant="onDark" />
          </div>
        </nav>

        {/* Mobile menu button */}
        <div className="flex min-h-[44px] min-w-[44px] items-center md:hidden">
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md text-white/90 transition-colors hover:bg-white/10 hover:text-white"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
          >
            <span className="sr-only">{menuOpen ? "Close menu" : "Open menu"}</span>
            <svg
              className="h-6 w-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden
            >
              {menuOpen ? (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              ) : (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 6h16M4 12h16M4 18h16"
                />
              )}
            </svg>
          </button>
        </div>
      </Container>

      {/* Mobile nav panel */}
      <div
        id="mobile-nav"
        className={cn("header-bg border-t border-white/10 md:hidden", !menuOpen && "hidden")}
        role="navigation"
        aria-label="Main"
      >
        <Container className="flex flex-col py-2">
          {authedLinks.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setMenuOpen(false)}
              className={cn(
                "flex min-h-[48px] items-center rounded-lg px-3 text-sm font-medium text-white/90 transition-colors hover:bg-white/10 hover:text-white",
                isActive(href) && "text-accent font-semibold",
              )}
            >
              {label}
            </Link>
          ))}
          {user ? (
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="flex min-h-[48px] items-center rounded-lg px-3 text-left text-sm font-medium text-white/90 transition-colors hover:bg-white/10 hover:text-white"
            >
              Log out
            </button>
          ) : null}
          <div className="border-border flex min-h-[48px] items-center border-t pt-2">
            <ThemeToggle variant="onDark" />
          </div>
        </Container>
      </div>
    </header>
  );
}
