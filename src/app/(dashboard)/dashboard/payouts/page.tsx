"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { FormError } from "@/components/common/Fields";
import { Async, Notice, PageTitle, StatusBadge } from "@/components/common/States";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useAction, useLoad } from "@/hooks/useLoad";
import { bookingHref, ROUTES } from "@/lib/constants";
import { localDate, money } from "@/lib/format";
import {
  payments,
  rows,
  type OnboardingStatus,
  type Payment,
  type PayoutSettings,
} from "@/lib/vrc";

const PAYOUT_LABEL: Record<string, string> = {
  not_due: "Not due",
  pending: "Scheduled",
  processing: "Sending",
  paid: "Paid",
  failed: "Failed (retrying)",
};

/** "1977 Chevrolet Corvette, Mar 3 to Mar 5, 2026" (the booking number when the car is not known). */
function trip(p: Payment): string {
  if (!p.vehicle_name) return `#${p.booking}`;
  const dates =
    p.trip_start && p.trip_end ? `, ${localDate(p.trip_start)} to ${localDate(p.trip_end)}` : "";
  return `${p.vehicle_name}${dates}`;
}

const NONE = "\u2013";

function refunded(p: Payment): string {
  return Number(p.refunded_amount) ? money(p.refunded_amount, p.currency) : NONE;
}

function payout(p: Payment): string {
  if (p.host_payout_amount === undefined) return NONE;
  const state = p.payout_hold
    ? "On hold"
    : (PAYOUT_LABEL[p.payout_status ?? ""] ?? p.payout_status);
  const due =
    p.payout_due_at && p.payout_status === "pending" ? ` (${localDate(p.payout_due_at)})` : "";
  return `${money(p.host_payout_amount, p.currency)}, ${state}${due}`;
}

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

  // Payout setup belongs to car owners. Everyone else sees only what they paid for their trips.
  const ownsCars = rows(settings.data).length > 0;
  const renterOnly = !settings.loading && !settings.error && !ownsCars;
  return (
    <div className="space-y-fl-m">
      <PageTitle
        title={renterOnly ? "Payments" : "Payouts"}
        subtitle={
          renterOnly
            ? "What you paid for your trips."
            : "Get paid for rentals through Stripe. Payouts are sent 24 hours after each trip is completed."
        }
      />
      {renterOnly ? null : (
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
            ) : null
          }
        </Async>
      )}
      <section className="space-y-fl-s">
        <h2 className="t-card">{renterOnly ? "Your payments" : "Payments"}</h2>
        <Async loading={list.loading} error={list.error} data={list.data} onRetry={list.reload}>
          {(d) =>
            rows(d).length ? (
              <div className="@container">
                {/* Narrow space: one small block per payment with label and value pairs. */}
                <ul className="divide-border border-border divide-y border-y @min-[40rem]:hidden">
                  {rows(d).map((p) => (
                    <li key={p.id} className="py-fl-s">
                      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                        <dt className="text-textMuted">Booking</dt>
                        <dd>
                          <Link className="link" href={bookingHref(p.booking)}>
                            {trip(p)}
                          </Link>
                        </dd>
                        <dt className="text-textMuted">Date</dt>
                        <dd>{localDate(p.created_at)}</dd>
                        <dt className="text-textMuted">Charged</dt>
                        <dd>{money(p.amount, p.currency)}</dd>
                        <dt className="text-textMuted">Refunded</dt>
                        <dd>{refunded(p)}</dd>
                        <dt className="text-textMuted">Status</dt>
                        <dd>
                          <StatusBadge status={p.status} />
                        </dd>
                        {renterOnly ? null : (
                          <>
                            <dt className="text-textMuted">Payout</dt>
                            <dd>{payout(p)}</dd>
                          </>
                        )}
                      </dl>
                    </li>
                  ))}
                </ul>
                <table className="hidden w-full text-sm @min-[40rem]:table">
                  <thead className="text-textMuted text-left">
                    <tr>
                      <th className="py-2">Booking</th>
                      <th>Date</th>
                      <th>Charged</th>
                      <th>Refunded</th>
                      <th>Status</th>
                      {renterOnly ? null : <th>Payout</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {rows(d).map((p) => (
                      <tr key={p.id} className="border-border border-t">
                        <td className="py-2">
                          <Link className="link" href={bookingHref(p.booking)}>
                            {trip(p)}
                          </Link>
                        </td>
                        <td>{localDate(p.created_at)}</td>
                        <td>{money(p.amount, p.currency)}</td>
                        <td>{refunded(p)}</td>
                        <td>
                          <StatusBadge status={p.status} />
                        </td>
                        {renterOnly ? null : <td>{payout(p)}</td>}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-textMuted text-sm">
                {renterOnly
                  ? "No payments yet. They show here after you book and pay."
                  : "No payments yet. They show here after a renter books and pays."}
              </p>
            )
          }
        </Async>
      </section>
    </div>
  );
}
