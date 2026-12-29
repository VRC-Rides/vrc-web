"use client";

import Link from "next/link";
import { useState } from "react";

import { MoneyTabs } from "@/components/admin/MoneyTabs";
import { Section } from "@/components/admin/parts";
import { FormError, TextArea } from "@/components/common/Fields";
import { Async, PageTitle } from "@/components/common/States";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useAction, useLoad } from "@/hooks/useLoad";
import { adminApi } from "@/lib/adminApi";
import { money } from "@/lib/format";
import { admin } from "@/lib/vrc";

function ReleasePayout(): JSX.Element {
  const [id, setId] = useState("");
  const [reason, setReason] = useState("");
  const [done, setDone] = useState(false);
  const { busy, error, run } = useAction();
  return (
    <div className="max-w-xl space-y-3">
      <p className="text-textMuted text-sm">
        A payout waits while its payment is on hold, for example when the owner is suspended or a
        refund failed. Release it here after fixing the cause. The payment number is on the booking.
      </p>
      <Input
        label="Payment number"
        inputMode="numeric"
        value={id}
        onChange={(e) => {
          setId(e.target.value.replace(/\D/g, ""));
          setDone(false);
        }}
      />
      <TextArea
        label="Reason (kept in the history)"
        value={reason}
        onChange={(e) => setReason(e.target.value)}
      />
      <FormError message={error} />
      {done ? <p className="text-success">Payout released.</p> : null}
      <Button
        size="sm"
        loading={busy}
        disabled={!id || !reason.trim()}
        onClick={async () => {
          if (await run(() => adminApi.releasePayout(Number(id), reason.trim()))) {
            setDone(true);
            setReason("");
          }
        }}
      >
        Release payout
      </Button>
    </div>
  );
}

export default function MoneyPage(): JSX.Element {
  const { data, loading, error, reload } = useLoad(async () => {
    const [overview, refunds, disputes] = await Promise.all([
      adminApi.overview(30),
      admin.unresolvedRefundCount().catch(() => ({ data: { count: 0 } })),
      admin.disputes().catch(() => ({ data: [] })),
    ]);
    const list = Array.isArray(disputes.data) ? disputes.data : disputes.data.results;
    return {
      data: {
        overview: overview.data,
        refunds: Number(refunds.data.count) || 0,
        disputes: list.filter((x) => !["won", "lost", "warning_closed"].includes(x.status)).length,
      },
    };
  });
  return (
    <div className="space-y-fl-l">
      <PageTitle
        title="Money"
        subtitle="Failed refunds, open disputes, failed deposit holds and held payouts."
      />
      <MoneyTabs />
      <Async loading={loading} error={error} data={data} onRetry={reload}>
        {(d) => (
          <div className="grid [grid-template-columns:repeat(auto-fit,minmax(min(100%,14rem),1fr))] gap-3">
            <Link
              href="/admin/refunds"
              className="border-border hover:border-text block border p-4"
            >
              <span className="text-textMuted block text-sm">Failed refunds</span>
              <span className="t-h3 block">{d.refunds}</span>
            </Link>
            <Link
              href="/admin/disputes"
              className="border-border hover:border-text block border p-4"
            >
              <span className="text-textMuted block text-sm">Open disputes</span>
              <span className="t-h3 block">{d.disputes}</span>
            </Link>
            <Link
              href="/admin/bookings"
              className="border-border hover:border-text block border p-4"
            >
              <span className="text-textMuted block text-sm">Failed deposit holds</span>
              <span className="t-h3 block">{d.overview.failures.deposits}</span>
            </Link>
            {d.overview.figures.currencies.map((c) => (
              <div key={c.currency} className="border-border block border p-4">
                <span className="text-textMuted block text-sm">
                  Kept after refunds, last {d.overview.figures.days} days ({c.currency})
                </span>
                <span className="t-h3 block">{money(c.kept, c.currency)}</span>
              </div>
            ))}
          </div>
        )}
      </Async>
      <Section title="Release a payout">
        <ReleasePayout />
      </Section>
    </div>
  );
}
