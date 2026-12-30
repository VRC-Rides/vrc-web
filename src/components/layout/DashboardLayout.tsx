"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { Suspense, useEffect, useState } from "react";

import { VerifyEmailBanner } from "@/components/features/EmailVerification";
import { TradeBlockNotice } from "@/components/features/TradeBlockNotice";
import { buttonClass } from "@/components/ui/Button";
import { Loading } from "@/components/common/States";
import { Navbar } from "@/components/layout/Navbar";
import { ROUTES } from "@/lib/constants";
import { memberMenu, type MenuLink } from "@/lib/memberMenu";
import { useTradeBlock } from "@/lib/tradeBlock";
import { cn } from "@/lib/utils";
import { bookings, market } from "@/lib/vrc";
import { useAuth } from "@/providers/AuthProvider";

function NavGroup({
  title,
  items,
  pathname,
  asOwner,
}: {
  title: string;
  items: MenuLink[];
  pathname: string;
  asOwner: boolean;
}): JSX.Element {
  return (
    <div className="mb-fl-m">
      <p className="mb-2 text-sm font-semibold">{title}</p>
      <ul>
        {items.map((item) => {
          const samePage = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const active =
            samePage && (item.href !== ROUTES.RENTING || Boolean(item.asOwner) === asOwner);
          return (
            <li key={item.label}>
              <Link
                href={item.asOwner ? `${item.href}?as=owner` : item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-11 items-center border-l-[3px] pl-3 transition-colors",
                  active
                    ? "border-primary text-text font-semibold"
                    : "text-textMuted hover:text-text border-transparent",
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

/** The member menu: only what this person does (renting, hosting, selling). */
function MemberNav({ open, close }: { open: boolean; close: () => void }): JSX.Element {
  const { user } = useAuth();
  const pathname = usePathname();
  const asOwner = useSearchParams().get("as") === "owner";
  const [roles, setRoles] = useState({ hasTrips: false, hasListings: false, hasOffersMade: false });
  const isAdmin = Boolean(user?.is_admin);

  useEffect(() => {
    if (!user || isAdmin) return;
    let live = true;
    Promise.all([
      bookings.list({ as: "renter" }).catch(() => null),
      market.mine().catch(() => null),
      market.myOffers("buyer").catch(() => null),
    ]).then(([trips, listings, made]) => {
      if (!live) return;
      const tripRows = trips ? (Array.isArray(trips.data) ? trips.data : trips.data.results) : [];
      const madeRows = made ? (Array.isArray(made.data) ? made.data : made.data.results) : [];
      setRoles({
        hasTrips: tripRows.length > 0,
        hasListings: (listings?.data.length ?? 0) > 0,
        hasOffersMade: madeRows.length > 0,
      });
    });
    return () => {
      live = false;
    };
  }, [user, isAdmin]);

  const menu = memberMenu({
    isAdmin,
    isOwner: Boolean(user?.is_owner),
    hasTrips: roles.hasTrips,
    hasListings: roles.hasListings,
    hasOffersMade: roles.hasOffersMade,
  });
  return (
    <nav
      id="dashboard-nav"
      onClick={close}
      aria-label="Dashboard"
      className={cn("pt-4 md:block md:pt-0", open ? "block" : "hidden")}
    >
      {menu.groups.map((g) => (
        <NavGroup
          key={g.title}
          title={g.title}
          items={g.items}
          pathname={pathname}
          asOwner={asOwner}
        />
      ))}
      {menu.cta ? (
        <Link href={menu.cta.href} className={buttonClass("secondary", "sm", "mb-fl-m")}>
          {menu.cta.label}
        </Link>
      ) : null}
    </nav>
  );
}

export function DashboardLayout({ children }: { children: ReactNode }): JSX.Element {
  const { user, loading } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [navOpen, setNavOpen] = useState(false);
  const block = useTradeBlock();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      // Keep the query too (an email link like /dashboard/bookings/5?x=1 comes back to it).
      const next = pathname + window.location.search;
      router.replace(`${ROUTES.LOGIN}?next=${encodeURIComponent(next)}`);
      return;
    }
    if (user.is_admin) {
      // Admins work in the console, not in the member area.
      const trip = /^\/dashboard\/bookings\/(\d+)$/.exec(pathname);
      if (pathname === ROUTES.DASHBOARD) router.replace(ROUTES.ADMIN);
      else if (trip) router.replace(`/admin/bookings/${trip[1]}`);
    }
  }, [loading, user, pathname, router]);

  if (loading || !user || (user.is_admin && pathname === ROUTES.DASHBOARD)) {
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
      <div className="flex-1 md:grid md:grid-cols-[minmax(calc(13*var(--u)),calc(17*var(--u)))_minmax(0,1fr)]">
        <aside className="border-border px-gutter badge-clear border-b pb-4 md:border-r md:border-b-0 md:pr-6 md:pl-[var(--gutter)]">
          <div className="flex items-center justify-between gap-3 md:hidden">
            <span className="font-semibold">My account</span>
            <div className="flex items-center gap-2">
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
          <Suspense fallback={null}>
            <MemberNav open={navOpen} close={() => setNavOpen(false)} />
          </Suspense>
        </aside>
        <main
          id="main"
          className="px-gutter py-fl-l md:pt-fl-xl w-full min-w-0 flex-1 md:pl-[max(1.5rem,3vw)]"
        >
          {block?.kind === "suspended" ? (
            <div className="mb-fl-m">
              <TradeBlockNotice block={block} />
            </div>
          ) : null}
          {children}
        </main>
      </div>
    </div>
  );
}
