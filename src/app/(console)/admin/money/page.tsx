"use client";

import Link from "next/link";
import { Suspense } from "react";

import { MoneyTabs } from "@/components/admin/MoneyTabs";
import { DataTable, FilterBar, Pager, ReasonAction, useListParams } from "@/components/admin/parts";
import { Select } from "@/components/common/Fields";
import { Async, Empty, ListSkeleton, PageTitle } from "@/components/common/States";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { useLoad } from "@/hooks/useLoad";
import { adminApi } from "@/lib/adminApi";
import { adminMoney, MONEY_KINDS, type MoneyKind, type MoneyRow } from "@/lib/adminMoney";
import { localDate, money } from "@/lib/format";
import { cn } from "@/lib/utils";

const ATTENTION = ["failed", "on_hold"];

interface CurrencyFigures {
  currency: string;
  charged: string;
  refunded: string;
  kept: string;
  commission: string;
  payouts_paid: string;
}

/** The last 30 days, one line per currency (USD and CAD are never added together). */
function Figures(): JSX.Element {
  const { data, loading, error, reload } = useLoad(() => adminApi.overview(30));
  return (
    <Async loading={loading} error={error} data={data} onRetry={reload}>
      {(d) => {
        const rows = ((d.figures as unknown as { currencies?: CurrencyFigures[] }).currencies ??
          []) as CurrencyFigures[];
        if (rows.length === 0)
          return <p className="text-textMuted">No money taken in the last 30 days.</p>;
        return (
          <div className="space-y-3">
            {rows.map((r) => (
              <dl
                key={r.currency}
                className="border-border grid [grid-template-columns:repeat(auto-fit,minmax(min(100%,10rem),1fr))] gap-3 border p-4"
              >
                {(
                  [
                    ["Charged", r.charged],
                    ["Refunded", r.refunded],
                    ["Kept", r.kept],
                    ["Commission on money kept", r.commission],
                    ["Paid to owners", r.payouts_paid],
                  ] as const
                ).map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-textMuted text-sm">
                      {label}, {r.currency}
                    </dt>
                    <dd className="t-h3">{money(value, r.currency)}</dd>
                  </div>
                ))}
              </dl>
            ))}
          </div>
        );
      }}
    </Async>
  );
}

const VERB_TEXT: Record<string, { label: string; confirm: string; prompt: string }> = {
  release: {
    label: "Release",
    confirm: "Release now",
    prompt: "Why release it now? (kept in the history)",
  },
  retry: {
    label: "Retry",
    confirm: "Retry now",
    prompt: "What was fixed before this retry? (kept in the history)",
  },
};

function RowActions({ row, onDone }: { row: MoneyRow; onDone: () => void }): JSX.Element | null {
  if (row.actions.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {row.actions.map((verb) => (
        <ReasonAction
          key={verb}
          label={VERB_TEXT[verb].label}
          confirmLabel={VERB_TEXT[verb].confirm}
          prompt={VERB_TEXT[verb].prompt}
          onSubmit={async (reason) => {
            await adminMoney.act(row.kind, row.id, verb, reason);
            onDone();
          }}
        />
      ))}
    </div>
  );
}

function MoneyLists(): JSX.Element {
  const { params, set } = useListParams({ kind: "payouts", q: "", status: "", page: "1" });
  const kind = (MONEY_KINDS.find((k) => k.kind === params.kind)?.kind ?? "payouts") as MoneyKind;
  const meta = MONEY_KINDS.find((k) => k.kind === kind)!;
  const { data, loading, error, reload } = useLoad(
    () => adminMoney.list({ ...params, kind }),
    [kind, params.q, params.status, params.page],
  );
  return (
    <div className="space-y-fl-s">
      <nav aria-label="Money lists" className="flex flex-wrap gap-2">
        {MONEY_KINDS.map((k) => (
          <button
            key={k.kind}
            type="button"
            aria-pressed={k.kind === kind}
            onClick={() => set({ kind: k.kind, status: "" })}
            className={cn(
              "border-border min-h-10 border px-3 py-1.5 text-sm",
              k.kind === kind
                ? "border-text bg-surface font-semibold"
                : "text-textMuted hover:text-text",
            )}
          >
            {k.label}
          </button>
        ))}
      </nav>
      <FilterBar>
        <Input
          label="Search"
          type="search"
          placeholder="Booking number, person or car"
          defaultValue={params.q}
          onChange={(e) => set({ q: e.target.value })}
        />
        <Select
          label="Status"
          value={params.status}
          onChange={(e) => set({ status: e.target.value })}
        >
          <option value="">Any status</option>
          {meta.statuses.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
      </FilterBar>
      <Async loading={loading} error={error} data={data} onRetry={reload}>
        {(d) =>
          d.results.length === 0 ? (
            <Empty message={`No ${meta.label.toLowerCase()} match.`} />
          ) : (
            <>
              <DataTable
                label={meta.label}
                rows={d.results}
                rowKey={(r) => `${r.kind}-${r.id}`}
                columns={[
                  {
                    key: "booking",
                    label: "Booking",
                    render: (r) =>
                      r.booking ? (
                        <span>
                          <Link className="link" href={`/admin/bookings/${r.booking.id}`}>
                            {r.booking.label}
                          </Link>
                          <span className="text-textMuted block text-sm">{r.booking.car}</span>
                        </span>
                      ) : (
                        "No booking"
                      ),
                  },
                  {
                    key: "person",
                    label: kind === "payouts" || kind === "claim_transfers" ? "Owner" : "Renter",
                    render: (r) =>
                      r.person ? (
                        <Link className="link" href={`/admin/people/${r.person.id}`}>
                          {r.person.name}
                        </Link>
                      ) : (
                        "Not known"
                      ),
                  },
                  {
                    key: "amount",
                    label: "Amount",
                    render: (r) => (
                      <span>
                        {money(r.amount, r.currency)}
                        {r.refunded && Number(r.refunded) > 0 ? (
                          <span className="text-textMuted block text-sm">
                            {money(r.refunded, r.currency)} refunded
                          </span>
                        ) : null}
                        {r.captured && Number(r.captured) > 0 ? (
                          <span className="text-textMuted block text-sm">
                            {money(r.captured, r.currency)} taken
                          </span>
                        ) : null}
                      </span>
                    ),
                  },
                  {
                    key: "status",
                    label: "Status",
                    render: (r) => (
                      <span>
                        {ATTENTION.includes(r.status) ? (
                          <Badge variant="danger">{r.status_text}</Badge>
                        ) : (
                          r.status_text
                        )}
                        {r.note ? (
                          <span className="text-textMuted block max-w-prose text-sm">{r.note}</span>
                        ) : null}
                      </span>
                    ),
                  },
                  {
                    key: "date",
                    label: "Date",
                    render: (r) => (r.date ? localDate(r.date, undefined, true) : "Not set"),
                  },
                  {
                    key: "actions",
                    label: "Action",
                    render: (r) => <RowActions row={r} onDone={() => void reload()} />,
                  },
                ]}
              />
              <Pager
                page={d.page}
                pages={d.pages}
                count={d.count}
                onPage={(p) => set({ page: p })}
              />
            </>
          )
        }
      </Async>
    </div>
  );
}

export default function MoneyPage(): JSX.Element {
  return (
    <div className="space-y-fl-l">
      <PageTitle
        title="Money"
        subtitle="Payments, refunds, payouts, deposits and damage claim transfers. Release or retry from the row."
      />
      <MoneyTabs />
      <section aria-labelledby="money-figures" className="space-y-3">
        <h2 id="money-figures" className="t-card">
          Last 30 days
        </h2>
        <Figures />
      </section>
      <Suspense fallback={<ListSkeleton rows={4} />}>
        <MoneyLists />
      </Suspense>
    </div>
  );
}
