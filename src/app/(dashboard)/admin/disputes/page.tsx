"use client";

import Link from "next/link";

import { Async, Empty, PageTitle } from "@/components/common/States";
import { Card } from "@/components/ui/Card";
import { useLoad } from "@/hooks/useLoad";
import { bookingHref } from "@/lib/constants";
import { localDate, money } from "@/lib/format";
import { admin, rows } from "@/lib/vrc";

export default function DisputesPage(): JSX.Element {
  const { data, loading, error, reload } = useLoad(() => admin.disputes());
  return (
    <div>
      <PageTitle
        title="Disputes"
        subtitle="Card disputes from Stripe. The owner's payout is paused while a dispute is open; respond with evidence in the Stripe Dashboard."
      />
      <Async loading={loading} error={error} data={data} onRetry={reload}>
        {(d) =>
          rows(d).length ? (
            <div className="space-y-2">
              {rows(d).map((x) => (
                <Card key={x.id} className="p-4 text-sm">
                  <p className="font-medium">
                    <Link className="text-primary underline" href={bookingHref(x.booking_id)}>
                      Booking #{x.booking_id}
                    </Link>{" "}
                    · {money(x.amount, x.currency || "USD")} · {x.status.replaceAll("_", " ")}
                  </p>
                  <p className="text-textMuted">
                    {x.reason || "No reason"} · {x.stripe_dispute_id} · {localDate(x.created_at)}
                  </p>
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
