"use client";

import Link from "next/link";

import { buttonClass } from "@/components/ui/Button";
import { useLoad } from "@/hooks/useLoad";
import { cn } from "@/lib/utils";
import { admin, rows } from "@/lib/vrc";

export type QueueKey = "approvals" | "refunds" | "disputes" | "claims" | "reports";

const QUEUES: { key: QueueKey; href: string; one: string; many: string; verb: string }[] = [
  {
    key: "approvals",
    href: "/admin/approvals",
    one: "approval waiting",
    many: "approvals waiting",
    verb: "Review",
  },
  {
    key: "refunds",
    href: "/admin/refunds",
    one: "failed refund, blocking a payout",
    many: "failed refunds, blocking payouts",
    verb: "Resolve",
  },
  {
    key: "disputes",
    href: "/admin/disputes",
    one: "open dispute",
    many: "open disputes",
    verb: "Open",
  },
  {
    key: "claims",
    href: "/admin/claims",
    one: "open damage claim",
    many: "open damage claims",
    verb: "Decide",
  },
  {
    key: "reports",
    href: "/admin/reports",
    one: "open report",
    many: "open reports",
    verb: "Review",
  },
];

/** How many things wait in each admin queue. A queue that cannot be loaded counts as nothing. */
export function useAdminQueues(): { counts: Record<QueueKey, number> | null; reload: () => void } {
  const { data, reload } = useLoad(async () => {
    const n = async <T,>(p: Promise<{ data: T }>, f: (d: T) => number): Promise<number> =>
      p.then((r) => f(r.data)).catch(() => 0);
    const [approvals, claims, disputes, reports, refunds] = await Promise.all([
      Promise.all([
        n(admin.verifications(), (d) => rows(d).length),
        n(admin.licenses(), (d) => rows(d).length),
        n(admin.policies(), (d) => rows(d).length),
        n(admin.bookingInsurance(), (d) => rows(d).length),
      ]).then((a) => a.reduce((x, y) => x + y, 0)),
      n(admin.claims(), (d) => rows(d).length),
      n(
        admin.disputes(),
        (d) => rows(d).filter((x) => !["won", "lost", "warning_closed"].includes(x.status)).length,
      ),
      n(admin.reports(), (d) => rows(d).length),
      n(admin.unresolvedRefundCount(), (d) => Number(d.count) || 0),
    ]);
    return { data: { approvals, claims, disputes, reports, refunds } };
  });
  return { counts: data, reload: () => void reload() };
}

/**
 * The admin queues with something in them, nothing for the empty ones.
 * "list": a row with a button each (the overview). "bar": one line of links at the top of a page.
 */
export function AdminQueues({
  variant = "bar",
  current,
}: {
  variant?: "list" | "bar";
  current?: QueueKey;
}): JSX.Element | null {
  const { counts } = useAdminQueues();
  if (!counts) return null;
  const waiting = QUEUES.filter((q) => counts[q.key] > 0);
  const text = (q: (typeof QUEUES)[number]): string =>
    `${counts[q.key]} ${counts[q.key] === 1 ? q.one : q.many}`;

  if (variant === "list") {
    if (!waiting.length)
      return (
        <p className="text-textMuted" data-testid="queues-empty">
          Nothing is waiting. Approvals, refunds, disputes, claims and reports will show here.
        </p>
      );
    return (
      <section aria-labelledby="queues-title" data-testid="admin-queues">
        <h2 id="queues-title" className="t-h3 mb-fl-s">
          What needs you now
        </h2>
        <ul className="border-border border-t">
          {waiting.map((q) => (
            <li
              key={q.key}
              className="border-border flex flex-wrap items-center justify-between gap-3 border-b py-3"
            >
              <span>{text(q)}</span>
              <Link href={q.href} className={buttonClass("primary", "sm")}>
                {q.verb}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    );
  }

  return (
    <p className="text-sm" data-testid="admin-queue-bar">
      <span className="text-textMuted">Waiting: </span>
      {waiting.length ? (
        waiting.map((q, i) => (
          <span key={q.key}>
            {i ? ", " : ""}
            <Link
              href={q.href}
              className={cn("link", current === q.key && "font-bold")}
              aria-current={current === q.key ? "page" : undefined}
            >
              {text(q)}
            </Link>
          </span>
        ))
      ) : (
        <span>nothing.</span>
      )}
    </p>
  );
}
