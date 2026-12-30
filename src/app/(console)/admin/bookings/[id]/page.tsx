"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";

import { useConsole } from "@/components/admin/AdminShell";
import { BookingCase } from "@/components/admin/BookingCase";
import { Facts, Field, ReasonAction, Section } from "@/components/admin/parts";
import { FormError } from "@/components/common/Fields";
import { Async, Notice, PageTitle, StatusBadge } from "@/components/common/States";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useAction, useLoad } from "@/hooks/useLoad";
import { adminApi } from "@/lib/adminApi";
import { bookingRangeText, money } from "@/lib/format";
import { bookings, payments, rows, type Booking, type Payment } from "@/lib/vrc";

const CANCELABLE = ["requested", "awaiting_payment", "held", "confirmed", "in_progress"];
const CHARGED = ["succeeded", "partially_refunded"];

function RefundForm({
  payment,
  booking,
  onDone,
}: {
  payment: Payment;
  booking: Booking;
  onDone: () => void;
}): JSX.Element {
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  // One key per form, so a double click or a retry cannot refund twice.
  const [key] = useState(() => `admin-refund-${booking.id}-${crypto.randomUUID()}`);
  const { busy, error, run } = useAction();
  const left = Number(payment.amount) - Number(payment.refunded_amount);
  return (
    <div className="grid max-w-2xl [grid-template-columns:repeat(auto-fit,minmax(min(100%,14rem),1fr))] gap-3">
      <Input
        label={`Refund amount (up to ${money(left, payment.currency)})`}
        type="number"
        min={0.01}
        max={left}
        step="0.01"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
      />
      <Input
        label="Reason (kept in the history)"
        value={note}
        onChange={(e) => setNote(e.target.value)}
      />
      <div>
        <Button
          size="sm"
          variant="danger"
          loading={busy}
          disabled={!amount || !note.trim() || Number(amount) > left}
          onClick={() =>
            run(async () => {
              await payments.refund(payment.id, amount, note.trim(), key);
              onDone();
            })
          }
        >
          Issue refund
        </Button>
      </div>
      <FormError message={error} />
    </div>
  );
}

function Detail({
  booking,
  reload,
}: {
  booking: Booking;
  reload: () => Promise<void>;
}): JSX.Element {
  const { reload: reloadMenu } = useConsole();
  const pay = useLoad(() => payments.list(booking.id), [booking.id, booking.status]);
  const preview = useLoad(
    () => bookings.cancelPreview(booking.id, "admin"),
    [booking.id, booking.status],
  );
  const list = rows(pay.data);
  const charged = list.find((p) => CHARGED.includes(p.status));
  const canCancel = CANCELABLE.includes(booking.status);
  const refresh = async (): Promise<void> => {
    await reload();
    await pay.reload();
    reloadMenu();
  };

  return (
    <div className="space-y-fl-l">
      <PageTitle
        title={`Booking #${booking.id}`}
        subtitle={`${booking.vehicle_name}, ${booking.city}`}
        actions={<StatusBadge status={booking.status} />}
      />
      <Facts>
        <Field label="Renter">
          {booking.renter_name}
          {booking.user_email ? `, ${booking.user_email}` : ""}
        </Field>
        <Field label="Owner">{booking.pickup?.owner_name ?? "Not shown"}</Field>
        <Field label="Trip">{bookingRangeText(booking)}</Field>
        <Field label="Days">{booking.days}</Field>
        <Field label="Total charged to the renter">
          {money(booking.total_amount, booking.currency)}
        </Field>
        <Field label="Service fee">{money(booking.service_fee, booking.currency)}</Field>
        <Field label="Tax">{money(booking.tax_amount, booking.currency)}</Field>
        <Field label="Deposit hold">
          {booking.deposit_text || money(booking.deposit_amount, booking.currency)}
        </Field>
        {booking.commission_amount !== undefined ? (
          <Field
            label={booking.money?.expected ? "Commission, expected" : "Commission, after refunds"}
          >
            {money(booking.commission_amount, booking.currency)}
          </Field>
        ) : null}
        {booking.owner_payout_amount !== undefined ? (
          <Field
            label={
              booking.money?.expected ? "Owner payout, expected" : "Owner payout, after refunds"
            }
          >
            {money(booking.owner_payout_amount, booking.currency)}
          </Field>
        ) : null}
        {booking.money?.claim && Number(booking.money.claim.taken) > 0 ? (
          <Field label="Damage claim money for the owner">
            {money(booking.money.claim.taken, booking.currency)},{" "}
            {booking.money.claim.transfer_text}
          </Field>
        ) : null}
        {booking.cancellation_reason ? (
          <Field label="Cancellation reason">{booking.cancellation_reason}</Field>
        ) : null}
      </Facts>
      {booking.claim ? (
        <p>
          <Link className="link" href={`/admin/claims/${booking.claim.id}`}>
            Open the damage claim
          </Link>
        </p>
      ) : null}

      <Section title="Money">
        <Async loading={pay.loading} error={pay.error} data={pay.data} onRetry={pay.reload}>
          {() =>
            list.length === 0 ? (
              <p className="text-textMuted">Nothing was charged for this booking.</p>
            ) : (
              <div className="space-y-fl-s">
                {list.map((p) => {
                  const left = Number(p.amount) - Number(p.refunded_amount);
                  return (
                    <div key={p.id} className="border-border space-y-3 border p-4">
                      <Facts>
                        <Field label="Payment">
                          #{p.id}, {p.status_text ?? p.status.replaceAll("_", " ")}
                        </Field>
                        <Field label={p.status === "authorized" ? "Held on the card" : "Paid"}>
                          {money(p.amount, p.currency)}
                        </Field>
                        <Field label="Refunded">{money(p.refunded_amount, p.currency)}</Field>
                        <Field label="Kept">
                          {money(
                            p.split?.kept ?? (p.status === "authorized" ? 0 : left),
                            p.currency,
                          )}
                        </Field>
                        {p.split ? (
                          <Field label="Commission on money kept">
                            {money(p.split.commission, p.currency)}
                          </Field>
                        ) : null}
                        <Field label="Owner payout">
                          {!p.payout
                            ? "Not started"
                            : p.payout.state === "none"
                              ? p.payout.text
                              : `${p.payout.text}, ${money(p.payout.amount, p.currency)}`}
                        </Field>
                      </Facts>
                      {p.payout_hold ? (
                        <ReasonAction
                          label="Release payout"
                          confirmLabel="Release the payout"
                          onSubmit={async (reason) => {
                            await adminApi.releasePayout(p.id, reason);
                            await refresh();
                          }}
                        />
                      ) : null}
                    </div>
                  );
                })}
                {charged ? (
                  <div className="space-y-2">
                    <h3 className="t-card">Refund</h3>
                    <p className="text-textMuted text-sm">
                      A refund also takes back the matching part of the owner payout if it was
                      already sent.
                    </p>
                    <RefundForm payment={charged} booking={booking} onDone={() => void refresh()} />
                  </div>
                ) : (
                  <p className="text-textMuted text-sm">No refundable payment.</p>
                )}
              </div>
            )
          }
        </Async>
      </Section>

      {canCancel ? (
        <Section title="Cancel this booking">
          {preview.data ? (
            <Notice>
              <p>
                If canceled now, the renter gets back{" "}
                <strong>{money(preview.data.refund_amount, preview.data.currency)}</strong> of{" "}
                {money(preview.data.paid_amount, preview.data.currency)} paid. {preview.data.rule}
              </p>
            </Notice>
          ) : null}
          <ReasonAction
            label="Cancel booking"
            confirmLabel="Cancel this booking"
            variant="danger"
            prompt="Reason (both sides see it, and it is kept in the history)"
            onSubmit={async (reason) => {
              await bookings.cancel(booking.id, reason, "admin");
              await refresh();
            }}
          />
        </Section>
      ) : null}

      <BookingCase id={booking.id} currency={booking.currency} timeZone={booking.timezone} />
    </div>
  );
}

export default function AdminBookingPage(): JSX.Element {
  const { id } = useParams<{ id: string }>();
  const { data, loading, error, reload } = useLoad(() => bookings.get(id), [id]);
  return (
    <Async loading={loading} error={error} data={data} onRetry={reload}>
      {(b) => <Detail booking={b} reload={reload} />}
    </Async>
  );
}
