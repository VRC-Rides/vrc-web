"use client";

import Link from "next/link";
import { useState } from "react";

import { Async, Empty, PageTitle } from "@/components/common/States";
import { claimWord } from "@/components/features/Claims";
import { Card } from "@/components/ui/Card";
import { useLoad } from "@/hooks/useLoad";
import { linkedClass, useLinkedBooking } from "@/hooks/useLinkedBooking";
import { money, sentence } from "@/lib/format";
import { admin, rows } from "@/lib/vrc";

const FILTERS = [
  { value: "open", label: "Open" },
  { value: "", label: "All" },
];

export default function ClaimsPage(): JSX.Element {
  const [status, setStatus] = useState("open");
  const { data, loading, error, reload } = useLoad(() => admin.claims(status), [status]);
  const linked = useLinkedBooking(data);
  return (
    <div>
      <PageTitle
        title="Damage claims"
        subtitle="An open claim pauses the owner's payout and the renter's deposit release."
      />
      <div className="mb-fl-s flex flex-wrap gap-2" role="group" aria-label="Show">
        {FILTERS.map((f) => (
          <button
            key={f.label}
            type="button"
            aria-pressed={status === f.value}
            onClick={() => setStatus(f.value)}
            className={`border-border min-h-10 border px-4 text-sm ${status === f.value ? "bg-primary border-primary text-white" : "text-text hover:bg-muted"}`}
          >
            {f.label}
          </button>
        ))}
      </div>
      <Async loading={loading} error={error} data={data} onRetry={reload}>
        {(d) =>
          rows(d).length ? (
            <ul className="space-y-fl-s">
              {rows(d).map((c) => (
                <li key={c.id}>
                  <Link href={`/admin/claims/${c.id}`} className="block">
                    <Card
                      id={`booking-${c.booking}`}
                      className={`hover:border-text/40 space-y-1 p-4 transition-colors ${linkedClass(linked === c.booking)}`}
                    >
                      <p className="font-medium">
                        Booking #{c.booking}, asks {money(c.amount_requested, c.currency)}
                      </p>
                      <p className="text-sm break-words">{c.description}</p>
                      <p className="text-textMuted text-sm">
                        {claimWord(c)}
                        {c.status === "open"
                          ? c.can_decide
                            ? ". Ready to decide."
                            : `. Waiting for the renter until ${sentence(c.answer_due_text)}`
                          : ""}
                      </p>
                    </Card>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <Empty message={status === "open" ? "No open claims." : "No claims."} />
          )
        }
      </Async>
    </div>
  );
}
