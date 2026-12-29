"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

const TABS = [
  { href: "/admin/money", label: "Summary" },
  { href: "/admin/refunds", label: "Failed refunds" },
  { href: "/admin/disputes", label: "Disputes" },
];

/** Money has three pages: the summary with payout release, failed refunds and disputes. */
export function MoneyTabs(): JSX.Element {
  const pathname = usePathname();
  return (
    <nav aria-label="Money" className="mb-fl-s flex flex-wrap gap-x-6">
      {TABS.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          aria-current={pathname === t.href ? "page" : undefined}
          className={cn(
            "min-h-10 border-b-[3px] py-2",
            pathname === t.href
              ? "border-primary font-bold"
              : "text-textMuted hover:text-text border-transparent font-medium",
          )}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
