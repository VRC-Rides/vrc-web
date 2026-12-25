"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { FormError } from "@/components/common/Fields";
import { Async, Empty, Notice, PageTitle, StatusBadge } from "@/components/common/States";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useAction, useLoad } from "@/hooks/useLoad";
import { bookingHref, ROUTES } from "@/lib/constants";
import { localDate, money } from "@/lib/format";
import { payments, rows, type OnboardingStatus, type PayoutSettings } from "@/lib/vrc";

const PAYOUT_LABEL: Record<string, string> = {
  not_due: "Not due",
  pending: "Scheduled",
  processing: "Sending",
  paid: "Paid",
  failed: "Failed (retrying)",
};

const UNAVAILABLE = "Payout setup is temporarily unavailable";
const KNOWN: OnboardingStatus[] = [
  "not_started",
  "in_progress",
  "action_needed",
  "ready",
  "unavailable",
];

/** Unknown or missing status is never "ready". */
function statusOf(s: PayoutSettings): OnboardingStatus {
  const v = s.onboarding_status;
  if (v && KNOWN.includes(v)) return v;
  return s.stripe_account_id ? "in_progress" : "not_started";
}

function isUnavailable(err: unknown): boolean {
  const e = err as { status?: number; details?: { code?: string } } | null;
  return e?.status === 503 || e?.details?.code === "payout_setup_unavailable";
}

function PayoutCard({
  initial,
  autoAction,
}: {
  initial: PayoutSettings;
  autoAction: "return" | "refresh" | null;
}): JSX.Element {
  const [s, setS] = useState(initial);
  const [blocked, setBlocked] = useState(false);
  const onboarding = useAction();
  const status: OnboardingStatus = blocked ? "unavailable" : statusOf(s);
  const base = () => `${window.location.origin}${ROUTES.PAYOUTS}`;

  const startOnboarding = async (): Promise<void> => {
    try {
      const res = await payments.startOnboarding(
        s.organization,
        `${base()}?stripe=return`,
        `${base()}?stripe=refresh`,
      );
      window.location.assign(res.data.url);
    } catch (err) {
      if (isUnavailable(err)) {
        setBlocked(true);
        return;
      }
      throw err;
    }
  };

  const refresh = async (): Promise<void> => {
    try {
      const res = await payments.refreshStatus(s.organization);
      setS(res.data);
    } catch (err) {
      if (isUnavailable(err)) {
        setBlocked(true);
        return;
      }
      throw err;
    }
  };

  const ran = useRef(false);
  useEffect(() => {
    if (ran.current || !autoAction) return;
    ran.current = true;
    void onboarding.run(autoAction === "return" ? refresh : startOnboarding);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoAction]);

  const country = s.stripe_account_country === "CA" ? "Canada, CAD" : "United States, USD";
  const button = (label: string, variant: "primary" | "secondary" = "primary"): JSX.Element => (
    <Button
      loading={onboarding.busy}
      variant={variant}
      onClick={() => void onboarding.run(startOnboarding)}
    >
      {label}
    </Button>
  );

  return (
    <Card className="space-y-fl-s" data-testid={`payout-status-${status}`}>
      {status === "ready" ? (
        <>
          <Notice tone="success">Payouts are set up ({country}).</Notice>
          {button("Update payout details on Stripe", "secondary")}
        </>
      ) : status === "unavailable" ? (
        <Notice tone="warning">
          {UNAVAILABLE}. We have alerted our team; please check back later.
        </Notice>
      ) : status === "action_needed" ? (
        <>
          <Notice tone="warning">
            Stripe needs more details before you can receive payouts.
            {s.requirements_due?.length ? (
              <ul className="mt-2 list-disc pl-5">
                {s.requirements_due.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            ) : null}
          </Notice>
          {button("Update details")}
        </>
      ) : status === "in_progress" ? (
        <>
          <Notice tone="info">
            Your payout setup is not finished. Finish your details, or wait while Stripe reviews
            them.
          </Notice>
          {button("Continue setup")}
        </>
      ) : (
        <>
          <Notice tone="warning">Set up payouts so your cars can be listed.</Notice>
          {button("Set up payouts")}
        </>
      )}
      {s.last_payout_failure ? (
        <p className="text-danger text-sm">Last payout problem: {s.last_payout_failure}</p>
      ) : null}
      <FormError message={onboarding.error} />
    </Card>
  );
}

export default function PayoutsPage(): JSX.Element {
  const settings = useLoad(() => payments.payoutSettings());
  const list = useLoad(() => payments.list());
  // Read once on the client; the cards only render after the data has loaded.
  const [autoAction] = useState<"return" | "refresh" | null>(() => {
    if (typeof window === "undefined") return null;
    const v = new URLSearchParams(window.location.search).get("stripe");
    return v === "return" || v === "refresh" ? v : null;
  });

  return (
    <div className="space-y-fl-m">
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
            <div className="space-y-fl-s">
              {rows(d).map((s) => (
                <PayoutCard key={s.id} initial={s} autoAction={autoAction} />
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
      <section className="space-y-fl-s">
        <h2 className="t-card">Payments</h2>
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
                          <Link className="link" href={bookingHref(p.booking)}>
                            #{p.booking}
                          </Link>
                        </td>
                        <td>{localDate(p.created_at)}</td>
                        <td>{money(p.amount, p.currency)}</td>
                        <td>
                          {Number(p.refunded_amount)
                            ? money(p.refunded_amount, p.currency)
                            : "None"}
                        </td>
                        <td>
                          <StatusBadge status={p.status} />
                        </td>
                        <td>
                          {p.host_payout_amount !== undefined ? (
                            <>
                              {money(p.host_payout_amount, p.currency)},{" "}
                              {p.payout_hold
                                ? "On hold"
                                : (PAYOUT_LABEL[p.payout_status ?? ""] ?? p.payout_status)}
                              {p.payout_due_at && p.payout_status === "pending"
                                ? ` (${localDate(p.payout_due_at)})`
                                : ""}
                            </>
                          ) : (
                            "None"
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
