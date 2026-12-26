"use client";

import Link from "next/link";
import { useState } from "react";

import { FormError } from "@/components/common/Fields";
import { AdminQueues } from "@/components/features/AdminQueues";
import { Async, Empty, PageTitle } from "@/components/common/States";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useAction, useLoad } from "@/hooks/useLoad";
import { bookingHref } from "@/lib/constants";
import { localDate, money } from "@/lib/format";
import { admin, rows } from "@/lib/vrc";

/** Lost dispute after the owner was paid: take the owner's share back (never automatic). */
function ReverseOwnerPayout({ id, onDone }: { id: number; onDone: () => void }): JSX.Element {
  const [note, setNote] = useState("");
  const { busy, error, run } = useAction();
  const inputId = `reverse-note-${id}`;
  return (
    <div className="mt-3 space-y-2">
      <div className="flex flex-wrap items-end gap-2">
        <label className="sr-only" htmlFor={inputId}>
          Note for the audit log
        </label>
        <input
          id={inputId}
          placeholder="Note for the audit log (required)"
          className="border-border bg-surface min-w-64 flex-1 rounded-md border px-3 py-1.5 text-sm"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        <Button
          size="sm"
          variant="danger"
          loading={busy}
          disabled={!note.trim()}
          onClick={async () => {
            if (
              !window.confirm(
                "Reverse the owner's payout for this lost dispute? The owner is notified.",
              )
            ) {
              return;
            }
            if (await run(() => admin.reverseOwnerTransfer(id, note.trim()))) onDone();
          }}
        >
          Reverse owner payout
        </Button>
      </div>
      <FormError message={error} />
    </div>
  );
}

export default function DisputesPage(): JSX.Element {
  const { data, loading, error, reload } = useLoad(() => admin.disputes());
  return (
    <div>
      <PageTitle
        title="Disputes"
        subtitle="Card disputes from Stripe. The owner's payout is paused while a dispute is open; respond with evidence in the Stripe Dashboard. If a dispute is lost after the owner was paid, you can reverse the owner's payout here."
      />
      <AdminQueues current="disputes" />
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
                    , {money(x.amount, x.currency || "USD")}, {x.status.replaceAll("_", " ")}
                  </p>
                  <p className="text-textMuted">
                    {x.reason || "No reason"}, {x.stripe_dispute_id}, {localDate(x.created_at)}
                  </p>
                  {x.owner_reversed_at ? (
                    <p className="text-textMuted mt-2">
                      Owner payout reversed on {localDate(x.owner_reversed_at)}.
                    </p>
                  ) : x.status === "lost" && x.owner_payout_sent ? (
                    <ReverseOwnerPayout id={x.id} onDone={reload} />
                  ) : null}
                </Card>
              ))}
            </div>
          ) : (
            <Empty message="No disputes." />
          )
        }
      </Async>
    </div>
  );
}
