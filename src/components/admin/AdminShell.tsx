"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { Loading } from "@/components/common/States";
import { BrandBadge } from "@/components/layout/Brand";
import { buttonClass } from "@/components/ui/Button";
import { adminApi, type MenuCounts, type SearchResult } from "@/lib/adminApi";
import { ROUTES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/AuthProvider";

interface ConsoleState {
  counts: MenuCounts | null;
  /** How many alerts are not done: the number on the Alerts page list. */
  alerts: number;
  /** Call after an action that changes what waits (an approval, a suspension). */
  reload: () => void;
}
const ConsoleContext = createContext<ConsoleState>({ counts: null, alerts: 0, reload: () => {} });
export const useConsole = (): ConsoleState => useContext(ConsoleContext);

type CountKey = Exclude<keyof MenuCounts, "is_super_admin">;
interface MenuItem {
  href: string;
  label: string;
  count?: CountKey;
  /** What the number means, for people using a screen reader. */
  meaning?: string;
  exact?: boolean;
  also?: string[];
  superOnly?: boolean;
  /** Where the number leads: the list already filtered to what the number counts. */
  countHref?: string;
}

const MENU: MenuItem[] = [
  { href: "/admin", label: "Overview", exact: true },
  { href: "/admin/approvals", label: "Approvals", count: "approvals", meaning: "waiting" },
  {
    href: "/admin/bookings",
    label: "Bookings",
    count: "bookings",
    meaning: "need action",
    countHref: "/admin/bookings?view=attention",
  },
  { href: "/admin/claims", label: "Damage claims", count: "claims", meaning: "open" },
  { href: "/admin/reports", label: "Reports", count: "reports", meaning: "open" },
  { href: "/admin/people", label: "People", count: "people", meaning: "suspended" },
  { href: "/admin/cars", label: "Cars", count: "cars", meaning: "hidden" },
  { href: "/admin/listings", label: "Sale listings", count: "listings", meaning: "hidden" },
  {
    href: "/admin/money",
    label: "Money",
    count: "money",
    meaning: "need attention",
    also: ["/admin/refunds", "/admin/disputes"],
  },
  { href: "/admin/history", label: "History" },
  { href: "/admin/team", label: "Admin team", superOnly: true },
];

function isActive(item: MenuItem, pathname: string): boolean {
  if (item.exact) return pathname === item.href;
  return [item.href, ...(item.also ?? [])].some(
    (h) => pathname === h || pathname.startsWith(`${h}/`),
  );
}

function SearchBox(): JSX.Element {
  const [q, setQ] = useState("");
  const [result, setResult] = useState<SearchResult | null>(null);
  // Open only for the page it was opened on: moving to another page closes it.
  const [openAt, setOpenAt] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const pathname = usePathname();
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const text = q.trim();
    if (text.length < 2) return;
    let live = true;
    const timer = setTimeout(() => {
      adminApi
        .search(text)
        .then((r) => {
          if (!live) return;
          setResult(r.data);
          setFailed(false);
          setOpenAt(pathname);
        })
        .catch(() => live && setFailed(true));
    }, 250);
    return () => {
      live = false;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const shown = q.trim().length < 2 ? null : result;
  const open = openAt === pathname;
  const none = shown && !shown.people.length && !shown.bookings.length && !shown.cars.length;
  const groups: { title: string; links: { href: string; text: string }[] }[] = shown
    ? [
        {
          title: "People",
          links: shown.people.map((p) => ({
            href: `/admin/people/${p.id}`,
            text: `${p.name}, ${p.email}`,
          })),
        },
        {
          title: "Bookings",
          links: shown.bookings.map((b) => ({
            href: `/admin/bookings/${b.id}`,
            text: `#${b.id} ${b.car}, ${b.renter}`,
          })),
        },
        {
          title: "Cars",
          links: shown.cars.map((c) => ({
            href: `/admin/cars?q=${encodeURIComponent(c.name)}`,
            text: `${c.name}, ${c.owner}`,
          })),
        },
      ]
    : [];

  return (
    <div
      ref={box}
      className="relative min-w-0 flex-1 basis-56"
      onBlur={(e) => {
        if (!box.current?.contains(e.relatedTarget as Node | null)) setOpenAt(null);
      }}
    >
      <label htmlFor="admin-search" className="sr-only">
        Search people, bookings and cars
      </label>
      <input
        id="admin-search"
        type="search"
        autoComplete="off"
        placeholder="Search people, bookings, cars"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onFocus={() => shown && setOpenAt(pathname)}
        className="border-border bg-surface min-h-10 w-full rounded-md border px-3"
      />
      {open && (shown || failed) ? (
        <div
          role="region"
          aria-label="Search results"
          className="border-border bg-surface absolute top-full left-0 z-50 mt-1 max-h-[70dvh] w-[min(34rem,calc(100vw-2rem))] overflow-y-auto border p-2"
        >
          {failed ? <p className="p-2 text-sm">Search is not available right now.</p> : null}
          {none ? <p className="p-2 text-sm">Nothing found.</p> : null}
          {groups
            .filter((g) => g.links.length)
            .map((g) => (
              <div key={g.title} className="mb-2">
                <p className="text-textMuted px-2 text-sm">{g.title}</p>
                <ul>
                  {g.links.map((l) => (
                    <li key={l.href}>
                      <Link
                        href={l.href}
                        className="hover:bg-muted block min-h-10 px-2 py-2 break-words"
                      >
                        {l.text}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
        </div>
      ) : null}
    </div>
  );
}

function AccountLinks({ className }: { className?: string }): JSX.Element {
  const { user, logout } = useAuth();
  const name = `${user?.first_name ?? ""} ${user?.last_name ?? ""}`.trim() || user?.email;
  return (
    <div className={cn("items-center gap-x-4 gap-y-2", className)}>
      <span className="min-w-0 break-words" data-testid="admin-name">
        {name}
      </span>
      <Link href={ROUTES.HOME} className="link">
        View website
      </Link>
      <button
        type="button"
        className={buttonClass("secondary", "sm")}
        onClick={() => void logout(ROUTES.LOGIN)}
      >
        Log out
      </button>
    </div>
  );
}

export function AdminShell({ children }: { children: ReactNode }): JSX.Element {
  const { user, loading } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [counts, setCounts] = useState<MenuCounts | null>(null);
  const [drawerAt, setDrawerAt] = useState<string | null>(null);
  const drawer = drawerAt === pathname;
  const setDrawer = (open: boolean | ((v: boolean) => boolean)): void =>
    setDrawerAt((cur) =>
      (typeof open === "function" ? open(cur === pathname) : open) ? pathname : null,
    );
  const isAdmin = Boolean(user?.is_admin);

  const reload = useCallback(() => {
    adminApi
      .counts()
      .then((r) => setCounts(r.data))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (isAdmin) reload();
  }, [isAdmin, pathname, reload]);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      const next = pathname + window.location.search;
      router.replace(`${ROUTES.LOGIN}?next=${encodeURIComponent(next)}`);
    } else if (!user.is_admin) {
      router.replace(ROUTES.DASHBOARD);
    }
  }, [loading, user, pathname, router]);

  useEffect(() => {
    if (!drawer) return;
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === "Escape") setDrawerAt(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawer]);

  const alerts = counts?.alerts ?? 0;
  const value = useMemo(() => ({ counts, alerts, reload }), [counts, alerts, reload]);

  if (loading || !user) {
    return (
      <div className="bg-bg text-text flex min-h-dvh items-center justify-center">
        <Loading />
      </div>
    );
  }
  if (!isAdmin) {
    return (
      <div className="bg-bg text-text px-gutter py-fl-xl mx-auto max-w-xl">
        <h1 className="t-h2">Not allowed</h1>
        <p className="text-textMuted mt-2">
          This area is for VRC Rides staff. Taking you to your account.
        </p>
        <Link href={ROUTES.DASHBOARD} className={buttonClass("primary", "md", "mt-4")}>
          My account
        </Link>
      </div>
    );
  }

  const items = MENU.filter((m) => !m.superOnly || (user.is_super_admin ?? counts?.is_super_admin));

  return (
    <ConsoleContext.Provider value={value}>
      <div className="bg-bg text-text flex min-h-dvh flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:p-2">
          Skip to content
        </a>
        <header className="border-border px-gutter bg-surface sticky top-0 z-40 flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b py-2">
          <button
            type="button"
            className="-ml-2 flex h-11 w-11 shrink-0 items-center justify-center md:hidden"
            aria-label={drawer ? "Close menu" : "Open menu"}
            aria-expanded={drawer}
            aria-controls="admin-menu"
            onClick={() => setDrawer((v) => !v)}
          >
            <svg
              className="h-7 w-7"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden
            >
              {drawer ? (
                <path strokeWidth={1.8} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeWidth={1.8} d="M3.5 6.5h17M3.5 12h17M3.5 17.5h17" />
              )}
            </svg>
          </button>
          <Link
            href="/admin"
            className="flex shrink-0 items-center gap-2"
            aria-label="VRC Rides admin home"
          >
            <BrandBadge className="h-10 w-auto" priority />
            <span className="t-h3 font-semibold max-[22rem]:sr-only">Admin</span>
          </Link>
          <Link
            href="/admin/alerts"
            className="link ml-auto shrink-0 md:order-3 md:ml-0"
            aria-label={alerts ? `Alerts, ${alerts} not done` : "Alerts, none waiting"}
            data-testid="admin-alerts"
          >
            Alerts{alerts ? ` (${alerts})` : ""}
          </Link>
          <div className="order-last flex min-w-0 basis-full md:order-2 md:flex-1 md:basis-auto">
            <SearchBox />
          </div>
          <AccountLinks className="order-4 ml-auto hidden md:flex" />
        </header>
        <div className="relative flex min-h-0 flex-1 items-stretch">
          {drawer ? (
            <button
              type="button"
              aria-label="Close menu"
              tabIndex={-1}
              className="fixed inset-0 z-40 bg-black/40 md:hidden"
              onClick={() => setDrawer(false)}
            />
          ) : null}
          <aside
            id="admin-menu"
            className={cn(
              "border-border bg-surface z-50 flex w-[min(85vw,20rem)] shrink-0 flex-col border-r transition-transform max-md:overflow-y-auto md:static md:w-60 md:translate-x-0",
              "max-md:fixed max-md:inset-y-0 max-md:left-0",
              drawer ? "max-md:translate-x-0" : "max-md:invisible max-md:-translate-x-full",
            )}
          >
            <nav aria-label="Admin" className="flex-1 py-3">
              <ul>
                {items.map((item) => {
                  const active = isActive(item, pathname);
                  const n = item.count && counts ? counts[item.count] : 0;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.countHref && n ? item.countHref : item.href}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex min-h-11 items-center justify-between gap-3 border-l-[3px] px-4 transition-colors",
                          active
                            ? "border-primary text-text bg-muted font-semibold"
                            : "text-textMuted hover:text-text border-transparent",
                        )}
                      >
                        <span>{item.label}</span>
                        {n ? (
                          <span
                            className="bg-primary min-w-6 rounded-full px-2 text-center text-sm font-semibold text-white"
                            data-testid={`menu-count-${item.count}`}
                            aria-label={`${n} ${item.meaning ?? ""}`}
                          >
                            {n}
                          </span>
                        ) : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
            <AccountLinks className="border-border flex flex-wrap border-t p-4 md:hidden" />
          </aside>
          <main id="main" className="px-gutter py-fl-m rtable-host min-w-0 flex-1">
            {children}
          </main>
        </div>
      </div>
    </ConsoleContext.Provider>
  );
}
