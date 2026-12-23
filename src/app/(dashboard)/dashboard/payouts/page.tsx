"use client";

import Link from "next/link";

import { FormError } from "@/components/common/Fields";
import { Async, Empty, Notice, PageTitle, StatusBadge } from "@/components/common/States";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useAction, useLoad } from "@/hooks/useLoad";
import { bookingHref, ROUTES } from "@/lib/constants";
import { localDate, money } from "@/lib/format";
import { payments, rows } from "@/lib/vrc";

const PAYOUT_LABEL: Record<string, string> = {
  not_due: "Not due",
  pending: "Scheduled",
  processing: "Sending",
  paid: "Paid",
  failed: "Failed (retrying)",
};

export default function PayoutsPage(): JSX.Element {
  const settings = useLoad(() => payments.payoutSettings());
  const list = useLoad(() => payments.list());
  const onboarding = useAction();

  return (
    <div className="space-y-6">
      <PageTitle
        title="Payouts"
        subtitle="Get paid for rentals through Stripe. Payouts are sent 24 hours after each trip is completed."
      />
      <Async
        loading={settings.loading}
        error={settings.error}
        data={settings.data}
        onRetry={settings.reload}
      >
        {(d) =>
          rows(d).length ? (
            <div className="space-y-3">
              {rows(d).map((s) => (
                <Card key={s.id} className="space-y-3">
                  {s.payouts_ready ? (
                    <Notice tone="success">
                      Payouts are set up (
                      {s.stripe_account_country === "CA" ? "Canada, CAD" : "United States, USD"}).
                    </Notice>
                  ) : (
                    <Notice tone="warning">
                      {s.stripe_account_id
                        ? "Stripe needs a few more details before you can receive payouts."
                        : "Set up payouts so your cars can be listed."}
                    </Notice>
                  )}
                  {s.last_payout_failure ? (
                    <p className="text-danger text-sm">
                      Last payout problem: {s.last_payout_failure}
                    </p>
                  ) : null}
                  <Button
                    loading={onboarding.busy}
                    variant={s.payouts_ready ? "secondary" : "primary"}
                    onClick={() =>
                      onboarding.run(async () => {
                        const res = await payments.startOnboarding(
                          s.organization,
                          `${window.location.origin}${ROUTES.PAYOUTS}`,
                        );
                        window.location.assign(res.data.url);
                      })
                    }
                  >
                    {s.payouts_ready
                      ? "Update payout details on Stripe"
                      : "Set up payouts with Stripe"}
                  </Button>
                  <FormError message={onboarding.error} />
                </Card>
              ))}
            </div>
          ) : (
            <Empty
              message="List a car first; payouts are set up for your garage."
              action={{ label: "List my car", href: ROUTES.MY_CARS_NEW }}
            />
          )
        }
      </Async>
      <section className="space-y-3">
        <h2 className="font-semibold">Payments</h2>
        <Async loading={list.loading} error={list.error} data={list.data} onRetry={list.reload}>
          {(d) =>
            rows(d).length ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-textMuted text-left">
                    <tr>
                      <th className="py-2">Booking</th>
                      <th>Date</th>
                      <th>Charged</th>
                      <th>Refunded</th>
                      <th>Status</th>
                      <th>Payout</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows(d).map((p) => (
                      <tr key={p.id} className="border-border border-t">
                        <td className="py-2">
                          <Link className="text-primary underline" href={bookingHref(p.booking)}>
                            #{p.booking}
                          </Link>
                        </td>
                        <td>{localDate(p.created_at)}</td>
                        <td>{money(p.amount, p.currency)}</td>
                        <td>
                          {Number(p.refunded_amount) ? money(p.refunded_amount, p.currency) : "—"}
                        </td>
                        <td>
                          <StatusBadge status={p.status} />
                        </td>
                        <td>
                          {p.host_payout_amount !== undefined ? (
                            <>
                              {money(p.host_payout_amount, p.currency)} ·{" "}
                              {p.payout_hold
                                ? "On hold"
                                : (PAYOUT_LABEL[p.payout_status ?? ""] ?? p.payout_status)}
                              {p.payout_due_at && p.payout_status === "pending"
                                ? ` (${localDate(p.payout_due_at)})`
                                : ""}
                            </>
                          ) : (
                            "—"
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-textMuted text-sm">No payments yet.</p>
            )
          }
        </Async>
      </section>
    </div>
  );
}
