"use client";

import Link from "next/link";
import { useState } from "react";

import { Async, PageTitle, StatusBadge } from "@/components/common/States";
import { Section } from "@/components/admin/parts";
import { Tabs } from "@/components/ui/Tabs";
import { useLoad } from "@/hooks/useLoad";
import { adminApi, type TripLine } from "@/lib/adminApi";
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
            {localDate(t.start_at, undefined, true)}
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

export default function AdminHome(): JSX.Element {
  const [days, setDays] = useState("30");
  const { data, loading, error, reload } = useLoad(() => adminApi.overview(Number(days)), [days]);
  return (
    <div className="space-y-fl-l">
      <PageTitle title="Overview" subtitle="What needs a decision, and how the last days went." />
      <Async loading={loading} error={error} data={data} onRetry={reload}>
        {(d) => (
          <>
            <Section title="Needs you now">
              {d.urgent.length === 0 ? (
                <p className="text-textMuted" data-testid="queues-empty">
                  Nothing is waiting.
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
                            ? `, decide by ${localDate(u.deadline, undefined, true)}`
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
            </Section>
            <div className="gap-fl-l grid [grid-template-columns:repeat(auto-fit,minmax(min(100%,22rem),1fr))]">
              <Section title="Starting in the next day">
                <Trips items={d.starting_today} empty="No pickups in the next day." />
              </Section>
              <Section title="Returning in the next day">
                <Trips items={d.returning_today} empty="No returns in the next day." />
              </Section>
            </div>
            <Section title="Failures">
              <div className="grid [grid-template-columns:repeat(auto-fit,minmax(min(100%,14rem),1fr))] gap-3">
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
              <Tabs label="Period" value={days} onChange={setDays} options={RANGES} />
              <div className="grid [grid-template-columns:repeat(auto-fit,minmax(min(100%,14rem),1fr))] gap-3">
                <Figure
                  label="Bookings"
                  value={String(d.figures.bookings)}
                  href="/admin/bookings"
                />
                <Figure
                  label="Money taken, after refunds"
                  value={money(d.figures.money_taken)}
                  href="/admin/money"
                />
                <Figure
                  label="Commission"
                  value={money(d.figures.commission)}
                  href="/admin/money"
                />
                <Figure label="Payouts sent" value={money(d.figures.payouts)} href="/admin/money" />
              </div>
            </Section>
          </>
        )}
      </Async>
    </div>
  );
}
