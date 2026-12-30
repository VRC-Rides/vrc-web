"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { FormError, Select } from "@/components/common/Fields";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { labelClass } from "@/components/ui/control";
import { DateRangePicker } from "@/components/ui/DateRangePicker";
import { Input } from "@/components/ui/Input";
import { useAction, useLoad } from "@/hooks/useLoad";
import { bookingHref } from "@/lib/constants";
import { addDays, isoDay, todayLocal } from "@/lib/format";
import { cars, type OwnerCalendar as OwnerCalendarData, type OwnerCalendarEntry } from "@/lib/vrc";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const monthFmt = new Intl.DateTimeFormat("en-US", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const dayFmt = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

const STATUS_WORD: Record<string, string> = {
  requested: "waiting for your answer",
  awaiting_payment: "waiting for payment",
  confirmed: "confirmed",
  in_progress: "on the road",
};

function monthStart(year: number, month: number): string {
  return isoDay(new Date(Date.UTC(year, month, 1, 12)));
}

function rangeText(e: OwnerCalendarEntry): string {
  const s = dayFmt.format(new Date(`${e.start_date}T12:00:00Z`));
  const f = dayFmt.format(new Date(`${e.end_date}T12:00:00Z`));
  return s === f ? s : `${s} to ${f}`;
}

/** Bookings and blocked days of all my cars in one month view, with block and unblock. */
export function OwnerCalendar({ hideTitle = false }: { hideTitle?: boolean }): JSX.Element {
  // Today where the owner is: never the UTC date, which is tomorrow or yesterday for part of the day.
  const today = todayLocal();
  const [cursor, setCursor] = useState(() => ({
    y: Number(today.slice(0, 4)),
    m: Number(today.slice(5, 7)) - 1,
  }));
  const [carId, setCarId] = useState<string>("all");
  const first = monthStart(cursor.y, cursor.m);
  const last = addDays(monthStart(cursor.y, cursor.m + 1), -1);
  const { data, reload, error } = useLoad(() => cars.ownerCalendar(first, last), [first, last]);
  const block = useAction();
  const unblock = useAction();
  const [range, setRange] = useState({ start: "", end: "" });
  const [reason, setReason] = useState("");
  const [blockCar, setBlockCar] = useState<string>("");

  const entries = useMemo(
    () => (data?.entries ?? []).filter((e) => carId === "all" || String(e.vehicle_id) === carId),
    [data, carId],
  );
  // An empty month: look ahead for the next booking so the owner can jump to it.
  const emptyMonth = Boolean(data && !entries.length);
  const ahead = useLoad(
    async () =>
      emptyMonth
        ? cars.ownerCalendar(addDays(last, 1), addDays(last, 180))
        : { data: null as OwnerCalendarData | null },
    [last, emptyMonth, carId],
  );
  const nextBooking = emptyMonth
    ? (ahead.data?.entries ?? []).find(
        (e) => e.kind === "booking" && (carId === "all" || String(e.vehicle_id) === carId),
      )
    : undefined;
  const carName = (id: number): string => data?.cars.find((c) => c.id === id)?.name ?? "";
  const multi = (data?.cars.length ?? 0) > 1;

  // Day cells: leading blanks, then every day of the month.
  const days = useMemo(() => {
    const lead = new Date(`${first}T12:00:00Z`).getUTCDay();
    const count = Number(last.slice(8, 10));
    const cells: ({ iso: string; n: number } | null)[] = Array.from({ length: lead }, () => null);
    for (let d = 1; d <= count; d++) cells.push({ iso: addDays(first, d - 1), n: d });
    return cells;
  }, [first, last]);

  const on = (iso: string): OwnerCalendarEntry[] =>
    entries.filter((e) => e.start_date <= iso && iso <= e.end_date);

  const chosenCar = blockCar || (carId !== "all" ? carId : String(data?.cars[0]?.id ?? ""));

  function step(delta: number): void {
    setCursor((c) => {
      const d = new Date(Date.UTC(c.y, c.m + delta, 1));
      return { y: d.getUTCFullYear(), m: d.getUTCMonth() };
    });
  }

  if (data && !data.cars.length) return <></>;

  return (
    <section
      className="space-y-fl-s"
      aria-labelledby="owner-cal-title"
      data-testid="owner-calendar"
    >
      <h2 id="owner-cal-title" className={hideTitle ? "sr-only" : "t-h3"}>
        Calendar
      </h2>
      <p className="text-textMuted">Block days when a car is not available.</p>
      <Card className="space-y-fl-s">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              aria-label="Previous month"
              onClick={() => step(-1)}
            >
              ←
            </Button>
            <p className="t-card min-w-[9.5em] text-center" aria-live="polite">
              {monthFmt.format(new Date(`${first}T12:00:00Z`))}
            </p>
            <Button variant="secondary" size="sm" aria-label="Next month" onClick={() => step(1)}>
              →
            </Button>
          </div>
          {multi ? (
            <div className="w-full sm:w-72">
              <Select label="Car" value={carId} onChange={(e) => setCarId(e.target.value)}>
                <option value="all">All my cars</option>
                {data?.cars.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </div>
          ) : null}
        </div>
        <FormError message={error} />
        <div
          className="border-border grid grid-cols-7 border-t border-l text-sm"
          role="grid"
          aria-label="Month"
        >
          {WEEKDAYS.map((w) => (
            <div
              key={w}
              role="columnheader"
              className="border-border text-textMuted border-r border-b py-1 text-center font-semibold"
            >
              {w}
            </div>
          ))}
          {days.map((cell, i) =>
            cell ? (
              <div
                key={cell.iso}
                role="gridcell"
                data-date={cell.iso}
                className={cn(
                  "border-border min-h-[4.2em] min-w-0 border-r border-b p-1",
                  cell.iso === today && "bg-muted",
                )}
              >
                <span className={cn("block", cell.iso === today && "font-bold")}>{cell.n}</span>
                {on(cell.iso).map((e) => (
                  <span
                    key={`${e.kind}-${e.booking_id ?? e.block_id}`}
                    data-kind={e.kind}
                    className={cn(
                      "mt-0.5 block truncate px-1 text-xs",
                      e.kind === "booking"
                        ? "bg-primary/15 text-text"
                        : "bg-text/10 text-textMuted",
                    )}
                    title={`${carName(e.vehicle_id)}: ${e.kind === "booking" ? (e.renter_first_name ?? "Booked") : "Blocked"}`}
                  >
                    <span className="hidden sm:inline">
                      {e.kind === "booking" ? (e.renter_first_name ?? "Booked") : "Blocked"}
                    </span>
                    <span className="sm:hidden" aria-hidden>
                      {e.kind === "booking" ? "B" : "X"}
                    </span>
                  </span>
                ))}
              </div>
            ) : (
              <div key={`blank-${i}`} className="border-border border-r border-b" />
            ),
          )}
        </div>
        <p className="text-textMuted text-sm">Booked days have a tint. Blocked days are grey.</p>
        {entries.length ? (
          <ul className="border-border border-t" aria-label="This month" data-testid="cal-list">
            {entries.map((e) => (
              <li
                key={`${e.kind}-${e.booking_id ?? e.block_id}`}
                className="border-border flex flex-wrap items-center justify-between gap-2 border-b py-2"
              >
                <span className="min-w-0 break-words">
                  <span className="font-semibold">{rangeText(e)}</span>
                  {multi || carId === "all" ? `, ${carName(e.vehicle_id)}` : ""}
                  {e.kind === "booking"
                    ? `, ${e.renter_first_name ?? "renter"} (${STATUS_WORD[e.status ?? ""] ?? e.status})`
                    : ", blocked by you"}
                </span>
                {e.kind === "booking" && e.booking_id ? (
                  <Link className="link" href={bookingHref(e.booking_id)}>
                    Open booking
                  </Link>
                ) : (
                  <Button
                    size="sm"
                    variant="ghost"
                    loading={unblock.busy}
                    aria-label={`Unblock ${rangeText(e)}`}
                    onClick={() =>
                      unblock.run(async () => {
                        await cars.removeBlockedDate(e.vehicle_id, e.block_id!);
                        await reload();
                      })
                    }
                  >
                    Unblock
                  </Button>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-textMuted">
            No bookings or blocked days this month.
            {nextBooking ? (
              <>
                {" "}
                Next booking: {dayFmt.format(new Date(`${nextBooking.start_date}T12:00:00Z`))}.{" "}
                <button
                  type="button"
                  className="link"
                  onClick={() =>
                    setCursor({
                      y: Number(nextBooking.start_date.slice(0, 4)),
                      m: Number(nextBooking.start_date.slice(5, 7)) - 1,
                    })
                  }
                >
                  Go to that month
                </button>
              </>
            ) : null}
          </p>
        )}
        <FormError message={unblock.error} />
        <div className="border-border space-y-fl-s border-t pt-4">
          <h3 className="t-card">Block days</h3>
          <div className="gap-fl-s grid grid-cols-[repeat(auto-fit,minmax(min(100%,calc(13*var(--u))),1fr))] items-end">
            {multi ? (
              <Select label="Car" value={chosenCar} onChange={(e) => setBlockCar(e.target.value)}>
                {data?.cars.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            ) : null}
            <div className="space-y-1.5">
              <span className={labelClass}>Days (first and last)</span>
              <DateRangePicker
                start={range.start}
                end={range.end}
                onChange={(s, e) => setRange({ start: s, end: e })}
              />
            </div>
            <Input
              label="Note (private)"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
            <Button
              loading={block.busy}
              disabled={!range.start || !range.end || !chosenCar}
              onClick={() =>
                block.run(async () => {
                  await cars.addBlockedDate(Number(chosenCar), {
                    start_date: range.start,
                    end_date: range.end,
                    reason,
                  });
                  setRange({ start: "", end: "" });
                  setReason("");
                  if (range.start.slice(0, 7) !== first.slice(0, 7)) {
                    setCursor({
                      y: Number(range.start.slice(0, 4)),
                      m: Number(range.start.slice(5, 7)) - 1,
                    });
                  } else await reload();
                })
              }
            >
              Block days
            </Button>
          </div>
          <FormError message={block.error} />
        </div>
      </Card>
    </section>
  );
}
