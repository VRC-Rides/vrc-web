"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";

import { VerifyEmailBanner } from "@/components/features/EmailVerification";
import { buttonClass } from "@/components/ui/Button";
import { Loading } from "@/components/common/States";
import { DashboardHeaderActions } from "@/components/layout/DashboardHeaderActions";
import { BrandLockup } from "@/components/layout/Brand";
import { APP_NAME, ROUTES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { admin } from "@/lib/vrc";
import { useAuth } from "@/providers/AuthProvider";

type NavItem = { href: string; label: string; exact?: boolean; badge?: number };

const MEMBER_NAV: NavItem[] = [
  { href: ROUTES.DASHBOARD, label: "Overview", exact: true },
  { href: ROUTES.RENTING, label: "Renting" },
  { href: ROUTES.MY_CARS, label: "My cars" },
  { href: ROUTES.SELLING, label: "Selling" },
  { href: ROUTES.BUYING, label: "Buying" },
  { href: ROUTES.MESSAGES, label: "Messages" },
  { href: ROUTES.PAYOUTS, label: "Payouts" },
  { href: ROUTES.IDENTITY, label: "Identity" },
  { href: ROUTES.SETTINGS, label: "Account settings" },
];

const ADMIN_NAV: NavItem[] = [
  { href: ROUTES.ADMIN, label: "Admin overview", exact: true },
  { href: "/admin/approvals", label: "Approvals" },
  { href: "/admin/bookings", label: "Bookings & refunds" },
  { href: "/admin/refunds", label: "Refunds" },
  { href: "/admin/disputes", label: "Disputes" },
  { href: "/admin/claims", label: "Damage claims" },
  { href: "/admin/reports", label: "Reports" },
];

function NavGroup({
  title,
  items,
  pathname,
}: {
  title: string;
  items: NavItem[];
  pathname: string;
}): JSX.Element {
  return (
    <div className="mb-fl-m">
      <p className="text-textMuted mb-2 px-3 text-sm font-semibold">{title}</p>
      <ul className="space-y-1">
        {items.map((item) => {
          const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-11 items-center rounded-md px-3 text-base transition-colors",
                  active
                    ? "bg-surface text-primary shadow-card font-semibold"
                    : "text-text hover:bg-surface/70",
                )}
              >
                {item.label}
                {item.badge ? (
                  <span
                    data-testid="nav-badge"
                    className="bg-danger ml-2 rounded-full px-2 py-0.5 text-sm text-white"
                    aria-label={`${item.badge} unresolved`}
                  >
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function DashboardLayout({ children }: { children: ReactNode }): JSX.Element {
  const { user, loading } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [unresolvedRefunds, setUnresolvedRefunds] = useState(0);
  const [navOpen, setNavOpen] = useState(false);
  const isAdmin = Boolean(user?.is_admin);

  useEffect(() => {
    if (!isAdmin) return;
    admin
      .unresolvedRefundCount()
      .then((res) => setUnresolvedRefunds(Number(res.data.count) || 0))
      .catch(() => setUnresolvedRefunds(0));
  }, [isAdmin, pathname]);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace(`${ROUTES.LOGIN}?next=${encodeURIComponent(pathname)}`);
    } else if (pathname.startsWith("/admin") && !user.is_admin) {
      router.replace(ROUTES.DASHBOARD);
    }
  }, [loading, user, pathname, router]);

  if (loading || !user) {
    return (
      <div className="bg-bg text-text flex min-h-screen items-center justify-center">
        <Loading />
      </div>
    );
  }

  return (
    <div className="bg-bg text-text min-h-screen md:grid md:grid-cols-[minmax(13rem,17rem)_minmax(0,1fr)]">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:p-2">
        Skip to content
      </a>
      <aside className="border-border bg-muted border-b md:sticky md:top-0 md:h-screen md:overflow-y-auto md:border-r md:border-b-0">
        <div className="p-fl-s md:p-fl-m flex items-center justify-between gap-3 md:block">
          <Link href={ROUTES.HOME} className="md:mb-fl-m block" aria-label={`${APP_NAME} home`}>
            <BrandLockup compact />
          </Link>
          <div className="flex items-center gap-2 md:hidden">
            <DashboardHeaderActions />
            <button
              type="button"
              className={buttonClass("secondary", "sm")}
              aria-expanded={navOpen}
              aria-controls="dashboard-nav"
              onClick={() => setNavOpen((v) => !v)}
            >
              {navOpen ? "Close menu" : "Menu"}
            </button>
          </div>
        </div>
        <nav
          id="dashboard-nav"
          onClick={() => setNavOpen(false)}
          aria-label="Dashboard"
          className={cn("px-fl-s pb-fl-m md:px-fl-m md:block", navOpen ? "block" : "hidden")}
        >
          <NavGroup title="My account" items={MEMBER_NAV} pathname={pathname} />
          {user.is_admin ? (
            <NavGroup
              title="Admin"
              items={ADMIN_NAV.map((i) =>
                i.href === "/admin/refunds" ? { ...i, badge: unresolvedRefunds } : i,
              )}
              pathname={pathname}
            />
          ) : null}
        </nav>
      </aside>
      <div className="flex min-h-screen min-w-0 flex-col">
        <header className="border-border bg-bg px-gutter hidden min-h-16 items-center justify-end border-b md:flex">
          <DashboardHeaderActions />
        </header>
        <VerifyEmailBanner />
        <main id="main" className="px-gutter py-fl-l max-w-page mx-auto w-full flex-1">
          {children}
        </main>
      </div>
    </div>
  );
}
