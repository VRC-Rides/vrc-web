"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useEffect } from "react";

import { Loading } from "@/components/common/States";
import { DashboardHeaderActions } from "@/components/layout/DashboardHeaderActions";
import { APP_NAME, ROUTES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/AuthProvider";

type NavItem = { href: string; label: string; exact?: boolean };

const MEMBER_NAV: NavItem[] = [
  { href: ROUTES.DASHBOARD, label: "Overview", exact: true },
  { href: ROUTES.RENTING, label: "Renting" },
  { href: ROUTES.MY_CARS, label: "My cars" },
  { href: ROUTES.SELLING, label: "Selling" },
  { href: ROUTES.BUYING, label: "Buying" },
  { href: ROUTES.MESSAGES, label: "Messages" },
  { href: ROUTES.PAYOUTS, label: "Payouts" },
  { href: ROUTES.IDENTITY, label: "Identity" },
];

const ADMIN_NAV: NavItem[] = [
  { href: ROUTES.ADMIN, label: "Admin overview", exact: true },
  { href: "/admin/approvals", label: "Approvals" },
  { href: "/admin/bookings", label: "Bookings & refunds" },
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
    <div className="mb-6">
      <p className="text-textMuted mb-2 px-3 text-xs font-semibold tracking-wide uppercase">
        {title}
      </p>
      <ul className="space-y-1">
        {items.map((item) => {
          const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "block rounded-md px-3 py-2 text-sm transition-colors",
                  active ? "bg-primary/10 text-primary font-medium" : "hover:bg-muted",
                )}
              >
                {item.label}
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
    <div className="bg-bg text-text grid min-h-screen grid-cols-1 md:grid-cols-[240px_1fr]">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:p-2">
        Skip to content
      </a>
      <aside className="border-border bg-surface border-b p-4 md:border-r md:border-b-0">
        <Link href={ROUTES.HOME} className="mb-6 block px-3 text-lg font-semibold">
          {APP_NAME}
        </Link>
        <nav aria-label="Dashboard">
          <NavGroup title="My account" items={MEMBER_NAV} pathname={pathname} />
          {user.is_admin ? <NavGroup title="Admin" items={ADMIN_NAV} pathname={pathname} /> : null}
        </nav>
      </aside>
      <div className="flex min-h-screen flex-col">
        <header className="border-border bg-surface/50 flex h-16 items-center justify-end border-b px-4">
          <DashboardHeaderActions />
        </header>
        <main id="main" className="mx-auto w-full max-w-6xl flex-1 p-4 md:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
