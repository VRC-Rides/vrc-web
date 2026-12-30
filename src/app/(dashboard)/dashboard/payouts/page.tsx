"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { FormError, Select } from "@/components/common/Fields";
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
  type PayoutTotals,
  type PayoutState,
} from "@/lib/vrc";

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

/** What the owner gets for this payment, from the server: "No payout" where nothing is due. */
function payoutCell(p: Payment): { amount: string; text: string } {
  const v = p.payout;
  if (!v) return { amount: NONE, text: "" };
  if (v.state === "none")
    return { amount: "No payout", text: v.text.replace(/^No payout\.\s*/, "") };
  const due = v.state === "upcoming" && v.due_at ? `, ${localDate(v.due_at)}` : "";
  return { amount: money(v.amount, p.currency), text: `${v.text}${due}` };
}

/** The charge the renter's card took: zero for a released hold. */
function charged(p: Payment): string {
  return money(p.payout ? p.payout.charged : p.amount, p.currency);
}

const STATE_FILTERS: { value: PayoutState | ""; label: string }[] = [
  { value: "", label: "All payments" },
  { value: "upcoming", label: "Upcoming" },
  { value: "on_hold", label: "On hold" },
  { value: "paid", label: "Paid" },
  { value: "none", label: "No payout" },
];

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

function Totals({ totals, currency }: { totals: PayoutTotals; currency: string }): JSX.Element {
  const items: [string, string][] = [
    ["Upcoming", totals.upcoming],
    ["On hold", totals.on_hold],
    ["Paid", totals.paid],
  ];
  return (
    <dl
      className="gap-fl-s grid grid-cols-[repeat(auto-fit,minmax(min(100%,calc(9*var(--u))),1fr))]"
      data-testid="payout-totals"
    >
      {items.map(([label, amount]) => (
        <Card key={label} className="space-y-1">
          <dt className="text-textMuted text-sm">{label}</dt>
          <dd
            className="t-card price"
            data-testid={`total-${label.toLowerCase().replace(" ", "-")}`}
          >
            {money(amount, currency)}
          </dd>
        </Card>
      ))}
    </dl>
  );
}

function PaymentsSection({ owner }: { owner: boolean }): JSX.Element {
  const [state, setState] = useState<PayoutState | "">("");
  const list = useLoad(
    () =>
      owner
        ? payments.list(undefined, { payout: state || undefined, totals: true })
        : payments.list(),
    [owner, state],
  );
  const currency = rows(list.data)[0]?.currency ?? "USD";
  return (
    <section className="space-y-fl-s">
      <h2 className="t-card">{owner ? "Payments" : "Your payments"}</h2>
      {owner && list.data && !Array.isArray(list.data) && list.data.totals_by_currency?.length ? (
        list.data.totals_by_currency.map((t) => (
          <div key={t.currency} className="space-y-1">
            {list.data && !Array.isArray(list.data) && list.data.totals_by_currency!.length > 1 ? (
              <h3 className="text-textMuted text-sm">{t.currency}</h3>
            ) : null}
            <Totals totals={t} currency={t.currency} />
          </div>
        ))
      ) : owner && list.data && !Array.isArray(list.data) && list.data.totals ? (
        <Totals totals={list.data.totals} currency={currency} />
      ) : null}
      {owner ? (
        <div className="w-full sm:w-72">
          <Select
            label="Show"
            value={state}
            onChange={(e) => setState(e.target.value as PayoutState | "")}
          >
            {STATE_FILTERS.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </Select>
        </div>
      ) : null}
      <Async loading={list.loading} error={list.error} data={list.data} onRetry={list.reload}>
        {(d) =>
          rows(d).length ? (
            <div className="@container">
              {/* Narrow space: one small block per payment with label and value pairs. */}
              <ul className="divide-border border-border divide-y border-y @min-[48rem]:hidden">
                {rows(d).map((p) => {
                  const o = payoutCell(p);
                  return (
                    <li key={p.id} className="py-fl-s" data-testid="payment-row">
                      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                        <dt className="text-textMuted">Booking</dt>
                        <dd className="min-w-0 break-words">
                          <Link className="link" href={bookingHref(p.booking)}>
                            {trip(p)}
                          </Link>
                        </dd>
                        <dt className="text-textMuted">Date</dt>
                        <dd>{localDate(p.created_at)}</dd>
                        <dt className="text-textMuted">Charged</dt>
                        <dd data-testid="charged">{charged(p)}</dd>
                        <dt className="text-textMuted">Refunded</dt>
                        <dd>{refunded(p)}</dd>
                        <dt className="text-textMuted">Renter payment</dt>
                        <dd>
                          <StatusBadge status={p.status} />
                        </dd>
                        {owner ? (
                          <>
                            <dt className="text-textMuted">Payout</dt>
                            <dd className="min-w-0 break-words" data-testid="payout-cell">
                              <span className="font-semibold">{o.amount}</span>
                              {o.text ? <span className="block">{o.text}</span> : null}
                              {p.payout?.claim_text ? (
                                <span className="block" data-testid="claim-money">
                                  {p.payout.claim_text}
                                </span>
                              ) : null}
                            </dd>
                          </>
                        ) : null}
                      </dl>
                    </li>
                  );
                })}
              </ul>
              <table className="hidden w-full table-fixed text-sm @min-[48rem]:table">
                <thead className="text-textMuted text-left">
                  <tr>
                    <th className="py-2">Booking</th>
                    <th>Date</th>
                    <th>Charged</th>
                    <th>Refunded</th>
                    <th>Renter payment</th>
                    {owner ? <th>Payout</th> : null}
                  </tr>
                </thead>
                <tbody>
                  {rows(d).map((p) => {
                    const o = payoutCell(p);
                    return (
                      <tr key={p.id} className="border-border border-t align-top">
                        <td className="py-2 pr-2 break-words">
                          <Link className="link" href={bookingHref(p.booking)}>
                            {trip(p)}
                          </Link>
                        </td>
                        <td>{localDate(p.created_at)}</td>
                        <td data-testid="charged">{charged(p)}</td>
                        <td>{refunded(p)}</td>
                        <td>
                          <StatusBadge status={p.status} />
                        </td>
                        {owner ? (
                          <td className="py-2 break-words" data-testid="payout-cell">
                            <span className="font-semibold">{o.amount}</span>
                            {o.text ? <span className="block">{o.text}</span> : null}
                            {p.payout?.claim_text ? (
                              <span className="block" data-testid="claim-money">
                                {p.payout.claim_text}
                              </span>
                            ) : null}
                          </td>
                        ) : null}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-textMuted text-sm">
              {state
                ? "No payments in this state."
                : owner
                  ? "No payments yet. They show here after a renter books and pays."
                  : "No payments yet. They show here after you book and pay."}
            </p>
          )
        }
      </Async>
    </section>
  );
}

export default function PayoutsPage(): JSX.Element {
  const settings = useLoad(() => payments.payoutSettings());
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
        title={renterOnly ? "Payments" : "Earnings"}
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
      {settings.loading || settings.error ? null : <PaymentsSection owner={ownsCars} />}
    </div>
  );
}
