"use client";

import Link from "next/link";
import { useState } from "react";

import { FormError } from "@/components/common/Fields";
import { AdminQueues } from "@/components/features/AdminQueues";
import { Async, Empty, Notice, PageTitle } from "@/components/common/States";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useAction, useLoad } from "@/hooks/useLoad";
import { bookingHref } from "@/lib/constants";
import { localDate, money } from "@/lib/format";
import { admin, rows, type FailedRefund } from "@/lib/vrc";

const inputClass = "border-border bg-surface rounded-md border px-3 py-1.5 text-sm";

/** Resolve one failed refund: retry it, or link it to a refund that already exists at Stripe. */
function ResolveRefund({
  refund,
  onDone,
}: {
  refund: FailedRefund;
  onDone: () => void;
}): JSX.Element {
  const [note, setNote] = useState("");
  const [stripeId, setStripeId] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const { busy, error, run } = useAction();
  const noteId = `refund-note-${refund.id}`;
  const linkId = `refund-link-${refund.id}`;

  const checkNote = (): string | null => {
    if (!note.trim()) {
      setLocalError("Add a note for the audit log.");
      return null;
    }
    setLocalError(null);
    return note.trim();
  };

  const retry = async (): Promise<void> => {
    const n = checkNote();
    if (!n) return;
    if (
      !window.confirm(
        `Retry this refund? This may refund ${money(refund.amount, refund.currency)} to the renter at Stripe.`,
      )
    ) {
      return;
    }
    if (await run(() => admin.retryRefund(refund.id, n))) onDone();
  };

  const link = async (): Promise<void> => {
    const n = checkNote();
    if (!n) return;
    const sid = stripeId.trim();
    if (!sid.startsWith("re_")) {
      setLocalError("The Stripe refund ID must start with re_.");
      return;
    }
    if (
      !window.confirm(
        `Link this refund to ${sid}? This records an existing Stripe refund and does not refund the renter again.`,
      )
    ) {
      return;
    }
    if (await run(() => admin.linkRefund(refund.id, sid, n))) onDone();
  };

  return (
    <div className="space-y-fl-s mt-3">
      <div className="flex flex-wrap items-end gap-2">
        <label className="sr-only" htmlFor={noteId}>
          Note for the audit log
        </label>
        <input
          id={noteId}
          placeholder="Note for the audit log (required)"
          className={`${inputClass} min-w-64 flex-1`}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        <Button size="sm" loading={busy} onClick={retry}>
          Retry
        </Button>
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <label className="sr-only" htmlFor={linkId}>
          Existing Stripe refund ID
        </label>
        <input
          id={linkId}
          placeholder="Existing Stripe refund ID (re_...)"
          className={`${inputClass} min-w-64 flex-1`}
          value={stripeId}
          onChange={(e) => setStripeId(e.target.value)}
        />
        <Button size="sm" variant="secondary" loading={busy} onClick={link}>
          Link to Stripe refund
        </Button>
      </div>
      <FormError message={localError ?? error} />
    </div>
  );
}

export default function RefundsPage(): JSX.Element {
  const { data, loading, error, reload } = useLoad(() => admin.failedRefunds());
  return (
    <div className="space-y-fl-s">
      <PageTitle
        title="Failed refunds"
        subtitle="Refunds that Stripe did not complete. Retry the refund, or link it to a refund that already exists in Stripe."
      />
      <AdminQueues current="refunds" />
      <Notice tone="warning">
        Failed refunds block the owner&apos;s payout for that booking until an admin resolves them.
      </Notice>
      <Async loading={loading} error={error} data={data} onRetry={reload}>
        {(d) =>
          rows(d).length ? (
            <div className="space-y-2">
              {rows(d).map((x) => (
                <Card key={x.id} className="p-4 text-sm">
                  <p className="font-medium">
                    <Link className="link" href={bookingHref(x.booking_id)}>
                      Booking #{x.booking_id}
                    </Link>
                    , {money(x.amount, x.currency || "USD")}
                  </p>
                  <p className="text-textMuted">
                    {x.reason || "No reason"}, {x.attempts} attempt{x.attempts === 1 ? "" : "s"},{" "}
                    {localDate(x.created_at)}
                  </p>
                  {x.last_error ? <p className="text-danger mt-1">Error: {x.last_error}</p> : null}
                  <ResolveRefund refund={x} onDone={reload} />
                </Card>
              ))}
            </div>
          ) : (
            <Empty message="No failed refunds." />
          )
        }
      </Async>
    </div>
  );
}
