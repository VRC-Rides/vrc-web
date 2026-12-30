"use client";

import Link from "next/link";
import { useState } from "react";

import { Async, PageTitle, StatusBadge } from "@/components/common/States";
import { DataTable, Section } from "@/components/admin/parts";
import { Tabs } from "@/components/ui/Tabs";
import { useLoad } from "@/hooks/useLoad";
import { adminApi, type CurrencyFigures, type TripLine } from "@/lib/adminApi";
import { ageText } from "@/lib/adminFormat";
import { adminBookingHref } from "@/lib/constants";
import { localDate, money } from "@/lib/format";

const RANGES = [
  { value: "7", label: "7 days" },
  { value: "30", label: "30 days" },
  { value: "90", label: "90 days" },
];

function Trips({ items, empty }: { items: TripLine[]; empty: string }): JSX.Element {
  if (!items.length) return <p className="text-textMuted">{empty}</p>;
  return (
    <ul className="border-border border-t">
      {items.map((t) => (
        <li
          key={t.id}
          className="border-border flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b py-3"
        >
          <Link className="link min-w-0 break-words" href={adminBookingHref(t.id)}>
            #{t.id} {t.car}, {t.renter}
          </Link>
          <span className="flex items-center gap-3 text-sm">
            {localDate(t.start_at, t.timezone, true)}
            <StatusBadge status={t.status} />
          </span>
        </li>
      ))}
    </ul>
  );
}

function Figure({
  label,
  value,
  href,
}: {
  label: string;
  value: string;
  href: string;
}): JSX.Element {
  return (
    <Link href={href} className="border-border hover:border-text block border p-4">
      <span className="text-textMuted block text-sm">{label}</span>
      <span className="t-h3 block break-words">{value}</span>
    </Link>
  );
}

/** One row per currency. USD and CAD are never added together. */
function CurrencyTable({ items }: { items: CurrencyFigures[] }): JSX.Element {
  if (!items.length) return <p className="text-textMuted">No payments in this period.</p>;
  return (
    <DataTable
      label="Money by currency"
      rows={items}
      rowKey={(c) => c.currency}
      columns={[
        { key: "cur", label: "Currency", render: (c) => c.currency },
        { key: "charged", label: "Charged", render: (c) => money(c.charged, c.currency) },
        { key: "refunded", label: "Refunded", render: (c) => money(c.refunded, c.currency) },
        { key: "kept", label: "Kept after refunds", render: (c) => money(c.kept, c.currency) },
        {
          key: "commission",
          label: "Commission on what was kept",
          render: (c) => money(c.commission, c.currency),
        },
        { key: "payouts", label: "Payouts sent", render: (c) => money(c.payouts_paid, c.currency) },
      ]}
    />
  );
}

export default function AdminHome(): JSX.Element {
  const [days, setDays] = useState("30");
  const { data, loading, error, reload } = useLoad(() => adminApi.overview(Number(days)), [days]);
  return (
    <div className="space-y-fl-m">
      <PageTitle
        title="Overview"
        subtitle="What needs a decision, what is happening today, and the figures."
      />
      <Async loading={loading} error={error} data={data} onRetry={reload}>
        {(d) => (
          <>
            <div className="gap-fl-m grid [grid-template-columns:repeat(auto-fit,minmax(min(100%,26rem),1fr))] items-start">
              <Section title="Needs you now">
                {d.urgent.length === 0 ? (
                  <p className="text-textMuted" data-testid="queues-empty">
                    {d.waiting_for_owner.length ? "Nothing waits for you." : "Nothing is waiting."}
                  </p>
                ) : (
                  <ul className="border-border border-t" data-testid="urgent-list">
                    {d.urgent.map((u) => (
                      <li
                        key={`${u.kind}-${u.id}`}
                        className="border-border flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b py-3"
                      >
                        <div className="min-w-0">
                          <Link className="link break-words" href={u.link}>
                            {u.title}
                          </Link>
                          <p className="text-textMuted text-sm">
                            {u.since ? `Waiting ${ageText(u.since)}` : "Waiting"}
                            {u.deadline
                              ? `, decide by ${u.deadline_text || localDate(u.deadline, undefined, true)}`
                              : ""}
                          </p>
                        </div>
                        {u.booking ? (
                          <Link className="link text-sm" href={adminBookingHref(u.booking)}>
                            Booking #{u.booking}
                          </Link>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                )}
                {d.waiting_for_owner.length ? (
                  <div className="mt-fl-s" data-testid="waiting-owner">
                    <h3 className="text-textMuted text-sm font-semibold">Waiting for the owner</h3>
                    <p className="text-textMuted text-sm">
                      Only the owner can answer these. Nothing for you to do unless one runs out.
                    </p>
                    <ul className="border-border mt-2 border-t">
                      {d.waiting_for_owner.map((r) => (
                        <li
                          key={r.id}
                          className="border-border flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b py-3"
                        >
                          <Link className="link break-words" href={adminBookingHref(r.id)}>
                            Booking #{r.id}, {r.car}
                          </Link>
                          <span className="text-textMuted text-sm">
                            {r.since ? `Waiting ${ageText(r.since)}` : "Waiting"}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </Section>
              <div className="space-y-fl-m">
                <Section title="Starting in the next day">
                  <Trips items={d.starting_today} empty="No pickups in the next day." />
                </Section>
                <Section title="Returning in the next day">
                  <Trips items={d.returning_today} empty="No returns in the next day." />
                </Section>
              </div>
            </div>
            <Section title="Failures">
              <div className="grid [grid-template-columns:repeat(auto-fit,minmax(min(100%,16rem),1fr))] gap-3">
                <Figure
                  label="Failed deposit holds, trips on or about to start"
                  value={String(d.failures.deposits)}
                  href="/admin/money"
                />
                <Figure
                  label={`Failed payments, last ${d.figures.days} days`}
                  value={String(d.failures.payments)}
                  href="/admin/money"
                />
              </div>
            </Section>
            <Section title="Figures">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Tabs label="Period" value={days} onChange={setDays} options={RANGES} />
                <Link className="link" href="/admin/bookings?view=all">
                  Bookings in this period: {d.figures.bookings}
                </Link>
              </div>
              <CurrencyTable items={d.figures.currencies} />
            </Section>
          </>
        )}
      </Async>
    </div>
  );
}
