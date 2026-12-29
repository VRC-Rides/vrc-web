"use client";

import Link from "next/link";
import { useState } from "react";

import { FormError, Select } from "@/components/common/Fields";
import { Async, PageTitle, StatusBadge } from "@/components/common/States";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { useAction, useLoad } from "@/hooks/useLoad";
import { linkedClass, useLinkedBooking } from "@/hooks/useLinkedBooking";
import { bookingHref } from "@/lib/constants";
import { BOOKING_STATUS, localDate, money } from "@/lib/format";
import { admin, payments, rows, type Booking, type Payment } from "@/lib/vrc";

function RefundBox({ booking }: { booking: Booking }): JSX.Element {
  const [list, setList] = useState<Payment[] | null>(null);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [done, setDone] = useState(false);
  // One key per refund form: a double-click or retry can't refund twice.
  const [refundKey] = useState(() => `admin-refund-${booking.id}-${crypto.randomUUID()}`);
  const { busy, error, run } = useAction();
  const paid = list?.find((p) => ["succeeded", "partially_refunded"].includes(p.status));
  if (done) return <p className="text-success text-sm">Refund issued.</p>;
  if (!list)
    return (
      <Button
        size="sm"
        variant="secondary"
        loading={busy}
        onClick={() => run(async () => setList(rows((await payments.list(booking.id)).data)))}
      >
        Refund…
      </Button>
    );
  if (!paid) return <p className="text-textMuted text-sm">No refundable payment.</p>;
  const left = Number(paid.amount) - Number(paid.refunded_amount);
  return (
    <div className="flex flex-wrap items-end gap-2">
      <Input
        label={`Amount (max ${money(left, paid.currency)})`}
        type="number"
        min={0.01}
        max={left}
        step="0.01"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
      />
      <Input label="Note (audit)" value={note} onChange={(e) => setNote(e.target.value)} />
      <Button
        size="sm"
        variant="danger"
        loading={busy}
        disabled={!amount || !note}
        onClick={() =>
          run(async () => {
            await payments.refund(paid.id, amount, note, refundKey);
            setDone(true);
          })
        }
      >
        Issue refund
      </Button>
      <FormError message={error} />
    </div>
  );
}

export default function AdminBookingsPage(): JSX.Element {
  const [status, setStatus] = useState("");
  const list = useLoad(() => admin.bookings(status || undefined), [status]);
  const linked = useLinkedBooking(list.data);
  const refunds = useLoad(() => admin.refunds());
  return (
    <div className="space-y-fl-m">
      <PageTitle
        title="Bookings & refunds"
        subtitle="Refunds reverse the owner's transfer proportionally if it was already paid out."
      />
      <div className="max-w-xs">
        <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All</option>
          {[
            "requested",
            "awaiting_payment",
            "held",
            "confirmed",
            "in_progress",
            "completed",
            "cancelled",
            "expired",
            "declined",
          ].map((s) => (
            <option key={s} value={s}>
              {BOOKING_STATUS[s]?.label ?? s}
            </option>
          ))}
        </Select>
      </div>
      <Async loading={list.loading} error={list.error} data={list.data} onRetry={list.reload}>
        {(d) => (
          <div className="space-y-2">
            {rows(d).map((b) => (
              <Card
                key={b.id}
                id={`booking-${b.id}`}
                className={`space-y-2 p-4 ${linkedClass(linked === b.id)}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Link className="link" href={bookingHref(b.id)}>
                    #{b.id} {b.vehicle_name}
                  </Link>
                  <StatusBadge status={b.status} />
                </div>
                <p className="text-sm">
                  {b.renter_name}, {localDate(b.start_at, b.timezone)} to{" "}
                  {localDate(b.end_at, b.timezone)}, {money(b.total_amount, b.currency)}
                  {Number(b.refund_amount)
                    ? `, refunded ${money(b.refund_amount, b.currency)}`
                    : ""}
                </p>
                {!["confirmed", "in_progress", "completed", "cancelled"].includes(
                  b.status,
                ) ? null : Number(b.refund_amount) >= Number(b.total_amount) ? (
                  <p className="text-textMuted text-sm">Fully refunded.</p>
                ) : (
                  <RefundBox booking={b} />
                )}
              </Card>
            ))}
          </div>
        )}
      </Async>
      <section className="space-y-2">
        <h2 className="t-card">Recent refunds</h2>
        <Async
          loading={refunds.loading}
          error={refunds.error}
          data={refunds.data}
          onRetry={refunds.reload}
        >
          {(d) =>
            rows(d).length === 0 ? (
              <p className="text-textMuted text-sm">No refunds yet.</p>
            ) : (
              <ul className="space-y-1 text-sm">
                {rows(d)
                  .slice(0, 50)
                  .map((r) => (
                    <li key={r.id}>
                      {localDate(r.created_at)}, booking #{r.booking_id},{" "}
                      {money(r.amount, r.currency)}, {r.reason}, <StatusBadge status={r.status} />
                    </li>
                  ))}
              </ul>
            )
          }
        </Async>
      </section>
    </div>
  );
}
