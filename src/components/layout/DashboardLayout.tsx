"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useEffect } from "react";

import { DashboardHeaderActions } from "@/components/layout/DashboardHeaderActions";
import { ROUTES } from "@/lib/constants";
import { useAuth } from "@/providers/AuthProvider";
import type { UserRole } from "@/types/user";

const ROLE_HOME: Record<UserRole, string> = {
  admin: ROUTES.ADMIN_DASHBOARD,
  host_staff: ROUTES.HOST_DASHBOARD,
  customer: ROUTES.CUSTOMER_DASHBOARD,
};

export function DashboardLayout({ children }: { children: ReactNode }): JSX.Element {
  const { user, loading } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (loading || !user) return;
    const roleHome = ROLE_HOME[user.role];
    const allowedPrefix = roleHome.split("/").slice(0, 2).join("/");
    const currentPrefix = pathname.split("/").slice(0, 2).join("/");
    if (
      currentPrefix !== allowedPrefix &&
      ["/customer", "/host", "/admin"].includes(currentPrefix)
    ) {
      router.replace(roleHome);
    }
  }, [loading, user, pathname, router]);

  if (loading) {
    return (
      <div className="bg-bg text-text flex min-h-screen items-center justify-center">
        <p className="text-textMuted">Loading...</p>
      </div>
    );
  }

  const role = user?.role ?? "customer";
  const roleHome = ROLE_HOME[role];

  return (
    <div className="bg-bg text-text grid min-h-screen grid-cols-1 md:grid-cols-[240px_1fr]">
      <aside className="border-border bg-surface border-r p-4">
        <h2 className="mb-4 text-lg font-semibold">Dashboard</h2>
        <nav className="space-y-1">
          {(role === "customer" || role === "admin") && (
            <>
              <Link
                className="hover:bg-primary/10 hover:text-primary block rounded-md px-3 py-2 text-sm transition-colors"
                href={ROUTES.CUSTOMER_DASHBOARD}
              >
                Customer
              </Link>
              <Link
                className="hover:bg-primary/10 hover:text-primary block rounded-md px-3 py-2 text-sm transition-colors"
                href={ROUTES.CUSTOMER_BOOKINGS}
              >
                My bookings
              </Link>
              <Link
                className="hover:bg-primary/10 hover:text-primary block rounded-md px-3 py-2 text-sm transition-colors"
                href={ROUTES.CUSTOMER_TRANSACTIONS}
              >
                My transactions
              </Link>
            </>
          )}
          {(role === "host_staff" || role === "admin") && (
            <>
              <Link
                className="hover:bg-primary/10 hover:text-primary block rounded-md px-3 py-2 text-sm transition-colors"
                href={ROUTES.HOST_DASHBOARD}
              >
                Host
              </Link>
              <Link
                className="hover:bg-primary/10 hover:text-primary block rounded-md px-3 py-2 text-sm transition-colors"
                href={ROUTES.HOST_VEHICLES}
              >
                My vehicles
              </Link>
              <Link
                className="hover:bg-primary/10 hover:text-primary block rounded-md px-3 py-2 text-sm transition-colors"
                href={ROUTES.HOST_KYC}
              >
                KYC
              </Link>
              <Link
                className="hover:bg-primary/10 hover:text-primary block rounded-md px-3 py-2 text-sm transition-colors"
                href={ROUTES.HOST_PAYOUTS}
              >
                Payouts
              </Link>
            </>
          )}
          {role === "admin" && (
            <>
              <Link
                className="hover:bg-primary/10 hover:text-primary block rounded-md px-3 py-2 text-sm transition-colors"
                href={ROUTES.ADMIN_DASHBOARD}
              >
                Admin Overview
              </Link>
              <Link
                className="hover:bg-primary/10 hover:text-primary block rounded-md px-3 py-2 text-sm transition-colors"
                href={ROUTES.ADMIN_KYC}
              >
                Host approval (KYC)
              </Link>
            </>
          )}
        </nav>
      </aside>

      <div className="flex min-h-screen flex-col">
        <header className="border-border bg-surface/50 flex h-16 items-center justify-end border-b px-4">
          <DashboardHeaderActions />
        </header>
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
