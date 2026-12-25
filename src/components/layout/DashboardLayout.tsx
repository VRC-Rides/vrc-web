"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";

import { VerifyEmailBanner } from "@/components/features/EmailVerification";
import { buttonClass } from "@/components/ui/Button";
import { Loading } from "@/components/common/States";
import { DashboardHeaderActions } from "@/components/layout/DashboardHeaderActions";
import { Navbar } from "@/components/layout/Navbar";
import { ROUTES } from "@/lib/constants";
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
      <p className="mb-2 text-sm font-semibold">{title}</p>
      <ul>
        {items.map((item) => {
          const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-11 items-center border-l-[3px] pl-3 transition-colors",
                  active
                    ? "border-primary text-text font-semibold"
                    : "text-textMuted hover:text-text border-transparent",
                )}
              >
                {item.label}
                {item.badge ? (
                  <span
                    data-testid="nav-badge"
                    className="text-danger ml-2 text-sm font-semibold"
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
    <div className="bg-bg text-text flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:p-2">
        Skip to content
      </a>
      <Navbar />
      <VerifyEmailBanner />
      <div className="flex-1 md:grid md:grid-cols-[minmax(13rem,17rem)_minmax(0,1fr)]">
        <aside className="border-border px-gutter badge-clear border-b pb-4 md:border-r md:border-b-0 md:pr-6 md:pl-[var(--gutter)]">
          <div className="flex items-center justify-between gap-3 md:hidden">
            <span className="font-semibold">My account</span>
            <div className="flex items-center gap-2">
              <DashboardHeaderActions />
              <button
                type="button"
                className={buttonClass("secondary", "sm")}
                aria-expanded={navOpen}
                aria-controls="dashboard-nav"
                onClick={() => setNavOpen((v) => !v)}
              >
                {navOpen ? "Close" : "Sections"}
              </button>
            </div>
          </div>
          <nav
            id="dashboard-nav"
            onClick={() => setNavOpen(false)}
            aria-label="Dashboard"
            className={cn("pt-4 md:block md:pt-0", navOpen ? "block" : "hidden")}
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
            <div className="hidden md:block">
              <DashboardHeaderActions />
            </div>
          </nav>
        </aside>
        <main
          id="main"
          className="px-gutter py-fl-l md:pt-fl-xl w-full min-w-0 flex-1 md:pl-[clamp(1.5rem,3vw,4rem)]"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
