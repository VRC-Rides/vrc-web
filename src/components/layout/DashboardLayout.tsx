import Link from "next/link";
import type { ReactNode } from "react";

import { DashboardHeaderActions } from "@/components/layout/DashboardHeaderActions";
import { ROUTES } from "@/lib/constants";

export function DashboardLayout({ children }: { children: ReactNode }): JSX.Element {
  return (
    <div className="bg-bg text-text grid min-h-screen grid-cols-1 md:grid-cols-[240px_1fr]">
      <aside className="border-border bg-surface border-r p-4">
        <h2 className="mb-4 text-lg font-semibold">Dashboard</h2>
        <nav className="space-y-1">
          <Link
            className="hover:bg-primary/10 hover:text-primary block rounded-md px-3 py-2 text-sm transition-colors"
            href={ROUTES.CUSTOMER_DASHBOARD}
          >
            Customer
          </Link>
          <Link
            className="hover:bg-primary/10 hover:text-primary block rounded-md px-3 py-2 text-sm transition-colors"
            href={ROUTES.HOST_DASHBOARD}
          >
            Host
          </Link>
          <Link
            className="hover:bg-primary/10 hover:text-primary block rounded-md px-3 py-2 text-sm transition-colors"
            href={ROUTES.ADMIN_DASHBOARD}
          >
            Admin Overview
          </Link>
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
